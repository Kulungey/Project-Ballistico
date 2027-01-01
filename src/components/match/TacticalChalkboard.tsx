import type { MatchTempo } from '../../game/types';

export type ChalkZone = 'LEFT_WING' | 'BOX' | 'MIDFIELD' | 'RIGHT_WING' | 'DEFENSE';

interface TacticalChalkboardProps {
  zone: ChalkZone;
  minute: number;
  pitchPressure: number;
  tempo: MatchTempo;
  homeCode: string;
  awayCode: string;
  isDerby?: boolean;
  isBallistico?: boolean;
  momentTitle?: string;
}

const ZONE_COORDS: Record<ChalkZone, { x: number; y: number; tx: number; ty: number; label: string }> = {
  DEFENSE: { x: 82, y: 80, tx: 165, ty: 78, label: 'OWN BOX · LAST-DITCH' },
  MIDFIELD: { x: 180, y: 80, tx: 260, ty: 65, label: 'CENTER CIRCLE · ENGINE ROOM' },
  LEFT_WING: { x: 245, y: 34, tx: 318, ty: 72, label: 'LEFT TOUCHLINE · CUT INSIDE' },
  RIGHT_WING: { x: 245, y: 126, tx: 318, ty: 88, label: 'RIGHT CHANNEL · OVERLAP' },
  BOX: { x: 292, y: 80, tx: 346, ty: 80, label: '18-YARD BOX · DANGER ZONE' },
};

/**
 * Hand-drawn monochrome Tactical Chalkboard SVG pitch.
 * Crisp white chalk strokes on charcoal slate; muted red biro only for heated derby tension.
 */
export function TacticalChalkboard({
  zone,
  minute,
  pitchPressure,
  tempo,
  homeCode,
  awayCode,
  isDerby = false,
  isBallistico = false,
  momentTitle,
}: TacticalChalkboardProps) {
  const coords = ZONE_COORDS[zone];
  const accentColor = tempo === 'HEATED' || isDerby ? '#d98c8c' : '#f6f2e8';
  const ballX = Math.max(28, Math.min(332, Math.round(28 + (pitchPressure / 100) * 304)));

  return (
    <div className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] overflow-hidden flex flex-col crt-surface crt-bloom-chalk">
      <div className="px-3 py-1 bg-[#161513] border-b border-[#f6f2e8]/25 flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
        <span className="truncate crt-bloom-ink">
          CHALKBOARD · {momentTitle ? momentTitle.toUpperCase() : coords.label}
        </span>
        <span className="shrink-0 flex items-center gap-1.5 tabular-nums">
          <span
            className={`px-1.5 py-0.5 text-[8.5px] ${
              tempo === 'HEATED'
                ? 'bg-[#9e1b1b] text-[#f6f2e8]'
                : isBallistico
                  ? 'bg-[#f6f2e8] text-[#161513]'
                  : 'border border-[#f6f2e8]/50 text-[#f6f2e8]'
            }`}
          >
            {isBallistico ? 'BALLISTICO' : tempo}
          </span>
          <span>{minute}&apos;</span>
        </span>
      </div>

      <div className="relative px-2 py-2 bg-[#1c1b18]">
        <svg
          viewBox="0 0 360 160"
          className="w-full h-32 sm:h-36 block"
          role="img"
          aria-label={`Tactical chalkboard pitch showing ${coords.label} at minute ${minute}`}
        >
          {/* Chalk pitch outline */}
          <rect x="14" y="12" width="332" height="136" fill="none" stroke="#f6f2e8" strokeOpacity="0.65" strokeWidth="1.6" />
          {/* Halfway line & center circle */}
          <line x1="180" y1="12" x2="180" y2="148" stroke="#f6f2e8" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx="180" cy="80" r="24" fill="none" stroke="#f6f2e8" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx="180" cy="80" r="2" fill="#f6f2e8" />
          {/* Left penalty box */}
          <rect x="14" y="42" width="52" height="76" fill="none" stroke="#f6f2e8" strokeOpacity="0.5" strokeWidth="1.2" />
          <rect x="14" y="60" width="18" height="40" fill="none" stroke="#f6f2e8" strokeOpacity="0.4" strokeWidth="1" />
          {/* Right penalty box */}
          <rect x="294" y="42" width="52" height="76" fill="none" stroke="#f6f2e8" strokeOpacity="0.5" strokeWidth="1.2" />
          <rect x="328" y="60" width="18" height="40" fill="none" stroke="#f6f2e8" strokeOpacity="0.4" strokeWidth="1" />

          {/* Side club chalk tags */}
          <text x="22" y="26" fill="#f6f2e8" fillOpacity="0.55" fontSize="9" fontFamily="monospace" fontWeight="bold">
            {homeCode}
          </text>
          <text x="316" y="26" fill="#f6f2e8" fillOpacity="0.55" fontSize="9" fontFamily="monospace" fontWeight="bold">
            {awayCode}
          </text>

          {/* Tactical X / O opposition chalk marks */}
          <g stroke="#f6f2e8" strokeOpacity="0.45" strokeWidth="1.4">
            <line x1="252" y1="52" x2="260" y2="60" />
            <line x1="260" y1="52" x2="252" y2="60" />
            <line x1="266" y1="98" x2="274" y2="106" />
            <line x1="274" y1="98" x2="266" y2="106" />
            <line x1="304" y1="74" x2="312" y2="82" />
            <line x1="312" y1="74" x2="304" y2="82" />
          </g>

          {/* Active zone pulse ring */}
          <circle
            cx={coords.x}
            cy={coords.y}
            r="22"
            fill={accentColor}
            fillOpacity="0.14"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          {/* Chalk trajectory arrow */}
          <path
            d={`M ${coords.x} ${coords.y} Q ${(coords.x + coords.tx) / 2} ${coords.y - 16} ${coords.tx} ${coords.ty}`}
            fill="none"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeDasharray="6 4"
          />
          <circle cx={coords.tx} cy={coords.ty} r="4" fill={accentColor} />

          {/* Player marker (O) */}
          <circle
            cx={coords.x}
            cy={coords.y}
            r="7"
            fill="#161513"
            stroke={accentColor}
            strokeWidth="2.2"
          />
          <text
            x={coords.x}
            y={coords.y + 3}
            textAnchor="middle"
            fill={accentColor}
            fontSize="8"
            fontFamily="monospace"
            fontWeight="bold"
          >
            YOU
          </text>

          {/* Live momentum pressure dot along bottom rail */}
          <line x1="28" y1="154" x2="332" y2="154" stroke="#f6f2e8" strokeOpacity="0.25" strokeWidth="2" />
          <circle cx={ballX} cy="154" r="3.5" fill={accentColor} />
        </svg>
      </div>
    </div>
  );
}
