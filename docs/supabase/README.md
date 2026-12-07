# Menjalankan CookWizard dengan Supabase Cloud

Panduan ini untuk kontributor yang ingin menjalankan Next.js di laptop dengan project Supabase Cloud sendiri. Siapkan Node.js 24, npm, akun Supabase, project di Google Cloud untuk OAuth, dan API key Gemini. Setup ini bisa dijalankan tanpa Docker.

## 1. Buat project Supabase dan jalankan migration

1. Buat project baru di [dashboard Supabase](https://supabase.com/dashboard). Pilih region yang dekat dengan pengguna. Singapore cocok untuk pengujian dari Indonesia atau Asia Tenggara. [Daftar region Supabase](https://supabase.com/docs/guides/platform/regions)
2. Saat membuat project, aktifkan **Enable Data API**, nonaktifkan **Grant API access to new tables automatically**, dan aktifkan **Enable RLS on new tables automatically**. Migration CookWizard sudah menentukan izin tabel dan kebijakan akses pengguna. [Pengaturan akses Data API](https://supabase.com/docs/guides/api/securing-your-api)
3. Buka **SQL Editor → New query**, salin seluruh isi [migration awal CookWizard](../../supabase/migrations/20261207000000_cookwizard_v2.sql), lalu klik **Run** sekali pada database baru. Di **Table Editor**, pastikan tabel `profiles` dan `recipes` tersedia.

## 2. Siapkan login Google

1. Di Supabase, buka **Authentication → Sign In / Providers → Google**. Salin **Callback URL (for OAuth)** yang berakhiran `/auth/v1/callback`.
2. Di [Google Auth Platform](https://console.cloud.google.com/auth/overview), pilih project Google Cloud dan isi pengaturan **Branding** jika diminta. Untuk **Audience**, pilih **External** agar bisa memakai akun Google di luar organisasi. Untuk pengujian, pakai **Testing** dan tambahkan akun penguji di **Test users** jika diminta. [Panduan Google Auth Platform](https://support.google.com/cloud/answer/15544987)
3. Buka **Clients → Create OAuth client ID**, pilih **Web application**, dan beri nama `CookWizard Local`. Untuk **Authorized JavaScript origins**, isi `http://localhost:3000`. Untuk **Authorized redirect URIs**, tempel callback Supabase dari langkah pertama. Klik **Create**. [Panduan Google sign-in di Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
4. Kembali ke pengaturan provider Google di Supabase. Isi **Client IDs** dengan **Client ID** dan **Client Secret (for OAuth)** dengan **Client Secret** dari client yang sama. Jika kamu mengunduh JSON Google, nilainya ada di `web.client_id` dan `web.client_secret`. Simpan JSON di luar repo.
5. Biarkan **Enable Sign in with Google** aktif. Biarkan **Skip nonce checks** dan **Allow users without an email** mati, lalu klik **Save**. Di halaman **Sign In / Providers**, matikan provider Email dan Phone. Di bagian **User Signups**, biarkan **Allow new users to sign up** aktif agar login Google pertama membuat akun CookWizard. Biarkan **Allow manual linking** dan **Allow anonymous sign-ins** mati. **Confirm email** bisa tetap aktif. Pengaturan itu berlaku untuk signup lewat provider Email. [Dokumentasi konfigurasi Supabase Auth](https://supabase.com/docs/guides/auth/general-configuration)
6. Di Supabase **Authentication → URL Configuration**, isi **Site URL** dengan `http://localhost:3000` untuk project pengembangan ini. Tambahkan `http://localhost:3000/auth/callback` ke **Redirect URLs**. [Panduan Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)

### Dua URL callback yang dipakai

| Di mana diisi | URL |
| --- | --- |
| Google **Authorized redirect URIs** | Callback dari dashboard Supabase, berbentuk `https://<project-ref>.supabase.co/auth/v1/callback` |
| Supabase **Redirect URLs** | Callback CookWizard di laptop, yaitu `http://localhost:3000/auth/callback` |

Gunakan menu **Google** di **Sign In / Providers** untuk setup ini. Menu **OAuth Server** bisa dibiarkan nonaktif.

## 3. Isi environment variables dan jalankan CookWizard

Salin [`.env.example`](../../.env.example) ke `.env.local` di root repo, sejajar dengan `package.json`. Kalau kamu sudah memakai `.env`, kamu bisa mengisi file itu. Saat nama variabel yang sama ada di kedua file, Next.js mengutamakan nilai dari `.env.local` saat menjalankan aplikasi lokal.

| Variabel | Isi dan tempat mendapatkannya |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project URL** dari tombol **Connect** di dashboard project Supabase. Bentuknya `https://<project-ref>.supabase.co`. Salin URL dasarnya tanpa path callback. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Publishable key** dari dialog **Connect** atau **Project Settings → API Keys**. Salin nilai berawalan `sb_publishable_`. Gunakan key dari project yang sama dengan URL. Key `sb_secret_` dan `service_role` memiliki akses tinggi dan harus dijauhkan dari variabel `NEXT_PUBLIC_`. [Referensi API key Supabase](https://supabase.com/docs/guides/getting-started/api-keys) |
| `GEMINI_API_KEY` | API key dari [Google AI Studio → API keys](https://aistudio.google.com/apikey). Key ini dibaca di server. |
| `APP_ORIGIN` | Opsional. Untuk setup lokal standar, biarkan kosong agar CookWizard menggunakan `http://localhost:3000`. |
| `GEMINI_MODEL` | Opsional. Biarkan nilai bawaan dari `.env.example` untuk memakai model default CookWizard. |

Contoh format. Ganti setiap placeholder dengan nilai project milikmu.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key-supabase>
GEMINI_API_KEY=<api-key-gemini>
```

Gunakan `localhost:3000` secara konsisten di browser dan pengaturan OAuth. Jika kamu memakai port lain, sesuaikan URL di Google dan Supabase serta isi `APP_ORIGIN` dengan origin aplikasi, termasuk portnya. Simpan Google Client Secret di pengaturan provider Supabase. Repo mengabaikan `.env` dan `.env.local` lewat `.gitignore`. Gunakan `.env.example` untuk membagikan nama variabel dengan nilai contoh.

```bash
npm ci
npm run dev
```

Kalau dev server sudah berjalan, restart setelah mengisi env. Buka [CookWizard di localhost](http://localhost:3000) dan klik **Lanjutkan dengan Google**. Profil dibuat otomatis saat login pertama. Kalau username otomatis tidak tersedia, pilih username di halaman **Profile**. Bio boleh dikosongkan. Setelah itu, coba buat resep, simpan, dan buka lagi lewat halaman **Profile**.

## Kalau login gagal

| Pesan atau gejala | Cek ini |
| --- | --- |
| `redirect_uri_mismatch` dari Google | Bandingkan **Authorized redirect URIs** di Google dengan callback yang kamu salin dari provider Google di Supabase. |
| `OAuth state parameter missing` | Mulai login dari tombol **Lanjutkan dengan Google** di CookWizard. Membuka URL callback langsung tidak membawa state login. |
| Setelah login, browser kembali ke host atau port yang berbeda | Periksa **Site URL**, **Redirect URLs**, dan `APP_ORIGIN` bila diisi. Gunakan `localhost` secara konsisten saat memulai login. |
| Login berhasil, tapi data atau kuota gagal dimuat | Cek apakah **Data API** aktif dan migration sudah dijalankan pada project Supabase yang dirujuk oleh `.env.local`. |
