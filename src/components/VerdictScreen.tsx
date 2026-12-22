import type { ContractVerdictResult, SaveData } from '../game/types';
import { getClubById } from '../game/engine';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface VerdictScreenProps {
  save: SaveData;
  verdict: ContractVerdictResult;
  onContinueCareer: () => void;
  onNewCareer: () => void;
}

/**
 * End-of-season / demo Contract Review Verdict Screen.
 * Three grounded outcomes: PRO CONTRACT OFFERED, LOAN SPELL / EXTENSION, RELEASED.
 */
export function VerdictScreen({
  save,
  verdict,
  onContinueCareer,
  onNewCareer,
}: VerdictScreenProps) {
  const club = getClubById(save.player.clubId);
  const figLabel =
    verdict.verdict === 'PRO_CONTRACT'
      ? 'FIG. 01 / FIRST TEAM LOCKER'
      : verdict.verdict === 'LOAN_EXTENSION'
        ? 'FIG. 02 / OFFICE CORRIDOR'
        : 'FIG. 03 / ROUTE 44 BUS';

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 py-8 flex flex-col items-center justify-center">
      <main className="zine-modal w-full max-w-[780px] text-[#111111] overflow-hidden animate-reveal-up">
        <header className="px-6 py-4 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              END OF SEASON {save.player.season - 1} / CONTRACT REVIEW
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight leading-none mt-1">
              {verdict.title}
            </h1>
          </div>
          <span className="border border-[#F4F3EE] px-3 py-1 font-mono text-xs font-bold animate-stamp-settle">
            {verdict.stamp}
          </span>
        </header>

        <div className="p-6 flex flex-col gap-5 bg-[#F4F3EE]">
          <PlaceholderArtBox label={figLabel} className="h-36" />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
            <div className="border border-[#111111] bg-[#E6E4DC] p-3">
              <div className="text-[10px] text-[#9A9890]">TRUST</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.managerTrust}</div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-3">
              <div className="text-[10px] text-[#9A9890]">COHESION</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.teamCohesion}</div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-3">
              <div className="text-[10px] text-[#9A9890]">AVG RATING</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.avgRating.toFixed(1)}</div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-3">
              <div className="text-[10px] text-[#9A9890]">DERBY PTS</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.derbyPoints}</div>
            </div>
          </div>

          <div className="border-t border-b border-[#111111] py-4 flex flex-col gap-2">
            <div className="font-mono text-[11px] font-bold">
              {save.player.name.toUpperCase()} / {club.name.toUpperCase()} / {verdict.metrics.goals}G {verdict.metrics.assists}A
              {verdict.wageOffer > 0 ? ` / OFFER £${verdict.wageOffer}/WK` : ''}
            </div>
            <p className="text-sm leading-relaxed">{verdict.summary}</p>
            <p className="text-sm text-[#111111] leading-relaxed italic">{verdict.epilogue}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onNewCareer}
              className="zine-btn px-5 py-2.5 font-mono text-xs font-bold"
            >
              ▸ START NEW CAREER
            </button>
            {verdict.verdict !== 'RELEASED' && (
              <button
                type="button"
                onClick={onContinueCareer}
                className="zine-btn-ink px-6 py-2.5 font-mono text-xs font-bold"
              >
                ▸ OPEN SUMMER TRANSFERS
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
