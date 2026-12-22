import { ArrowLeft } from 'lucide-react';
import { WEEKS_PER_SEASON, getClubById, sortLeagueTable } from '../game/engine';
import type { SaveData } from '../game/types';

interface LeagueTableScreenProps {
  save: SaveData;
  onBack: () => void;
}

export function LeagueTableScreen({ save, onBack }: LeagueTableScreenProps) {
  const sorted = sortLeagueTable(save.league);

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-6 flex flex-col items-center justify-center">
      <main className="zine-card w-full max-w-[960px] text-[#111111] overflow-hidden">
        <div className="px-6 py-4 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">LEAGUE TABLE</h1>
            <p className="text-xs font-mono text-[#E5E5E0]">
              Season {save.player.season} · Week {save.player.week} / {WEEKS_PER_SEASON}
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

        <div className="p-4 sm:p-6 overflow-x-auto bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#111111] text-xs font-mono text-[#666666]">
                <th className="py-2.5 px-2 font-bold">#</th>
                <th className="py-2.5 px-3 font-bold">CLUB</th>
                <th className="py-2.5 px-2 font-bold text-right">P</th>
                <th className="py-2.5 px-2 font-bold text-right">W</th>
                <th className="py-2.5 px-2 font-bold text-right">D</th>
                <th className="py-2.5 px-2 font-bold text-right">L</th>
                <th className="py-2.5 px-2 font-bold text-right">GF</th>
                <th className="py-2.5 px-2 font-bold text-right">GA</th>
                <th className="py-2.5 px-2 font-bold text-right">GD</th>
                <th className="py-2.5 px-3 font-bold text-right">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111111]/20 font-mono tabular-nums">
              {sorted.map((row, index) => {
                const club = getClubById(row.clubId);
                const isPlayer = row.clubId === save.player.clubId;
                const gd = row.gf - row.ga;
                return (
                  <tr
                    key={row.clubId}
                    className={isPlayer ? 'bg-[#111111] text-[#F4F3EE] font-bold' : 'text-[#111111]'}
                  >
                    <td className="py-3 px-2">{index + 1}</td>
                    <td className="py-3 px-3 font-sans">
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 border ${
                            isPlayer ? 'border-[#F4F3EE]' : 'border-[#111111] bg-[#E5E5E0]'
                          }`}
                        >
                          {club.code}
                        </span>
                        <span className="truncate">{club.name}</span>
                        {isPlayer && <span className="text-[11px] font-mono">(YOU)</span>}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">{row.played}</td>
                    <td className="py-3 px-2 text-right">{row.won}</td>
                    <td className="py-3 px-2 text-right">{row.drawn}</td>
                    <td className="py-3 px-2 text-right">{row.lost}</td>
                    <td className="py-3 px-2 text-right">{row.gf}</td>
                    <td className="py-3 px-2 text-right">{row.ga}</td>
                    <td className="py-3 px-2 text-right">{gd >= 0 ? `+${gd}` : gd}</td>
                    <td className="py-3 px-3 text-right font-bold">{row.points}</td>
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
