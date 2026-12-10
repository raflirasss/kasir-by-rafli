<?php

namespace App\Modules\Reports\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Reports\Support\CsvExport;
use App\Modules\Reports\Support\SalesReport;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Sales and profit reports over the branches the member may see.
 */
class ReportController extends Controller
{
    public function index(Request $request, TenantContext $context, BranchAccess $access): Response
    {
        Gate::authorize('report.view');
        [$report, $filters, $branches] = $this->report($request, $context, $access);

        return Inertia::render('reports/index', [
            'filters' => $filters,
            'branches' => $branches->map(fn (Branch $branch): array => ['id' => $branch->id, 'name' => $branch->name])->values(),
            'summary' => $report->summary(),
            'daily' => $report->daily(),
            'payments' => $report->payments(),
            'products' => $report->products(),
            'by_branch' => $report->branches(),
            'by_cashier' => $report->cashiers(),
        ]);
    }

    public function export(Request $request, TenantContext $context, BranchAccess $access, AuditLogger $audit): StreamedResponse
    {
        Gate::authorize('report.view');
        $type = (string) $request->validate(['type' => ['required', 'in:daily,products']])['type'];
        [$report, $filters] = $this->report($request, $context, $access);

        $audit->record('report.exported', null, ['type' => $type, 'from' => $filters['from'], 'to' => $filters['to'], 'branch' => $filters['branch']]);

        $name = sprintf('laporan-%s-%s-%s.csv', $type === 'daily' ? 'harian' : 'produk', str_replace('-', '', $filters['from']), str_replace('-', '', $filters['to']));

        if ($type === 'daily') {
            return CsvExport::download($name, [
                'Tanggal', 'Transaksi', 'Total (termasuk pajak)', 'Penjualan bersih', 'Refund (bersih)', 'Pendapatan bersih', 'HPP', 'Laba kotor',
            ], array_map(fn (array $row): array => array_values($row), $report->daily()));
        }

        return CsvExport::download($name, [
            'Produk', 'Varian', 'Terjual', 'Penjualan bersih', 'HPP', 'Laba kotor', 'HPP belum lengkap',
        ], array_map(fn (array $row): array => [
            $row['product'], $row['variant'] ?? '', $row['quantity'], $row['net_sales'], $row['cogs'], $row['gross_profit'], $row['unknown_cost'] ? 'ya' : 'tidak',
        ], $report->products(1000)));
    }

    /**
     * @return array{0: SalesReport, 1: array{from: string, to: string, branch: string}, 2: Collection<int, Branch>}
     */
    private function report(Request $request, TenantContext $context, BranchAccess $access): array
    {
        $tenant = $context->requireTenant();
        $today = CarbonImmutable::now($tenant->timezone)->startOfDay();

        $data = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'branch' => ['nullable', 'uuid'],
        ]);

        $from = isset($data['from']) ? CarbonImmutable::createFromFormat('Y-m-d', $data['from'], $tenant->timezone)->startOfDay() : $today->startOfMonth();
        $to = isset($data['to']) ? CarbonImmutable::createFromFormat('Y-m-d', $data['to'], $tenant->timezone)->startOfDay() : $today;

        if ($to->lt($from)) {
            throw ValidationException::withMessages(['to' => 'Tanggal akhir tidak boleh sebelum tanggal awal.']);
        }

        if ($from->diffInDays($to) >= SalesReport::MAX_DAYS) {
            throw ValidationException::withMessages(['from' => 'Rentang laporan paling lama 366 hari.']);
        }

        // Only branches the member may see; a branch outside them is refused,
        // never silently widened.
        $branches = $access->accessible();
        $branchId = isset($data['branch']) ? (string) $data['branch'] : null;

        if ($branchId !== null && ! $access->canAccess($branchId)) {
            abort(403);
        }

        $ids = $branchId !== null ? [$branchId] : array_values($branches->map(fn (Branch $branch): string => $branch->id)->all());

        return [
            new SalesReport($tenant->id, $ids, $from, $to),
            ['from' => $from->toDateString(), 'to' => $to->toDateString(), 'branch' => $branchId ?? ''],
            $branches,
        ];
    }
}
