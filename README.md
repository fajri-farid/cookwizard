# CookWizard v2

CookWizard membantu membuat resep berbahasa Indonesia dari bahan yang kamu punya. Pengguna masuk dengan Google, menyimpan hasil ke Resep Saya, dan melihatnya kembali dari halaman profil.

## Pengembangan lokal

Gunakan Node.js 24 dan npm. Salin `.env.example` ke `.env.local`, isi URL dan publishable key dari dashboard Supabase serta API key Gemini, lalu jalankan aplikasi. Next.js berjalan di laptop dan terhubung ke Supabase Cloud.

```bash
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Gunakan origin yang sama di browser dan konfigurasi OAuth agar cookie PKCE bisa dibaca setelah redirect.

## Supabase dan login Google

1. Siapkan project Supabase kosong untuk pengembangan atau Preview, dan project terpisah untuk Production. Gunakan project URL dan publishable key dari dialog Connect.
2. Buka **SQL Editor** di dashboard Supabase untuk project yang sesuai. Pada database baru, jalankan migration awal [`20261207000000_cookwizard_v2.sql`](supabase/migrations/20261207000000_cookwizard_v2.sql) sekali.
3. Buat OAuth client tipe **Web application** di Google Auth Platform. Di **Authorized redirect URIs**, tambahkan callback **Supabase** yang ditampilkan di halaman provider Google pada dashboard Supabase, berbentuk `https://PROJECT_REF.supabase.co/auth/v1/callback`. Masukkan Client ID dan Client Secret di provider Google pada Supabase.
4. Aktifkan Google di Supabase Auth. Matikan provider Email dan Phone serta anonymous sign-in. Biarkan **Allow new users to sign up** aktif agar login Google pertama kali membuat akun. Untuk Google OAuth dalam mode Testing, tambahkan akun penguji di Google Auth Platform.
5. Di Supabase **Authentication → URL Configuration**, tambahkan callback **CookWizard** yang dipakai lingkungan tersebut. Contohnya `http://localhost:3000/auth/callback`, `https://preview.example.com/auth/callback`, atau `https://cookwizard.example.com/auth/callback`. Atur **Site URL** ke origin aplikasi yang sesuai.

Tipe yang dipakai client Supabase ada di `src/lib/database.types.ts`. Setelah perubahan schema, hasilkan ulang dengan perintah berikut dari project yang sesuai.

```bash
npx supabase@latest gen types typescript --project-id PROJECT_REF --schema public > src/lib/database.types.ts
```

Pada Windows PowerShell 5, gunakan `Out-File -Encoding utf8` sebagai pengganti redirect `>` untuk output perintah tersebut.

## Environment variables di Vercel

| Nama | Tipe di Vercel | Kegunaan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Standard | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Standard | Publishable key project Supabase |
| `APP_ORIGIN` | Standard, opsional | Origin persis dari tempat pengguna memulai login. Set domain canonical untuk Production, atau URL tetap jika memakai alias Preview |
| `GEMINI_MODEL` | Standard, opsional | Model Gemini. Default `gemini-3.5-flash-lite` |
| `GEMINI_API_KEY` | Sensitive | API key Gemini, hanya dibaca di server |

Gunakan nilai project yang sesuai untuk setiap environment. Jika `APP_ORIGIN` kosong, aplikasi memakai URL deployment Vercel bila tersedia, atau `http://localhost:3000` untuk lokal. Tambahkan URL callback persis yang akan dipakai ke Supabase. Vercel menerapkan perubahan environment variables pada deployment baru. Simpan credential Google di Supabase dan key development Gemini di `.env.local`.

## Verifikasi dan rilis

Jalankan pemeriksaan lokal berikut sebelum membuka PR dari `rewrite/cookwizard-v2` ke `main`.

```bash
npm run check
```

Tes database menjalankan migration di PostgreSQL lokal dalam proses Node dengan fungsi identitas Supabase sebagai fixture. Tes mencakup RLS lintas akun, penghapusan, dan kuota Gemini.

Di Preview dengan layanan asli, jalankan login Google → generate → simpan → buka **Resep Saya**. Gunakan akun kedua untuk memastikan resep hanya bisa dibaca dan dihapus oleh pemiliknya. Coba juga edit profil dan logout. Siapkan database dan OAuth Production sebelum merge. Ulangi alur utama pada domain Production setelah deploy.

Resep baru tersimpan privat. Pembuatan resep dibatasi sepuluh percobaan per akun tiap jam UTC. Prompt lama disimpan di `src/lib/recipe-prompt.ts`. Evaluasi kualitas dan perubahan prompt dijadwalkan terpisah dari rewrite.
