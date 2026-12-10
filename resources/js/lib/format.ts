/**
 * Dates are stored in UTC and shown in the business time zone.
 */
export function formatDateTime(iso: string, timeZone = 'Asia/Jakarta'): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone,
    }).format(new Date(iso));
}

export function formatDate(iso: string, timeZone = 'Asia/Jakarta'): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone,
    }).format(new Date(iso));
}
