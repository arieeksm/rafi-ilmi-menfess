export default function AuthorLine() {
  return (
    <p className="font-mono text-[11px] font-normal leading-relaxed text-ink-muted">
      ditulis oleh{" "}
      <a
        href="https://instagram.com/arieeksm_id"
        target="_blank"
        rel="noopener noreferrer"
        className="-mx-1 -my-[14px] inline-block px-1 py-[14px] underline decoration-sage/70 underline-offset-4"
      >
        @arieeksm_id
      </a>{" "}
      · terbit di{" "}
      <a
        href="https://instagram.com/usumfs"
        target="_blank"
        rel="noopener noreferrer"
        className="-mx-1 -my-[14px] inline-block px-1 py-[14px] underline decoration-sage/70 underline-offset-4"
      >
        @usumfs
      </a>
    </p>
  );
}
