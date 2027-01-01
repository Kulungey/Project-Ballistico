import type { Club, SaveData } from '../../game/types';
import {
  buildRollingMonthStrip,
  evaluateCareerLadder,
  getPinnedDramaSticky,
} from '../../game/state/compass';

interface CompassStripProps {
  save: SaveData;
  clubs: Club[];
  onOpenScrapbook?: () => void;
}

export function CompassStrip({ save, clubs, onOpenScrapbook }: CompassStripProps) {
  const slots = buildRollingMonthStrip(save, clubs);
  const ladder = evaluateCareerLadder(save.player);
  const mission = save.player.noticeboardMission;
  const sticky = getPinnedDramaSticky(save, clubs);

  const weeksLeft = mission ? Math.max(0, mission.deadlineWeek - save.player.week) : 0;

  return (
    <section className="flex flex-col gap-1.5" aria-label="Career Compass and Noticeboard">
      {/* Row 1: 5-Week Rolling Fixture Strip */}
      <div className="sketch-box bg-[#f6f2e8] px-2.5 py-1.5 flex items-center gap-2">
        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#57534a] shrink-0">
          5-WK STRIP
        </span>
        <div className="grid grid-cols-5 gap-1.5 flex-1 min-w-0">
          {slots.map((slot) => {
            const isNow = slot.status === 'NOW';
            const isAnchorRed = slot.anchorTag === 'DERBY!' || slot.anchorTag === 'DEADLINE';
            return (
              <div
                key={slot.week}
                className={`px-1.5 py-1 border text-center leading-tight ${
                  isNow
                    ? 'bg-[#161513] text-[#f6f2e8] border-[#161513]'
                    : slot.status === 'PAST'
                      ? 'bg-[#e3dac6] text-[#161513] border-[#161513]/40'
                      : 'bg-[#fdfbf5] text-[#161513] border-[#161513]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[9px] font-bold">
                  <span className={isNow ? 'crt-bloom-ink' : ''}>WK {slot.week}</span>
                  {slot.anchorTag ? (
                    <span
                      className={`px-1 text-[8px] font-bold uppercase ${
                        isAnchorRed
                          ? 'bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'
                          : isNow
                            ? 'bg-[#f6f2e8] text-[#161513]'
                            : 'bg-[#161513] text-[#f6f2e8]'
                      }`}
                    >
                      {slot.anchorTag}
                    </span>
                  ) : isNow ? (
                    <span className="text-[8px] uppercase opacity-80">NOW</span>
                  ) : null}
                </div>
                <div className="font-mono text-[10px] font-bold truncate mt-0.5 tabular-nums">
                  {slot.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: Noticeboard Mission + 5-Rung Career Ladder side-by-side */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5">
        {/* Gaffer's Noticeboard */}
        <div className="md:col-span-7 sketch-box-flat bg-[#fdfbf5] px-2.5 py-1.5 flex flex-col justify-between gap-1">
          {mission ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase shrink-0 crt-bloom-ink">
                    NOTICEBOARD · {mission.issuer}
                  </span>
                  <span className="font-display text-xs font-bold truncate text-[#161513]">
                    {mission.title}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0 font-mono text-[10px] font-bold tabular-nums">
                  {Array.from({ length: mission.target }).map((_, i) => (
                    <span
                      key={i}
                      className={`inline-block w-2.5 h-2.5 border border-[#161513] ${
                        i < mission.progress ? 'bg-[#161513]' : 'bg-transparent'
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-[#161513]">
                    {mission.progress}/{mission.target}
                  </span>
                  <span className="text-[#57534a]">· {weeksLeft}w left</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 text-[10px] font-mono leading-tight">
                <span className="text-[#161513] truncate">{mission.description}</span>
                <span className="text-[#57534a] shrink-0">
                  WIN: <strong className="text-[#161513]">{mission.rewardText.split('·')[0].trim()}</strong>
                  {' · '}FAIL: <strong className="text-[#9e1b1b]">{mission.consequenceText.split('·')[0].trim()}</strong>
                </span>
              </div>
            </>
          ) : (
            <div className="font-mono text-[10px] text-[#57534a]">
              Noticeboard clear — new Gaffer directive posts after matchday.
            </div>
          )}
        </div>

        {/* 5-Rung Career Ladder */}
        <div className="md:col-span-5 sketch-box-flat bg-[#f6f2e8] px-2.5 py-1.5 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-mono text-[9px] font-bold uppercase text-[#57534a]">
              LADDER {ladder.rung}/5
            </span>
            <span className="font-display text-xs font-bold text-[#161513] truncate">
              {ladder.title}
            </span>
            <div className="flex items-center gap-0.5 shrink-0" aria-label={`Rung ${ladder.rung} of 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`w-2.5 h-2 border border-[#161513] ${
                    n <= ladder.rung ? 'bg-[#161513]' : 'bg-[#fdfbf5]'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 font-mono text-[9px] text-[#57534a] leading-tight">
            {ladder.nextRequirements.length > 0 ? (
              <span className="truncate">
                NEXT ({ladder.nextTitle}): {ladder.nextRequirements.join(' · ')}
              </span>
            ) : (
              <span className="font-bold text-[#161513]">TOP RUNG REACHED — LIVING LEGEND</span>
            )}
            {ladder.unlockedChant && onOpenScrapbook && (
              <button
                type="button"
                onClick={onOpenScrapbook}
                className="shrink-0 underline font-bold text-[#161513] hover:opacity-75"
              >
                CHANT ♪
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Row 3 (Conditional): Pinned Active Drama Sticky Note */}
      {sticky && (
        <div
          className={`px-2.5 py-1 border-2 flex items-center justify-between gap-2 font-mono text-[10px] leading-tight -rotate-[0.35deg] ${
            sticky.urgent
              ? 'border-[#9e1b1b] bg-[#fdfbf5] text-[#161513] crt-bloom-red'
              : 'border-[#161513] bg-[#ebe3d0] text-[#161513]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-1.5 py-0.5 text-[8px] font-bold uppercase shrink-0 ${
                sticky.urgent ? 'bg-[#9e1b1b] text-[#f6f2e8]' : 'bg-[#161513] text-[#f6f2e8]'
              }`}
            >
              {sticky.label}
            </span>
            <span className="truncate font-semibold">{sticky.text}</span>
          </div>
          {sticky.label === 'FINES BOARD' && onOpenScrapbook && (
            <button
              type="button"
              onClick={onOpenScrapbook}
              className="shrink-0 border border-[#9e1b1b] text-[#9e1b1b] px-1.5 py-0.5 text-[9px] font-bold hover:bg-[#9e1b1b] hover:text-[#f6f2e8]"
            >
              SETTLE →
            </button>
          )}
        </div>
      )}
    </section>
  );
}
