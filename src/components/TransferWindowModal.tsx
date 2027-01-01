import { useState } from 'react';
import {
  formatSigned,
  getClubById,
  resolveDeadlineCounterOffer,
  type DeadlineCounterResult,
} from '../game/engine';
import { playBustBuzz, playCritFanfare, playStampThud } from '../game/sound';
import type { PlayerState, SeasonAwardSummary, TransferOffer } from '../game/types';

interface TransferWindowModalProps {
  summary: SeasonAwardSummary;
  offers: TransferOffer[];
  player?: PlayerState;
  sfxEnabled?: boolean;
  onPickOffer: (offer: TransferOffer) => void;
}

type DeadlineBeat = 'RUMOUR_MILL' | 'COUNTER_OFFER' | 'DEADLINE_SLAM';

export function TransferWindowModal({
  summary,
  offers,
  player,
  sfxEnabled = false,
  onPickOffer,
}: TransferWindowModalProps) {
  const [beat, setBeat] = useState<DeadlineBeat>('RUMOUR_MILL');
  const [selectedOffer, setSelectedOffer] = useState<TransferOffer | null>(null);
  const [counterResult, setCounterResult] = useState<DeadlineCounterResult | null>(null);

  const activeOffer = counterResult?.offer ?? selectedOffer;
  const activeClub = activeOffer ? getClubById(activeOffer.clubId) : null;

  const beatClock =
    beat === 'RUMOUR_MILL'
      ? '18:00 · RUMOUR MILL'
      : beat === 'COUNTER_OFFER'
        ? '21:30 · AGENT COUNTER-OFFER'
        : '22:55 · 11 PM DEADLINE SLAM';

  const handleShortlist = (offer: TransferOffer) => {
    setSelectedOffer(offer);
    setCounterResult(null);
    playStampThud(sfxEnabled);
    setBeat('COUNTER_OFFER');
  };

  const handlePushCounter = () => {
    if (!selectedOffer) return;
    if (!player) {
      setBeat('DEADLINE_SLAM');
      return;
    }
    const res = resolveDeadlineCounterOffer(player, selectedOffer);
    setCounterResult(res);
    if (res.tier === 'CRIT') playCritFanfare(sfxEnabled);
    else if (res.tier === 'COLLAPSED') playBustBuzz(sfxEnabled);
    else playStampThud(sfxEnabled);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-window-title"
    >
      <div className="sketch-modal w-full max-w-[780px] max-h-[92vh] overflow-y-auto text-[#161513] animate-reveal-up">
        <header className="px-6 py-4 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#161513]">
          <div>
            <div className="text-[10px] font-mono font-bold text-[#e3dac6]">
              END OF SEASON {summary.season} · TRANSFER DEADLINE DAY
            </div>
            <h2 id="transfer-window-title" className="font-display text-3xl font-bold tracking-tight leading-none mt-1">
              {beat === 'RUMOUR_MILL'
                ? 'DEADLINE DAY · RUMOUR MILL'
                : beat === 'COUNTER_OFFER'
                  ? 'AGENT BOARDROOM STANDOFF'
                  : '11 PM FAX MACHINE SLAM'}
            </h2>
          </div>
          <span className="px-2.5 py-1 font-mono text-[10px] font-bold border border-[#f6f2e8] bg-[#f6f2e8] text-[#161513]">
            {beatClock}
          </span>
        </header>

        {/* 3-Beat Progress Rail */}
        <div className="grid grid-cols-3 border-b-2 border-[#161513] bg-[#e3dac6] font-mono text-[10px] font-bold">
          {([
            { id: 'RUMOUR_MILL', label: '1. 18:00 RUMOUR MILL' },
            { id: 'COUNTER_OFFER', label: '2. 21:30 AGENT COUNTER' },
            { id: 'DEADLINE_SLAM', label: '3. 22:55 SIGN & FAX' },
          ] as const).map((step) => (
            <div
              key={step.id}
              className={`px-3 py-1.5 border-r border-[#161513] last:border-r-0 ${
                beat === step.id ? 'bg-[#161513] text-[#f6f2e8]' : 'text-[#57534a]'
              }`}
            >
              {step.label}
            </div>
          ))}
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-4 bg-[#f6f2e8]">
          {beat === 'RUMOUR_MILL' && (
            <>
              <div className="border-2 border-[#161513] bg-[#e3dac6] p-3.5">
                <div className="text-[10px] font-mono font-bold text-[#57534a]">SEASON WRAP · BACK PAGE</div>
                <div className="font-display text-2xl font-bold leading-tight mt-0.5">
                  {summary.headline}
                </div>
                <div className="text-xs font-mono text-[#161513] mt-1">
                  {summary.clubName} finished #{summary.finishPosition} ({summary.points} pts)
                </div>
              </div>

              {summary.awards.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {summary.awards.map((award) => (
                    <div
                      key={award.id}
                      className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] px-3.5 py-2"
                    >
                      <div className="font-display text-lg font-bold leading-none">{award.title.toUpperCase()}</div>
                      <div className="text-[10px] font-mono text-[#e3dac6] mt-0.5">{award.detail}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1 border-t-2 border-[#161513]">
                <h3 className="text-[11px] font-mono font-bold">BEAT 1 · SHORTLIST YOUR DESTINATION CLUB</h3>
                <div className="flex flex-col gap-2">
                  {offers.map((offer) => {
                    const club = getClubById(offer.clubId);
                    return (
                      <button
                        key={offer.id}
                        type="button"
                        onClick={() => handleShortlist(offer)}
                        className="sketch-btn w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-xl font-bold">{offer.title}</span>
                            <span className="border border-[#161513] bg-[#e3dac6] px-1.5 py-0.5 font-mono text-[9.5px] font-bold">
                              {offer.tag}
                            </span>
                            {offer.wageOffer && (
                              <span className="border border-[#161513] bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 font-mono text-[9.5px] font-bold">
                                £{offer.wageOffer}/WK
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#57534a] mt-0.5">
                            {offer.pitch} ({club.code} · ATT {club.attack} · DEF {club.defense})
                          </p>
                          {offer.scoutingReason && (
                            <p className="font-mono text-[10px] font-bold text-[#161513] mt-1">
                              SCOUT NOTE: {offer.scoutingReason}
                            </p>
                          )}
                        </div>
                        <span className="font-mono text-xs font-bold shrink-0">SHORTLIST ▸</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {beat === 'COUNTER_OFFER' && activeOffer && activeClub && (
            <div className="flex flex-col gap-4">
              <div className="border-2 border-[#161513] bg-[#e3dac6] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] font-bold text-[#57534a]">SHORTLISTED OFFER</div>
                  <div className="font-display text-3xl font-bold leading-none mt-0.5">
                    {activeOffer.title} ({activeClub.code})
                  </div>
                  <div className="font-mono text-xs font-bold mt-1">
                    WAGE: £{activeOffer.wageOffer ?? 260}/WK · TRUST {formatSigned(activeOffer.approvalDelta)}
                  </div>
                </div>
                <span className="sketch-stamp text-xs">{activeOffer.tag}</span>
              </div>

              {!counterResult ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playStampThud(sfxEnabled);
                      setBeat('DEADLINE_SLAM');
                    }}
                    className="sketch-btn p-4 text-left flex flex-col gap-1"
                  >
                    <span className="font-mono text-[10px] font-bold text-[#57534a]">SAFE ROUTE</span>
                    <span className="font-display text-2xl font-bold">▸ ACCEPT OFFER AS-IS</span>
                    <span className="text-xs text-[#57534a]">
                      Lock £{activeOffer.wageOffer ?? 260}/wk cleanly with zero chairman friction.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePushCounter}
                    className="sketch-btn sketch-hatch p-4 text-left flex flex-col gap-1"
                  >
                    <span className="font-mono text-[10px] font-bold">HIGH-STAKES D20 CHECK</span>
                    <span className="font-display text-2xl font-bold">▸ PUSH FOR MORE</span>
                    <span className="text-xs">
                      Agent plays hardball using Fame &amp; Composure (+£65 to +£140/wk, or chairman shaves £55/wk!).
                    </span>
                  </button>
                </div>
              ) : (
                <div
                  className={`border-2 p-4 flex flex-col gap-2.5 ${
                    counterResult.tier === 'COLLAPSED'
                      ? 'border-[#9e1b1b] bg-[#9e1b1b]/10'
                      : 'border-[#161513] bg-[#e3dac6]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tabular-nums">
                      D20 ({counterResult.rolled}) + BONUS ({formatSigned(counterResult.bonus)}) = {counterResult.total} vs DC {counterResult.dc}
                    </span>
                    <span
                      className={`text-sm animate-stamp-slam ${
                        counterResult.tier === 'COLLAPSED'
                          ? 'sketch-stamp sketch-stamp-red'
                          : 'sketch-stamp'
                      }`}
                    >
                      {counterResult.tier === 'CRIT'
                        ? 'AGENT MASTERCLASS'
                        : counterResult.tier === 'COLLAPSED'
                          ? 'BLUFF CALLED'
                          : 'COUNTER ACCEPTED'}
                    </span>
                  </div>
                  <p className="text-sm font-bold">{counterResult.headline}</p>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        playStampThud(sfxEnabled);
                        setBeat('DEADLINE_SLAM');
                      }}
                      className="sketch-btn-primary px-5 py-2 font-mono text-xs font-bold"
                    >
                      ▸ HEAD TO 11 PM FAX ROOM
                    </button>
                  </div>
                </div>
              )}

              {!counterResult && (
                <button
                  type="button"
                  onClick={() => setBeat('RUMOUR_MILL')}
                  className="font-mono text-[10px] font-bold underline self-start text-[#57534a] hover:text-[#161513]"
                >
                  ← Back to Other Club Offers
                </button>
              )}
            </div>
          )}

          {beat === 'DEADLINE_SLAM' && activeOffer && activeClub && (
            <div className="sketch-card bg-[#f6f2e8] p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#161513] pb-3">
                <div>
                  <div className="font-mono text-[10px] font-bold text-[#57534a]">
                    22:55 · FIVE MINUTES UNTIL WINDOW SLAMS SHUT
                  </div>
                  <h3 className="font-display text-4xl font-bold leading-none mt-1">
                    OFFICIAL CONTRACT · {activeClub.name.toUpperCase()}
                  </h3>
                </div>
                <span className="sketch-stamp text-sm animate-stamp-slam">
                  £{activeOffer.wageOffer ?? 260}/WK
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
                <div className="border border-[#161513] bg-[#e3dac6] p-2.5">
                  <div className="text-[9.5px] text-[#57534a]">ROLE TAG</div>
                  <div className="font-bold mt-0.5">{activeOffer.tag}</div>
                </div>
                <div className="border border-[#161513] bg-[#e3dac6] p-2.5">
                  <div className="text-[9.5px] text-[#57534a]">CLUB STRENGTH</div>
                  <div className="font-bold mt-0.5">ATT {activeClub.attack} · DEF {activeClub.defense}</div>
                </div>
                <div className="border border-[#161513] bg-[#e3dac6] p-2.5">
                  <div className="text-[9.5px] text-[#57534a]">STARTING TRUST</div>
                  <div className="font-bold mt-0.5">{formatSigned(activeOffer.approvalDelta)}</div>
                </div>
              </div>

              <p className="text-sm italic text-[#161513]">
                &ldquo;{activeOffer.pitch}&rdquo;
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-[#161513]">
                <span className="font-mono text-[10px] font-bold text-[#57534a]">
                  FAX MACHINE HUMMING · PEN POISED ON LINE 4
                </span>
                <button
                  type="button"
                  onClick={() => onPickOffer(activeOffer)}
                  className="sketch-btn-primary px-6 py-2.5 font-display text-xl font-bold tracking-wider"
                >
                  ▸ SIGN BEFORE 11 PM FAX SHUTS
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
