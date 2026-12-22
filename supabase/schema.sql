-- PENTING: ganti semua EMAIL_ADMIN_KAMU di bawah dengan email akun adminmu
-- di project Supabase ini sebelum menjalankan skrip.
-- Tabel ini nebeng di project Supabase bersama (mis. NoRi Workspaces), jadi
-- policy tulis dikunci ke email admin, bukan sekadar "authenticated":
-- user login dari aplikasi sebelah tidak bisa mengubah isi episodes.

create table if not exists public.episodes (
  id bigint generated always as identity primary key,
  part_number int not null unique check (part_number > 0),
  title text not null,
  ig_url text,
  preview_text text not null default '',
  content text not null default '',
  cover_url text,
  status text not null default 'published'
    check (status in ('published', 'new', 'coming_soon')),
  created_at timestamptz not null default now()
);

alter table public.episodes add column if not exists content text not null default '';

alter table public.episodes enable row level security;

drop policy if exists "episodes_public_read" on public.episodes;
create policy "episodes_public_read"
  on public.episodes for select
  to anon, authenticated
  using (true);

drop policy if exists "episodes_admin_insert" on public.episodes;
create policy "episodes_admin_insert"
  on public.episodes for insert
  to authenticated
  with check (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "episodes_admin_update" on public.episodes;
create policy "episodes_admin_update"
  on public.episodes for update
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

drop policy if exists "episodes_admin_delete" on public.episodes;
create policy "episodes_admin_delete"
  on public.episodes for delete
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('arieardinatakusuma3@gmail.com'));

insert into public.episodes (part_number, title, ig_url, preview_text, content, status) values
  (1, 'Part 1', 'https://www.instagram.com/usumfs/', 'Cuplikan menyusul.', '', 'published'),
  (2, 'Part 2', 'https://www.instagram.com/usumfs/', 'Cuplikan menyusul.', '', 'published'),
  (3, 'Part 3', 'https://www.instagram.com/usumfs/', 'Cuplikan menyusul.', '', 'published'),
  (4, 'Part 4', 'https://www.instagram.com/usumfs/', 'Cuplikan menyusul.', '', 'published'),
  (5, 'Part 5', 'https://www.instagram.com/usumfs/', 'Cuplikan menyusul.', '', 'published'),
  (6, 'Part 6', 'https://www.instagram.com/usumfs/', 'Cuplikan menyusul.', '', 'new'),
  (7, 'Coming Soon • Talenta Perpus USU', null, 'sedang ditulis di buku catatan', '', 'coming_soon')
on conflict (part_number) do nothing;
