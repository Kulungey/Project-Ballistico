import { formatSigned } from '../../game/engine';
import type { SundayBackPageData } from '../../game/types';

interface SundayBackPageProps {
  data: SundayBackPageData;
  playerName: string;
  clubName: string;
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

/**
 * Printed Sunday Back Page tabloid front in B&W aged newsprint + hand-circled rating.
 */
export function SundayBackPage({ data, playerName, clubName }: SundayBackPageProps) {
  const mastheadAccent =
    data.tone === 'red'
      ? 'bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'
      : 'bg-[#f6f2e8] text-[#161513]';

  const ratingStampCls =
    data.tone === 'red'
      ? 'sketch-stamp sketch-stamp-red crt-bloom-red'
      : 'sketch-stamp crt-bloom-stamp';

  const posDelta =
    typeof data.leaguePosBefore === 'number' && typeof data.leaguePosAfter === 'number'
      ? data.leaguePosBefore - data.leaguePosAfter
      : null;

  return (
    <article className="sketch-card bg-[#f6f2e8] text-[#161513] overflow-hidden">
      {/* Tabloid Masthead */}
      <div className="px-4 py-1.5 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px] font-bold">
        <span className="crt-bloom-ink">THE BALLISTICO SUNDAY SPORT · BACK PAGE EDITION</span>
        <div className="flex items-center gap-2">
          {typeof data.leaguePosAfter === 'number' && (
            <span
              className={`px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                posDelta !== null && posDelta < 0
                  ? 'bg-[#9e1b1b] text-[#f6f2e8]'
                  : 'bg-[#f6f2e8] text-[#161513]'
              }`}
            >
              TABLE: {posDelta !== null && posDelta > 0 ? '▲ ' : posDelta !== null && posDelta < 0 ? '▼ ' : '= '}
              {ordinal(data.leaguePosAfter)}
            </span>
          )}
          <span className={`px-1.5 py-0.5 ${mastheadAccent}`}>{data.kicker}</span>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3">
        {/* Giant Headline + Ink Rating Stamp */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#161513] pb-3">
          <div className="flex-1 min-w-[220px]">
            <div className="font-mono text-[10px] font-bold text-[#57534a] mb-1">
              {data.scoreline} · {clubName.toUpperCase()} · {playerName.toUpperCase()}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-[0.95] tracking-tight">
              {data.headline}
            </h2>
            <p className="font-mono text-[11px] text-[#161513] mt-1.5">{data.subhead}</p>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className={`${ratingStampCls} font-hand text-2xl px-3 py-1 animate-stamp-slam tabular-nums`}>
              {data.rating !== null ? `${data.rating.toFixed(1)} / 10` : 'DNP'}
            </div>
            <div className="flex items-center gap-1 font-mono text-[9.5px] font-bold tabular-nums">
              <span
                className={`px-1.5 py-0.5 border border-[#161513] ${
                  data.heatDelta < 0
                    ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#9e1b1b] crt-bloom-red'
                    : 'bg-[#161513] text-[#f6f2e8]'
                }`}
              >
                HEAT {formatSigned(data.heatDelta)}
              </span>
              <span className="px-1.5 py-0.5 border border-[#161513] bg-[#e3dac6] text-[#161513]">
                FAME {formatSigned(data.fameDelta)}
              </span>
            </div>
          </div>
        </div>

        {/* Tunnel Mic Pull-Quote (when answered) */}
        {data.tunnelMicQuote && (
          <div className="border-2 border-[#161513] bg-[#fdfbf5] px-3 py-2 flex flex-col gap-0.5">
            <div className="font-mono text-[9px] font-bold uppercase text-[#57534a]">
              TUNNEL MIC QUOTE ({(data.tunnelMicTone ?? 'MEDIA_TRAINED').replace('_', ' ')})
            </div>
            <p className="font-display text-sm font-bold italic text-[#161513]">
              “{data.tunnelMicQuote}”
            </p>
          </div>
        )}

        {/* Noticeboard Mission Progress Update */}
        {data.missionUpdate && (
          <div className="bg-[#161513] text-[#f6f2e8] px-3 py-1.5 font-mono text-[10.5px] font-bold crt-bloom-ink">
            ▸ {data.missionUpdate}
          </div>
        )}

        {/* Midweek Prep Verdict */}
        <div className="border border-[#161513] bg-[#e3dac6] px-3 py-2 font-mono text-[10.5px] font-bold">
          {data.prepVerdict}
        </div>

        {/* Manager & Rival Quotes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <blockquote className="border-l-[3px] border-[#161513] bg-[#f6f2e8] pl-3 py-1">
            <div className="font-mono text-[9px] font-bold text-[#57534a] mb-0.5">TOUCHLINE VERDICT</div>
            <p className="italic leading-snug">{data.managerQuote}</p>
          </blockquote>
          <blockquote className="border-l-[3px] border-[#57534a] bg-[#f6f2e8] pl-3 py-1">
            <div className="font-mono text-[9px] font-bold text-[#57534a] mb-0.5">RIVAL REACTION</div>
            <p className="italic leading-snug">{data.rivalQuote}</p>
          </blockquote>
        </div>
      </div>
    </article>
  );
}
