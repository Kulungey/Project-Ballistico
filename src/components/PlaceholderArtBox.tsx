interface PlaceholderArtBoxProps {
  label: string;
  color?: string;
  subtitle?: string;
  className?: string;
}

function extractDimsLabel(raw: string): string {
  const m = raw.match(/(\d{2,4})\s*[x×]\s*(\d{2,4})/i);
  if (m) return `[ ART: ${m[1]}×${m[2]} ]`;
  return '[ ART: 640×360 ]';
}

/**
 * Flat monochrome sketchbook placeholder frame.
 * Zero checkerboards, zero gradients — swap directly with an <img> / TextureRect later.
 */
export function PlaceholderArtBox({
  label,
  className = 'h-48 sm:h-56',
}: PlaceholderArtBoxProps) {
  const dimsLabel = extractDimsLabel(label);

  const isCompact = dimsLabel.includes('256');

  return (
    <div
      className={`relative w-full bg-[#E5E5E0] border-2 border-[#111111] flex flex-col items-center justify-center ${isCompact ? 'px-2' : 'px-6'} text-center select-none ${className}`}
      role="img"
      aria-label={`Placeholder artwork slot ${dimsLabel}`}
    >
      {/* Subtle inner dashed guide border */}
      <span
        className="pointer-events-none absolute inset-2 border border-dashed border-[#111111]/45"
        aria-hidden="true"
      />
      {/* Minimal corner registration ticks */}
      <span className="pointer-events-none absolute top-1 left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#111111]" aria-hidden="true" />
      <span className="pointer-events-none absolute top-1 right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#111111]" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#111111]" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#111111]" aria-hidden="true" />

      <span className={`font-mono ${isCompact ? 'text-[11px] sm:text-xs' : 'text-sm sm:text-base'} font-semibold tracking-wider text-[#111111] whitespace-nowrap`}>
        {dimsLabel}
      </span>
    </div>
  );
}
