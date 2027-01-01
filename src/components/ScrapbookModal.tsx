import { useEffect, useState } from 'react';
import type { Club, SaveData } from '../game/types';
import { evaluateCareerLadder } from '../game/state/compass';
import { getScrapbookHonors } from '../game/state/scrapbook';

interface ScrapbookModalProps {
  open: boolean;
  save: SaveData;
  clubs: Club[];
  fineFeedback: string | null;
  onResolveFine: (fineId: string, action: 'PAY' | 'REFUSE') => void;
  onClose: () => void;
}

type ScrapbookTab = 'CUTTINGS' | 'CHANT' | 'FINES' | 'HONORS';

export function ScrapbookModal({
  open,
  save,
  clubs,
  fineFeedback,
  onResolveFine,
  onClose,
}: ScrapbookModalProps) {
  const [tab, setTab] = useState<ScrapbookTab>('CUTTINGS');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const player = save.player;
  const club = clubs.find((c) => c.id === player.clubId);
  const cuttings = player.scrapbookCuttings ?? [];
  const fines = player.activeFines ?? [];
  const unpaidCount = fines.filter((f) => f.status === 'UNPAID').length;
  const ladder = evaluateCareerLadder(player);
  const honors = getScrapbookHonors(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Career Scrapbook"
    >
      <div className="sketch-modal w-full max-w-[780px] max-h-[86vh] flex flex-col bg-[#f6f2e8] text-[#161513] overflow-hidden animate-reveal-up">
        {/* Header */}
        <div className="px-5 py-3 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-4 crt-surface">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-widest opacity-75">
              PRESS ARCHIVE · TERRACE FOLKLORE · CAPTAIN’S FINE TIN
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight crt-bloom-ink">
              {player.name.toUpperCase()} — CAREER SCRAPBOOK
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#f6f2e8] px-2.5 py-1 font-mono text-[10px] font-bold hover:bg-[#f6f2e8] hover:text-[#161513]"
          >
            [ESC]
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2 bg-[#e3dac6] border-b-2 border-[#161513] flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'CUTTINGS', label: `TABLOID CUTTINGS (${cuttings.length}/12)` },
              { id: 'CHANT', label: `TERRACE CHANT ${player.terraceChant ? '♪' : '(LOCKED)'}` },
              { id: 'FINES', label: `FINES LEDGER${unpaidCount > 0 ? ` (${unpaidCount} DUE)` : ''}` },
              { id: 'HONORS', label: 'HONORS & BESTS' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                tab === t.id
                  ? 'sketch-btn-primary px-3 py-1 font-mono text-[10px] font-bold'
                  : 'sketch-btn px-3 py-1 font-mono text-[10px] font-semibold'
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'CUTTINGS' && (
            <div className="flex flex-col gap-3">
              {cuttings.length === 0 ? (
                <div className="sketch-box-flat p-6 text-center font-mono text-xs text-[#57534a]">
                  Scrapbook pages are blank. Play your first Match Day to clip Sunday Sport back pages here.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {cuttings.map((cut) => (
                    <article
                      key={cut.id}
                      className={`sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col gap-1.5 ${
                        cut.tone === 'red' ? 'border-[#9e1b1b]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[9px] uppercase text-[#57534a]">
                        <span>S{cut.season} · WK {cut.week} · {cut.kicker}</span>
                        {cut.rating !== null && (
                          <span className="font-bold text-[#161513]">{cut.rating.toFixed(1)}</span>
                        )}
                      </div>
                      <h3
                        className={`font-display text-sm font-bold leading-snug ${
                          cut.tone === 'red' ? 'text-[#9e1b1b]' : 'text-[#161513]'
                        }`}
                      >
                        {cut.headline}
                      </h3>
                      <p className="font-sans text-[11px] text-[#57534a] leading-snug">
                        {cut.subhead}
                      </p>
                      <div className="pt-1 border-t border-[#161513]/20 font-mono text-[10px] font-bold">
                        FT: {cut.scoreline}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'CHANT' && (
            <div className="flex flex-col gap-4">
              {player.terraceChant ? (
                <div className="sketch-box bg-[#161513] text-[#f6f2e8] p-5 flex flex-col gap-3 crt-bloom-chalk">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase opacity-80">
                    <span>{club?.name ?? 'CLUB'} AWAY END HYMN SHEET</span>
                    <span>UNLOCKED S{player.terraceChant.seasonUnlocked} WK {player.terraceChant.weekUnlocked}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold tracking-tight crt-bloom-ink">
                    ♪ {player.terraceChant.title}
                  </h3>
                  <div className="border-l-2 border-[#f6f2e8]/60 pl-4 py-1 flex flex-col gap-1.5 font-display text-base italic">
                    {player.terraceChant.lines.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider opacity-80">
                    TRIGGERED BY: {player.terraceChant.unlockedReason}
                  </div>
                </div>
              ) : (
                <div className="sketch-box-flat p-5 bg-[#fdfbf5] flex flex-col gap-2">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#57534a]">
                    TERRACE CHANT LOCKED
                  </div>
                  <h3 className="font-display text-lg font-bold">
                    Earn Your Name on the North Stand Songsheet
                  </h3>
                  <p className="font-sans text-xs text-[#57534a]">
                    Reach Career Ladder Rung 4 (<strong>Club Cult Hero</strong>), win a Derby with a goal/assist, or score a senior Hat-Trick to unlock your custom parody terrace chant — sung live in the Match Day Tunnel!
                  </p>
                  <div className="mt-2 font-mono text-[11px]">
                    Current Cult Hero Points: <strong>{honors.cultHeroPoints}</strong> · Current Rung: <strong>{ladder.rung}/5 ({ladder.title})</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'FINES' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between font-mono text-[11px] bg-[#ebe3d0] px-3 py-2 border border-[#161513]">
                <span>CAPTAIN’S DRESSING-ROOM FINES BOARD</span>
                <span className="font-bold">CASH ON HAND: £{player.cash}</span>
              </div>
              {fineFeedback && (
                <div className="border-2 border-[#161513] bg-[#fdfbf5] px-3 py-2 font-mono text-xs font-semibold">
                  {fineFeedback}
                </div>
              )}
              {fines.length === 0 ? (
                <div className="sketch-box-flat p-6 text-center font-mono text-xs text-[#57534a]">
                  Clean sheet on the skipper’s whiteboard. No loud boots, viral bad fades, or 3 AM casino fines yet.
                </div>
              ) : (
                fines.map((fine) => (
                  <div
                    key={fine.id}
                    className={`sketch-box-flat p-3 bg-[#fdfbf5] flex flex-wrap items-center justify-between gap-3 ${
                      fine.status === 'UNPAID' ? 'border-[#9e1b1b]' : ''
                    }`}
                  >
                    <div>
                      <div className="font-mono text-[10px] text-[#57534a]">
                        WK {fine.week} · STATUS: <strong className={fine.status === 'UNPAID' ? 'text-[#9e1b1b]' : ''}>{fine.status}</strong>
                      </div>
                      <div className="font-display text-sm font-bold">
                        £{fine.amount} — {fine.reason}
                      </div>
                    </div>
                    {fine.status === 'UNPAID' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onResolveFine(fine.id, 'PAY')}
                          className="sketch-btn-primary px-3 py-1 font-mono text-[10px] font-bold"
                        >
                          PAY £{fine.amount} (+Respect)
                        </button>
                        <button
                          type="button"
                          onClick={() => onResolveFine(fine.id, 'REFUSE')}
                          className="sketch-btn-red px-3 py-1 font-mono text-[10px] font-bold"
                        >
                          REFUSE (-Respect)
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 border border-[#161513]">
                        {fine.status === 'PAID' ? 'PAID IN FULL' : 'BEEF LOGGED'}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'HONORS' && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: 'CAREER LADDER', val: `${ladder.rung}/5 · ${ladder.title}` },
                { label: 'BEST MATCH RATING', val: honors.bestMatchRating > 0 ? honors.bestMatchRating.toFixed(1) : '—' },
                { label: 'DERBY RECORD', val: `${honors.derbyWins}W – ${honors.derbyLosses}L` },
                { label: 'MISSIONS CLEARED', val: String(honors.completedMissions) },
                { label: 'CULT HERO PTS', val: String(honors.cultHeroPoints) },
                { label: 'FINES PAID TO KITTY', val: `£${honors.totalFinesPaid}` },
                { label: 'CAREER GOALS / ASSISTS', val: `${player.goals}G / ${player.assists}A` },
                { label: 'SILVERWARE & AWARDS', val: String(honors.trophiesCount) },
                { label: 'BOOT ROOM STUDS', val: (player.studSetup ?? 'STANDARD').replace('_', ' ') },
              ].map((stat) => (
                <div key={stat.label} className="sketch-box-flat p-3 bg-[#fdfbf5]">
                  <div className="font-mono text-[9px] font-bold uppercase text-[#57534a]">
                    {stat.label}
                  </div>
                  <div className="font-display text-base font-bold mt-1 text-[#161513]">
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
