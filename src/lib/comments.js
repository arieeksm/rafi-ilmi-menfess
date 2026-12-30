import { isSupabaseConfigured, supabase } from "./supabase.js";

// Identitas komentator untuk badge spesial: email lowercase bila ada,
// kalau tidak 'name:' + nama lowercase. Harus sama persis dengan
// ekspresi join di view comments_public (supabase/badges.sql).
export function identityKeyFor(comment) {
  const email = (comment?.email ?? "").trim().toLowerCase();
  if (email) return email;
  return `name:${(comment?.display_name ?? "anonim").trim().toLowerCase()}`;
}

export async function fetchApprovedComments(partNumber) {
  if (!isSupabaseConfigured) return { comments: [], available: false };
  const { data, error } = await supabase
    .from("comments_public")
    .select("id, display_name, body, created_at, reader_since, badge_label")
    .eq("part_number", partNumber)
    .order("created_at", { ascending: true });
  if (!error) return { comments: data ?? [], available: true };
  // Cadangan kalau badges.sql belum dijalankan: view lama tanpa
  // badge_label. Komentar tetap tampil, badge spesial saja yang absen.
  const fallback = await supabase
    .from("comments_public")
    .select("id, display_name, body, created_at, reader_since")
    .eq("part_number", partNumber)
    .order("created_at", { ascending: true });
  if (fallback.error) return { comments: [], available: false };
  return { comments: fallback.data ?? [], available: true };
}

export async function submitComment(partNumber, displayName, email, body) {
  if (!isSupabaseConfigured) return { ok: false, message: "Komentar belum aktif." };
  const cleanEmail = email.trim().toLowerCase();
  const { error } = await supabase.from("comments").insert({
    part_number: partNumber,
    display_name: displayName.trim() || "anonim",
    email: cleanEmail || null,
    body: body.trim(),
    status: "pending",
  });
  if (error) return { ok: false, message: "Komentar gagal terkirim. Coba lagi ya." };
  return { ok: true };
}

export async function fetchAllComments() {
  const [commentsResult, badgesResult] = await Promise.all([
    supabase
      .from("comments")
      .select("id, part_number, display_name, email, body, status, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("reader_badges").select("identity_key, display_name, badge_label"),
  ]);
  if (commentsResult.error) return { comments: [], error: commentsResult.error.message };
  const badgeByIdentity = new Map((badgesResult.data ?? []).map((badge) => [badge.identity_key, badge.badge_label]));
  const comments = (commentsResult.data ?? []).map((comment) => {
    const identityKey = identityKeyFor(comment);
    return { ...comment, identity_key: identityKey, badge_label: badgeByIdentity.get(identityKey) ?? null };
  });
  // Kalau tabel badge belum ada, komentar tetap tampil di moderasi;
  // error-nya diteruskan supaya admin tahu badges.sql belum dijalankan.
  const error = badgesResult.error
    ? `Badge belum aktif (${badgesResult.error.message}). Jalankan supabase/badges.sql di SQL Editor dulu.`
    : "";
  return { comments, error };
}

export async function grantBadge(comment, label) {
  const badgeLabel = label.trim();
  if (!badgeLabel) return "Label badge tidak boleh kosong.";
  const { error } = await supabase.from("reader_badges").upsert(
    {
      identity_key: identityKeyFor(comment),
      display_name: comment.display_name ?? "",
      badge_label: badgeLabel,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "identity_key" },
  );
  return error ? error.message : "";
}

export async function revokeBadge(identityKey) {
  const { error } = await supabase.from("reader_badges").delete().eq("identity_key", identityKey);
  return error ? error.message : "";
}

export async function approveComment(id) {
  const { error } = await supabase.from("comments").update({ status: "approved" }).eq("id", id);
  return error ? error.message : "";
}

export async function deleteComment(id) {
  const { error } = await supabase.from("comments").delete().eq("id", id);
  return error ? error.message : "";
}
