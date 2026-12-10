<?php

namespace App\Modules\Restaurant\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

/**
 * The secret link of a branch's public queue display. Same rules as a
 * table's QR code (see TableQr): random 40-character token, found by its
 * hash, kept encrypted to show again, replaceable.
 */
final class QueueDisplay
{
    public function __construct(private readonly TenantContext $context) {}

    public function rotate(Branch $branch): string
    {
        $token = Str::random(40);
        $branch->queue_display_hash = TableQr::hash($token);
        $branch->queue_display_encrypted = Crypt::encryptString($token);
        $branch->queue_display_rotated_at = CarbonImmutable::now();

        return $token;
    }

    public function token(Branch $branch): string
    {
        if ($branch->queue_display_encrypted !== null) {
            try {
                return Crypt::decryptString($branch->queue_display_encrypted);
            } catch (DecryptException) {
                // The app key changed: issue a new link.
            }
        }

        $token = $this->rotate($branch);
        $branch->save();

        return $token;
    }

    public function url(string $token): string
    {
        return route('queue-display.show', ['token' => $token]);
    }

    public function find(string $token): ?Branch
    {
        if (strlen($token) !== 40 || ! ctype_alnum($token)) {
            return null;
        }

        return $this->context->runAsSystem(fn (): ?Branch => Branch::query()
            ->where('queue_display_hash', TableQr::hash($token))
            ->where('is_active', true)
            ->first());
    }
}
