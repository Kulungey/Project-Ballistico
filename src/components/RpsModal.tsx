import { useEffect, useState } from 'react';
import {
  RPS_MOVES,
  createRpsMatch,
  playRpsRound,
  type RpsMatchState,
  type RpsMove,
} from '../game/minigames';
import {
  playCash,
  playClick,
  playCloseModal,
  playDecline,
  playOpenModal,
  playStamp,
} from '../game/sound';
import type { PlayerState } from '../game/types';

interface RpsModalProps {
  open: boolean;
  player: PlayerState;
  sfxEnabled: boolean;
  onComplete: (winner: 'PLAYER' | 'HUSTLER', stake: number) => void;
}

export function RpsModal({ open, player, sfxEnabled, onComplete }: RpsModalProps) {
  const [match, setMatch] = useState<RpsMatchState>(() => createRpsMatch(player.cash));
  const [shaking, setShaking] = useState(false);

  const isStreetCage = player.originTraitId === 'street_cage_baller';

  useEffect(() => {
    if (!open) return;
    playOpenModal(sfxEnabled);
    setMatch(createRpsMatch(player.cash));
  }, [open, player.cash, sfxEnabled]);

  useEffect(() => {
    if (!open || !match.finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        playCloseModal(sfxEnabled);
        onComplete(match.winner ?? 'HUSTLER', match.stake);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, match.finished, match.winner, match.stake, sfxEnabled, onComplete]);

  if (!open) return null;

  const handleMove = (move: RpsMove) => {
    if (match.finished) return;
    const next = playRpsRound(match, move, isStreetCage);
    setMatch(next);

    if (next.finished) {
      if (next.winner === 'PLAYER') {
        playCash(sfxEnabled);
      } else {
        playDecline(sfxEnabled);
        setShaking(true);
        window.setTimeout(() => setShaking(false), 200);
      }
    } else if (next.lastOutcome === 'WIN') {
      playStamp(sfxEnabled);
    } else if (next.lastOutcome === 'LOSE') {
      playDecline(sfxEnabled);
    } else {
      playClick(sfxEnabled);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rps-modal-title"
    >
      <div
        className={`zine-modal w-full max-w-[560px] text-[#111111] overflow-hidden animate-reveal-up ${
          shaking ? 'animate-micro-shake' : ''
        }`}
      >
        <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              ALLEYWAY ENCOUNTER / BEST-OF-3
            </div>
            <h2 id="rps-modal-title" className="font-display text-2xl font-bold tracking-tight">
              STREET RPS HUSTLER
            </h2>
          </div>
          <span className="border border-[#F4F3EE] px-2 py-0.5 font-mono text-[10px] font-bold">
            {match.isPrideOnly ? 'PRIDE ONLY (£0 FLOOR)' : `STAKE: £${match.stake}`}
          </span>
        </header>

        <div className="p-5 bg-[#F4F3EE] flex flex-col gap-4">
          {isStreetCage && (
            <div className="border border-[#111111] bg-[#E6E4DC] px-3 py-1.5 font-mono text-[10px] font-bold">
              [STREET CAGE BALLER] Sharp read edge active against alley hustlers.
            </div>
          )}

          {/* Scoreboard */}
          <div className="grid grid-cols-3 border-2 border-[#111111] bg-[#E6E4DC] text-center font-mono">
            <div className="p-3 border-r border-[#111111]">
              <div className="text-[10px] text-[#9A9890]">YOU</div>
              <div className="font-display text-4xl font-bold">{match.playerWins}</div>
            </div>
            <div className="p-3 flex flex-col justify-center">
              <div className="text-[9px] font-bold">FIRST TO 2</div>
              <div className="text-xs font-bold mt-1">
                {match.lastPlayerMove && match.lastHustlerMove
                  ? `${match.lastPlayerMove.slice(0, 1)} vs ${match.lastHustlerMove.slice(0, 1)}`
                  : 'READY'}
              </div>
            </div>
            <div className="p-3 border-l border-[#111111]">
              <div className="text-[10px] text-[#9A9890]">HUSTLER</div>
              <div className="font-display text-4xl font-bold">{match.hustlerWins}</div>
            </div>
          </div>

          {/* Round Log */}
          <div className="border border-[#111111] bg-[#F4F3EE] px-3 py-2 font-mono text-xs flex flex-col gap-1 min-h-[84px]">
            {match.log.slice(0, 4).map((line, i) => (
              <div key={i} className={i === 0 ? 'font-bold' : 'text-[#9A9890]'}>
                {i === 0 ? '> ' : ''}{line}
              </div>
            ))}
          </div>

          {/* Move Controls / Final Verdict */}
          {!match.finished ? (
            <div className="grid grid-cols-3 gap-2">
              {RPS_MOVES.map((move) => (
                <button
                  key={move}
                  type="button"
                  onClick={() => handleMove(move)}
                  className="zine-btn-ink py-3 font-mono text-xs font-bold"
                >
                  [{move}]
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="animate-stamp-slam bg-[#111111] text-[#F4F3EE] px-3 py-1 font-mono text-xs font-bold">
                {match.winner === 'PLAYER' ? '[WIN / SHARP]' : '[LOSS / HUSTLED]'}
              </span>
              <button
                type="button"
                onClick={() => {
                  playCloseModal(sfxEnabled);
                  onComplete(match.winner ?? 'HUSTLER', match.stake);
                }}
                className="zine-btn-ink px-5 py-2 font-mono text-xs font-bold"
              >
                [ENTER] WALK ON
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
