import { useEffect } from 'react';
import {
  ORIGIN_TRAITS,
  RESPECT_TIER_BADGES,
  getClubById,
  getSquadRespectTier,
  sortLeagueTable,
} from '../game/engine';
import type { ContractVerdictResult, SaveData } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface VerdictScreenProps {
  save: SaveData;
  verdict: ContractVerdictResult;
  onContinueCareer: () => void;
  onNewCareer: () => void;
}

/**
 * End-of-season / Half-Season Demo Contract Review Verdict Screen.
 * Front-page newsprint summary with Enter keyboard confirmation.
 */
export function VerdictScreen({
  save,
  verdict,
  onContinueCareer,
  onNewCareer,
}: VerdictScreenProps) {
  const club = getClubById(save.player.clubId);
  const sorted = sortLeagueTable(save.league);
  const tablePos = Math.max(1, sorted.findIndex((r) => r.clubId === club.id) + 1);
  const respect = save.player.squadRespect ?? 42;
  const respectTier = RESPECT_TIER_BADGES[getSquadRespectTier(respect)];
  const originName = save.player.originTraitId
    ? ORIGIN_TRAITS[save.player.originTraitId].name.toUpperCase()
    : 'ACADEMY SCHOLAR';
  const netCash = save.player.cash - (save.player.debt ?? 0);
  const topWire =
    save.leagueWire?.[0]?.headline ??
    save.dailyNewsFeed?.[0]?.text ??
    save.lastHeadline ??
    'Quiet morning around the training ground.';

  const figLabel =
    verdict.verdict === 'PRO_CONTRACT'
      ? 'FIG. 01 / FIRST TEAM LOCKER'
      : verdict.verdict === 'LOAN_EXTENSION'
        ? 'FIG. 02 / OFFICE CORRIDOR'
        : 'FIG. 03 / ROUTE 44 BUS';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (verdict.verdict !== 'RELEASED') {
          onContinueCareer();
        } else {
          onNewCareer();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [verdict.verdict, onContinueCareer, onNewCareer]);

  return (
    <div className="h-screen max-h-screen overflow-hidden w-full pitch-backdrop px-4 py-4 flex flex-col items-center justify-center">
      <main className="zine-modal w-full max-w-[820px] text-[#111111] overflow-hidden animate-reveal-up">
        <header className="px-6 py-3.5 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              FRONT PAGE VERDICT / SEASON {Math.max(1, save.player.season - 1)} REVIEW
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight leading-none mt-0.5">
              {verdict.title}
            </h1>
          </div>
          <span className="border-2 border-[#F4F3EE] px-3 py-1 font-mono text-xs font-bold animate-stamp-slam">
            {verdict.stamp}
          </span>
        </header>

        <div className="p-5 flex flex-col gap-3.5 bg-[#F4F3EE]">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <PlaceholderArtBox label={figLabel} className="sm:col-span-5 h-28" />
            <div className="sm:col-span-7 border border-[#111111] bg-[#E6E4DC] p-3 flex flex-col justify-between font-mono text-xs">
              <div className="font-bold text-[10px] text-[#9A9890]">TOP NEWS / WIRE DISPATCH</div>
              <p className="font-bold leading-snug text-[13px]">&ldquo;{topWire}&rdquo;</p>
              <div className="text-[10px] border-t border-[#111111]/30 pt-1.5">
                ORIGIN: <strong>{originName}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs tabular-nums">
            <div className="border border-[#111111] bg-[#E6E4DC] p-2.5">
              <div className="text-[9px] text-[#9A9890]">TABLE POS</div>
              <div className="font-display text-3xl font-bold">#{tablePos}</div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-2.5">
              <div className="text-[9px] text-[#9A9890]">GAFFER TRUST</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.managerTrust}</div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-2.5">
              <div className="text-[9px] text-[#9A9890]">RESPECT</div>
              <div className="font-display text-2xl font-bold leading-tight mt-1">{respect}</div>
              <div className="text-[8.5px] font-bold">{respectTier}</div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-2.5">
              <div className="text-[9px] text-[#9A9890]">NET CASH</div>
              <div className="font-display text-3xl font-bold">
                {netCash < 0 ? `-£${Math.abs(netCash)}` : `£${netCash}`}
              </div>
            </div>
            <div className="border border-[#111111] bg-[#E6E4DC] p-2.5">
              <div className="text-[9px] text-[#9A9890]">AVG RATING</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.avgRating.toFixed(1)}</div>
            </div>
          </div>

          <div className="border-t border-b border-[#111111] py-3 flex flex-col gap-1.5">
            <div className="font-mono text-[11px] font-bold">
              {save.player.name.toUpperCase()} / {club.name.toUpperCase()} / {verdict.metrics.goals}G {verdict.metrics.assists}A
              {verdict.wageOffer > 0 ? ` / OFFER £${verdict.wageOffer}/WK` : ''}
            </div>
            <p className="text-sm leading-snug">{verdict.summary}</p>
            <p className="text-xs text-[#111111]/80 leading-snug italic">{verdict.epilogue}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onNewCareer}
              className="zine-btn px-5 py-2 font-mono text-[11px] font-bold"
            >
              [START NEW PROSPECT]
            </button>
            {verdict.verdict !== 'RELEASED' && (
              <button
                type="button"
                onClick={onContinueCareer}
                className="zine-btn-ink px-5 py-2 font-mono text-[11px] font-bold"
              >
                [CONTINUE TO FULL 38-WEEK SEASON]
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
