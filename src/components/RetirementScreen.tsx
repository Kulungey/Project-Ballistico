import {
  buildLegacyCardSummary,
  evaluateCareerLadder,
  generateLegacyHeadline,
  getClubById,
  getScrapbookHonors,
} from '../game/engine';
import type { SaveData } from '../game/types';

interface RetirementScreenProps {
  save: SaveData;
  onStartNewCareer: () => void;
}

export function RetirementScreen({ save, onStartNewCareer }: RetirementScreenProps) {
  const { player, log, seasonHistory } = save;
  const club = getClubById(player.clubId);
  const legacyHeadline = generateLegacyHeadline(player);
  const legacyCard = buildLegacyCardSummary(player);
  const ladder = evaluateCareerLadder(player);
  const honors = getScrapbookHonors(save);
  const trophies = player.trophies ?? [];

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-8 flex flex-col items-center justify-center">
      <main className="sketch-modal w-full max-w-[960px] text-[#161513] overflow-hidden">
        <div className="px-6 py-5 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#e3dac6] tracking-widest">
              SPECIAL BACK-PAGE EDITION / LEGACY CARD: {legacyCard.grade} / LADDER: {ladder.title.toUpperCase()}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-none mt-1 crt-bloom-ink">
              {legacyHeadline}
            </h1>
            <p className="text-xs font-mono text-[#e3dac6] mt-1.5">
              {player.name} ({legacyCard.archetypeLabel} · {legacyCard.frameLabel}) / Final Club: {club.name} / Agent: {legacyCard.agentLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewCareer}
            className="border-2 border-[#f6f2e8] bg-[#f6f2e8] px-5 py-2.5 text-sm font-bold text-[#161513] hover:bg-[#e3dac6] whitespace-nowrap shrink-0"
          >
            New Career ▸
          </button>
        </div>

        <div className="p-6 sm:p-8 flex flex-col gap-6 bg-[#f6f2e8]">
          <div className="border-2 border-[#161513] bg-[#e3dac6] px-4 py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <span><strong>VERDICT:</strong> &ldquo;{legacyCard.epitaph}&rdquo;</span>
            <span className="sketch-stamp crt-bloom-stamp text-xs">{legacyCard.grade}</span>
          </div>

          {player.terraceChant && (
            <div className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] px-4 py-3 crt-bloom-chalk">
              <div className="font-mono text-[9.5px] uppercase opacity-75">
                ♪ IMMORTALIZED TERRACE CHANT — {player.terraceChant.title}
              </div>
              <p className="font-display text-sm italic mt-1 crt-bloom-ink">
                {player.terraceChant.lines.join(' / ')}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y-2 border-[#161513]">
            <div>
              <div className="text-[10px] font-mono text-[#57534a]">APPS / BEST RATING</div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {player.appearances} / {honors.bestMatchRating > 0 ? honors.bestMatchRating.toFixed(1) : '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-[#57534a]">GOALS ({legacyCard.goalsPerApp}/G)</div>
              <div className="font-display text-3xl font-bold tabular-nums">{player.goals}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-[#57534a]">DERBY RECORD</div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {honors.derbyWins}W–{honors.derbyLosses}L
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-[#57534a]">MISSIONS / FINES PAID</div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {honors.completedMissions} / £{honors.totalFinesPaid}
              </div>
            </div>
          </div>

          {trophies.length > 0 && (
            <section>
              <h2 className="text-xs font-mono font-bold mb-2">
                TROPHY CABINET ({trophies.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {trophies.map((t) => (
                  <div key={t.id} className="border border-[#161513] bg-[#e3dac6] px-3.5 py-2 flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-bold">{t.title}</span>
                    <span className="font-mono text-[#57534a]">S{t.season} / {t.detail}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(player.traits ?? []).length > 0 && (
            <section>
              <h2 className="text-xs font-mono font-bold mb-2">LEGACY TRAITS</h2>
              <div className="flex flex-wrap gap-1.5">
                {(player.traits ?? []).map((tr) => (
                  <span
                    key={tr.id}
                    className={`border border-[#161513] px-2.5 py-1 text-xs font-mono font-bold ${
                      tr.negative ? 'bg-[#161513] text-[#f6f2e8]' : 'bg-[#e3dac6] text-[#161513]'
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
                    <tr className="border-b-2 border-[#161513] text-[#57534a]">
                      <th className="py-2 pr-3 font-bold">S</th>
                      <th className="py-2 px-3 font-bold">CLUB</th>
                      <th className="py-2 px-3 font-bold text-right">RANK</th>
                      <th className="py-2 px-3 font-bold text-right">PTS</th>
                      <th className="py-2 pl-3 font-bold text-right">G / A</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#161513]/20">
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
            <ul className="divide-y divide-[#161513]/20 max-h-60 overflow-y-auto pr-2">
              {log.map((entry, i) => (
                <li key={`${entry.season}-${entry.week}-${i}`} className="py-2 text-xs flex gap-3 leading-relaxed">
                  <span className="font-mono tabular-nums text-[#57534a] shrink-0">
                    S{entry.season} W{entry.week} / Age {entry.age}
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
