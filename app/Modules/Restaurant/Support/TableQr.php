<?php

namespace App\Modules\Restaurant\Support;

use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Tenancy\Support\TenantContext;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

/**
 * A table's QR code: a random 40-character token in the URL, nothing else.
 * The URL carries no tenant, branch or table id; the table is found by the
 * token's SHA-256 hash. The token itself is kept encrypted with the app key
 * so the same code can be printed again. Rotating it makes every printed
 * copy useless.
 */
final class TableQr
{
    public function __construct(private readonly TenantContext $context) {}

    public static function hash(string $token): string
    {
        return hash('sha256', $token);
    }

    /**
     * A new token for the table; the old one stops working. The caller saves.
     */
    public function rotate(DiningTable $table): string
    {
        $token = Str::random(40);
        $table->qr_token_hash = self::hash($token);
        $table->qr_token_encrypted = Crypt::encryptString($token);
        $table->qr_rotated_at = CarbonImmutable::now();

        return $token;
    }

    /**
     * The table's current token, issuing one the first time.
     */
    public function token(DiningTable $table): string
    {
        if ($table->qr_token_encrypted !== null) {
            try {
                return Crypt::decryptString($table->qr_token_encrypted);
            } catch (DecryptException) {
                // The app key changed: printed codes no longer match anyway.
            }
        }

        $token = $this->rotate($table);
        $table->save();

        return $token;
    }

    public function url(string $token): string
    {
        return route('guest.menu', ['token' => $token]);
    }

    public function svg(string $url, int $size = 240): string
    {
        $writer = new Writer(new ImageRenderer(new RendererStyle($size, 1), new SvgImageBackEnd));

        return $writer->writeString($url);
    }

    /**
     * The table behind a token, from any tenant: looked up by hash with the
     * tenant filter lifted for this one query only. Archived tables, tables
     * not in use and malformed tokens find nothing.
     */
    public function find(string $token): ?DiningTable
    {
        if (strlen($token) !== 40 || ! ctype_alnum($token)) {
            return null;
        }

        return $this->context->runAsSystem(fn (): ?DiningTable => DiningTable::query()
            ->where('qr_token_hash', self::hash($token))
            ->where('is_active', true)
            ->first());
    }
}
