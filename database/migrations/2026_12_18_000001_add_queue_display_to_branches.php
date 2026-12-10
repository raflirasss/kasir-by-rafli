<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The public queue display of a branch (a screen facing customers) opens
 * with a secret link, kept like a table's QR token: SHA-256 hash for the
 * lookup, encrypted with the app key to show the link again, replaceable.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->string('queue_display_hash', 64)->nullable()->unique();
            $table->text('queue_display_encrypted')->nullable();
            $table->timestampTz('queue_display_rotated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('branches', fn (Blueprint $table) => $table->dropColumn(['queue_display_hash', 'queue_display_encrypted', 'queue_display_rotated_at']));
    }
};
