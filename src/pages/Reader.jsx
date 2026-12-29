import { useEffect, useState } from "react";
import { fetchEpisode, hasLiked, recordEpisodeLike, recordEpisodeView } from "../lib/episodes.js";
import { parseContent, readingMinutes } from "../lib/content.js";
import { Link } from "../lib/router.jsx";
import AuthorLine from "../components/AuthorLine.jsx";
import Comments from "../components/Comments.jsx";
import QuoteCard from "../components/QuoteCard.jsx";

function DmBlock({ messages }) {
  const isIgDm = messages.some((message) => message.name.startsWith("@"));
  return (
    <div className="relative my-2 flex flex-col gap-4 border border-dashed border-ink/45 bg-paper-cream/70 px-4 py-5">
      <span className="washi-tape absolute -top-2.5 left-6 h-4 w-16 -rotate-1" aria-hidden="true" />
      <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
        <span>{isIgDm ? "IG DM" : "percakapan"}</span>
        <span>{isIgDm ? "snippet" : "dialog"}</span>
      </div>
      {messages.map((message, index) =>
        message.side === "right" ? (
          <div key={index} className="flex max-w-[85%] flex-col items-end gap-1 self-end">
            <span className="font-mono text-xs text-ink-muted">{message.name}</span>
            <p className="dm-shadow border border-ink bg-white px-3 py-2 text-sm leading-[21px]">{message.text}</p>
          </div>
        ) : (
          <div key={index} className="flex max-w-[85%] flex-col items-start gap-1">
            <span className="font-mono text-xs text-ink-muted">{message.name}</span>
            <p className="dm-shadow border border-ink bg-paper-beige px-3 py-2 text-sm leading-[21px]">
              {message.text}
            </p>
          </div>
        ),
      )}
    </div>
  );
}

function RecapSebelumnya({ previous }) {
  const [open, setOpen] = useState(false);
  if (!previous?.preview_text) return null;
  return (
    <div data-open={open} className="recap-item folded-corner border border-ink bg-paper-beige">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="recap-sebelumnya-panel"
        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="font-serif text-[15px] font-semibold">Recap singkat sebelumnya</span>
        <span className="recap-chevron pr-3 text-ink-muted" aria-hidden="true">
          ▾
        </span>
      </button>
      <div id="recap-sebelumnya-panel" className="recap-panel">
        <div>
          <p className="border-t border-dashed border-ink/25 bg-paper-cream/60 px-4 py-3 text-sm leading-relaxed text-ink/90">
            <span className="mr-2 font-mono text-xs text-ink-muted">
              Part {previous.part_number} — {previous.title}
            </span>
            {previous.preview_text}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Reader({ partNumber }) {
  const [state, setState] = useState(null);
  const [viewCount, setViewCount] = useState(null);
  const [likeCount, setLikeCount] = useState(null);
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fontStep, setFontStep] = useState(() => {
    try {
      return Math.min(2, Math.max(0, Number(localStorage.getItem("usumfs-font-step")) || 0));
    } catch {
      return 0;
    }
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState(null);
    fetchEpisode(partNumber).then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [partNumber]);

  const episode = state?.episode;
  const episodes = state?.episodes ?? [];
  const readable = episodes.filter((item) => item.status !== "coming_soon");
  const index = readable.findIndex((item) => item.part_number === partNumber);
  const previous = index > 0 ? readable[index - 1] : null;
  const next = index >= 0 && index < readable.length - 1 ? readable[index + 1] : null;

  useEffect(() => {
    if (episode) document.title = `Part ${episode.part_number} — ${episode.title} | @usumfs`;
  }, [episode]);

  useEffect(() => {
    if (!episode || episode.status === "coming_soon") return;
    setViewCount(episode.view_count ?? null);
    setLikeCount(episode.like_count ?? null);
    setLiked(hasLiked(episode.part_number));
    try {
      localStorage.setItem("usumfs-last-part", String(episode.part_number));
    } catch {}
    let cancelled = false;
    recordEpisodeView(episode.part_number).then((count) => {
      if (!cancelled && count != null) setViewCount(count);
    });
    return () => {
      cancelled = true;
    };
  }, [episode]);

  useEffect(() => {
    function onScroll() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [episode]);

  async function likePart() {
    if (liked || likeBusy || !episode) return;
    setLikeBusy(true);
    const count = await recordEpisodeLike(episode.part_number);
    setLikeBusy(false);
    if (count != null) {
      setLikeCount(count);
      setLiked(true);
    } else if (hasLiked(episode.part_number)) {
      setLiked(true);
    }
  }

  async function sharePart() {
    const url = `${window.location.origin}/part/${partNumber}`;
    const text = `Dari Halte Linus ke Talenta — Part ${partNumber} (@usumfs)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: text, text, url });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  function changeFont(step) {
    const nextStep = Math.min(2, Math.max(0, step));
    setFontStep(nextStep);
    try {
      localStorage.setItem("usumfs-font-step", String(nextStep));
    } catch {}
  }

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-7 px-5 py-6">
      <div className="fixed inset-x-0 top-0 z-10 h-1 bg-transparent" aria-hidden="true">
        <div className="h-full bg-sage transition-[width] duration-100" style={{ width: `${progress * 100}%` }} />
      </div>
      <nav className="flex items-center justify-between gap-3 border-b border-dashed border-ink/25 pb-3">
        <Link href="/" className="inline-flex min-h-[48px] items-center gap-2 font-mono text-xs font-medium">
          ←&nbsp;&nbsp;Daftar Part
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => changeFont(fontStep - 1)}
            disabled={fontStep === 0}
            aria-label="Perkecil huruf"
            className="flex h-9 w-9 items-center justify-center border border-ink/40 font-mono text-xs disabled:opacity-40"
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => changeFont(fontStep + 1)}
            disabled={fontStep === 2}
            aria-label="Perbesar huruf"
            className="flex h-9 w-9 items-center justify-center border border-ink/40 font-mono text-sm disabled:opacity-40"
          >
            A+
          </button>
          {index >= 0 && (
            <span className="font-mono text-xs text-ink-muted">
              Part {index + 1} of {readable.length}
            </span>
          )}
        </div>
      </nav>

      {state === null ? (
        <div className="space-y-3" aria-label="Memuat episode">
          <div className="h-8 w-2/3 animate-pulse bg-paper-beige" />
          <div className="h-40 animate-pulse border border-ink/30 bg-paper-beige/60" />
          <div className="h-40 animate-pulse border border-ink/30 bg-paper-beige/60" />
        </div>
      ) : !episode || episode.status === "coming_soon" ? (
        <div className="border border-dashed border-ink/40 bg-tag-muted/50 px-4 py-8 text-center">
          <p className="font-serif text-xl font-semibold">
            {episode ? "Part ini belum rilis." : "Part tidak ditemukan."}
          </p>
          <p className="mt-2 font-serif text-[15px] italic text-ink-muted">sedang ditulis di buku catatan</p>
          <Link
            href="/"
            className="index-card-shadow mt-5 inline-flex min-h-[48px] items-center border border-ink bg-paper-beige px-5 py-3 font-mono text-xs font-medium"
          >
            ← Kembali ke Daftar Part
          </Link>
        </div>
      ) : (
        <>
          <header className="flex flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-2 border border-ink bg-sage/35 px-2 py-1 font-mono text-xs font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
              @usumfs&nbsp;&nbsp;•&nbsp;&nbsp;On-going
            </span>
            <h1 className="font-serif text-[28px] font-semibold leading-[34px] tracking-[-0.3px]">{episode.title}</h1>
            {episode.preview_text && (
              <p className="font-serif text-base italic leading-6 text-ink-muted">{episode.preview_text}</p>
            )}
            <p className="font-mono text-xs text-ink-muted">
              {viewCount != null && <>dibaca {viewCount.toLocaleString("id-ID")} kali · </>}±
              {readingMinutes(episode.content)} menit baca
              {likeCount != null && <> · ♥ disukai {likeCount.toLocaleString("id-ID")} kali</>}
            </p>
            <div className="border-b border-dashed border-ink/30" aria-hidden="true" />
          </header>

          <RecapSebelumnya previous={previous} />

          {episode.cover_url && (
            <img
              src={episode.cover_url}
              alt={`Cover ${episode.title}`}
              className="polaroid-shadow w-full border border-ink object-cover"
            />
          )}

          <article className="flex flex-col gap-5">
            {parseContent(episode.content).length === 0 ? (
              <p className="font-serif text-base italic text-ink-muted">Isi episode ini belum ditulis.</p>
            ) : (
              parseContent(episode.content).map((block, blockIndex) => {
                if (block.type === "dm") return <DmBlock key={blockIndex} messages={block.messages} />;
                if (block.type === "image") {
                  return (
                    <figure key={blockIndex} className="flex flex-col gap-2">
                      <img
                        src={block.src}
                        alt={block.alt}
                        loading="lazy"
                        className="polaroid-shadow w-full border border-ink object-cover"
                      />
                      {block.alt && (
                        <figcaption className="text-center font-mono text-[11px] text-ink-muted">
                          {block.alt}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                if (block.type === "divider") {
                  return (
                    <p
                      key={blockIndex}
                      className="text-center font-mono text-xs tracking-[.4em] text-ink-muted"
                      aria-hidden="true"
                    >
                      • • •
                    </p>
                  );
                }
                return (
                  <p
                    key={blockIndex}
                    className="text-ink"
                    style={{ fontSize: [15.5, 17, 18.5][fontStep], lineHeight: 1.8 }}
                  >
                    {block.text}
                  </p>
                );
              })
            )}
          </article>

          <footer className="flex flex-col gap-5 border-t border-dashed border-ink/30 pt-5">
            <div className="grid grid-cols-2 gap-3">
              {previous ? (
                <Link
                  href={`/part/${previous.part_number}`}
                  className="index-card-shadow flex min-h-[48px] items-center justify-center border border-ink bg-paper-beige px-3 py-3 text-center font-mono text-xs font-medium transition-transform duration-150 hover:-translate-y-0.5"
                >
                  ← Part Sebelumnya
                </Link>
              ) : (
                <span
                  className="flex min-h-[48px] items-center justify-center border border-dashed border-ink/40 bg-tag-muted/70 px-3 py-3 text-center font-mono text-xs text-ink-muted"
                  aria-disabled="true"
                >
                  ← Part Sebelumnya
                </span>
              )}
              {next ? (
                <Link
                  href={`/part/${next.part_number}`}
                  className="index-card-shadow flex min-h-[48px] items-center justify-center border border-ink bg-paper-beige px-3 py-3 text-center font-mono text-xs font-medium transition-transform duration-150 hover:-translate-y-0.5"
                >
                  Part Selanjutnya →
                </Link>
              ) : (
                <span
                  className="flex min-h-[48px] items-center justify-center border border-dashed border-ink/40 bg-tag-muted/70 px-3 py-3 text-center font-mono text-xs text-ink-muted"
                  aria-disabled="true"
                >
                  Part Selanjutnya →
                </span>
              )}
            </div>

            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={likePart}
                  disabled={liked || likeBusy}
                  aria-pressed={liked}
                  className={`index-card-shadow inline-flex min-h-[48px] items-center gap-2 border border-ink px-4 py-2 font-mono text-xs font-medium ${
                    liked ? "bg-sage/50" : "bg-paper-beige"
                  } disabled:opacity-80`}
                >
                  {liked ? "♥ disukai" : "♡ sukai"}
                  {likeCount != null && <> · {likeCount.toLocaleString("id-ID")}</>}
                </button>
                <button
                  type="button"
                  onClick={sharePart}
                  className="index-card-shadow inline-flex min-h-[48px] items-center border border-ink bg-paper-beige px-4 py-2 font-mono text-xs font-medium"
                >
                  {copied ? "Link tersalin ✓" : "Bagikan part ini"}
                </button>
              </div>
              <QuoteCard partNumber={episode.part_number} />
              {episode.ig_url && (
                <a
                  href={episode.ig_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center px-3 font-mono text-xs font-medium text-ink-muted underline decoration-sage decoration-2 underline-offset-4"
                >
                  Lihat versi menfess di Instagram ↗
                </a>
              )}
              <p className="font-serif text-base italic text-ink-muted">"Ditulis pelan-pelan di sela UAS."</p>
              <AuthorLine />
            </div>
          </footer>

          <Comments partNumber={episode.part_number} />
        </>
      )}
    </main>
  );
}
