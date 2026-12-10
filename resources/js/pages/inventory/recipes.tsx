import { Head, useForm } from '@inertiajs/react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { QuantityInput } from '@/components/inventory/quantity-input';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { firstError } from '@/lib/errors';
import { uuid } from '@/lib/money';
import { formatQuantity } from '@/lib/quantity';
import { index, recipes } from '@/routes/inventory';
import { update } from '@/routes/inventory/recipes';

type RecipeLine = {
    inventory_item_id: string;
    name: string;
    unit_label: string;
    quantity: string;
    archived: boolean;
};

type Variant = {
    id: string;
    name: string;
    tracked: boolean;
    lines: RecipeLine[];
};

type Ingredient = { id: string; name: string; unit_label: string };

type Props = { variants: Variant[]; ingredients: Ingredient[] };

function RecipeDialog({
    variant,
    ingredients,
    onClose,
}: {
    variant: Variant;
    ingredients: Ingredient[];
    onClose: () => void;
}) {
    const [rows, setRows] = useState(() =>
        variant.lines
            .filter((line) => !line.archived)
            .map((line) => ({
                key: uuid(),
                inventory_item_id: line.inventory_item_id,
                quantity: line.quantity,
            })),
    );
    const form = useForm({
        lines: [] as { inventory_item_id: string; quantity: string }[],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform(() => ({
            lines: rows
                .filter((row) => row.inventory_item_id !== '')
                .map(({ inventory_item_id, quantity }) => ({
                    inventory_item_id,
                    quantity,
                })),
        }));
        form.put(update.url(variant.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    const unitOf = (id: string) =>
        ingredients.find((ingredient) => ingredient.id === id)?.unit_label ??
        '';

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Resep {variant.name}</DialogTitle>
                        <DialogDescription>
                            Bahan yang terpakai untuk 1 porsi. Setiap porsi
                            terjual mengurangi stok bahan ini.
                        </DialogDescription>
                    </DialogHeader>

                    {ingredients.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Belum ada bahan. Tambahkan bahan dulu di halaman
                            Stok.
                        </p>
                    ) : (
                        <div className="grid gap-2">
                            {rows.map((row, position) => (
                                <div
                                    key={row.key}
                                    className="grid grid-cols-[1fr_7rem_4rem_auto] items-center gap-2"
                                >
                                    <NativeSelect
                                        aria-label={`Bahan ${position + 1}`}
                                        value={row.inventory_item_id}
                                        onChange={(event) =>
                                            setRows((current) =>
                                                current.map((item) =>
                                                    item.key === row.key
                                                        ? {
                                                              ...item,
                                                              inventory_item_id:
                                                                  event.target
                                                                      .value,
                                                          }
                                                        : item,
                                                ),
                                            )
                                        }
                                    >
                                        <option value="">Pilih bahan</option>
                                        {ingredients.map((ingredient) => (
                                            <option
                                                key={ingredient.id}
                                                value={ingredient.id}
                                            >
                                                {ingredient.name}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    <QuantityInput
                                        aria-label={`Jumlah bahan ${position + 1}`}
                                        value={row.quantity}
                                        onValueChange={(quantity) =>
                                            setRows((current) =>
                                                current.map((item) =>
                                                    item.key === row.key
                                                        ? { ...item, quantity }
                                                        : item,
                                                ),
                                            )
                                        }
                                    />
                                    <span className="text-sm text-muted-foreground">
                                        {unitOf(row.inventory_item_id)}
                                    </span>
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="ghost"
                                        aria-label="Hapus bahan"
                                        onClick={() =>
                                            setRows((current) =>
                                                current.filter(
                                                    (item) =>
                                                        item.key !== row.key,
                                                ),
                                            )
                                        }
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                            ))}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="justify-self-start"
                                onClick={() =>
                                    setRows((current) => [
                                        ...current,
                                        {
                                            key: uuid(),
                                            inventory_item_id: '',
                                            quantity: '',
                                        },
                                    ])
                                }
                            >
                                <Plus />
                                Tambah bahan
                            </Button>
                        </div>
                    )}

                    {Object.keys(form.errors).length > 0 && (
                        <p className="text-sm text-destructive">
                            {firstError(form.errors)}
                        </p>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button disabled={form.processing}>
                            {form.processing && <Spinner />}
                            Simpan resep
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function Recipes({ variants, ingredients }: Props) {
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<Variant | null>(null);
    const needle = search.trim().toLowerCase();
    const visible = variants.filter((variant) =>
        variant.name.toLowerCase().includes(needle),
    );

    return (
        <>
            <Head title="Resep" />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title="Resep"
                    description="Atur bahan untuk setiap menu. Produk yang stoknya dihitung per pcs tidak memakai resep."
                />
                <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari menu"
                    aria-label="Cari menu"
                />
                {visible.length === 0 ? (
                    <EmptyState icon={BookOpen} title="Tidak ada menu" />
                ) : (
                    <Card className="gap-0 py-0">
                        <ul className="divide-y-2 divide-foreground/10">
                            {visible.map((variant) => (
                                <li
                                    key={variant.id}
                                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                                >
                                    <div className="min-w-0">
                                        <p className="font-semibold">
                                            {variant.name}
                                        </p>
                                        <p className="num text-sm text-muted-foreground">
                                            {variant.tracked
                                                ? 'Dihitung per pcs'
                                                : variant.lines.length === 0
                                                  ? 'Belum ada resep'
                                                  : variant.lines
                                                        .map(
                                                            (line) =>
                                                                `${line.name} ${formatQuantity(line.quantity)} ${line.unit_label}${line.archived ? ' (diarsipkan)' : ''}`,
                                                        )
                                                        .join(' · ')}
                                        </p>
                                    </div>
                                    {variant.tracked ? (
                                        <Badge variant="outline">Per pcs</Badge>
                                    ) : (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setEditing(variant)}
                                        >
                                            {variant.lines.length === 0
                                                ? 'Buat resep'
                                                : 'Ubah resep'}
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}
            </div>
            {editing && (
                <RecipeDialog
                    variant={editing}
                    ingredients={ingredients}
                    onClose={() => setEditing(null)}
                />
            )}
        </>
    );
}

Recipes.layout = {
    breadcrumbs: [
        { title: 'Stok', href: index() },
        { title: 'Resep', href: recipes() },
    ],
};
