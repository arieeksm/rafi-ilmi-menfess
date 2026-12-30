import { useEffect, useState } from "react";
import { fetchApprovedComments, submitComment } from "../lib/comments.js";

const COOLDOWN_MS = 60_000;

function formatReaderSejak(iso) {
  if (!iso) return "reader baru";
  try {
    const label = new Date(iso).toLocaleDateString("id-ID", { month: "short", year: "numeric" });
    return `reader sejak ${label}`;
  } catch {
    return "reader baru";
  }
}

function formatTanggal(iso) {
  try {
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "";
  }
}

export default function Comments({ partNumber }) {
  const [comments, setComments] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setComments(null);
    fetchApprovedComments(partNumber).then((result) => {
      if (!cancelled) setComments(result.available ? result.comments : []);
    });
    return () => {
      cancelled = true;
    };
  }, [partNumber]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (honeypot) return;
    const text = body.trim();
    if (!text) return;
    try {
      const last = Number(localStorage.getItem("usumfs-last-comment")) || 0;
      if (Date.now() - last < COOLDOWN_MS) {
        setError("Tunggu sebentar sebelum komentar lagi ya.");
        return;
      }
    } catch {}
    setBusy(true);
    setError("");
    setNotice("");
    const result = await submitComment(partNumber, name, email, text);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    try {
      localStorage.setItem("usumfs-last-comment", String(Date.now()));
    } catch {}
    setBody("");
    setNotice("Komentar terkirim. Akan tampil setelah disetujui penulis.");
  }

  return (
    <section
      aria-labelledby="komentar-heading"
      className="flex flex-col gap-4 border-t border-dashed border-ink/30 pt-5"
    >
      <div>
        <h2 id="komentar-heading" className="font-serif text-xl font-semibold">
          Komentar{comments?.length ? ` (${comments.length})` : ""}
        </h2>
        <p className="mt-1 font-mono text-xs text-ink-muted">
          tanpa akun · nama & email boleh kosong · tampil setelah disetujui penulis
        </p>
      </div>

      {comments === null ? (
        <p className="font-mono text-xs text-ink-muted">Memuat komentar…</p>
      ) : comments.length === 0 ? (
        <p className="font-serif text-[15px] italic text-ink-muted">
          Belum ada komentar di part ini. Jadi yang pertama?
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {comments.map((comment) => (
            <li key={comment.id} className="border border-ink/40 bg-paper-beige/70 px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs font-medium">
                  <span className="break-all">{comment.display_name}</span>
                  {comment.badge_label && (
                    <span className="border border-ink bg-sage/40 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                      ★ {comment.badge_label}
                    </span>
                  )}
                  <span className="border border-ink/30 bg-sage/25 px-1.5 py-0.5 text-[10px] font-normal text-ink-muted">
                    {formatReaderSejak(comment.reader_since)}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                  {formatTanggal(comment.created_at)}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">{comment.body}</p>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="index-card-shadow flex flex-col gap-3 border border-ink bg-paper-beige px-4 py-4"
      >
        <div>
          <label
            htmlFor="komentar-nama"
            className="mb-1 block font-mono text-xs font-medium uppercase tracking-wide text-ink-muted"
          >
            Nama (boleh kosong)
          </label>
          <input
            id="komentar-nama"
            type="text"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="anonim"
            className="min-h-[48px] w-full border border-ink/50 bg-paper-cream px-3 py-3 text-base text-ink placeholder:text-ink-muted/60"
          />
        </div>
        <div>
          <label
            htmlFor="komentar-email"
            className="mb-1 block font-mono text-xs font-medium uppercase tracking-wide text-ink-muted"
          >
            Email (boleh kosong)
          </label>
          <input
            id="komentar-email"
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="buat badge reader sejak…"
            className="min-h-[48px] w-full border border-ink/50 bg-paper-cream px-3 py-3 text-base text-ink placeholder:text-ink-muted/60"
          />
          <p className="mt-1 font-mono text-[11px] text-ink-muted">
            email tidak ditampilkan ke publik, cuma buat badge "reader sejak"
          </p>
        </div>
        <div>
          <label
            htmlFor="komentar-isi"
            className="mb-1 block font-mono text-xs font-medium uppercase tracking-wide text-ink-muted"
          >
            Komentar
          </label>
          <textarea
            id="komentar-isi"
            required
            rows="3"
            maxLength={500}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Tulis kesanmu setelah baca part ini…"
            className="min-h-[48px] w-full resize-y border border-ink/50 bg-paper-cream px-3 py-3 text-base leading-relaxed text-ink placeholder:text-ink-muted/60"
          />
          <p className="mt-1 text-right font-mono text-[11px] text-ink-muted">{body.length}/500 · tanpa link ya</p>
        </div>
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        {error && <p className="text-sm font-semibold text-[#8a3b2a]">{error}</p>}
        {notice && <p className="text-sm font-semibold text-[#55663f]">{notice}</p>}
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="index-card-shadow flex min-h-[48px] w-full items-center justify-center border border-ink bg-sage px-4 py-3 font-mono text-sm font-medium disabled:opacity-60"
        >
          {busy ? "Mengirim…" : "Kirim komentar"}
        </button>
      </form>
    </section>
  );
}
