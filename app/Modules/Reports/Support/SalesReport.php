<?php

namespace App\Modules\Reports\Support;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Sales, refunds, payments and gross profit for a date range and a set of
 * branches, in whole rupiah.
 *
 * Definitions (also in docs/API_DESIGN.md):
 * - A sale counts on its business date (local date of the branch) once it
 *   is `completed`. Open bills and voided orders are not sales; voids of
 *   paid sales are listed separately.
 * - Net sales = grand total − tax (what the business keeps; tax is owed to
 *   the state). It includes the service charge and accepted offline price
 *   differences.
 * - A refund counts on the local date it was made, for the whole order:
 *   its net part reduces revenue; its cost is taken back only if the goods
 *   were put back in stock.
 * - Cost of goods comes from the stock ledger at the time of sale (moving
 *   average); lines of untracked products have no cost and are counted so
 *   the report can say profit is overstated by them.
 * - Payments received for the period's sales must equal their grand total;
 *   any difference is shown, never hidden.
 *
 * Reads go through the tenant's Row Level Security like everything else;
 * the tenant id is also filtered explicitly.
 */
final class SalesReport
{
    public const MAX_DAYS = 366;

    /**
     * @param  list<string>  $branchIds
     */
    public function __construct(
        private readonly string $tenantId,
        private readonly array $branchIds,
        private readonly CarbonImmutable $from,
        private readonly CarbonImmutable $to,
    ) {}

    /**
     * @return array{orders: int, gross: int, discounts: int, service_charge: int, tax: int, adjustments: int, total: int, net_sales: int, average_order: int, refunds_count: int, refunds_amount: int, refunds_net: int, refunds_cost: int, net_revenue: int, cogs: int, gross_profit: int, margin_bp: int|null, unknown_cost_lines: int, voids_count: int, voids_amount: int, open_count: int, open_amount: int, payments_total: int, unreconciled: int}
     */
    public function summary(): array
    {
        $sales = $this->ints(<<<SQL
            SELECT count(*) AS orders,
                   coalesce(sum(o.subtotal), 0) AS gross,
                   coalesce(sum(o.discount_total), 0) AS discounts,
                   coalesce(sum(o.service_charge_total), 0) AS service_charge,
                   coalesce(sum(o.tax_total), 0) AS tax,
                   coalesce(sum(o.adjustment_total), 0) AS adjustments,
                   coalesce(sum(o.grand_total), 0) AS total
            FROM orders o
            WHERE {$this->salesWhere()}
        SQL);

        $cost = $this->ints(<<<SQL
            SELECT coalesce(sum(i.cost_amount), 0) AS cogs,
                   count(*) FILTER (WHERE i.cost_amount IS NULL) AS unknown
            FROM order_items i
            JOIN orders o ON o.tenant_id = i.tenant_id AND o.id = i.order_id
            WHERE {$this->salesWhere()}
        SQL);

        $refunds = $this->refundTotals();

        $voids = $this->ints(<<<SQL
            SELECT count(*) AS n, coalesce(sum(o.grand_total), 0) AS amount
            FROM orders o
            WHERE o.tenant_id = :tenant AND o.branch_id IN ({$this->branchList()})
              AND o.business_date BETWEEN :from AND :to
              AND o.status = 'voided' AND o.completed_at IS NOT NULL
        SQL);

        // Open bills are a snapshot of now, whatever the range.
        $open = $this->ints(<<<SQL
            SELECT count(*) AS n, coalesce(sum(o.grand_total), 0) AS amount
            FROM orders o
            WHERE o.tenant_id = :tenant AND o.branch_id IN ({$this->branchList()})
              AND o.status = 'open' AND o.confirmed_at IS NOT NULL
        SQL, withDates: false);

        $payments = $this->ints(<<<SQL
            SELECT coalesce(sum(p.amount), 0) AS total
            FROM payments p
            JOIN orders o ON o.tenant_id = p.tenant_id AND o.id = p.order_id
            WHERE {$this->salesWhere()} AND p.status IN ('paid', 'refunded')
        SQL);

        $orders = (int) $sales['orders'];
        $total = (int) $sales['total'];
        $netSales = $total - (int) $sales['tax'];
        $netRevenue = $netSales - $refunds['net'];
        $cogs = (int) $cost['cogs'] - $refunds['cost'];
        $profit = $netRevenue - $cogs;

        return [
            'orders' => $orders,
            'gross' => (int) $sales['gross'],
            'discounts' => (int) $sales['discounts'],
            'service_charge' => (int) $sales['service_charge'],
            'tax' => (int) $sales['tax'],
            'adjustments' => (int) $sales['adjustments'],
            'total' => $total,
            'net_sales' => $netSales,
            'average_order' => $orders === 0 ? 0 : intdiv($total, $orders),
            'refunds_count' => $refunds['count'],
            'refunds_amount' => $refunds['amount'],
            'refunds_net' => $refunds['net'],
            'refunds_cost' => $refunds['cost'],
            'net_revenue' => $netRevenue,
            'cogs' => $cogs,
            'gross_profit' => $profit,
            'margin_bp' => $netRevenue > 0 ? intdiv($profit * 10_000, $netRevenue) : null,
            'unknown_cost_lines' => (int) $cost['unknown'],
            'voids_count' => (int) $voids['n'],
            'voids_amount' => (int) $voids['amount'],
            'open_count' => (int) $open['n'],
            'open_amount' => (int) $open['amount'],
            'payments_total' => (int) $payments['total'],
            'unreconciled' => (int) $payments['total'] - $total,
        ];
    }

    /**
     * One row per day of the range, days without sales included.
     *
     * @return list<array{date: string, orders: int, total: int, net_sales: int, refunds_net: int, net_revenue: int, cogs: int, gross_profit: int}>
     */
    public function daily(): array
    {
        $sales = collect($this->rows(<<<SQL
            SELECT o.business_date::text AS day, count(*) AS orders,
                   sum(o.grand_total) AS total, sum(o.grand_total - o.tax_total) AS net,
                   coalesce(sum(c.cost), 0) AS cost
            FROM orders o
            LEFT JOIN (
                SELECT i.order_id, sum(i.cost_amount) AS cost FROM order_items i
                WHERE i.tenant_id = :tenant_i GROUP BY i.order_id
            ) c ON c.order_id = o.id
            WHERE {$this->salesWhere()}
            GROUP BY o.business_date
        SQL, [...$this->bindings(), 'tenant_i' => $this->tenantId]))->keyBy('day');

        $refunds = collect($this->rows(<<<SQL
            SELECT {$this->refundDay()}::text AS day,
                   sum(o.grand_total - o.tax_total) AS net,
                   sum(CASE WHEN r.restocked THEN coalesce(c.cost, 0) ELSE 0 END) AS cost
            FROM refunds r
            JOIN orders o ON o.tenant_id = r.tenant_id AND o.id = r.order_id
            JOIN branches b ON b.tenant_id = o.tenant_id AND b.id = o.branch_id
            JOIN tenants t ON t.id = o.tenant_id
            LEFT JOIN (
                SELECT i.order_id, sum(i.cost_amount) AS cost FROM order_items i
                WHERE i.tenant_id = :tenant_i GROUP BY i.order_id
            ) c ON c.order_id = o.id
            WHERE {$this->refundWhere()}
            GROUP BY 1
        SQL, [...$this->bindings(), 'tenant_i' => $this->tenantId]))->keyBy('day');

        $rows = [];

        for ($day = $this->from; $day->lte($this->to); $day = $day->addDay()) {
            $key = $day->toDateString();
            $sale = $sales->get($key);
            $refund = $refunds->get($key);
            $net = (int) ($sale['net'] ?? 0);
            $refundNet = (int) ($refund['net'] ?? 0);
            $cogs = (int) ($sale['cost'] ?? 0) - (int) ($refund['cost'] ?? 0);

            $rows[] = [
                'date' => $key,
                'orders' => (int) ($sale['orders'] ?? 0),
                'total' => (int) ($sale['total'] ?? 0),
                'net_sales' => $net,
                'refunds_net' => $refundNet,
                'net_revenue' => $net - $refundNet,
                'cogs' => $cogs,
                'gross_profit' => $net - $refundNet - $cogs,
            ];
        }

        return $rows;
    }

    /**
     * Money received for the period's sales, and refunds made in the period,
     * by method.
     *
     * @return list<array{method: string, received: int, refunded: int}>
     */
    public function payments(): array
    {
        $received = collect($this->rows(<<<SQL
            SELECT p.method, sum(p.amount) AS amount
            FROM payments p
            JOIN orders o ON o.tenant_id = p.tenant_id AND o.id = p.order_id
            WHERE {$this->salesWhere()} AND p.status IN ('paid', 'refunded')
            GROUP BY p.method
        SQL, $this->bindings()))->pluck('amount', 'method');

        $refunded = $this->ints(<<<SQL
            SELECT coalesce(sum(r.cash_amount), 0) AS cash, coalesce(sum(r.card_amount), 0) AS card, coalesce(sum(r.points_amount), 0) AS points
            FROM refunds r
            JOIN orders o ON o.tenant_id = r.tenant_id AND o.id = r.order_id
            JOIN branches b ON b.tenant_id = o.tenant_id AND b.id = o.branch_id
            JOIN tenants t ON t.id = o.tenant_id
            WHERE {$this->refundWhere()}
        SQL);

        $rows = [];

        foreach (['cash', 'card', 'points'] as $method) {
            $rows[] = [
                'method' => $method,
                'received' => (int) ($received[$method] ?? 0),
                'refunded' => $refunded[$method],
            ];
        }

        return $rows;
    }

    /**
     * What sold, from the period's sales that were not refunded: quantity,
     * net sales (after discounts, before tax and service charge), cost and
     * gross profit.
     *
     * @return list<array{product: string, variant: string|null, quantity: int, net_sales: int, cogs: int, gross_profit: int, unknown_cost: bool}>
     */
    public function products(int $limit = 50): array
    {
        $rows = $this->rows(<<<SQL
            SELECT i.product_name, i.variant_name,
                   sum(i.quantity) AS quantity,
                   sum(i.line_total - i.tax_amount) AS net,
                   coalesce(sum(i.cost_amount), 0) AS cost,
                   bool_or(i.cost_amount IS NULL) AS unknown
            FROM order_items i
            JOIN orders o ON o.tenant_id = i.tenant_id AND o.id = i.order_id
            WHERE {$this->salesWhere()} AND o.payment_status = 'paid'
            GROUP BY i.product_id, i.product_variant_id, i.product_name, i.variant_name
            ORDER BY net DESC, quantity DESC
            LIMIT {$limit}
        SQL, $this->bindings());

        return array_map(fn (array $row): array => [
            'product' => (string) $row['product_name'],
            'variant' => $row['variant_name'] === null ? null : (string) $row['variant_name'],
            'quantity' => (int) $row['quantity'],
            'net_sales' => (int) $row['net'],
            'cogs' => (int) $row['cost'],
            'gross_profit' => (int) $row['net'] - (int) $row['cost'],
            'unknown_cost' => (bool) $row['unknown'],
        ], $rows);
    }

    /**
     * @return list<array{id: string, name: string, orders: int, total: int, net_sales: int}>
     */
    public function branches(): array
    {
        return $this->grouped('o.branch_id', 'branches', 'b.name', 'JOIN branches b ON b.tenant_id = o.tenant_id AND b.id = o.branch_id');
    }

    /**
     * @return list<array{id: string, name: string, orders: int, total: int, net_sales: int}>
     */
    public function cashiers(): array
    {
        return $this->grouped('o.cashier_user_id', 'users', 'u.name', 'JOIN users u ON u.id = o.cashier_user_id');
    }

    /**
     * @return list<array{id: string, name: string, orders: int, total: int, net_sales: int}>
     */
    private function grouped(string $key, string $table, string $name, string $join): array
    {
        $rows = $this->rows(<<<SQL
            SELECT {$key} AS id, {$name} AS name, count(*) AS orders,
                   sum(o.grand_total) AS total, sum(o.grand_total - o.tax_total) AS net
            FROM orders o
            {$join}
            WHERE {$this->salesWhere()}
            GROUP BY {$key}, {$name}
            ORDER BY total DESC
        SQL, $this->bindings());

        return array_map(fn (array $row): array => [
            'id' => (string) $row['id'],
            'name' => (string) $row['name'],
            'orders' => (int) $row['orders'],
            'total' => (int) $row['total'],
            'net_sales' => (int) $row['net'],
        ], $rows);
    }

    /**
     * @return array{count: int, amount: int, net: int, cost: int}
     */
    private function refundTotals(): array
    {
        $row = $this->ints(<<<SQL
            SELECT count(*) AS n,
                   coalesce(sum(r.amount), 0) AS amount,
                   coalesce(sum(o.grand_total - o.tax_total), 0) AS net,
                   coalesce(sum(CASE WHEN r.restocked THEN (
                       SELECT coalesce(sum(i.cost_amount), 0) FROM order_items i
                       WHERE i.tenant_id = o.tenant_id AND i.order_id = o.id
                   ) ELSE 0 END), 0) AS cost
            FROM refunds r
            JOIN orders o ON o.tenant_id = r.tenant_id AND o.id = r.order_id
            JOIN branches b ON b.tenant_id = o.tenant_id AND b.id = o.branch_id
            JOIN tenants t ON t.id = o.tenant_id
            WHERE {$this->refundWhere()}
        SQL);

        return ['count' => (int) $row['n'], 'amount' => (int) $row['amount'], 'net' => (int) $row['net'], 'cost' => (int) $row['cost']];
    }

    private function salesWhere(): string
    {
        return "o.tenant_id = :tenant AND o.branch_id IN ({$this->branchList()})
              AND o.business_date BETWEEN :from AND :to AND o.status = 'completed'";
    }

    /** The local date a refund was made, in its branch's time zone. */
    private function refundDay(): string
    {
        return '(r.created_at AT TIME ZONE coalesce(b.timezone, t.timezone))::date';
    }

    private function refundWhere(): string
    {
        return "r.tenant_id = :tenant AND o.branch_id IN ({$this->branchList()})
              AND {$this->refundDay()} BETWEEN :from AND :to";
    }

    /**
     * Branch ids as named placeholders (`:b0, :b1…`); a placeholder that
     * can never match when there are none.
     */
    private function branchList(): string
    {
        if ($this->branchIds === []) {
            return 'NULL';
        }

        return implode(', ', array_map(fn (int $i): string => ":b{$i}", array_keys($this->branchIds)));
    }

    /**
     * @return array<string, string>
     */
    private function bindings(bool $withDates = true): array
    {
        $bindings = ['tenant' => $this->tenantId];

        foreach ($this->branchIds as $i => $id) {
            $bindings["b{$i}"] = $id;
        }

        if ($withDates) {
            $bindings['from'] = $this->from->toDateString();
            $bindings['to'] = $this->to->toDateString();
        }

        return $bindings;
    }

    /**
     * A single row of totals, every column an integer.
     *
     * @return array<string, int>
     */
    private function ints(string $sql, bool $withDates = true): array
    {
        $row = DB::selectOne($sql, $this->bindings($withDates));

        return array_map(fn ($value): int => (int) $value, is_object($row) ? (array) $row : []);
    }

    /**
     * @param  array<string, string>  $bindings
     * @return list<array<string, mixed>>
     */
    private function rows(string $sql, array $bindings): array
    {
        return array_values(array_map(fn ($row): array => (array) $row, DB::select($sql, $bindings)));
    }
}
