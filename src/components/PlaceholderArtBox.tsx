interface PlaceholderArtBoxProps {
  label: string;
  className?: string;
}

function formatPlateCaption(raw: string): string {
  const cleaned = raw.trim();
  if (/^FIG\.\s*\d+/i.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  const match = cleaned.match(/(\d{2,4})\s*[x×]\s*(\d{2,4})/i);
  if (match) {
    return `FIG. 01 / PLATE ${match[1]}x${match[2]}`;
  }
  return `FIG. 01 / ${cleaned.toUpperCase().slice(0, 24) || 'PITCH THREE'}`;
}

/**
 * Flat newsprint plate frame: #E6E4DC fill, 1px solid #111111 border,
 * tiny bottom-left monospace plate caption. Zero gradients, zero checkerboards.
 */
export function PlaceholderArtBox({
  label,
  className = 'h-40',
}: PlaceholderArtBoxProps) {
  const caption = formatPlateCaption(label);

  return (
    <div
      className={`relative w-full bg-[#E6E4DC] border border-[#111111] select-none overflow-hidden ${className}`}
      role="img"
      aria-label={caption}
    >
      {/* Hairline inner registration corners */}
      <span
        className="pointer-events-none absolute top-1.5 left-1.5 h-2 w-2 border-t border-l border-[#111111]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute top-1.5 right-1.5 h-2 w-2 border-t border-r border-[#111111]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute bottom-1.5 right-1.5 h-2 w-2 border-b border-r border-[#111111]"
        aria-hidden="true"
      />

      {/* Tiny bottom-left monospace plate caption */}
      <span className="absolute bottom-1.5 left-2 font-mono text-[10px] tracking-wider text-[#111111] leading-none">
        {caption}
      </span>
    </div>
  );
}
