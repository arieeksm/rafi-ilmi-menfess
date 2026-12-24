import { useEffect, useState } from "react";
import { fetchEpisodes } from "../lib/episodes.js";
import { readingMinutes } from "../lib/content.js";
import { artworkUrl } from "../lib/data.js";
import { Link } from "../lib/router.jsx";
import AuthorLine from "../components/AuthorLine.jsx";

function RecapAccordion({ episodes }) {
  const [open, setOpen] = useState(false);
  const recaps = (episodes ?? []).filter((episode) => episode.part_number <= 5 && episode.status !== "coming_soon");
  return (
    <div data-open={open} className="recap-item folded-corner index-card-shadow border border-ink bg-paper-beige">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="recap-panel"
        className="flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
          className="shrink-0 text-ink-muted"
        >
          <path d="m21.4 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
        </svg>
        <span className="flex-1 font-serif text-[17px] font-semibold">Recap Singkat (Part 1–5)</span>
        <span className="recap-chevron pr-3 text-ink-muted" aria-hidden="true">
          ▾
        </span>
      </button>
      <div id="recap-panel" className="recap-panel">
        <div>
          <div className="space-y-3 border-t border-dashed border-ink/25 px-4 py-4">
            {recaps.length === 0 ? (
              <p className="text-sm leading-relaxed text-ink-muted">Recap belum tersedia.</p>
            ) : (
              recaps.map((episode) => (
                <p key={episode.part_number} className="text-sm leading-relaxed text-ink/90">
                  <span className="mr-2 font-mono text-xs font-medium text-ink-muted">
                    {String(episode.part_number).padStart(2, "0")}
                  </span>
                  <span className="font-serif font-semibold">{episode.title}. </span>
                  {episode.preview_text}
                </p>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EpisodeCard({ episode }) {
  const isSoon = episode.status === "coming_soon";
  const isNew = episode.status === "new";
  const number = String(episode.part_number).padStart(2, "0");

  if (isSoon) {
    return (
      <article className="flex items-start gap-4 border border-dashed border-ink/40 bg-tag-muted/50 px-4 py-4 text-ink-muted">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/40 font-mono text-xs"
        >
          {number}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-base font-semibold leading-snug">{episode.title}</h3>
          {episode.preview_text && <p className="mt-1 font-serif text-[15px] italic">{episode.preview_text}</p>}
        </div>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
          className="mt-1 shrink-0"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </article>
    );
  }

  return (
    <Link
      href={`/part/${episode.part_number}`}
      aria-label={`Baca Part ${episode.part_number}: ${episode.title}`}
      className={`index-card-shadow index-card-shadow-hover relative flex min-h-[48px] items-start gap-4 border border-ink bg-paper-beige px-4 py-4 transition-transform duration-150 hover:-translate-y-0.5 ${
        isNew ? "border-l-[5px] border-l-sage" : ""
      }`}
    >
      {isNew && <span className="washi-tape absolute -top-2 right-8 h-4 w-14 rotate-1" aria-hidden="true" />}
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink font-mono text-xs ${
          isNew ? "bg-sage/60 font-medium" : "bg-paper-cream"
        }`}
      >
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-base font-semibold leading-snug">{episode.title}</h3>
          <span className="shrink-0 pt-0.5 font-mono text-xs font-medium underline decoration-sage decoration-2 underline-offset-4">
            Baca →
          </span>
        </div>
        {isNew && (
          <span className="mt-2 inline-block border border-ink bg-sage/35 px-1.5 py-0.5 font-mono text-[11px] font-medium tracking-wide">
            NEW
          </span>
        )}
        {episode.cover_url && (
          <img
            src={episode.cover_url}
            alt=""
            loading="lazy"
            className="mt-3 aspect-[4/3] w-full border border-ink/30 object-cover"
          />
        )}
        {episode.preview_text && <p className="mt-1.5 text-[13.5px] leading-5 text-ink/85">{episode.preview_text}</p>}
        <p className="mt-2 font-mono text-[11px] text-ink-muted">
          {episode.view_count != null && <>dibaca {episode.view_count.toLocaleString("id-ID")} kali · </>}±
          {readingMinutes(episode.content)} menit baca
          {episode.like_count > 0 && <> · ♥ {episode.like_count.toLocaleString("id-ID")}</>}
        </p>
      </div>
    </Link>
  );
}

export default function Home() {
  const [episodes, setEpisodes] = useState(null);
  const [live, setLive] = useState(true);
  const [lastPart, setLastPart] = useState(null);

  useEffect(() => {
    document.title = "Dari Halte Linus ke Talenta — @usumfs";
    try {
      const saved = Number(localStorage.getItem("usumfs-last-part"));
      if (saved > 0) setLastPart(saved);
    } catch {}
    let cancelled = false;
    fetchEpisodes().then(({ episodes: data, live: isLive }) => {
      if (cancelled) return;
      setEpisodes(data);
      setLive(isLive);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const released = episodes?.filter((episode) => episode.status !== "coming_soon").length ?? 0;
  const totalViews = episodes?.reduce((sum, episode) => sum + (episode.view_count ?? 0), 0) ?? 0;

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-8 px-5 py-8">
      <header className="flex flex-col gap-3">
        <p className="flex items-center gap-2 font-mono text-xs font-medium">
          <span className="h-2 w-2 shrink-0 rounded-full border border-ink bg-sage" aria-hidden="true" />
          @usumfs&nbsp;&nbsp;•&nbsp;&nbsp;On-going
        </p>
        <h1 className="font-serif text-[32px] font-semibold leading-[38px] tracking-[-0.4px]">
          Dari Halte Linus
          <br />
          ke Talenta
        </h1>
        <svg viewBox="0 0 220 8" className="h-2 w-[220px] text-sage" aria-hidden="true">
          <path
            d="M2 5 C 40 2, 80 7, 120 4 S 200 3, 218 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <p className="font-serif text-[15px] italic leading-[23px] text-ink-muted">
          Dua kursi kosong di halte sore itu, dan jarak yang pelan-pelan memendek.
        </p>

        <figure className="polaroid-shadow relative mt-3 border border-ink bg-paper-cream p-3 pb-3">
          <span
            className="washi-tape absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-1"
            aria-hidden="true"
          />
          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden border border-dashed border-ink/45 bg-paper-warm">
            {artworkUrl ? (
              <img src={artworkUrl} alt="Artwork Dari Halte Linus ke Talenta" className="h-full w-full object-cover" />
            ) : (
              <p className="px-6 text-center">
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                  className="mx-auto text-ink-muted"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-4.5-4.5L6 21" />
                </svg>
                <span className="mt-2 block font-serif text-base italic">Artwork coming soon</span>
                <span className="mt-1 block font-mono text-xs text-ink-muted">
                  sketsa halte&nbsp;&nbsp;•&nbsp;&nbsp;4:3
                </span>
              </p>
            )}
          </div>
          <figcaption className="mt-3 flex items-baseline justify-between gap-3 px-1">
            <span className="font-serif text-[15px] italic text-ink-muted">catatan sampul masih di buku sketsa</span>
            <span className="font-mono text-xs text-ink-muted">2026</span>
          </figcaption>
        </figure>
      </header>

      <RecapAccordion episodes={episodes} />

      {lastPart != null &&
        episodes?.some((episode) => episode.part_number === lastPart && episode.status !== "coming_soon") && (
          <Link
            href={`/part/${lastPart}`}
            className="index-card-shadow flex min-h-[48px] items-center justify-center border border-ink bg-sage/35 px-4 py-3 font-mono text-xs font-medium"
          >
            Lanjut baca Part {lastPart} →
          </Link>
        )}

      <section aria-labelledby="arsip-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="arsip-heading" className="font-mono text-xs font-medium uppercase tracking-[.18em] text-ink-muted">
            Arsip Menfess
          </h2>
          {episodes && (
            <span className="border border-ink/40 bg-paper-cream px-2 py-1 font-mono text-xs">
              {released} / {episodes.length} rilis
            </span>
          )}
        </div>
        {totalViews > 0 && (
          <p className="mt-2 font-mono text-[11px] text-ink-muted">
            sudah dibaca {totalViews.toLocaleString("id-ID")} kali
          </p>
        )}

        {episodes === null ? (
          <div className="mt-4 space-y-3" aria-label="Memuat episode">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[104px] animate-pulse border border-ink/30 bg-paper-beige/60" />
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {episodes.map((episode) => (
              <EpisodeCard key={episode.id} episode={episode} />
            ))}
          </div>
        )}

        {!live && episodes !== null && (
          <p className="mt-4 border border-dashed border-ink/40 px-3 py-2 text-center font-mono text-[11px] text-ink-muted">
            data placeholder — supabase belum tersambung
          </p>
        )}
      </section>

      <footer className="border-t border-dashed border-ink/30 pt-6 text-center">
        <p className="font-serif text-base italic">"Ditulis pelan-pelan di sela UAS."</p>
        <AuthorLine />
        <a
          href="https://www.instagram.com/usumfs/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-[48px] items-center px-3 font-mono text-xs font-medium underline decoration-sage decoration-2 underline-offset-4"
        >
          Kembali ke @usumfs
        </a>
      </footer>
    </main>
  );
}
