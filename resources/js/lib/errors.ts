/** The first message of an Inertia error bag, for actions without a form. */
export function firstError(errors: Record<string, string>): string | undefined {
    return Object.values(errors)[0];
}
