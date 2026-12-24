import { isSupabaseConfigured, supabase } from "./supabase.js";

export async function fetchApprovedComments(partNumber) {
  if (!isSupabaseConfigured) return { comments: [], available: false };
  const { data, error } = await supabase
    .from("comments_public")
    .select("id, display_name, body, created_at, reader_since")
    .eq("part_number", partNumber)
    .order("created_at", { ascending: true });
  if (error) return { comments: [], available: false };
  return { comments: data ?? [], available: true };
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
  const { data, error } = await supabase
    .from("comments")
    .select("id, part_number, display_name, email, body, status, created_at")
    .order("created_at", { ascending: false });
  if (error) return { comments: [], error: error.message };
  return { comments: data ?? [], error: "" };
}

export async function approveComment(id) {
  const { error } = await supabase.from("comments").update({ status: "approved" }).eq("id", id);
  return error ? error.message : "";
}

export async function deleteComment(id) {
  const { error } = await supabase.from("comments").delete().eq("id", id);
  return error ? error.message : "";
}
