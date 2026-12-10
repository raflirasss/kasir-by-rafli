<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\ModifierOption;
use App\Modules\Catalog\Support\CatalogRules;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Modifier groups and their options, edited together in one dialog.
 * Options removed from the form are archived; past order lines keep their
 * snapshots.
 */
class ModifierGroupController extends Controller
{
    public function store(Request $request, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $group = $this->save($request, new ModifierGroup);
        $audit->record('modifier_group.created', $group, ['name' => $group->name]);

        return $this->back('Grup pilihan ditambahkan.');
    }

    public function update(Request $request, ModifierGroup $modifierGroup, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $this->save($request, $modifierGroup);
        $audit->record('modifier_group.updated', $modifierGroup, ['name' => $modifierGroup->name]);

        return $this->back('Grup pilihan diperbarui.');
    }

    public function destroy(ModifierGroup $modifierGroup, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        DB::transaction(function () use ($modifierGroup): void {
            DB::table('product_modifier_groups')->where('modifier_group_id', $modifierGroup->id)->delete();
            ModifierOption::query()->where('modifier_group_id', $modifierGroup->id)->get()->each(fn (ModifierOption $option) => $option->delete());
            $modifierGroup->delete();
        });

        $audit->record('modifier_group.archived', $modifierGroup, ['name' => $modifierGroup->name]);

        return $this->back('Grup pilihan dihapus.');
    }

    private function save(Request $request, ModifierGroup $group): ModifierGroup
    {
        $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'min_select' => ['required', 'integer', 'min:0', 'max:'.ModifierGroup::MAX_OPTIONS],
            'max_select' => ['required', 'integer', 'min:1', 'max:'.ModifierGroup::MAX_OPTIONS, 'gte:min_select'],
            'options' => ['required', 'array', 'min:1', 'max:'.ModifierGroup::MAX_OPTIONS],
            'options.*.id' => ['nullable', 'uuid'],
            'options.*.name' => ['required', 'string', 'max:60'],
            'options.*.price_delta' => ['required', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
        ], attributes: [
            'name' => 'nama grup',
            'min_select' => 'minimal pilihan',
            'max_select' => 'maksimal pilihan',
            'options.*.name' => 'nama pilihan',
            'options.*.price_delta' => 'tambahan harga',
        ]);

        /** @var list<array{id?: string|null, name: string, price_delta: int|string}> $options */
        $options = array_values($request->array('options'));

        if ($request->integer('min_select') > count($options)) {
            throw ValidationException::withMessages(['min_select' => 'Minimal pilihan melebihi jumlah pilihan yang ada.']);
        }

        $names = array_map(fn (array $option): string => mb_strtolower(trim($option['name'])), $options);

        if (count($names) !== count(array_unique($names))) {
            throw ValidationException::withMessages(['options' => 'Nama pilihan tidak boleh sama.']);
        }

        try {
            return DB::transaction(function () use ($request, $group, $options): ModifierGroup {
                $group->fill([
                    'name' => $request->string('name')->trim()->toString(),
                    'min_select' => $request->integer('min_select'),
                    'max_select' => $request->integer('max_select'),
                ]);
                $group->save();

                $existing = ModifierOption::query()->where('modifier_group_id', $group->id)->get()->keyBy('id');
                $kept = [];

                foreach ($options as $position => $row) {
                    $id = $row['id'] ?? null;
                    $option = $id !== null ? $existing->get($id) : null;

                    if ($id !== null && $option === null) {
                        throw ValidationException::withMessages(['options' => 'Pilihan tidak ditemukan pada grup ini.']);
                    }

                    $option ??= new ModifierOption;
                    $option->modifier_group_id = $group->id;
                    $option->fill([
                        'name' => trim($row['name']),
                        'price_delta' => (int) $row['price_delta'],
                        'sort_order' => $position,
                    ]);
                    $option->save();
                    $kept[] = $option->id;
                }

                $existing->except($kept)->each(fn (ModifierOption $option) => $option->delete());

                return $group;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'Grup dengan nama ini sudah ada.']);
        }
    }

    private function back(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('catalog.settings');
    }
}
