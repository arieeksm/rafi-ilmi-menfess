import { useCallback, useEffect, useState } from "react";
import { approveComment, deleteComment, fetchAllComments, grantBadge, revokeBadge } from "../lib/comments.js";

function formatTanggal(iso) {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function CommentModeration() {
  const [comments, setComments] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [badgeEditingId, setBadgeEditingId] = useState(null);
  const [badgeLabel, setBadgeLabel] = useState("Reader setia");

  const load = useCallback(async () => {
    const result = await fetchAllComments();
    setComments(result.comments);
    setError(result.error);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id, action) {
    setBusyId(id);
    setError("");
    const message = action === "approve" ? await approveComment(id) : await deleteComment(id);
    if (message) setError(message);
    await load();
    setBusyId(null);
  }

  function openBadgeEditor(comment) {
    setBadgeEditingId(comment.id);
    setBadgeLabel(comment.badge_label || "Reader setia");
    setError("");
  }

  async function saveBadge(comment) {
    setBusyId(comment.id);
    setError("");
    const message = await grantBadge(comment, badgeLabel);
    if (message) {
      setError(message);
    } else {
      setBadgeEditingId(null);
    }
    await load();
    setBusyId(null);
  }

  async function removeBadge(comment) {
    setBusyId(comment.id);
    setError("");
    const message = await revokeBadge(comment.identity_key);
    if (message) setError(message);
    setBadgeEditingId(null);
    await load();
    setBusyId(null);
  }

  const pending = (comments ?? []).filter((c) => c.status === "pending");
  const approved = (comments ?? []).filter((c) => c.status === "approved");

  function renderBadgeControls(comment) {
    if (badgeEditingId === comment.id) {
      return (
        <div className="mt-3 flex flex-col gap-2 border border-dashed border-ink/40 bg-paper-cream/70 px-3 py-3">
          <label
            htmlFor={`badge-label-${comment.id}`}
            className="font-mono text-[11px] font-medium uppercase tracking-wide text-ink-muted"
          >
            Label badge untuk {comment.display_name}
          </label>
          <input
            id={`badge-label-${comment.id}`}
            type="text"
            maxLength={40}
            value={badgeLabel}
            onChange={(e) => setBadgeLabel(e.target.value)}
            placeholder="Reader setia"
            className="min-h-[48px] w-full border border-ink/50 bg-paper-cream px-3 py-2 font-mono text-sm text-ink placeholder:text-ink-muted/60"
          />
          <p className="font-mono text-[11px] leading-relaxed text-ink-muted">
            {comment.email
              ? "Badge nempel ke email komentator ini, jadi semua komentarnya ikut ber-badge."
              : "Komentator ini tidak mengisi email, jadi badge nempel ke namanya. Nama yang sama akan ikut ber-badge."}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busyId === comment.id || !badgeLabel.trim()}
              onClick={() => saveBadge(comment)}
              className="flex min-h-[48px] flex-1 items-center justify-center border border-ink bg-sage px-4 py-2 font-mono text-xs font-medium disabled:opacity-60"
            >
              Simpan badge
            </button>
            <button
              type="button"
              disabled={busyId === comment.id}
              onClick={() => setBadgeEditingId(null)}
              className="flex min-h-[48px] flex-1 items-center justify-center border border-dashed border-ink/50 px-4 py-2 font-mono text-xs font-medium disabled:opacity-60"
            >
              Batal
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {comment.badge_label ? (
          <>
            <span className="border border-ink bg-sage/40 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
              ★ {comment.badge_label}
            </span>
            <button
              type="button"
              disabled={busyId === comment.id}
              onClick={() => openBadgeEditor(comment)}
              className="inline-flex min-h-[40px] items-center border border-ink/50 px-3 py-1.5 font-mono text-[11px] font-medium disabled:opacity-60"
            >
              Ganti badge
            </button>
            <button
              type="button"
              disabled={busyId === comment.id}
              onClick={() => removeBadge(comment)}
              className="inline-flex min-h-[40px] items-center border border-dashed border-[#8a3b2a] px-3 py-1.5 font-mono text-[11px] font-medium text-[#8a3b2a] disabled:opacity-60"
            >
              Cabut badge
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busyId === comment.id}
            onClick={() => openBadgeEditor(comment)}
            className="inline-flex min-h-[40px] items-center border border-ink/50 px-3 py-1.5 font-mono text-[11px] font-medium disabled:opacity-60"
          >
            ★ Beri badge
          </button>
        )}
      </div>
    );
  }

  function renderItem(comment, actions) {
    return (
      <li key={comment.id} className="border border-ink bg-paper-beige px-4 py-3">
        <p className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate font-mono text-xs font-medium">
            Part {comment.part_number} · {comment.display_name}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-ink-muted">{formatTanggal(comment.created_at)}</span>
        </p>
        {comment.email && <p className="mt-1 truncate font-mono text-[11px] text-ink-muted">{comment.email}</p>}
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">{comment.body}</p>
        {renderBadgeControls(comment)}
        <div className="mt-3 flex gap-3">
          {actions.includes("approve") && (
            <button
              type="button"
              disabled={busyId === comment.id}
              onClick={() => act(comment.id, "approve")}
              className="flex min-h-[48px] flex-1 items-center justify-center border border-ink bg-sage px-4 py-2 font-mono text-xs font-medium disabled:opacity-60"
            >
              Setujui
            </button>
          )}
          <button
            type="button"
            disabled={busyId === comment.id}
            onClick={() => act(comment.id, "delete")}
            className="flex min-h-[48px] flex-1 items-center justify-center border border-dashed border-[#8a3b2a] px-4 py-2 font-mono text-xs font-medium text-[#8a3b2a] disabled:opacity-60"
          >
            {actions.includes("approve") ? "Tolak" : "Hapus"}
          </button>
        </div>
      </li>
    );
  }

  return (
    <section aria-labelledby="moderasi-heading" className="flex flex-col gap-4">
      <h2 id="moderasi-heading" className="font-serif text-xl font-semibold">
        Moderasi Komentar
      </h2>
      {error && (
        <p className="text-sm leading-relaxed text-[#8a3b2a]">
          {error.includes("comments") && !error.includes("badge")
            ? "Tabel comments belum ada. Jalankan supabase/comments.sql di SQL Editor dulu."
            : error}
        </p>
      )}
      {comments === null ? (
        <p className="font-mono text-xs text-ink-muted">Memuat komentar…</p>
      ) : (
        <>
          <div>
            <h3 className="font-mono text-xs font-medium uppercase tracking-wide text-ink-muted">
              Menunggu persetujuan ({pending.length})
            </h3>
            {pending.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Tidak ada komentar menunggu.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">{pending.map((c) => renderItem(c, ["approve", "delete"]))}</ul>
            )}
          </div>
          <div>
            <h3 className="font-mono text-xs font-medium uppercase tracking-wide text-ink-muted">
              Sudah tampil ({approved.length})
            </h3>
            {approved.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Belum ada komentar yang tampil.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">{approved.map((c) => renderItem(c, ["delete"]))}</ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
