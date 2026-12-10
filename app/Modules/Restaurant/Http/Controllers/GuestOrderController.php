<?php

namespace App\Modules\Restaurant\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Support\CatalogRules;
use App\Modules\Catalog\Support\SellableProducts;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Support\CartItems;
use App\Modules\Sales\Support\LineTotals;
use App\Modules\Sales\Support\OrderBuilder;
use App\Modules\Sales\Support\OrderLines;
use App\Modules\Tenancy\Support\TenantContext;
use App\Support\Realtime;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * A guest at a table orders from its QR code, without an account. The order
 * waits for staff to confirm it and is paid at the till; nothing here takes
 * or confirms money.
 */
class GuestOrderController extends Controller
{
    /** Unconfirmed orders one table may have waiting at once. */
    public const MAX_WAITING = 3;

    public const MAX_LINES = 30;

    public function menu(Request $request, string $token, TenantContext $context): Response
    {
        [$table, $branch] = $this->guest($request);

        return Inertia::render('guest/menu', [
            'token' => $token,
            'business' => $context->requireTenant()->name,
            'branch' => $branch->name,
            'table' => $table->name,
            'categories' => Category::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'products' => SellableProducts::for($branch, withCodes: false),
            'service_charge_bp' => $branch->service_charge_bp,
            'orders' => $this->tableOrders($table)->map(fn (Order $order): array => [
                'ref' => $order->public_ref,
                'number' => $order->number,
                'grand_total' => $order->grand_total,
                'status' => $this->guestStatus($order)['label'],
            ])->values(),
        ]);
    }

    public function store(Request $request, string $token, OrderBuilder $builder, AuditLogger $audit): RedirectResponse
    {
        [$table, $branch] = $this->guest($request);

        $data = $request->validate([
            'client_uuid' => ['required', 'uuid'],
            'customer_name' => ['required', 'string', 'min:2', 'max:60'],
            'items' => ['required', 'array', 'min:1', 'max:'.self::MAX_LINES],
            'items.*.variant_id' => ['required', 'uuid'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.min(50, LineTotals::MAX_QUANTITY)],
            'items.*.note' => ['nullable', 'string', 'max:200'],
            'items.*.modifier_option_ids' => ['nullable', 'array', 'max:20'],
            'items.*.modifier_option_ids.*' => ['uuid'],
            'expected_total' => ['required', 'integer', 'min:0', 'max:'.(CatalogRules::MAX_PRICE * 10)],
        ], [], ['customer_name' => 'nama', 'items' => 'pesanan', 'items.*.quantity' => 'jumlah', 'items.*.note' => 'catatan']);

        $clientUuid = strtolower((string) $data['client_uuid']);
        $existing = $this->existing($table, $clientUuid);

        if ($existing !== null) {
            return to_route('guest.order', ['token' => $token, 'ref' => $existing->public_ref]);
        }

        try {
            $order = DB::transaction(function () use ($table, $branch, $data, $clientUuid, $builder, $audit): Order {
                // Lock the table so two phones cannot both slip under the cap.
                DiningTable::query()->whereKey($table->id)->lockForUpdate()->first();

                $waiting = Order::query()
                    ->where('dining_table_id', $table->id)
                    ->where('status', Order::STATUS_OPEN)
                    ->whereNull('confirmed_at')
                    ->count();

                if ($waiting >= self::MAX_WAITING) {
                    throw ValidationException::withMessages(['cart' => 'Masih ada pesanan yang menunggu dikonfirmasi. Tunggu sebentar atau panggil pelayan.']);
                }

                $order = $builder->build(
                    branch: $branch,
                    items: CartItems::from($data['items']),
                    discount: null,
                    clientUuid: $clientUuid,
                    channel: 'qr',
                    expectedTotal: (int) $data['expected_total'],
                    service: new ServiceDetails('dine_in', $table->id, trim((string) $data['customer_name'])),
                    placedBy: null,
                    open: true,
                    confirmed: false,
                    publicRef: Str::random(24),
                );

                $audit->record('qr_order.placed', $order, ['name' => $order->number, 'table' => $table->name, 'amount' => $order->grand_total], $branch->id);

                return $order;
            });
        } catch (UniqueConstraintViolationException $exception) {
            $order = $this->existing($table, $clientUuid) ?? throw $exception;
        }

        return to_route('guest.order', ['token' => $token, 'ref' => $order->public_ref]);
    }

    public function show(Request $request, string $token, string $ref, TenantContext $context): Response
    {
        [$table, $branch] = $this->guest($request);

        $order = Order::query()
            ->where('public_ref', $ref)
            ->where('dining_table_id', $table->id)
            ->with(['items.modifiers', 'kitchenTicket'])
            ->first();
        abort_if($order === null, 404);

        return Inertia::render('guest/order', [
            'token' => $token,
            'channel' => 'guest-order.'.Realtime::guestOrderKey((string) $order->public_ref),
            'business' => $context->requireTenant()->name,
            'branch' => $branch->name,
            'table' => $table->name,
            'order' => [
                'number' => $order->number,
                'customer_name' => $order->customer_name,
                'queue_number' => $order->queue_number,
                'subtotal' => $order->subtotal,
                'service_charge_total' => $order->service_charge_total,
                'tax_total' => $order->tax_total,
                'grand_total' => $order->grand_total,
                'items' => OrderLines::of($order),
                ...$this->guestStatus($order),
            ],
        ]);
    }

    /**
     * @return array{0: DiningTable, 1: Branch}
     */
    private function guest(Request $request): array
    {
        $table = $request->attributes->get('guest_table');
        $branch = $request->attributes->get('guest_branch');
        abort_unless($table instanceof DiningTable && $branch instanceof Branch, 404);

        return [$table, $branch];
    }

    private function existing(DiningTable $table, string $clientUuid): ?Order
    {
        $order = Order::query()->where('client_uuid', $clientUuid)->first();

        if ($order !== null && ($order->channel !== 'qr' || $order->dining_table_id !== $table->id)) {
            throw ValidationException::withMessages(['cart' => 'Pesanan tidak valid. Muat ulang halaman.']);
        }

        return $order;
    }

    /**
     * Today's orders from this table that are still open, so a guest who
     * closed the page can find theirs again.
     *
     * @return Collection<int, Order>
     */
    private function tableOrders(DiningTable $table): Collection
    {
        return Order::query()
            ->where('dining_table_id', $table->id)
            ->where('channel', 'qr')
            ->where('status', Order::STATUS_OPEN)
            ->with('kitchenTicket')
            ->latest()
            ->limit(5)
            ->get();
    }

    /**
     * @return array{state: string, label: string}
     */
    private function guestStatus(Order $order): array
    {
        return match (true) {
            $order->status === Order::STATUS_VOIDED => ['state' => 'cancelled', 'label' => 'Dibatalkan'],
            $order->status === Order::STATUS_COMPLETED => ['state' => 'paid', 'label' => 'Lunas'],
            $order->confirmed_at === null => ['state' => 'waiting', 'label' => 'Menunggu konfirmasi'],
            $order->kitchenTicket?->status === 'preparing' => ['state' => 'preparing', 'label' => 'Sedang dibuat'],
            $order->kitchenTicket?->status === 'ready' => ['state' => 'ready', 'label' => 'Siap diantar'],
            $order->kitchenTicket?->status === 'served' => ['state' => 'served', 'label' => 'Sudah diantar'],
            default => ['state' => 'confirmed', 'label' => 'Diterima'],
        };
    }
}
