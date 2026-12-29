export function parseContent(content) {
  const blocks = [];
  const lines = String(content ?? "").split("\n");
  let paragraph = [];
  let dm = null;

  const flushParagraph = () => {
    const text = paragraph.join(" ").trim();
    if (text) blocks.push({ type: "paragraph", text });
    paragraph = [];
  };

  const flushDm = () => {
    if (dm && dm.messages.length > 0) blocks.push(dm);
    dm = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.toLowerCase() === "[dm]") {
      flushParagraph();
      flushDm();
      dm = { type: "dm", messages: [] };
      continue;
    }
    if (line.toLowerCase() === "[/dm]") {
      flushDm();
      continue;
    }
    if (dm) {
      if (!line) continue;
      const right = line.startsWith(">");
      const body = right ? line.slice(1).trim() : line;
      const match = body.match(/^(@?[\w.]+(?: [\w.]+)?)\s*:\s*(.*)$/);
      if (match) {
        dm.messages.push({ name: match[1], text: match[2], side: right ? "right" : "left" });
      } else if (dm.messages.length > 0) {
        dm.messages[dm.messages.length - 1].text += ` ${body}`;
      }
      continue;
    }
    const imgMatch = line.match(/^\[img:([^\]|]+)(?:\|([^\]]*))?\]$/i);
    if (imgMatch) {
      flushParagraph();
      blocks.push({ type: "image", src: imgMatch[1].trim(), alt: (imgMatch[2] ?? "").trim() });
      continue;
    }
    if (line === "---") {
      flushParagraph();
      blocks.push({ type: "divider" });
      continue;
    }
    if (!line) {
      flushParagraph();
      continue;
    }
    paragraph.push(line);
  }

  flushParagraph();
  flushDm();
  return blocks;
}

export function readingMinutes(content) {
  const words = String(content ?? "")
    .replace(/\[\/?dm\]/gi, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}
