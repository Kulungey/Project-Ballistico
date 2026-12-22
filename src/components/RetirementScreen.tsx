import { RotateCcw, Trophy } from 'lucide-react';
import { generateLegacyHeadline, getClubById } from '../game/engine';
import type { SaveData } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface RetirementScreenProps {
  save: SaveData;
  onStartNewCareer: () => void;
}

export function RetirementScreen({ save, onStartNewCareer }: RetirementScreenProps) {
  const { player, log, seasonHistory } = save;
  const club = getClubById(player.clubId);
  const legacyHeadline = generateLegacyHeadline(player);
  const trophies = player.trophies ?? [];

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-8 flex flex-col items-center justify-center">
      <main className="zine-card w-full max-w-[960px] text-[#111111] overflow-hidden">
        {/* Back-Page Newspaper Masthead */}
        <div className="px-6 py-5 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#E5E5E0] tracking-widest">
              SPECIAL BACK-PAGE EDITION · CAREER COMPLETE
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-none mt-1">
              &ldquo;{legacyHeadline}&rdquo;
            </h1>
            <p className="text-xs font-mono text-[#E5E5E0] mt-1.5">
              {player.name} ({player.position}) · Final Club: {club.name} · Age {player.age}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewCareer}
            className="border-2 border-[#F4F3EE] bg-[#F4F3EE] px-5 py-2.5 text-sm font-bold text-[#111111] hover:bg-[#E5E5E0] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            New Career
          </button>
        </div>

        <div className="p-6 sm:p-8 flex flex-col gap-6 bg-white">
          <PlaceholderArtBox label="640x240" className="h-36" />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y-2 border-[#111111]">
            <div>
              <div className="text-xs font-mono text-[#666666]">APPS</div>
              <div className="font-display text-4xl font-bold tabular-nums">{player.appearances}</div>
            </div>
            <div>
              <div className="text-xs font-mono text-[#666666]">GOALS</div>
              <div className="font-display text-4xl font-bold tabular-nums">{player.goals}</div>
            </div>
            <div>
              <div className="text-xs font-mono text-[#666666]">ASSISTS</div>
              <div className="font-display text-4xl font-bold tabular-nums">{player.assists}</div>
            </div>
            <div>
              <div className="text-xs font-mono text-[#666666]">SILVERWARE</div>
              <div className="font-display text-4xl font-bold tabular-nums">{trophies.length}</div>
            </div>
          </div>

          {/* Trophies & Awards */}
          {trophies.length > 0 && (
            <section>
              <h2 className="text-xs font-mono font-bold mb-2 inline-flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                TROPHY CABINET ({trophies.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {trophies.map((t) => (
                  <div key={t.id} className="zine-inset px-3.5 py-2 flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-bold">{t.title}</span>
                    <span className="font-mono text-[#666666]">S{t.season} · {t.detail}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Earned Traits */}
          {(player.traits ?? []).length > 0 && (
            <section>
              <h2 className="text-xs font-mono font-bold mb-2">LEGACY TRAITS</h2>
              <div className="flex flex-wrap gap-1.5">
                {(player.traits ?? []).map((tr) => (
                  <span
                    key={tr.id}
                    className={`border-2 border-[#111111] px-2.5 py-1 text-xs font-mono font-bold ${
                      tr.negative ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE] text-[#111111]'
                    }`}
                  >
                    {tr.label} ({tr.effectText})
                  </span>
                ))}
              </div>
            </section>
          )}

          {seasonHistory.length > 0 && (
            <section>
              <h2 className="text-xs font-mono font-bold mb-2">SEASON RECORD</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                  <thead>
                    <tr className="border-b-2 border-[#111111] text-[#666666]">
                      <th className="py-2 pr-3 font-bold">S</th>
                      <th className="py-2 px-3 font-bold">CLUB</th>
                      <th className="py-2 px-3 font-bold text-right">RANK</th>
                      <th className="py-2 px-3 font-bold text-right">PTS</th>
                      <th className="py-2 pl-3 font-bold text-right">G / A</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111111]/20">
                    {seasonHistory.map((s) => (
                      <tr key={s.season}>
                        <td className="py-2 pr-3">S{s.season}</td>
                        <td className="py-2 px-3 font-sans">{s.clubName}</td>
                        <td className="py-2 px-3 text-right">#{s.finishPosition}</td>
                        <td className="py-2 px-3 text-right">{s.points}</td>
                        <td className="py-2 pl-3 text-right">
                          {s.goals} / {s.assists}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section>
            <h2 className="text-xs font-mono font-bold mb-2">
              CAREER LOG ({log.length})
            </h2>
            <ul className="divide-y divide-[#111111]/20 max-h-60 overflow-y-auto pr-2">
              {log.map((entry, i) => (
                <li key={`${entry.season}-${entry.week}-${i}`} className="py-2 text-xs flex gap-3 leading-relaxed">
                  <span className="font-mono tabular-nums text-[#666666] shrink-0">
                    S{entry.season} W{entry.week} · Age {entry.age}
                  </span>
                  <span className={entry.kind === 'headline' ? 'font-bold' : ''}>{entry.summary}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
