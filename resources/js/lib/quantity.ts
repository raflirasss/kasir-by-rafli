/**
 * Stock quantities travel as decimal strings with a dot ("250.500"). People
 * read and type them the Indonesian way ("250,5").
 */

const formatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });

export function formatQuantity(value: string | number): string {
    return formatter.format(Number(value));
}

/** "1.250,5" or "1250.5" → "1250.5"; empty or invalid → "". */
export function parseQuantityInput(input: string): string {
    const trimmed = input.trim().replace(/\s/g, '');

    if (trimmed === '') {
        return '';
    }

    // A comma is always the decimal mark; dots before it are thousands.
    const normalized = trimmed.includes(',')
        ? trimmed.replace(/\./g, '').replace(',', '.')
        : /^\d{1,3}(\.\d{3})+$/.test(trimmed)
          ? trimmed.replace(/\./g, '')
          : trimmed;

    return /^\d{1,10}(\.\d{1,3})?$/.test(normalized) ? normalized : '';
}

export function isPositiveQuantity(value: string): boolean {
    return value !== '' && Number(value) > 0;
}
