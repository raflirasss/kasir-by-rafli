/**
 * Small JSON calls for screens that must not reload (the till). Laravel
 * checks the XSRF cookie it set; the session cookie goes along by default.
 */
export function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export type JsonResult<T> =
    | { ok: true; data: T }
    | { ok: false; status: number; errors: Record<string, string> };

export async function requestJson<T>(
    url: string,
    init: {
        method?: 'GET' | 'POST';
        body?: unknown;
        signal?: AbortSignal;
    } = {},
): Promise<JsonResult<T>> {
    const response = await fetch(url, {
        method: init.method ?? 'GET',
        credentials: 'same-origin',
        signal: init.signal,
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            ...(init.body === undefined
                ? {}
                : {
                      'Content-Type': 'application/json',
                      'X-XSRF-TOKEN': xsrfToken(),
                  }),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

    if (response.ok) {
        return { ok: true, data: (await response.json()) as T };
    }

    let errors: Record<string, string> = {};

    if (response.status === 422) {
        const body = (await response.json()) as {
            errors?: Record<string, string[]>;
        };
        errors = Object.fromEntries(
            Object.entries(body.errors ?? {}).map(([key, value]) => [
                key,
                value[0] ?? '',
            ]),
        );
    } else if (response.status === 429) {
        errors = { form: 'Terlalu banyak permintaan. Tunggu sebentar.' };
    } else {
        errors = { form: 'Gagal menghubungi server. Coba lagi.' };
    }

    return { ok: false, status: response.status, errors };
}
