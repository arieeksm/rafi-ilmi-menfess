-- Badge spesial reader untuk komentar reading hub @usumfs.
-- PENTING: ganti semua EMAIL_ADMIN_KAMU di bawah dengan email akun adminmu
-- (email yang sama dengan policy episodes/comments) sebelum menjalankan
-- skrip ini sekali di SQL Editor project Supabase yang sama.
-- Prasyarat: supabase/comments.sql sudah pernah dijalankan (tabel comments
-- + view comments_public sudah ada dan live).
--
-- Cara kerjanya:
-- - Admin memberi badge (mis. "Reader setia") ke identitas komentator
--   dari halaman /admin. Identitas = email lowercase bila komentator
--   mengisi email; kalau tidak, 'name:' + nama lowercase.
-- - Badge nempel ke identitas itu, jadi SEMUA komentar (lama & baru)
--   dari email/nama yang sama ikut menampilkan badge-nya.
-- - Publik tetap hanya bisa SELECT view comments_public. View sekarang
--   menambah kolom badge_label di urutan TERAKHIR (setelah reader_since)
--   supaya create or replace view tidak error mengubah kolom lama.
--   Email tetap tidak ada di view dan tidak bisa dibaca publik.
-- - Tabel reader_badges hanya bisa dibaca/diubah admin (RLS terkunci
--   email). Anon tidak punya akses apa pun ke tabel ini.
-- - Identitas tidak terverifikasi (ala Blogspot): orang lain yang memakai
--   email/nama yang sama akan ikut tampil ber-badge. Ini hiburan/apresiasi,
--   bukan bukti identitas.

create table if not exists public.reader_badges (
  id uuid primary key default gen_random_uuid(),
  identity_key text not null unique
    check (char_length(btrim(identity_key)) between 1 and 300),
  display_name text not null default ''
    check (char_length(display_name) <= 40),
  badge_label text not null
    check (char_length(btrim(badge_label)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reader_badges enable row level security;

-- Anon: tidak ada akses sama sekali. Authenticated: boleh secara grant,
-- tapi RLS di bawah membatasi semuanya ke email admin saja (termasuk
-- user aplikasi sebelah di project Supabase bersama ini).
revoke all on public.reader_badges from anon, authenticated;
grant select, insert, update, delete on public.reader_badges to authenticated;

drop policy if exists "reader_badges_admin_read" on public.reader_badges;
create policy "reader_badges_admin_read"
  on public.reader_badges for select
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "reader_badges_admin_insert" on public.reader_badges;
create policy "reader_badges_admin_insert"
  on public.reader_badges for insert
  to authenticated
  with check (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "reader_badges_admin_update" on public.reader_badges;
create policy "reader_badges_admin_update"
  on public.reader_badges for update
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "reader_badges_admin_delete" on public.reader_badges;
create policy "reader_badges_admin_delete"
  on public.reader_badges for delete
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

-- View publik diperbarui: kolom lama persis sama urutannya
-- (id, part_number, display_name, body, created_at, reader_since),
-- badge_label ditambah paling akhir dari join reader_badges.
create or replace view public.comments_public as
select
  c.id,
  c.part_number,
  c.display_name,
  c.body,
  c.created_at,
  case
    when c.email is null then null
    else min(c.created_at) over (partition by lower(c.email))
  end as reader_since,
  b.badge_label
from public.comments c
left join public.reader_badges b
  on b.identity_key = case
    when c.email is not null and btrim(c.email) <> ''
      then lower(btrim(c.email))
    else 'name:' || lower(btrim(c.display_name))
  end
where c.status = 'approved';

grant select on public.comments_public to anon, authenticated;
