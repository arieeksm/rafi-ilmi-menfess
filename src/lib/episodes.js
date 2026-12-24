import { isSupabaseConfigured, supabase } from "./supabase.js";
import { fallbackEpisodes } from "./data.js";

export async function fetchEpisodes() {
  if (!isSupabaseConfigured) return { episodes: fallbackEpisodes, live: false };
  const { data, error } = await supabase
    .from("episodes")
    .select("id, part_number, title, ig_url, preview_text, cover_url, status, view_count, like_count, content")
    .order("part_number", { ascending: true });
  if (error || !data || data.length === 0) return { episodes: fallbackEpisodes, live: false };
  return { episodes: data, live: true };
}

export async function fetchEpisode(partNumber) {
  if (!isSupabaseConfigured) {
    return {
      episode: fallbackEpisodes.find((item) => item.part_number === partNumber) ?? null,
      episodes: fallbackEpisodes,
      live: false,
    };
  }
  const [{ data: episode }, { data: list }] = await Promise.all([
    supabase.from("episodes").select("*").eq("part_number", partNumber).maybeSingle(),
    supabase
      .from("episodes")
      .select("part_number, title, preview_text, status")
      .order("part_number", { ascending: true }),
  ]);
  if (!episode) {
    return {
      episode: fallbackEpisodes.find((item) => item.part_number === partNumber) ?? null,
      episodes: list?.length ? list : fallbackEpisodes,
      live: Boolean(list?.length),
    };
  }
  return { episode, episodes: list ?? [], live: true };
}

export async function recordEpisodeView(partNumber) {
  if (!isSupabaseConfigured) return null;
  const key = `usumfs-read-part-${partNumber}`;
  try {
    if (localStorage.getItem(key)) return null;
    localStorage.setItem(key, "1");
  } catch {
    return null;
  }
  const { data, error } = await supabase.rpc("increment_episode_view", {
    p_part_number: partNumber,
  });
  if (error || data == null) return null;
  return data;
}

export function hasLiked(partNumber) {
  try {
    return Boolean(localStorage.getItem(`usumfs-liked-part-${partNumber}`));
  } catch {
    return false;
  }
}

export async function recordEpisodeLike(partNumber) {
  if (!isSupabaseConfigured) return null;
  const key = `usumfs-liked-part-${partNumber}`;
  try {
    if (localStorage.getItem(key)) return null;
    localStorage.setItem(key, "1");
  } catch {
    return null;
  }
  const { data, error } = await supabase.rpc("increment_episode_like", {
    p_part_number: partNumber,
  });
  if (error || data == null) return null;
  return data;
}
