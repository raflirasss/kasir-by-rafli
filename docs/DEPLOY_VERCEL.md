# Deploy ke Vercel (kasir.rafliras.site)

Situs portofolio gratis: Vercel (paket Hobby, non-komersial) menjalankan
Laravel, Supabase (gratis) jadi database-nya.

## Status sekarang

| Bagian                                             | Status                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Project Vercel `kasir-by-rafli`                    | ✅ sudah dibuat, tersambung ke GitHub (setiap push ke `main` = deploy otomatis) |
| Domain `kasir.rafliras.site`                       | ✅ CNAME `kasir` sudah ditambahkan di Hostinger, SSL otomatis                   |
| Pengaturan biasa (26 variabel)                     | ✅ sudah diisi                                                                  |
| Project Supabase `kasir-by-rafli` (Singapura)      | ✅ sudah dibuat, role `kasir_app` sudah ada                                     |
| **Password `kasir_app`, `APP_KEY`, `DB_PASSWORD`** | ⏳ **diisi sendiri oleh pemilik** (langkah di bawah)                            |
| Tabel database (migrasi)                           | ⏳ setelah password diisi                                                       |

## Langkah yang kamu kerjakan (sekali saja)

### 1. Buat password untuk database

1. Buka [supabase.com/dashboard](https://supabase.com/dashboard) → project
   **kasir-by-rafli**.
2. Menu kiri: **SQL Editor** → **New query**.
3. Tempel perintah ini (ganti `PASSWORD-KAMU` dengan password buatanmu,
   minimal 16 karakter, huruf + angka, tanpa tanda kutip `'`):

    ```sql
    alter role kasir_app password 'PASSWORD-KAMU';
    ```

4. Klik **Run**. Simpan password itu, dipakai di langkah 3 dan 4.

### 2. Buat kunci aplikasi (APP_KEY)

Di terminal proyek (PowerShell), jalankan:

```powershell
php artisan key:generate --show
```

Hasilnya berawalan `base64:...`. Salin semuanya. Kunci ini **baru**, bukan
yang ada di `.env` laptop.

### 3. Isi rahasia di Vercel

1. Buka [vercel.com](https://vercel.com) → project **kasir-by-rafli**.
2. Tab **Settings** → menu kiri **Environment Variables**.
3. Tambahkan dua variabel. Untuk masing-masing:
    - **Key**: namanya, **Value**: isinya
    - Centang **Sensitive**
    - Environments: **Production** dan **Preview**
    - Klik **Save**

    | Key           | Value                   |
    | ------------- | ----------------------- |
    | `APP_KEY`     | hasil langkah 2         |
    | `DB_PASSWORD` | password dari langkah 1 |

### 4. Isi password di laptop (untuk membuat tabel)

Buka file `.env.supabase` di folder proyek (tidak ikut ke GitHub), lalu isi:

```dotenv
DB_PASSWORD=password-dari-langkah-1
DEMO_PASSWORD=password-untuk-akun-demo   # opsional
```

### 5. Kabari Claude

Setelah itu Claude yang menjalankan: membuat tabel, mengisi data demo,
memeriksa keamanan database, deploy ulang, dan mengecek situsnya.
Perintahnya (kalau mau jalan sendiri):

```powershell
php artisan migrate --env=supabase --force
php artisan db:seed --class=DemoSeeder --env=supabase --force
php artisan tenancy:doctor --env=supabase
```

### 6. Login Google (opsional, bisa nanti)

Lihat [GOOGLE_LOGIN.md](GOOGLE_LOGIN.md). Redirect URI yang didaftarkan di
Google Cloud: `https://kasir.rafliras.site/auth/google/callback`. Lalu isi
`GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di Vercel seperti langkah 3.

## Batasan karena hosting gratis

- **Tidak ada realtime (WebSocket)**: dapur, antrean, dan POS memperbarui
  data otomatis setiap beberapa detik (polling). Tetap berfungsi.
- **Email tidak terkirim** (hanya dicatat di log). Karena itu verifikasi
  email dimatikan (`EMAIL_VERIFICATION=false`): akun baru langsung bisa
  dipakai, tapi orang bisa daftar pakai email siapa saja. Link "Lupa kata
  sandi?" disembunyikan (`MAIL_ENABLED=false`). Kalau nanti pasang layanan
  email (misalnya Resend), ubah keduanya jadi `true`.
- **Supabase gratis dijeda** kalau tidak ada aktivitas seminggu. Buka
  dashboard Supabase lalu klik **Restore** untuk menyalakan lagi.
- Cocok untuk portofolio, bukan untuk trafik besar.

## Detail teknis

| Bagian                 | Isi                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PHP                    | `api/index.php` dengan runtime komunitas `vercel-php@0.9.0` (PHP 8.5, `pdo_pgsql`). Composer memasang `vendor/` di Vercel                                                     |
| File statis            | `npm run build` → `public/` (aset Vite, service worker, ikon) lewat CDN Vercel                                                                                                |
| Routing                | `vercel.json`: file yang ada dilayani langsung, sisanya ke `api/index.php`                                                                                                    |
| Region                 | `sin1` (Singapura), dekat Supabase `ap-southeast-1`                                                                                                                           |
| File yang bisa ditulis | hanya `/tmp`; session dan cache di database; log ke stderr (lihat di Vercel → **Logs**)                                                                                       |
| Proxy                  | kalau variabel `VERCEL` ada, proxy Vercel dipercaya: URL jadi https dan pembatasan per IP melihat IP pengunjung                                                               |
| Helper route           | hasil Wayfinder (`resources/js/actions`, `routes`, `wayfinder`) ikut di-commit karena build Vercel tidak punya PHP. Build lokal membuatnya ulang; commit kalau ada route baru |
| Antrean / jadwal       | antrean langsung dijalankan (`QUEUE_CONNECTION=sync`); tidak ada tugas terjadwal                                                                                              |

Pengaturan biasa yang sudah diisi di Vercel:

```dotenv
APP_NAME="Kasir by Rafli"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://kasir.rafliras.site
APP_LOCALE=id
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=id_ID
BCRYPT_ROUNDS=12
LOG_CHANNEL=stderr
LOG_LEVEL=warning
DB_CONNECTION=pgsql
DB_HOST=aws-0-ap-southeast-1.pooler.supabase.com
DB_PORT=5432
DB_DATABASE=postgres
DB_USERNAME=kasir_app.rljgbccohmdmgjzqlgek
DB_SSLMODE=require
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=sync
BROADCAST_CONNECTION=null
FILESYSTEM_DISK=local
MAIL_MAILER=log
COMPOSER_NO_DEV=1
EMAIL_VERIFICATION=false
MAIL_ENABLED=false
```
