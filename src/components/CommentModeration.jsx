import { useCallback, useEffect, useState } from "react";
import { approveComment, deleteComment, fetchAllComments } from "../lib/comments.js";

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

  const pending = (comments ?? []).filter((c) => c.status === "pending");
  const approved = (comments ?? []).filter((c) => c.status === "approved");

  function renderItem(comment, actions) {
    return (
      <li key={comment.id} className="border border-ink bg-paper-beige px-4 py-3">
        <p className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate font-mono text-xs font-medium">
            Part {comment.part_number} · {comment.display_name}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-ink-muted">{formatTanggal(comment.created_at)}</span>
        </p>
        {comment.email && (
          <p className="mt-1 truncate font-mono text-[11px] text-ink-muted">{comment.email}</p>
        )}
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">{comment.body}</p>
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
          {error.includes("comments")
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
