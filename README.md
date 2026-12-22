# Dari Halte Linus ke Talenta — Reading Hub @usumfs

Mobile-first reading hub (max-width 480px) + halaman baca + `/admin`.
Vite + React + Tailwind CSS v4 + Supabase (`@supabase/supabase-js`, Supabase Auth).
Desain mengikuti referensi Stitch: kertas #F7F2EB dot-grid, kartu #EAE2D6,
sage #8B9A6E, ink #2F342A, Crimson Pro + Plus Jakarta Sans + Spline Sans Mono.

## Routing

```
/                  hero Polaroid, accordion Recap Part 1–5, kartu episode (label "Baca →")
/part/:part_number halaman baca: isi dari kolom content, blok DM, prev/next, link menfess IG
/admin             login Supabase Auth + CRUD episode (termasuk content)
```

Routing tanpa library (pathname + pushState); `vercel.json` me-rewrite semua
route ke `index.html` supaya `/part/6` dan `/admin` bisa dibuka langsung.

## Struktur

```
index.html            OG meta tags, theme-color #F7F2EB, Google Fonts
public/og-image.jpg   gambar preview link 1200×630
src/App.jsx           routing / vs /part/:n vs /admin (admin lazy-loaded)
src/pages/Home.jsx    halaman publik sesuai layar Home Stitch
src/pages/Reader.jsx  halaman baca sesuai layar Reading View Stitch
src/pages/Admin.jsx   login + form CRUD
src/lib/supabase.js   client supabase-js dari env
src/lib/episodes.js   query episodes + fallback data contoh
src/lib/content.js    parser content: paragraf, blok [dm], pemisah ---
src/lib/data.js       artworkUrl + data placeholder fallback (tanpa env)
src/lib/router.jsx    Link + navigate + usePathname
supabase/schema.sql   tabel episodes (termasuk content) + RLS + seed contoh
```

## Format kolom `content`

Tulis biasa; paragraf dipisah baris kosong. Blok chat DM:

```
[dm]
@nama: pesan tampil di kiri
> @nama.lain: pesan tampil di kanan
[/dm]
```

Baris `---` menjadi pemisah adegan (• • •).

## Setup

Tabel `public.episodes` nebeng di project Supabase yang sudah ada
(mis. project NoRi Workspaces) karena batas free project sudah penuh.
Konsekuensinya di keamanan: policy tulis **tidak** cukup `to authenticated`,
karena user login aplikasi sebelah juga authenticated. Policy
INSERT/UPDATE/DELETE di `supabase/schema.sql` dikunci ke email admin:
`lower(auth.jwt() ->> 'email') = lower('EMAIL_ADMIN_KAMU')`.
SELECT tetap publik untuk pembaca.

1. Buka `supabase/schema.sql`, ganti semua `EMAIL_ADMIN_KAMU` dengan email
   akunmu **di project Supabase tujuan** (kalau kamu login admin pakai akun
   NoRi-mu, pakai email itu). Jangan jalankan sebelum diganti — policy akan
   mengunci ke email yang tidak ada dan kamu sendiri tidak bisa menulis.
2. Jalankan skripnya di SQL Editor project tujuan. Aman diulang: tabel dibuat
   kalau belum ada, policy dibuat ulang, seed `on conflict do nothing`.
   Skrip ini hanya menyentuh tabel `episodes`, tidak mengubah tabel lain.
3. **Jangan** matikan "Allow new users to sign up" — itu pengaturan satu
   project penuh dan akan mematikan registrasi aplikasi sebelah (NoRi).
   Perlindungan episodes sekarang dari kunci email di RLS, bukan dari signup.
4. Salin Project URL + anon/publishable key dari project tujuan
   (Project Settings → API). Anon key yang sama dengan aplikasi sebelah
   tidak masalah; yang menjaga data adalah RLS.

```bash
cp .env.example .env   # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

Tanpa `.env`, situs tampil memakai data placeholder generik (Part 1–7,
ada catatan kecil di bawah daftar episode) — begitu env tersambung, yang
tampil murni data Supabase. Teks dummy dari ekspor Stitch tidak dipakai;
Stitch hanya acuan visual/CSS.

Catatan: halaman `/admin` bisa dibuka siapa pun yang punya akun di project
itu, tapi simpan/hapus dari akun selain email admin akan ditolak RLS dan
muncul sebagai error. Itu memang perilaku yang diinginkan.

## Deploy ke Vercel

1. Push ke GitHub, import di Vercel (framework preset: **Vite**).
2. Isi Environment Variables `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Deploy, lalu ganti `og:image` di `index.html` menjadi URL absolut
   (mis. `https://domainmu.vercel.app/og-image.jpg`) supaya preview link terbaca.

## Catatan data

- Status `new` = badge NEW + aksen sage; `coming_soon` = kartu dashed muted,
  tidak bisa diklik, dan tidak dihitung di "Part x of y" halaman baca.
- Tombol Part Selanjutnya nonaktif (dashed) kalau part berikutnya belum rilis.
- Link "Lihat versi menfess di Instagram ↗" hanya tampil jika `ig_url` terisi.
- Accordion Recap Part 1–5 mengambil judul + `preview_text` episode 1–5
  langsung dari tabel `episodes`, jadi tidak ada teks recap terpisah di kode.
- `artworkUrl` di `src/lib/data.js`: isi begitu ilustrasi selesai;
  kosong = placeholder "Artwork coming soon".
