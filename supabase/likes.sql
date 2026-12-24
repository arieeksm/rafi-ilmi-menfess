-- Tombol sukai per part untuk reading hub @usumfs.
-- Jalankan sekali di SQL Editor project Supabase yang sama dengan episodes.
-- Pola sama seperti penghitung pembaca: publik tidak dapat akses tulis
-- langsung ke tabel, hanya boleh memanggil fungsi yang isinya "+1 like
-- ke part yang sudah rilis". RLS episodes tidak berubah.

alter table public.episodes
  add column if not exists like_count bigint not null default 0;

create or replace function public.increment_episode_like(p_part_number int)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.episodes
  set like_count = like_count + 1
  where part_number = p_part_number
    and status in ('published', 'new')
  returning like_count;
$$;

revoke all on function public.increment_episode_like(int) from public;
grant execute on function public.increment_episode_like(int) to anon, authenticated;
