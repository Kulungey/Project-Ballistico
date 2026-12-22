import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getClubById } from '../game/engine';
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
      <main className="zine-card w-full max-w-[1040px] text-[#111111] overflow-hidden">
        <div className="px-6 py-4 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              SEASON {save.player.season} FIXTURES
            </h1>
            <p className="text-xs font-mono text-[#E5E5E0]">
              {club.name} ·{' '}
              {save.euroCompetition
                ? `${save.euroCompetition} (${save.euroCompetition === 'UCL' ? 'Wed' : 'Thu · No-Sat EPL + ≥2d buffer'})`
                : 'Domestic EPL only'}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="border-2 border-[#F4F3EE] px-4 py-2 text-sm font-semibold text-[#F4F3EE] hover:bg-[#2B2B2B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
        </div>

        <div className="px-6 pt-4 pb-3 border-b-2 border-[#111111] bg-[#F4F3EE] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(['ALL', 'EPL', 'EUROPE'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={
                  filter === tab
                    ? 'zine-btn-ink px-3.5 py-1.5 text-xs font-mono font-bold'
                    : 'zine-btn px-3.5 py-1.5 text-xs font-mono font-semibold'
                }
              >
                {tab === 'ALL' ? `ALL (${save.fixtures.length})` : tab === 'EPL' ? 'EPL' : 'EUROPE'}
              </button>
            ))}
          </div>

          <p className="text-xs font-mono text-[#666666]">
            Wed UCL · Thu UEL (≥2d rest buffer) · Sat/Sun/Mon EPL
          </p>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-4 sm:px-6 py-3 bg-white">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm font-mono text-[#666666]">
              No European fixtures scheduled for {club.name}.
            </p>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#111111] text-xs font-mono text-[#666666]">
                  <th className="py-2 pr-3 font-bold">DATE</th>
                  <th className="py-2 px-2 font-bold">COMP</th>
                  <th className="py-2 px-3 font-bold">FIXTURE</th>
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
                      className={isToday || isNext ? 'bg-[#E5E5E0] font-semibold' : ''}
                    >
                      <td className="py-2.5 pr-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        {fix.dateLabel}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-xs font-bold">
                        {fix.competition}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#111111]">
                          {home.name} vs {away.name}
                        </div>
                        {options.showScheduleRules && (
                          <div className="text-[11px] font-mono text-[#666666]">
                            {fix.restRuleTag ? `[${fix.restRuleTag}] ` : ''}
                            {fix.scheduleNote}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-[#666666]">
                        {fix.kickoff}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {fix.played ? (
                          <span className="font-bold">
                            {fix.homeGoals}-{fix.awayGoals}
                            {fix.playerPlayed && fix.playerRating !== undefined && (
                              <span className="ml-2 text-[#666666]">
                                ({fix.playerRating.toFixed(1)})
                              </span>
                            )}
                          </span>
                        ) : isToday ? (
                          <span className="font-bold underline">TODAY</span>
                        ) : (
                          <span className="text-[#666666]">—</span>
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
