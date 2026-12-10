import { usePage } from '@inertiajs/react';

/**
 * UI-side permission hints. The server re-checks every action; this only
 * decides what to show.
 */
export function usePermissions() {
    const { permissions } = usePage().props.auth;

    return {
        permissions,
        can: (permission: string): boolean => permissions.includes(permission),
    };
}
