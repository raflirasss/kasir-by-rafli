import { router, usePage } from '@inertiajs/react';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { select } from '@/routes/branches';

/** Picks the branch the member is working in. */
export function BranchSwitcher() {
    const { branches, currentBranch } = usePage().props.tenancy;

    if (!currentBranch) {
        return null;
    }

    if (branches.length < 2) {
        return (
            <span className="inline-flex h-8 items-center gap-1.5 rounded-md border-2 border-foreground bg-card px-2.5 text-xs font-semibold">
                <MapPin className="size-3.5" />
                {currentBranch.name}
            </span>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="shadow-brutal-sm"
                    data-test="branch-switcher"
                >
                    <MapPin className="size-3.5" />
                    <span className="max-w-32 truncate">
                        {currentBranch.name}
                    </span>
                    <ChevronDown className="size-3.5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                    Cabang aktif
                </DropdownMenuLabel>
                {branches.map((branch) => (
                    <DropdownMenuItem
                        key={branch.id}
                        className="cursor-pointer"
                        onSelect={() => {
                            if (branch.id !== currentBranch.id) {
                                router.post(
                                    select.url(),
                                    { branch_id: branch.id },
                                    { preserveScroll: true },
                                );
                            }
                        }}
                    >
                        <span className="truncate">{branch.name}</span>
                        <span className="text-xs text-muted-foreground">
                            {branch.code}
                        </span>
                        {branch.id === currentBranch.id && (
                            <Check className="ml-auto size-4" />
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
