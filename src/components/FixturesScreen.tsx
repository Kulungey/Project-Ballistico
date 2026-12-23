import { useState } from 'react';
import { getClubById } from '../game/engine';
import { CONTINENTAL_FROZEN_BADGE, CUPS_FROZEN_BADGE } from '../game/fixtures';
import type { Fixture, GameOptions, SaveData } from '../game/types';

interface FixturesScreenProps {
  save: SaveData;
  options: GameOptions;
  onBack: () => void;
}

type FilterMode = 'ALL' | 'EPL' | 'EUROPE';

export function FixturesScreen({ save, options, onBack }: FixturesScreenProps) {
  const [filter, setFilter] = useState<FilterMode>('ALL');

  const filtered: Fixture[] = save.fixtures.filter((f) => {
    if (filter === 'EPL') return f.competition === 'EPL';
    if (filter === 'EUROPE') return f.competition === 'UCL' || f.competition === 'UEL';
    return true;
  });

  const club = getClubById(save.player.clubId);

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-6 flex flex-col items-center justify-center">
      <main className="zine-modal w-full max-w-[1040px] text-[#111111] overflow-hidden animate-reveal-up">
        <div className="px-6 py-3.5 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              SEASON {save.player.season} FIXTURES
            </h1>
            <p className="text-[11px] font-mono text-[#E6E4DC]">
              {club.name} / 38-Week EPL Round-Robin / {CUPS_FROZEN_BADGE}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="border border-[#F4F3EE] px-4 py-1.5 font-mono text-xs font-bold text-[#F4F3EE] hover:bg-[#2b2b2b]"
          >
            [ESC] BACK
          </button>
        </div>

        <div className="px-6 py-2.5 border-b border-[#111111] bg-[#E6E4DC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(['ALL', 'EPL', 'EUROPE'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={
                  filter === tab
                    ? 'zine-btn-ink px-3 py-1 font-mono text-[11px] font-bold'
                    : 'zine-btn px-3 py-1 font-mono text-[11px] font-semibold'
                }
              >
                {tab === 'ALL' ? `ALL (${save.fixtures.length})` : tab}
              </button>
            ))}
          </div>
          <p className="text-[10px] font-mono text-[#9A9890]">
            DERBY = +1 DC &amp; 2x Trust swing / WINDY &amp; HEAVY = +1 Passing DC
          </p>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-4 sm:px-6 py-3 bg-[#F4F3EE]">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-xs font-mono text-[#9A9890]">
              {CONTINENTAL_FROZEN_BADGE} — UCL and Europa League are paused for v0.2.1.
            </p>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#111111] text-[10px] font-mono text-[#9A9890]">
                  <th className="py-2 pr-3 font-bold">DATE</th>
                  <th className="py-2 px-2 font-bold">COMP</th>
                  <th className="py-2 px-3 font-bold">FIXTURE</th>
                  <th className="py-2 px-2 font-bold">WX</th>
                  <th className="py-2 px-2 font-bold text-right">KO</th>
                  <th className="py-2 pl-3 font-bold text-right">RESULT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]/20">
                {filtered.map((fix) => {
                  const home = getClubById(fix.homeClubId);
                  const away = getClubById(fix.awayClubId);
                  const isToday = !fix.played && fix.dayIndex === save.player.dayIndex;
                  const isNext =
                    !fix.played &&
                    fix.dayIndex === save.fixtures.find((f) => !f.played)?.dayIndex;
                  return (
                    <tr
                      key={fix.id}
                      className={`hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors ${
                        isToday || isNext ? 'bg-[#E6E4DC] font-semibold' : ''
                      }`}
                    >
                      <td className="py-2 pr-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        {fix.dateLabel}
                      </td>
                      <td className="py-2 px-2 font-mono text-xs font-bold">
                        {fix.competition}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-semibold flex flex-wrap items-center gap-2">
                          <span>{home.name} vs {away.name}</span>
                          {fix.rivalryTier === 'BITTER' && (
                            <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-mono text-[9px] font-bold">
                              [BITTER RIVALS]
                            </span>
                          )}
                          {fix.rivalryTier === 'MODERATE' && (
                            <span className="border border-current px-1.5 py-0.5 font-mono text-[9px] font-bold">
                              [GRUDGE]
                            </span>
                          )}
                        </div>
                        {options.showScheduleRules && (
                          <div className="text-[10px] font-mono opacity-75">
                            {fix.restRuleTag ? `[${fix.restRuleTag}] ` : ''}
                            {fix.scheduleNote}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2 font-mono text-[10px]">{fix.weather ?? 'DRY'}</td>
                      <td className="py-2 px-2 text-right font-mono text-xs tabular-nums opacity-75">
                        {fix.kickoff}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {fix.played ? (
                          <span className="font-bold">
                            {fix.homeGoals}-{fix.awayGoals}
                            {fix.playerPlayed && fix.playerRating !== undefined && (
                              <span className="ml-1.5 opacity-70">({fix.playerRating.toFixed(1)})</span>
                            )}
                          </span>
                        ) : isToday ? (
                          <span className="font-bold underline">TODAY</span>
                        ) : (
                          <span className="opacity-50">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
