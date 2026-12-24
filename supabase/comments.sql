-- Komentar model Blogspot untuk reading hub @usumfs.
-- PENTING: ganti semua EMAIL_ADMIN_KAMU di bawah dengan email akun adminmu
-- (email yang sama dengan policy episodes) sebelum menjalankan skrip ini
-- sekali di SQL Editor project Supabase yang sama.
--
-- Cara kerjanya:
-- - Pembaca bebas komentar TANPA akun. Identitas cuma nama + email,
--   dua-duanya boleh kosong (anonim).
-- - Email TIDAK PERNAH tampil publik dan tidak bisa dibaca publik:
--   publik hanya boleh INSERT komentar 'pending' ke tabel, dan hanya
--   boleh SELECT view comments_public yang tidak memuat kolom email.
--   (RLS saja tidak cukup karena sifatnya row-level, jadi SELECT tabel
--   asli dicabut dari anon dan publik diarahkan ke view.)
-- - Badge seru-seruan "reader sejak [bulan tahun]" dihitung di view dari
--   komentar approved paling awal dengan email yang sama. Tanpa email,
--   reader_since null. Email tidak terverifikasi (ala Blogspot), jadi
--   badge ini hiburan, bukan bukti identitas.
-- - Komentar masuk antrean 'pending', hanya tampil setelah admin
--   (email terkunci) menyetujuinya di /admin. Spam tidak pernah terlihat.
-- - Link di isi komentar ditolak di level database (anti-spam paling murah).

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  part_number int not null references public.episodes (part_number) on delete cascade,
  display_name text not null default 'anonim'
    check (char_length(btrim(display_name)) between 1 and 40),
  email text
    check (email is null or (
      char_length(email) <= 254
      and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    )),
  body text not null
    check (char_length(btrim(body)) between 1 and 500)
    check (body !~* '(https?://|www\.)'),
  status text not null default 'pending'
    check (status in ('pending', 'approved')),
  created_at timestamptz not null default now()
);

-- Kalau tabelnya sudah terlanjur dibuat versi lama (tanpa email):
alter table public.comments add column if not exists email text;

create index if not exists comments_part_status_idx
  on public.comments (part_number, status, created_at);

create index if not exists comments_email_idx
  on public.comments (lower(email))
  where email is not null;

alter table public.comments enable row level security;

-- View publik: satu-satunya yang boleh dibaca pembaca.
-- Tidak ada kolom email di sini. reader_since = komentar approved
-- paling awal dari email yang sama (case-insensitive).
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
  end as reader_since
from public.comments c
where c.status = 'approved';

-- Cabut akses tabel asli dari publik. Anon hanya boleh INSERT kolom
-- yang perlu; authenticated (termasuk user aplikasi sebelah di project
-- bersama ini) juga hanya INSERT pending lewat policy di bawah, dan
-- SELECT/UPDATE/DELETE-nya dibatasi RLS ke email admin saja.
revoke all on public.comments from anon, authenticated;
grant insert (part_number, display_name, email, body, status)
  on public.comments to anon, authenticated;
grant select, update, delete on public.comments to authenticated;
grant select on public.comments_public to anon, authenticated;

drop policy if exists "comments_public_read_approved" on public.comments;
drop policy if exists "comments_public_insert_pending" on public.comments;
create policy "comments_public_insert_pending"
  on public.comments for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and exists (
      select 1 from public.episodes
      where episodes.part_number = comments.part_number
        and episodes.status in ('published', 'new')
    )
  );

drop policy if exists "comments_admin_read_all" on public.comments;
create policy "comments_admin_read_all"
  on public.comments for select
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "comments_admin_update" on public.comments;
create policy "comments_admin_update"
  on public.comments for update
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "comments_admin_delete" on public.comments;
create policy "comments_admin_delete"
  on public.comments for delete
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));
