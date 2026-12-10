import { expect, test } from '@playwright/test';
import type { Cookie, Page } from '@playwright/test';

/**
 * The cash sale path, as a cashier and then the owner, on the seeded demo
 * business (DemoSeeder): open a shift, sell, get the change right, find the
 * sale in history and on the receipt, void it as the owner, and see the shift
 * reconcile.
 */

const password = process.env.DEMO_PASSWORD ?? 'password';

// Sign-ins are throttled (5 a minute per account), so each account goes
// through the login form once and later tests reuse that session.
const sessions = new Map<string, Cookie[]>();

async function signIn(page: Page, email: string): Promise<void> {
    const saved = sessions.get(email);

    if (saved) {
        await page.context().addCookies(saved);
        await page.goto('/dashboard');
        await expect(page).toHaveURL(/\/dashboard$/);

        return;
    }

    await page.goto('/login');
    await page.getByPlaceholder('nama@email.com').fill(email);
    await page.getByPlaceholder('Kata sandi').fill(password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    sessions.set(email, await page.context().cookies());
}

/** The status badge of the purchase order or transfer on screen. */
function status(page: Page) {
    return page.locator('main [data-slot="badge"]').first();
}

async function signOut(page: Page): Promise<void> {
    await page.context().clearCookies();
}

test('cash sale from open shift to void and reconciliation', async ({
    page,
}) => {
    // Cashier: open a shift with Rp 200.000 in the drawer.
    await signIn(page, 'kasir@kasir.test');
    await page.goto('/pos');
    await page.getByLabel('Modal awal di laci').fill('200000');
    await page.getByRole('button', { name: 'Mulai shift' }).click();
    await expect(
        page.getByRole('heading', { name: 'Kasir · Cabang Dago' }),
    ).toBeVisible();

    // Two lines: a variant (Kopi Susu Senja, Besar 28.000) and an item added
    // by SKU through the search box (Croissant Butter 21.000). PB1 10%.
    await page.getByRole('button', { name: /Kopi Susu Senja/ }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: /Besar/ })
        .click();
    await page.getByLabel('Cari produk').fill('KS-08');
    await page.getByLabel('Cari produk').press('Enter');

    const cart = page.locator('aside');
    await expect(cart.getByText('Croissant Butter')).toBeVisible();
    await expect(cart.getByText('Rp 53.900')).toBeVisible();

    // Pay Rp 100.000 cash: change is Rp 46.100.
    await page.keyboard.press('F2');
    const pay = page.getByRole('dialog');
    await pay.getByLabel('Uang diterima').fill('100000');
    await expect(pay.getByText('Rp 46.100')).toBeVisible();
    await pay.getByRole('button', { name: 'Terima pembayaran' }).click();

    const done = page.getByRole('dialog');
    await expect(done.getByText('Transaksi berhasil')).toBeVisible();
    await expect(done.getByText('Rp 46.100')).toBeVisible();
    const number =
        (await done.getByText(/^DAGO-\d{6}-0001/).textContent())?.trim() ?? '';
    expect(number).toMatch(/^DAGO-\d{6}-0001$/);
    await done.getByRole('button', { name: 'Transaksi baru' }).click();
    await expect(
        cart.getByText('Ketuk produk untuk menambahkannya.'),
    ).toBeVisible();

    // The sale is in the history and on its receipt.
    await page.goto('/orders');
    await page.getByRole('link', { name: number }).click();
    await expect(page.getByRole('heading', { name: number })).toBeVisible();
    const orderUrl = page.url();

    await page.goto(`${orderUrl}/receipt?width=80`);
    const receipt = page.locator('main');
    await expect(receipt.getByText(number)).toBeVisible();
    await expect(receipt.getByText('53.900')).toBeVisible();
    await expect(receipt.getByText('46.100')).toBeVisible();

    // A cashier may not void.
    await page.goto(orderUrl);
    await expect(page.getByRole('button', { name: 'Batalkan' })).toHaveCount(0);

    // Owner: void the sale with a reason.
    await signOut(page);
    await signIn(page, 'demo@kasir.test');
    await page.goto(orderUrl);
    await page.getByRole('button', { name: 'Batalkan' }).click();
    await page.getByLabel('Alasan').fill('Pelanggan batal pesan');
    await page.getByRole('button', { name: 'Batalkan transaksi' }).click();
    await expect(page.getByText('Alasan: Pelanggan batal pesan')).toBeVisible();
    await expect(page.getByText('Dibatalkan', { exact: true })).toBeVisible();

    // The shift's expected cash is back to the opening float.
    await page.goto('/shifts');
    await page
        .getByRole('link', { name: /\d{2}\/\d{2}\/\d{4}/ })
        .first()
        .click();
    // 200.000 + 53.900 (sale) − 53.900 (void).
    await expect(
        page.getByText('Seharusnya di laci').locator('..'),
    ).toContainText('Rp 200.000');
    await expect(
        page.getByText('Pembatalan (1)', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Pelanggan batal pesan')).toBeVisible();
});

test('modifiers, hold and resume, and a discount at the till', async ({
    page,
}) => {
    // The owner sells at the main branch (Pusat).
    await signIn(page, 'demo@kasir.test');
    await page.goto('/pos');
    await page.getByLabel('Modal awal di laci').fill('100000');
    await page.getByRole('button', { name: 'Mulai shift' }).click();

    // Es Kopi Aren 24.000 needs a sugar level; extra shot +5.000.
    await page.getByRole('button', { name: /Es Kopi Aren/ }).click();
    const picker = page.getByRole('dialog');
    await expect(
        picker.getByRole('button', { name: 'Tambah · Rp 24.000' }),
    ).toBeDisabled();
    await picker.getByRole('button', { name: 'Sedikit' }).click();
    await picker.getByRole('button', { name: /Extra shot/ }).click();
    await picker.getByRole('button', { name: 'Tambah · Rp 29.000' }).click();

    const cart = page.locator('aside');
    await expect(cart.getByText('Sedikit, Extra shot')).toBeVisible();

    // Put it aside for table 3, then take it back.
    await cart.getByRole('button', { name: 'Tahan' }).click();
    const hold = page.getByRole('dialog');
    await hold.getByLabel('Nama (opsional)').fill('Meja 3');
    await hold.getByRole('button', { name: 'Tahan' }).click();
    await expect(
        cart.getByText('Ketuk produk untuk menambahkannya.'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Ditahan (1)' }).click();
    const held = page.getByRole('dialog');
    await expect(held.getByText('Meja 3')).toBeVisible();
    await held.getByRole('button', { name: 'Lanjutkan' }).click();
    await expect(cart.getByText('Sedikit, Extra shot')).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Ditahan (0)' }),
    ).toBeVisible();

    // Member 10%: 29.000 − 2.900 = 26.100, PB1 10% = 2.610, total 28.710.
    await cart.getByLabel('Diskon').selectOption({ label: 'Member 10%' });
    await expect(cart.getByText('−Rp 2.900')).toBeVisible();
    await expect(cart.getByText('Rp 28.710')).toBeVisible();

    await page.keyboard.press('F2');
    const pay = page.getByRole('dialog');
    await pay.getByLabel('Uang diterima').fill('30000');
    await pay.getByRole('button', { name: 'Terima pembayaran' }).click();

    const done = page.getByRole('dialog');
    await expect(done.getByText('Transaksi berhasil')).toBeVisible();
    await expect(done.getByText('Rp 1.290')).toBeVisible();
    const number =
        (await done.getByText(/^PUSAT-\d{6}-0001/).textContent())?.trim() ?? '';
    await done.getByRole('button', { name: 'Transaksi baru' }).click();

    // The order keeps the discount and the modifiers.
    await page.goto('/orders');
    await page.getByRole('link', { name: number }).click();
    await expect(page.getByText('Sedikit, Extra shot')).toBeVisible();
    await expect(page.getByText('Diskon Member')).toBeVisible();
    await expect(page.getByText('Rp 28.710').first()).toBeVisible();
});

test('split payment: part on the EDC card, the rest in cash', async ({
    page,
}) => {
    // The owner's shift at Pusat is still open from the previous test.
    await signIn(page, 'demo@kasir.test');
    await page.goto('/pos');

    // Croissant Butter 21.000 + PB1 2.100 = 23.100.
    await page.getByLabel('Cari produk').fill('KS-08');
    await page.getByLabel('Cari produk').press('Enter');
    await page.keyboard.press('F2');

    const pay = page.getByRole('dialog');
    await pay.getByRole('radio', { name: 'Campur' }).click();
    await pay.getByLabel('Dibayar dengan kartu').fill('20000');
    await pay.getByLabel('Kode approval EDC').fill('AB12');
    await pay.getByLabel('Uang diterima').fill('5000');
    await expect(pay.getByText('Rp 1.900')).toBeVisible();
    await pay.getByRole('button', { name: 'Terima pembayaran' }).click();

    const done = page.getByRole('dialog');
    await expect(done.getByText('Transaksi berhasil')).toBeVisible();
    await expect(done.getByText(/Kartu Rp 20\.000/)).toBeVisible();
    await done.getByRole('button', { name: 'Transaksi baru' }).click();

    // The card total shows on the shift for the EDC settlement check.
    await page.getByRole('link', { name: 'Kas & tutup shift' }).click();
    await expect(page.getByText('Kartu (EDC)').locator('..')).toContainText(
        'Rp 20.000',
    );
});

test('offline sale: kept on the device, survives a reload, synced when back online', async ({
    page,
    context,
}) => {
    // The owner's shift at Pusat is still open from the previous tests.
    await signIn(page, 'demo@kasir.test');
    await page.goto('/pos');
    const status = page.locator('[data-test="offline-status"]');
    await expect(status.getByText('Online')).toBeVisible();

    // Wait until the service worker holds the cashier page for offline reloads.
    await expect
        .poll(() =>
            page.evaluate(async () =>
                Boolean(
                    await (await caches.open('kasir-pages-v1')).match('/pos'),
                ),
            ),
        )
        .toBe(true);

    await context.setOffline(true);
    await expect(status.getByText(/Offline/)).toBeVisible();

    // Croissant Butter 21.000 + PB1 2.100 = 23.100, paid with 25.000.
    await page.getByLabel('Cari produk').fill('KS-08');
    await page.getByLabel('Cari produk').press('Enter');
    await page.keyboard.press('F2');
    const pay = page.getByRole('dialog');
    await pay.getByLabel('Uang diterima').fill('25000');
    await pay.getByRole('button', { name: 'Terima pembayaran' }).click();

    const done = page.getByRole('dialog');
    await expect(done.getByText('Tersimpan offline')).toBeVisible();
    await expect(done.getByText('Rp 1.900')).toBeVisible();
    await expect(done.getByRole('button', { name: 'Cetak struk' })).toHaveCount(
        0,
    );
    await done.getByRole('button', { name: 'Transaksi baru' }).click();
    await expect(status.getByText('1 menunggu sinkron')).toBeVisible();

    // A reload without network still opens the cashier screen and the queue.
    await page.reload();
    await expect(
        page.getByRole('heading', { name: 'Kasir · Pusat' }),
    ).toBeVisible();
    await expect(status.getByText('1 menunggu sinkron')).toBeVisible();

    // Back online: the sale is sent and recorded once.
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(
        page.getByText('1 transaksi offline tersinkron.'),
    ).toBeVisible();
    await expect(status.getByText(/menunggu sinkron/)).toHaveCount(0);

    await page.goto('/orders');
    const row = page.getByRole('row').filter({ hasText: 'Offline' });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Rp 23.100');
});

test('stock: sales deduct it, wastage and a stock count are recorded', async ({
    page,
}) => {
    await signIn(page, 'demo@kasir.test');
    await page.goto('/inventory');
    await expect(
        page.getByRole('heading', { name: 'Stok · Pusat' }),
    ).toBeVisible();

    // Croissants sold at Pusat by the earlier tests left the shelf.
    await page.goto('/inventory/movements');
    await expect(
        page
            .getByRole('row')
            .filter({ hasText: 'Croissant Butter' })
            .filter({ hasText: 'Penjualan' })
            .first(),
    ).toBeVisible();

    await page.goto('/inventory');
    const croissants = page
        .getByRole('row')
        .filter({ hasText: 'Croissant Butter' });
    const before = Number(
        ((await croissants.locator('td').nth(1).textContent()) ?? '').replace(
            /[^\d-]/g,
            '',
        ),
    );

    // One croissant dropped on the floor.
    await croissants.getByRole('button', { name: 'Sesuaikan' }).click();
    const adjust = page.getByRole('dialog');
    await adjust.getByRole('radio', { name: 'Rusak/terbuang' }).click();
    await adjust.getByLabel('Jumlah (pcs)').fill('1');
    await adjust.getByLabel('Alasan').fill('Jatuh');
    await adjust.getByRole('button', { name: 'Simpan' }).click();
    await expect(croissants.locator('td').nth(1)).toHaveText(
        `${before - 1} pcs`,
    );

    // Count the coffee beans: 2.500,5 g on the shelf.
    await page.getByRole('link', { name: 'Stok opname' }).click();
    await expect(page).toHaveURL(/\/inventory\/opname$/);
    await page.getByLabel('Biji kopi', { exact: true }).fill('2.500,5');
    await page.getByRole('button', { name: 'Simpan stok opname' }).click();
    await expect(page.getByText(/Stok opname disimpan/)).toBeVisible();
    await expect(
        page
            .getByRole('row')
            .filter({ hasText: 'Biji kopi' })
            .locator('td')
            .nth(1),
    ).toHaveText('2.500,5 gram');
});

test('purchasing and transfers: goods received in part, stock sent to another branch', async ({
    page,
}) => {
    await signIn(page, 'demo@kasir.test');

    // Order 5 litres of milk, 2 arrive today.
    await page.goto('/inventory/purchases/create');
    await page
        .getByLabel('Supplier')
        .selectOption({ label: 'Susu Segar Lembang' });
    await page
        .getByLabel('Barang', { exact: true })
        .selectOption({ label: 'Susu segar' });
    await page.getByLabel('Jumlah (ml)').fill('5.000');
    await page.getByLabel('Harga total').fill('110000');
    await expect(page.getByText('≈ Rp 22 per ml')).toBeVisible();
    await page.getByRole('button', { name: 'Simpan PO' }).click();
    await expect(page.getByText(/PO-\d{4}-\d{4} dibuat\./)).toBeVisible();
    await expect(status(page)).toHaveText('Dipesan');

    await page.getByLabel('Susu segar').fill('2.000');
    await page.getByRole('button', { name: 'Terima barang' }).click();
    await expect(page.getByText('Penerimaan barang dicatat')).toBeVisible();
    await expect(status(page)).toHaveText('Diterima sebagian');

    // The rest is not coming.
    await page.getByRole('button', { name: 'Tutup PO' }).click();
    await page
        .getByRole('dialog')
        .getByLabel('Alasan')
        .fill('Supplier kehabisan');
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Tutup PO' })
        .click();
    await expect(status(page)).toHaveText('Ditutup');

    await page.goto('/inventory/movements');
    await expect(
        page
            .getByRole('row')
            .filter({ hasText: 'Susu segar' })
            .filter({ hasText: 'Pembelian' })
            .first(),
    ).toBeVisible();

    // Two croissants from Pusat to Dago.
    await page.goto('/inventory/transfers/create');
    await page
        .getByLabel('Cabang tujuan')
        .selectOption({ label: 'Cabang Dago' });
    await page.getByLabel('Croissant Butter').fill('2');
    await page.getByRole('button', { name: 'Kirim', exact: true }).click();
    await expect(
        page.getByText(/TRF-\d{4}-\d{4} dikirim ke Cabang Dago/),
    ).toBeVisible();
    await expect(status(page)).toHaveText('Dalam perjalanan');
    await expect(
        page.getByRole('button', { name: 'Terima barang' }),
    ).toHaveCount(0);

    // Dago receives it.
    await page.locator('[data-test="branch-switcher"]').click();
    await page.getByRole('menuitem', { name: /Cabang Dago/ }).click();
    await expect(page.locator('[data-test="branch-switcher"]')).toContainText(
        'Cabang Dago',
    );
    await page.getByRole('button', { name: 'Terima barang' }).click();
    await expect(page.getByText(/diterima; stok bertambah/)).toBeVisible();
    await expect(status(page)).toHaveText('Diterima');
});

test('dine in with a table and queue number, followed on the kitchen display', async ({
    page,
}) => {
    await signIn(page, 'demo@kasir.test');
    await page.goto('/pos');

    // The previous test left the owner working in Dago.
    const switcher = page.locator('[data-test="branch-switcher"]');
    if (!((await switcher.textContent()) ?? '').includes('Pusat')) {
        await switcher.click();
        await page.getByRole('menuitem', { name: /Pusat/ }).click();
        await expect(switcher).toContainText('Pusat');
    }

    const opening = page.getByLabel('Modal awal di laci');
    if (await opening.isVisible()) {
        await opening.fill('0');
        await page.getByRole('button', { name: 'Mulai shift' }).click();
    }
    await expect(
        page.getByRole('heading', { name: 'Kasir · Pusat' }),
    ).toBeVisible();

    await page.getByRole('radio', { name: 'Makan di tempat' }).click();
    await page.getByLabel('Meja').selectOption({ label: 'A1 · Dalam' });
    await page.getByLabel('Nama pelanggan').fill('Rina');
    await page.getByRole('button', { name: /Teh Tarik/ }).click();

    await page.keyboard.press('F2');
    await page.getByRole('dialog').getByLabel('Uang diterima').fill('50000');
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Terima pembayaran' })
        .click();

    const done = page.getByRole('dialog');
    await expect(done.getByText('Nomor antrian')).toBeVisible();
    await expect(done.getByText('Meja A1')).toBeVisible();
    const queue = (
        (await done.locator('[data-test="queue-number"]').textContent()) ?? ''
    ).trim();
    await done.getByRole('button', { name: 'Transaksi baru' }).click();

    // The kitchen moves it along: new → preparing → ready → collected.
    await page.goto('/kitchen');
    const ticket = page.getByRole('article', { name: `Pesanan ${queue}` });
    await expect(
        page
            .getByRole('region', { name: 'Baru' })
            .getByRole('article', { name: `Pesanan ${queue}` }),
    ).toBeVisible();
    await expect(ticket).toContainText('Meja A1 · Rina');
    await expect(ticket).toContainText('Teh Tarik');

    await ticket.getByRole('button', { name: 'Mulai buat' }).click();
    await expect(
        page
            .getByRole('region', { name: 'Diproses' })
            .getByRole('article', { name: `Pesanan ${queue}` }),
    ).toBeVisible();
    await ticket.getByRole('button', { name: 'Siap' }).click();
    await expect(
        page
            .getByRole('region', { name: 'Siap diambil' })
            .getByRole('article', { name: `Pesanan ${queue}` }),
    ).toBeVisible();
    await ticket.getByRole('button', { name: 'Sudah diambil' }).click();
    await expect(ticket).toHaveCount(0);
});

test('a guest orders from the table QR code; the cashier accepts it and takes the money', async ({
    page,
    browser,
}) => {
    await signIn(page, 'demo@kasir.test');

    // The owner is in Pusat since the previous test; its tables have codes.
    await page.goto('/restaurant/qr');
    const link = page
        .getByRole('region', { name: 'QR meja A2' })
        .locator('[data-test="table-qr-link"]');
    const url = (await link.getAttribute('href')) ?? '';
    expect(url).toMatch(/\/t\/[A-Za-z0-9]{40}$/);

    // The guest: another phone, no account.
    const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
    });
    const guest = await phone.newPage();
    await guest.goto(url);
    await expect(guest.getByRole('heading', { name: 'Meja A2' })).toBeVisible();
    await guest.getByRole('button', { name: /Teh Tarik/ }).click();
    await guest
        .getByRole('dialog')
        .getByRole('button', { name: /^Tambah · Rp/ })
        .click();
    await guest.getByRole('button', { name: /Lihat pesanan/ }).click();
    await guest.getByLabel('Nama Anda').fill('Sari');
    await guest.getByRole('button', { name: 'Kirim pesanan' }).click();
    await expect(guest.locator('[data-test="guest-status"]')).toHaveText(
        'Menunggu konfirmasi',
    );

    // The cashier accepts it, then takes the money.
    await page.goto('/open-orders');
    const waiting = page
        .getByRole('region', { name: 'Pesanan QR baru' })
        .getByRole('article')
        .filter({ hasText: 'Meja A2 · Sari' });
    await expect(waiting).toContainText('Teh Tarik');
    await waiting.getByRole('button', { name: 'Terima' }).click();

    const bill = page
        .getByRole('region', { name: 'Belum dibayar' })
        .getByRole('article')
        .filter({ hasText: 'Meja A2 · Sari' });
    await expect(bill).toContainText('Antrian');
    await bill.getByRole('button', { name: 'Bayar' }).click();
    await page.getByRole('dialog').getByLabel('Uang diterima').fill('50000');
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Terima pembayaran' })
        .click();
    await expect(
        page.getByRole('dialog').getByText('Tagihan lunas'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Selesai' }).click();
    await expect(bill).toHaveCount(0);

    await guest.reload();
    await expect(guest.locator('[data-test="guest-status"]')).toHaveText(
        'Lunas',
    );
    await phone.close();
});

test('realtime: a sale appears on the kitchen display and the queue screen without a reload', async ({
    page,
    browser,
}) => {
    await signIn(page, 'demo@kasir.test');

    // The queue screen facing customers, opened with the branch's link.
    await page.goto('/restaurant');
    const queueUrl =
        (await page
            .locator('[data-test="queue-display-link"]')
            .getAttribute('href')) ?? '';
    const screen = await browser.newPage();
    await screen.goto(queueUrl);
    await expect(
        screen.getByRole('heading', { name: /Antrian · Pusat/ }),
    ).toBeVisible();

    await page.goto('/kitchen');
    await expect(page.getByText('Diperbarui langsung.')).toBeVisible({
        timeout: 10_000,
    });

    // The till, on another device with the same account.
    const till = await browser.newContext();
    const register = await till.newPage();
    await signIn(register, 'demo@kasir.test');
    await register.goto('/pos');
    const switcher = register.locator('[data-test="branch-switcher"]');
    if (!((await switcher.textContent()) ?? '').includes('Pusat')) {
        await switcher.click();
        await register.getByRole('menuitem', { name: /Pusat/ }).click();
        await expect(switcher).toContainText('Pusat');
    }
    const opening = register.getByLabel('Modal awal di laci');
    if (await opening.isVisible()) {
        await opening.fill('0');
        await register.getByRole('button', { name: 'Mulai shift' }).click();
    }
    await register.getByRole('button', { name: /Teh Tarik/ }).click();
    await register.keyboard.press('F2');
    await register
        .getByRole('dialog')
        .getByLabel('Uang diterima')
        .fill('20000');
    await register
        .getByRole('dialog')
        .getByRole('button', { name: 'Terima pembayaran' })
        .click();
    const queue = (
        (await register.locator('[data-test="queue-number"]').textContent()) ??
        ''
    ).trim();
    expect(queue).not.toBe('');

    // Faster than the 5-second fallback poll: pushed, not polled.
    await expect(
        page
            .getByRole('region', { name: 'Baru' })
            .getByRole('article', { name: `Pesanan ${queue}` }),
    ).toBeVisible({ timeout: 3_000 });
    await expect(
        screen
            .getByRole('region', { name: 'Sedang dibuat' })
            .getByText(queue, { exact: true }),
    ).toBeVisible({ timeout: 3_000 });

    // Ready in the kitchen: the customer sees it under "Silakan ambil".
    const ticket = page.getByRole('article', { name: `Pesanan ${queue}` });
    await ticket.getByRole('button', { name: 'Mulai buat' }).click();
    await ticket.getByRole('button', { name: 'Siap' }).click();
    await expect(
        screen
            .getByRole('region', { name: 'Silakan ambil' })
            .getByText(queue, { exact: true }),
    ).toBeVisible({ timeout: 3_000 });

    await till.close();
    await screen.close();
});

test("reports: today's sales reconcile with payments and download as CSV", async ({
    page,
}) => {
    await signIn(page, 'demo@kasir.test');
    await page.goto('/reports');
    await expect(
        page.getByRole('heading', { name: 'Laporan penjualan' }),
    ).toBeVisible();

    // Earlier tests sold today; the money received matches the sales.
    await expect(page.locator('[data-test="reconciliation"]')).toContainText(
        'Cocok',
    );
    const summary = page.getByRole('region', { name: 'Ringkasan' });
    await expect(summary).toContainText('Pendapatan bersih');
    await expect(summary).toContainText('Laba kotor');
    await expect(
        page.getByRole('cell', { name: /Teh Tarik/ }).first(),
    ).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'CSV harian' }).click();
    expect((await download).suggestedFilename()).toMatch(
        /^laporan-harian-\d{8}-\d{8}\.csv$/,
    );
});

test('loyalty: a customer registered at the till earns points, then pays with them', async ({
    page,
}) => {
    await signIn(page, 'demo@kasir.test');

    // The owner switches the points programme on (Rp 10.000 = 1 point, 1 point = Rp 100).
    await page.goto('/customers');
    await page.getByText('Program poin aktif', { exact: true }).click();
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByText('Program poin disimpan.')).toBeVisible();

    // Croissant Butter 21.000 + PB1 2.100 = 23.100: 2 points on 21.000.
    const phone = `0813${Date.now().toString().slice(-8)}`;
    await page.goto('/pos');
    await page.getByLabel('Cari produk').fill('KS-08');
    await page.getByLabel('Cari produk').press('Enter');
    await page.getByRole('button', { name: 'Pelanggan (poin)' }).click();
    const picker = page.getByRole('dialog');
    await picker.getByRole('button', { name: 'Daftar baru' }).click();
    await picker.getByLabel('Nama', { exact: true }).fill('Sari Uji');
    await picker.getByLabel('Nomor HP', { exact: true }).fill(phone);
    await picker.getByText('Pelanggan setuju datanya disimpan').click();
    await picker.getByRole('button', { name: 'Daftarkan' }).click();
    await expect(page.getByText('Sari Uji')).toBeVisible();

    await page.keyboard.press('F2');
    let pay = page.getByRole('dialog');
    await pay.getByRole('button', { name: 'Uang pas' }).click();
    await pay.getByRole('button', { name: 'Terima pembayaran' }).click();
    let receipt = page.locator('[data-test="loyalty-receipt"]');
    await expect(receipt).toContainText('dapat 2 poin');
    await expect(receipt).toContainText('saldo 2 poin');
    await page.getByRole('button', { name: 'Transaksi baru' }).click();

    // Next visit: found by phone number, pays Rp 200 with both points.
    await page.getByLabel('Cari produk').fill('KS-08');
    await page.getByLabel('Cari produk').press('Enter');
    await page.getByRole('button', { name: 'Pelanggan (poin)' }).click();
    await page.getByLabel('Cari pelanggan').fill(phone);
    await page.getByRole('button', { name: /Sari Uji/ }).click();
    await page.keyboard.press('F2');
    pay = page.getByRole('dialog');
    await pay.getByRole('button', { name: 'Semua' }).click();
    await expect(pay.getByText(/sisa Rp 22\.900/)).toBeVisible();
    await pay.getByRole('button', { name: 'Uang pas' }).click();
    await pay.getByRole('button', { name: 'Terima pembayaran' }).click();
    receipt = page.locator('[data-test="loyalty-receipt"]');
    await expect(receipt).toContainText('pakai 2 poin (Rp 200)');
    await expect(receipt).toContainText('saldo 2 poin');
    await page.getByRole('button', { name: 'Transaksi baru' }).click();

    // The ledger on the customer page shows all three movements.
    await page.goto('/customers');
    await page.getByRole('link', { name: 'Sari Uji' }).click();
    await expect(page.locator('[data-test="points-balance"]')).toHaveText('2');
    await expect(page.getByText('Poin dipakai')).toBeVisible();
    await expect(page.getByText('Poin didapat')).toHaveCount(2);
});
