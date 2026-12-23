import { useEffect } from 'react';
import type { Fixture, PlayerState, SelectionStatus } from '../game/types';
import {
  PERSONALITY_LABELS,
  RESPECT_TIER_BADGES,
  generateTeamSheet,
  getClubById,
  getSquadRespectTier,
} from '../game/engine';

interface TeamSheetDrawerProps {
  open: boolean;
  fixture: Fixture;
  player: PlayerState;
  selectionStatus: SelectionStatus;
  onClose: () => void;
}

/**
 * Plain-text 1px-ruled programme-style Team Sheet modal (1 layer deep).
 */
export function TeamSheetDrawer({
  open,
  fixture,
  player,
  selectionStatus,
  onClose,
}: TeamSheetDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const homeClub = getClubById(fixture.homeClubId);
  const awayClub = getClubById(fixture.awayClubId);
  const isPlayerHome = fixture.homeClubId === player.clubId;
  const sheet = generateTeamSheet(homeClub, awayClub, player, selectionStatus, isPlayerHome);

  const renderColumn = (
    title: string,
    code: string,
    xi: typeof sheet.homeXI,
    bench: typeof sheet.homeBench,
  ) => (
    <div className="flex flex-col gap-3">
      <div className="border-b border-[#111111] pb-1.5 flex items-baseline justify-between">
        <span className="font-display text-2xl font-bold">{title.toUpperCase()}</span>
        <span className="font-mono text-[10px] font-bold">{code}</span>
      </div>

      <div>
        <div className="font-mono text-[10px] text-[#9A9890] mb-1">STARTING XI</div>
        <div className="border border-[#111111] divide-y divide-[#111111]">
          {xi.map((p) => {
            const isPlayer = p.statusTag === 'STARTING';
            const isRival = p.statusTag === 'RIVAL';
            return (
              <div
                key={`${code}-xi-${p.number}`}
                className={`px-2.5 py-1 text-xs flex flex-col gap-0.5 ${
                  isPlayer
                    ? 'bg-[#111111] text-[#F4F3EE]'
                    : isRival
                      ? 'bg-[#E6E4DC] text-[#111111]'
                      : 'bg-[#F4F3EE] text-[#111111]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono tabular-nums text-[11px] truncate">
                    <strong>{String(p.number).padStart(2, '0')}</strong> {p.pos} — {p.name}
                  </span>
                  {p.statusTag && (
                    <span
                      className={`shrink-0 font-mono text-[9px] font-bold px-1 border ${
                        isPlayer
                          ? 'border-[#F4F3EE]'
                          : 'border-[#111111] bg-[#111111] text-[#F4F3EE]'
                      }`}
                    >
                      {p.statusTag}
                    </span>
                  )}
                </div>
                {p.personality && p.approval !== undefined && (
                  <div className="flex items-center justify-between gap-2 font-mono text-[9px]">
                    <span className="font-bold">{PERSONALITY_LABELS[p.personality]}</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-14 h-1.5 border border-current inline-block relative overflow-hidden">
                        <span
                          className="h-full bg-current block"
                          style={{ width: `${Math.max(4, Math.min(100, p.approval))}%` }}
                        />
                      </span>
                      <span className="tabular-nums">{p.approval}</span>
                    </span>
                  </div>
                )}
                {p.scoutNote && (
                  <div className={`font-mono text-[9px] ${isPlayer ? 'text-[#E6E4DC]' : 'text-[#9A9890]'}`}>
                    {p.scoutNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="font-mono text-[10px] text-[#9A9890] mb-1">BENCH (5)</div>
        <div className="border border-[#111111] divide-y divide-[#111111]">
          {bench.map((p) => {
            const highlight = p.statusTag === 'BENCH' || p.statusTag === 'DROPPED';
            return (
              <div
                key={`${code}-b-${p.number}`}
                className={`px-2.5 py-1 text-xs flex items-center justify-between gap-2 ${
                  highlight ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE] text-[#111111]'
                }`}
              >
                <span className="font-mono tabular-nums text-[11px] truncate">
                  <strong>{p.number}</strong> {p.pos} — {p.name}
                </span>
                {p.statusTag && (
                  <span className="shrink-0 font-mono text-[9px] font-bold px-1 border border-current">
                    {p.statusTag}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teamsheet-title"
    >
      <div className="zine-modal w-full max-w-[820px] max-h-[90vh] overflow-y-auto text-[#111111] animate-reveal-up">
        <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              {fixture.competition} / {fixture.dateLabel} / {fixture.weather ?? 'DRY'}
              {fixture.isDerby && fixture.derbyLabel ? ` / ${fixture.derbyLabel}` : ''}
            </div>
            <h2 id="teamsheet-title" className="font-display text-2xl font-bold tracking-tight">
              OFFICIAL MATCHDAY TEAM SHEET
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="border border-[#F4F3EE] px-2 py-0.5 font-mono text-[10px] font-bold">
              YOU: {sheet.playerStamp}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#F4F3EE] px-2.5 py-1 font-mono text-[10px] font-bold hover:bg-[#2b2b2b]"
            >
              [ESC] CLOSE
            </button>
          </div>
        </header>

        <div className="px-5 py-2 border-b border-[#111111] bg-[#E6E4DC] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <span>
            GAFFER TRUST: <strong>{player.gafferTrust ?? player.approval}</strong> / RESPECT: <strong>{player.squadRespect ?? 42} {RESPECT_TIER_BADGES[getSquadRespectTier(player.squadRespect ?? 42)]}</strong> / SHARPNESS: <strong>{player.matchSharpness ?? 54}%</strong>
          </span>
          <span>
            ROOM: <strong>{player.dressingRoomMood ?? 'TENSE'}</strong>
            {(player.injuryDays ?? 0) > 0 && (
              <span className="ml-2 bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-bold">
                {player.injurySeverity ?? 'KNOCK'} — {player.injuryDays}D
              </span>
            )}
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#F4F3EE]">
          {renderColumn(homeClub.name, homeClub.code, sheet.homeXI, sheet.homeBench)}
          {renderColumn(awayClub.name, awayClub.code, sheet.awayXI, sheet.awayBench)}
        </div>

        {(player.morningSkippedCount ?? 0) > 0 && (
          <footer className="px-5 py-2.5 border-t border-[#111111] bg-[#E6E4DC] font-mono text-[11px]">
            [!] Missed morning training ({player.morningSkippedCount}x) noted on Friday selection sheet.
          </footer>
        )}
      </div>
    </div>
  );
}
