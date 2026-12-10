<?php

namespace App\Modules\Customers\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Customers\Models\Customer;
use App\Modules\Customers\Models\LoyaltyEntry;
use App\Modules\Customers\Support\Loyalty;
use App\Modules\Customers\Support\Phone;
use App\Modules\Sales\Models\Order;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Customer records and the points programme, for managers.
 *
 * Personal data rights (UU PDP No. 27/2022): a customer's data can be
 * corrected, downloaded (`export`) and erased (`erase`, which anonymises the
 * record so sales history and totals stay correct).
 */
class CustomerController extends Controller
{
    public function index(Request $request, TenantContext $context): Response
    {
        Gate::authorize('customer.manage');

        $search = trim($request->string('search')->toString());
        $phone = Phone::normalize($search);
        $tenant = $context->requireTenant();

        $customers = Customer::query()->active()
            ->when($search !== '', fn ($q) => $phone !== null
                ? $q->where('phone', 'like', $phone.'%')
                : $q->where('name', 'ilike', '%'.addcslashes(mb_substr($search, 0, 80), '\\%_').'%'))
            ->orderBy('name')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (Customer $c): array => [
                'id' => $c->id,
                'name' => (string) $c->name,
                'phone' => $c->localPhone(),
                'points' => $c->points_balance,
                'marketing_consent' => $c->marketing_consent,
                'created_at' => $c->created_at?->toIso8601String(),
            ]);

        return Inertia::render('customers/index', [
            'customers' => $customers,
            'filters' => ['search' => $search],
            'program' => [
                'enabled' => $tenant->loyalty_enabled,
                'spend_per_point' => $tenant->loyalty_spend_per_point,
                'point_value' => $tenant->loyalty_point_value,
            ],
            'timezone' => $tenant->timezone,
        ]);
    }

    public function show(Customer $customer, TenantContext $context): Response
    {
        Gate::authorize('customer.manage');

        return Inertia::render('customers/show', [
            'customer' => [
                'id' => $customer->id,
                'name' => $customer->name,
                'phone' => $customer->localPhone(),
                'email' => $customer->email,
                'points' => $customer->points_balance,
                'marketing_consent' => $customer->marketing_consent,
                'consented_at' => $customer->consented_at?->toIso8601String(),
                'anonymized_at' => $customer->anonymized_at?->toIso8601String(),
                'created_at' => $customer->created_at?->toIso8601String(),
            ],
            'entries' => LoyaltyEntry::query()
                ->where('customer_id', $customer->id)
                ->latest('created_at')
                ->limit(50)
                ->get()
                ->map(fn (LoyaltyEntry $e): array => [
                    'id' => $e->id,
                    'type' => LoyaltyEntry::TYPES[$e->type] ?? $e->type,
                    'points' => $e->points,
                    'balance_after' => $e->balance_after,
                    'note' => $e->note,
                    'order_id' => $e->order_id,
                    'created_at' => $e->created_at->toIso8601String(),
                ]),
            'orders' => $this->orders($customer, 20),
            'timezone' => $context->requireTenant()->timezone,
        ]);
    }

    public function update(Request $request, Customer $customer, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('customer.manage');
        abort_if($customer->isAnonymized(), 404);

        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'phone' => ['required', 'string', 'max:24'],
            'email' => ['nullable', 'email:rfc', 'max:120'],
            'marketing_consent' => ['boolean'],
        ], [], ['name' => 'nama', 'phone' => 'nomor HP']);

        $phone = Phone::normalize($data['phone']);

        if ($phone === null) {
            throw ValidationException::withMessages(['phone' => 'Nomor HP tidak valid. Contoh: 0812 3456 7890.']);
        }

        $customer->name = trim($data['name']);
        $customer->phone = $phone;
        $customer->email = isset($data['email']) ? strtolower(trim($data['email'])) : null;
        $customer->marketing_consent = (bool) ($data['marketing_consent'] ?? false);
        $changed = array_keys($customer->getDirty());

        try {
            DB::transaction(fn () => $customer->save());
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['phone' => 'Nomor ini sudah dipakai pelanggan lain.']);
        }

        // Which fields changed, never their values.
        $audit->record('customer.updated', $customer, ['fields' => $changed]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Data pelanggan disimpan.']);

        return back();
    }

    public function adjust(Request $request, Customer $customer, Loyalty $loyalty, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('customer.manage');

        $data = $request->validate([
            'points' => ['required', 'integer', 'not_in:0', 'min:-1000000', 'max:1000000'],
            'note' => ['required', 'string', 'min:3', 'max:200'],
        ], [], ['points' => 'poin', 'note' => 'alasan']);

        DB::transaction(fn () => $loyalty->adjust($customer, (int) $data['points'], trim($data['note']), (string) $request->user()?->id));

        $audit->record('customer.points_adjusted', $customer, ['points' => (int) $data['points'], 'reason' => trim($data['note'])]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Poin disesuaikan.']);

        return back();
    }

    /**
     * The customer's own data, as a file they can be given (right of access).
     */
    public function export(Customer $customer, AuditLogger $audit, TenantContext $context): StreamedResponse
    {
        Gate::authorize('customer.manage');
        abort_if($customer->isAnonymized(), 404);

        $data = [
            'bisnis' => $context->requireTenant()->name,
            'diunduh_pada' => CarbonImmutable::now()->toIso8601String(),
            'pelanggan' => [
                'nama' => $customer->name,
                'nomor_hp' => $customer->localPhone(),
                'email' => $customer->email,
                'setuju_disimpan_pada' => $customer->consented_at?->toIso8601String(),
                'setuju_promosi' => $customer->marketing_consent,
                'terdaftar_pada' => $customer->created_at?->toIso8601String(),
                'saldo_poin' => $customer->points_balance,
            ],
            'riwayat_poin' => LoyaltyEntry::query()->where('customer_id', $customer->id)->oldest('created_at')->get()
                ->map(fn (LoyaltyEntry $e): array => [
                    'waktu' => $e->created_at->toIso8601String(),
                    'jenis' => LoyaltyEntry::TYPES[$e->type] ?? $e->type,
                    'poin' => $e->points,
                    'saldo' => $e->balance_after,
                ])->all(),
            'transaksi' => $this->orders($customer, 1000),
        ];

        $audit->record('customer.exported', $customer);

        return response()->streamDownload(function () use ($data): void {
            echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        }, 'data-pelanggan-'.substr($customer->id, 0, 8).'.json', ['Content-Type' => 'application/json; charset=UTF-8']);
    }

    /**
     * Right to erasure: the name, phone and email are removed for good and
     * the points lapse. Orders keep pointing at the (now anonymous) record so
     * reports stay correct; nobody can tell who it was.
     */
    public function erase(Request $request, Customer $customer, Loyalty $loyalty, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('customer.manage');
        abort_if($customer->isAnonymized(), 404);

        $request->validate(['confirm' => ['required', 'in:HAPUS']], ['confirm.in' => 'Ketik HAPUS untuk mengonfirmasi.']);

        DB::transaction(function () use ($customer, $loyalty, $request): void {
            $locked = Customer::query()->whereKey($customer->id)->lockForUpdate()->firstOrFail();

            if ($locked->points_balance > 0) {
                $loyalty->adjust($locked, -$locked->points_balance, 'Data pelanggan dihapus atas permintaan', (string) $request->user()?->id);
                $locked->refresh();
            }

            $locked->name = null;
            $locked->phone = null;
            $locked->email = null;
            $locked->marketing_consent = false;
            $locked->anonymized_at = CarbonImmutable::now();
            $locked->save();
        });

        $audit->record('customer.erased', $customer);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Data pribadi pelanggan sudah dihapus.']);

        return to_route('customers.index');
    }

    public function program(Request $request, TenantContext $context, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('customer.manage');

        $data = $request->validate([
            'enabled' => ['boolean'],
            'spend_per_point' => ['required', 'integer', 'min:100', 'max:10000000'],
            'point_value' => ['required', 'integer', 'min:1', 'max:1000000'],
        ], [], ['spend_per_point' => 'belanja per poin', 'point_value' => 'nilai 1 poin']);

        $tenant = $context->requireTenant();
        $tenant->loyalty_enabled = (bool) ($data['enabled'] ?? false);
        $tenant->loyalty_spend_per_point = (int) $data['spend_per_point'];
        $tenant->loyalty_point_value = (int) $data['point_value'];
        $tenant->save();

        $audit->record('loyalty.updated', null, [
            'enabled' => $tenant->loyalty_enabled,
            'spend_per_point' => $tenant->loyalty_spend_per_point,
            'point_value' => $tenant->loyalty_point_value,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Program poin disimpan.']);

        return back();
    }

    /**
     * @return list<array{id: string, number: string, completed_at: string|null, grand_total: int, status: string, payment_status: string, points_earned: int, points_redeemed: int}>
     */
    private function orders(Customer $customer, int $limit): array
    {
        return array_values(Order::query()
            ->where('customer_id', $customer->id)
            ->latest('created_at')
            ->limit($limit)
            ->get()
            ->map(fn (Order $o): array => [
                'id' => $o->id,
                'number' => $o->number,
                'completed_at' => $o->completed_at?->toIso8601String(),
                'grand_total' => $o->grand_total,
                'status' => $o->status,
                'payment_status' => $o->payment_status,
                'points_earned' => $o->points_earned,
                'points_redeemed' => $o->points_redeemed,
            ])->all());
    }
}
