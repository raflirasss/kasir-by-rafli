<?php

namespace App\Modules\Customers\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Customers\Models\Customer;
use App\Modules\Customers\Support\Phone;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Finding and registering a customer at the till. Answers are kept small:
 * name, a masked phone number and the points balance, never a list of the
 * whole customer base. A phone number must match exactly; names need at
 * least three letters and return a few matches only.
 */
class PosCustomerController extends Controller
{
    public const MAX_MATCHES = 8;

    public function search(Request $request): JsonResponse
    {
        Gate::authorize('pos.use');

        $query = trim($request->string('q')->toString());
        $phone = Phone::normalize($query);

        if ($phone === null && mb_strlen($query) < 3) {
            return response()->json(['customers' => []]);
        }

        $customers = Customer::query()->active()
            ->when(
                $phone !== null,
                fn ($q) => $q->where('phone', $phone),
                fn ($q) => $q->where('name', 'ilike', '%'.addcslashes(mb_substr($query, 0, 80), '\\%_').'%'),
            )
            ->orderBy('name')
            ->limit(self::MAX_MATCHES)
            ->get();

        return response()->json(['customers' => $customers->map(fn (Customer $c): array => self::card($c))->values()]);
    }

    public function store(Request $request, AuditLogger $audit): JsonResponse
    {
        Gate::authorize('pos.use');

        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'phone' => ['required', 'string', 'max:24'],
            'email' => ['nullable', 'email:rfc', 'max:120'],
            'consent' => ['accepted'],
            'marketing_consent' => ['boolean'],
        ], [
            'consent.accepted' => 'Pelanggan harus setuju datanya disimpan untuk program poin.',
        ], ['name' => 'nama', 'phone' => 'nomor HP']);

        $phone = Phone::normalize($data['phone']);

        if ($phone === null) {
            throw ValidationException::withMessages(['phone' => 'Nomor HP tidak valid. Contoh: 0812 3456 7890.']);
        }

        $customer = new Customer;
        $customer->name = trim($data['name']);
        $customer->phone = $phone;
        $customer->email = isset($data['email']) ? strtolower(trim($data['email'])) : null;
        $customer->consented_at = CarbonImmutable::now();
        $customer->marketing_consent = (bool) ($data['marketing_consent'] ?? false);
        $customer->created_by_user_id = $request->user()?->id;

        try {
            DB::transaction(fn () => $customer->save());
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['phone' => 'Nomor ini sudah terdaftar. Cari pelanggan dengan nomor tersebut.']);
        }

        // No personal data in the permanent audit trail: it must survive erasure.
        $audit->record('customer.created', $customer, ['via' => 'pos']);

        return response()->json(['customer' => self::card($customer)], 201);
    }

    /**
     * @return array{id: string, name: string, phone: string|null, points: int}
     */
    public static function card(Customer $customer): array
    {
        return [
            'id' => $customer->id,
            'name' => (string) $customer->name,
            'phone' => $customer->maskedPhone(),
            'points' => $customer->points_balance,
        ];
    }
}
