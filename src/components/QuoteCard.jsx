import { useEffect, useRef, useState } from "react";

const W = 1080;
const H = 1350;
const MAX_CHARS = 280;

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawQuoteCard(canvas, quote, partNumber) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ink = "#2F342A";
  const inkMuted = "#575D50";
  const sage = "#8B9A6E";

  ctx.fillStyle = "#F7F2EB";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#D8CFC0";
  for (let x = 36; x < W; x += 54) {
    for (let y = 36; y < H; y += 54) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const cardX = 90;
  const cardY = 150;
  const cardW = W - cardX * 2;
  const cardH = H - 300;
  ctx.fillStyle = ink;
  ctx.fillRect(cardX + 14, cardY + 14, cardW, cardH);
  ctx.fillStyle = "#EAE2D6";
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  ctx.save();
  ctx.translate(W / 2, cardY);
  ctx.rotate((-1.5 * Math.PI) / 180);
  ctx.fillStyle = "rgba(139, 154, 110, 0.55)";
  ctx.fillRect(-150, -28, 300, 56);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = inkMuted;
  ctx.font = '500 30px "Spline Sans Mono", monospace';
  ctx.fillText(`@usumfs  •  Part ${partNumber}`, W / 2, cardY + 110);

  const text = quote.trim() || "…";
  const maxTextWidth = cardW - 160;
  let fontSize = 64;
  let lines = [];
  let lineHeight = 0;
  while (fontSize >= 34) {
    ctx.font = `italic 600 ${fontSize}px "Crimson Pro", Georgia, serif`;
    lines = wrapLines(ctx, `“${text}”`, maxTextWidth);
    lineHeight = fontSize * 1.35;
    if (lines.length * lineHeight <= cardH - 430) break;
    fontSize -= 4;
  }
  ctx.fillStyle = ink;
  const blockH = lines.length * lineHeight;
  let y = cardY + cardH / 2 - blockH / 2 + fontSize * 0.85;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += lineHeight;
  }

  const ruleY = cardY + cardH - 230;
  ctx.strokeStyle = sage;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, ruleY);
  ctx.bezierCurveTo(W / 2 - 60, ruleY - 8, W / 2 + 60, ruleY + 8, W / 2 + 150, ruleY);
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '600 44px "Crimson Pro", Georgia, serif';
  ctx.fillText("Dari Halte Linus ke Talenta", W / 2, ruleY + 78);
  ctx.fillStyle = inkMuted;
  ctx.font = '500 28px "Spline Sans Mono", monospace';
  ctx.fillText("@usumfs · ditulis @arieeksm_id", W / 2, ruleY + 132);
}

export default function QuoteCard({ partNumber }) {
  const [open, setOpen] = useState(false);
  const [quote, setQuote] = useState("");
  const [notice, setNotice] = useState("");
  const canvasRef = useRef(null);

  useEffect(() => {
    if (open && canvasRef.current) {
      drawQuoteCard(canvasRef.current, quote, partNumber);
    }
  }, [open, quote, partNumber]);

  function togglePanel() {
    if (!open) {
      const selected = window.getSelection?.().toString().trim() ?? "";
      if (selected) setQuote(selected.slice(0, MAX_CHARS));
      setNotice("");
    }
    setOpen(!open);
  }

  function canvasBlob() {
    return new Promise((resolve) => {
      if (!canvasRef.current) return resolve(null);
      drawQuoteCard(canvasRef.current, quote, partNumber);
      canvasRef.current.toBlob(resolve, "image/png");
    });
  }

  async function download() {
    const blob = await canvasBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kutipan-usumfs-part-${partNumber}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setNotice("Kartu kutipan terunduh.");
  }

  async function share() {
    const blob = await canvasBlob();
    if (!blob) return;
    const file = new File([blob], `kutipan-usumfs-part-${partNumber}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Dari Halte Linus ke Talenta — Part ${partNumber}`,
          text: "Dari Halte Linus ke Talenta (@usumfs)",
        });
        return;
      } catch {
        return;
      }
    }
    await download();
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        onClick={togglePanel}
        aria-expanded={open}
        className="index-card-shadow inline-flex min-h-[48px] items-center border border-ink bg-paper-beige px-4 py-2 font-mono text-xs font-medium"
      >
        {open ? "Tutup kartu kutipan" : "Buat kartu kutipan"}
      </button>

      {open && (
        <div className="index-card-shadow flex w-full flex-col gap-3 border border-ink bg-paper-beige px-4 py-4 text-left">
          <div>
            <label
              htmlFor="kutipan-teks"
              className="mb-1 block font-mono text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Kalimat kutipan
            </label>
            <textarea
              id="kutipan-teks"
              rows="3"
              maxLength={MAX_CHARS}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Seleksi kalimat di cerita sebelum membuka panel ini, atau tulis sendiri di sini…"
              className="min-h-[48px] w-full resize-y border border-ink/50 bg-paper-cream px-3 py-3 font-serif text-base italic leading-relaxed text-ink placeholder:text-ink-muted/60"
            />
            <p className="mt-1 text-right font-mono text-[11px] text-ink-muted">
              {quote.length}/{MAX_CHARS}
            </p>
          </div>

          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="w-full border border-ink/40"
            role="img"
            aria-label="Pratinjau kartu kutipan"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={share}
              disabled={!quote.trim()}
              className="index-card-shadow flex min-h-[48px] flex-1 items-center justify-center border border-ink bg-sage px-4 py-2 font-mono text-xs font-medium disabled:opacity-60"
            >
              Bagikan
            </button>
            <button
              type="button"
              onClick={download}
              disabled={!quote.trim()}
              className="index-card-shadow flex min-h-[48px] flex-1 items-center justify-center border border-ink bg-paper-cream px-4 py-2 font-mono text-xs font-medium disabled:opacity-60"
            >
              Unduh PNG
            </button>
          </div>
          {notice && <p className="text-center text-sm font-semibold text-[#55663f]">{notice}</p>}
        </div>
      )}
    </div>
  );
}
