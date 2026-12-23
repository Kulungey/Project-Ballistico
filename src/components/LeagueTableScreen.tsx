import { useState } from 'react';
import {
  WEEKS_PER_SEASON,
  getClubById,
  getClubManagerMood,
  getEffectiveClubOvr,
  getNextFixtureForClub,
  sortLeagueTable,
} from '../game/engine';
import { CONTINENTAL_FROZEN_BADGE, CUPS_FROZEN_BADGE } from '../game/fixtures';
import type { SaveData } from '../game/types';

interface LeagueTableScreenProps {
  save: SaveData;
  onBack: () => void;
}

export function LeagueTableScreen({ save, onBack }: LeagueTableScreenProps) {
  const sorted = sortLeagueTable(save.league);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  const selectedRow = selectedClubId ? sorted.find((r) => r.clubId === selectedClubId) : null;
  const selectedRank = selectedClubId ? sorted.findIndex((r) => r.clubId === selectedClubId) + 1 : 0;
  const selectedClub = selectedClubId ? getClubById(selectedClubId) : null;
  const selectedEff = selectedClub ? getEffectiveClubOvr(selectedClub, save.clubStates?.[selectedClub.id]) : null;
  const nextClubFix = selectedClubId ? getNextFixtureForClub(save.fixtures, selectedClubId) : null;

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-6 flex flex-col items-center justify-center">
      <main className="zine-modal w-full max-w-[980px] text-[#111111] overflow-hidden animate-reveal-up">
        <div className="px-6 py-3.5 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">LEAGUE TABLE (20 CLUBS)</h1>
            <p className="text-[11px] font-mono text-[#E6E4DC]">
              Season {save.player.season} / Week {save.player.week} of {WEEKS_PER_SEASON} — Click any club for its dossier card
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

        <div className="px-6 py-2 border-b border-[#111111] bg-[#E6E4DC] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold">
          <span>{CUPS_FROZEN_BADGE}  /  {CONTINENTAL_FROZEN_BADGE}</span>
          <span className="text-[#9A9890]">DIVIDERS: TOP 4 / BOTTOM 3 RELEGATION</span>
        </div>

        {/* Inline Club Card — zero nested modal */}
        {selectedClub && selectedRow && selectedEff && (
          <div className="border-b border-[#111111] bg-[#E6E4DC] px-6 py-3.5 flex flex-wrap items-start justify-between gap-4 animate-reveal-up">
            <div>
              <div className="font-mono text-[10px] font-bold">
                #{selectedRank} / {selectedClub.code} / {selectedClub.stadium ?? 'Municipal Ground'}
                {selectedEff.isMeltdown && (
                  <span className="ml-2 bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 text-[9px]">
                    [MELTDOWN]
                  </span>
                )}
              </div>
              <div className="font-display text-3xl font-bold leading-tight">{selectedClub.name}</div>
              <div className="font-mono text-xs mt-1">
                W-D-L: <strong>{selectedRow.won}-{selectedRow.drawn}-{selectedRow.lost}</strong> / EFF OVR: <strong>{selectedEff.effectiveOvr}</strong> (BASE {selectedEff.baseOvr}) / MORALE: <strong>{selectedEff.morale}</strong> / MOM: <strong>{selectedEff.momentum >= 0 ? `+${selectedEff.momentum}` : selectedEff.momentum}</strong>
              </div>
              <div className="font-mono text-xs mt-0.5">
                Manager: <strong>{selectedClub.manager ?? 'Gaffer'}</strong> ({getClubManagerMood(selectedRow, selectedRank)}) / Top Scorer: <strong>{selectedClub.topScorer ?? 'Club #9'}</strong>
              </div>
            </div>
            <div className="text-right font-mono text-xs flex flex-col items-end gap-1.5">
              {nextClubFix ? (
                <div>
                  <span className="text-[10px] text-[#9A9890] block">NEXT FIXTURE</span>
                  <strong>
                    {getClubById(nextClubFix.homeClubId).code} vs {getClubById(nextClubFix.awayClubId).code} ({nextClubFix.dateLabel})
                  </strong>
                  {nextClubFix.rivalryTier === 'BITTER' && (
                    <span className="ml-2 bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 text-[9px] font-bold">
                      [BITTER RIVALS]
                    </span>
                  )}
                  {nextClubFix.rivalryTier === 'MODERATE' && (
                    <span className="ml-2 border border-[#111111] px-1.5 py-0.5 text-[9px] font-bold">
                      [GRUDGE]
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-[10px] text-[#9A9890]">Next club tie pending schedule draw.</span>
              )}
              <button
                type="button"
                onClick={() => setSelectedClubId(null)}
                className="zine-btn px-2.5 py-0.5 text-[10px] font-bold"
              >
                DISMISS
              </button>
            </div>
          </div>
        )}

        <div className="max-h-[62vh] overflow-auto px-4 sm:px-5 py-3 bg-[#F4F3EE]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#111111] text-[10px] font-mono text-[#9A9890]">
                <th className="py-1.5 px-2 font-bold">#</th>
                <th className="py-1.5 px-3 font-bold">CLUB</th>
                <th className="py-1.5 px-2 font-bold text-right">P</th>
                <th className="py-1.5 px-2 font-bold text-right">W</th>
                <th className="py-1.5 px-2 font-bold text-right">D</th>
                <th className="py-1.5 px-2 font-bold text-right">L</th>
                <th className="py-1.5 px-2 font-bold text-right">GF</th>
                <th className="py-1.5 px-2 font-bold text-right">GA</th>
                <th className="py-1.5 px-2 font-bold text-right">GD</th>
                <th className="py-1.5 px-3 font-bold text-right">PTS</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {sorted.map((row, index) => {
                const club = getClubById(row.clubId);
                const eff = getEffectiveClubOvr(club, save.clubStates?.[club.id]);
                const isPlayer = row.clubId === save.player.clubId;
                const isSelected = row.clubId === selectedClubId;
                const gd = row.gf - row.ga;
                const dividerTop = index === sorted.length - 3 ? 'border-t-2 border-t-[#111111]' : 'border-t border-t-[#111111]/15';
                const dividerBottom = index === 3 ? 'border-b-2 border-b-[#111111]' : '';
                return (
                  <tr
                    key={row.clubId}
                    onClick={() => setSelectedClubId((prev) => (prev === row.clubId ? null : row.clubId))}
                    className={`cursor-pointer transition-colors ${dividerTop} ${dividerBottom} ${
                      isPlayer || isSelected
                        ? 'bg-[#111111] text-[#F4F3EE] font-bold'
                        : 'text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE]'
                    }`}
                  >
                    <td className="py-1.5 px-2">{index + 1}</td>
                    <td className="py-1.5 px-3 font-sans">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-1 py-0.5 border border-current">
                          {club.code}
                        </span>
                        <span className="truncate">{club.name}</span>
                        {isPlayer && <span className="text-[9px] font-mono">(YOU)</span>}
                        {eff.isMeltdown && (
                          <span className="text-[9px] font-mono border border-current px-1">
                            MELTDOWN
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-right">{row.played}</td>
                    <td className="py-1.5 px-2 text-right">{row.won}</td>
                    <td className="py-1.5 px-2 text-right">{row.drawn}</td>
                    <td className="py-1.5 px-2 text-right">{row.lost}</td>
                    <td className="py-1.5 px-2 text-right">{row.gf}</td>
                    <td className="py-1.5 px-2 text-right">{row.ga}</td>
                    <td className="py-1.5 px-2 text-right">{gd >= 0 ? `+${gd}` : gd}</td>
                    <td className="py-1.5 px-3 text-right font-bold">{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
