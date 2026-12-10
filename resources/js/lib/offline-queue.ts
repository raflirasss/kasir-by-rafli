/**
 * Sales made while the till is offline, kept in IndexedDB on this device
 * until the server has them. Nothing here is trusted by the server: every
 * queued sale is priced and checked again when it is synced, and its
 * `client_uuid` makes replays harmless.
 *
 * Entries belong to one user; another user signing in on the same device
 * does not see or send them.
 */

export type QueuedItem = {
    variant_id: string;
    quantity: number;
    note: string | null;
    modifier_option_ids: string[];
};

export type QueuedSale = {
    client_uuid: string;
    user_id: string;
    shift_id: string;
    sold_at: string;
    device_id: string;
    expected_total: number;
    tendered: number;
    card_amount: number;
    card_reference: string | null;
    discount_id: string | null;
    items: QueuedItem[];
    service_type?: 'takeaway' | 'dine_in';
    table_id?: string | null;
    customer_name?: string | null;
    /** Set when the server refused the sale outright. */
    rejected?: string;
};

const DB_NAME = 'kasir-offline';
const STORE = 'sales';

function open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onupgradeneeded = () => {
            const store = request.result.createObjectStore(STORE, {
                keyPath: 'client_uuid',
            });
            store.createIndex('user_id', 'user_id');
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function run<T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
    const db = await open();

    return new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = action(transaction.objectStore(STORE));
        transaction.oncomplete = () => {
            db.close();
            resolve(request.result);
        };
        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };
    });
}

export function enqueue(sale: QueuedSale): Promise<IDBValidKey> {
    return run('readwrite', (store) => store.put(sale));
}

export function remove(clientUuid: string): Promise<undefined> {
    return run('readwrite', (store) => store.delete(clientUuid));
}

export async function list(userId: string): Promise<QueuedSale[]> {
    const all = await run<QueuedSale[]>('readonly', (store) =>
        store.index('user_id').getAll(userId),
    );

    return all.sort((a, b) => a.sold_at.localeCompare(b.sold_at));
}

/** Stable id for this browser, sent with offline sales for traceability. */
export function deviceId(): string {
    const key = 'kasir.device';
    let id = localStorage.getItem(key);

    if (!id) {
        id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
        localStorage.setItem(key, id);
    }

    return id;
}
