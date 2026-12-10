import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * The cash sale path, as a cashier and then the owner, on the seeded demo
 * business (DemoSeeder): open a shift, sell, get the change right, find the
 * sale in history and on the receipt, void it as the owner, and see the shift
 * reconcile.
 */

const password = process.env.DEMO_PASSWORD ?? 'password';

async function signIn(page: Page, email: string): Promise<void> {
    await page.goto('/login');
    await page.getByPlaceholder('nama@email.com').fill(email);
    await page.getByPlaceholder('Kata sandi').fill(password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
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
