import { CAREER_TAG_DEFS, getHeatValue, getHeatZoneMeta } from '../../game/engine';
import type { PlayerState } from '../../game/types';

interface HeatPendulumProps {
  player: PlayerState;
  compact?: boolean;
}

/**
 * Monochrome-base Heat / Tilt Pendulum (-100 ON TILT -> 0 STEADY -> +100 BALLISTICO MODE).
 * Strict B&W aged paper ink, with muted biro red (#9e1b1b) reserved ONLY for On Tilt danger.
 */
export function HeatPendulum({ player, compact = false }: HeatPendulumProps) {
  const heat = getHeatValue(player);
  const meta = getHeatZoneMeta(heat);
  const pct = Math.max(2, Math.min(98, Math.round(((heat + 100) / 200) * 100)));
  const tags = (player.careerTags ?? []).slice(0, 3);

  const badgeClass =
    meta.tone === 'red'
      ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#9e1b1b]'
      : meta.tone === 'gold'
        ? 'bg-[#161513] text-[#f6f2e8] border-[#161513]'
        : 'bg-[#e3dac6] text-[#161513] border-[#161513]';

  const markerBg =
    meta.tone === 'red'
      ? 'bg-[#9e1b1b] border-[#161513]'
      : 'bg-[#161513] border-[#f6f2e8]';

  return (
    <div
      className={`border-2 border-[#161513] bg-[#f6f2e8] ${compact ? 'px-2.5 py-1.5' : 'px-3 py-2'} flex flex-col gap-1.5`}
    >
      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
        <div className="flex items-center gap-1.5">
          <span className="font-bold tracking-wider">HEAT PENDULUM</span>
          <span className={`px-1.5 py-0.5 text-[9px] font-bold border ${badgeClass}`}>
            {meta.label}
          </span>
        </div>
        <span className="font-bold tabular-nums">
          {heat > 0 ? `+${heat}` : heat}
        </span>
      </div>

      {/* Track */}
      <div className="relative h-3 border border-[#161513] bg-[#e3dac6] flex overflow-hidden">
        <div className="w-[20%] h-full bg-[#9e1b1b]/20 border-r border-dashed border-[#161513]/45" />
        <div className="flex-1 h-full relative">
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#161513]/50" />
        </div>
        <div className="w-[20%] h-full sketch-hatch border-l border-dashed border-[#161513]/45" />
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 border-2 transition-all duration-300 ${markerBg}`}
          style={{ left: `${pct}%` }}
          aria-label={`Heat level ${heat}`}
        />
      </div>

      <div className="flex items-center justify-between font-mono text-[8.5px] text-[#57534a]">
        <span className={meta.tone === 'red' ? 'text-[#9e1b1b] font-bold' : ''}>-100 TILT</span>
        <span className="truncate px-1 text-[#161513]">{meta.pitchNote}</span>
        <span className={meta.tone === 'gold' ? 'bg-[#161513] text-[#f6f2e8] px-1 font-bold' : ''}>
          +100 BALLISTICO
        </span>
      </div>

      {!compact && tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-0.5 border-t border-[#161513]/20">
          {tags.map((tid) => {
            const def = CAREER_TAG_DEFS[tid];
            if (!def) return null;
            return (
              <span
                key={tid}
                title={def.summary}
                className={`px-1.5 py-0.5 font-mono text-[8.5px] font-bold border border-[#161513] ${
                  def.tone === 'red'
                    ? 'bg-[#9e1b1b] text-[#f6f2e8]'
                    : def.tone === 'gold'
                      ? 'bg-[#161513] text-[#f6f2e8]'
                      : 'bg-[#e3dac6] text-[#161513]'
                }`}
              >
                {def.label.toUpperCase()}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
