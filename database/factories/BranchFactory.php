<?php

namespace Database\Factories;

use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Branch>
 */
class BranchFactory extends Factory
{
    protected $model = Branch::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'tenant_id' => Tenant::factory(),
            'name' => 'Cabang '.fake()->city(),
            'code' => Str::upper(Str::random(6)),
            'city' => fake()->city(),
            'is_main' => false,
            'is_active' => true,
        ];
    }

    public function main(): static
    {
        return $this->state(fn (): array => ['is_main' => true, 'name' => 'Pusat', 'code' => 'PUSAT']);
    }
}
