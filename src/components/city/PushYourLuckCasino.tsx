import { useState } from 'react';
import type { PlayerState } from '../../game/types';
import {
  playPushYourLuckStep,
  settlePushYourLuck,
  startPushYourLuckGame,
  type PushYourLuckState,
} from '../../game/state/cityCulture';

interface PushYourLuckCasinoProps {
  player: PlayerState;
  onUpdatePlayer: (next: PlayerState, summary: string, caughtByPaps: boolean) => void;
  onPlayChip: () => void;
  onPlayDice: () => void;
  onPlayCamera: () => void;
}

export function PushYourLuckCasino({
  player,
  onUpdatePlayer,
  onPlayChip,
  onPlayDice,
  onPlayCamera,
}: PushYourLuckCasinoProps) {
  const [game, setGame] = useState<PushYourLuckState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settledNote, setSettledNote] = useState<string | null>(null);

  const handleBuyIn = (stake: number) => {
    setError(null);
    setSettledNote(null);
    const res = startPushYourLuckGame(player, stake);
    if (!res.ok || !res.game) {
      setError(res.error ?? 'Cannot enter dice pit.');
      return;
    }
    onPlayChip();
    onUpdatePlayer(res.player, `Bought into Velvet Pitch dice pit for £${stake}.`, false);
    setGame(res.game);
  };

  const handleCall = (call: 'HIGH' | 'LOW') => {
    if (!game || game.status !== 'ACTIVE') return;
    onPlayDice();
    const { game: nextGame } = playPushYourLuckStep(game, call);
    setGame(nextGame);
    if (nextGame.status === 'BUSTED') {
      const settled = settlePushYourLuck(player, nextGame);
      if (settled.caughtByPaps) onPlayCamera();
      setSettledNote(settled.summary);
      onUpdatePlayer(settled.player, settled.summary, settled.caughtByPaps);
    }
  };

  const handleCashOut = () => {
    if (!game || (game.status !== 'ACTIVE' && game.status !== 'WON_MAX')) return;
    onPlayChip();
    const settled = settlePushYourLuck(player, { ...game, status: 'CASHED_OUT' });
    if (settled.caughtByPaps) onPlayCamera();
    setSettledNote(settled.summary);
    setGame(null);
    onUpdatePlayer(settled.player, settled.summary, settled.caughtByPaps);
  };

  return (
    <div className="sketch-box-flat p-4 bg-[#fdfbf5] flex flex-col gap-3">
      <div className="flex items-center justify-between border-b border-[#161513]/25 pb-2">
        <div>
          <div className="font-mono text-[9px] font-bold uppercase text-[#57534a]">
            VELVET PITCH · 3-ROUND HIGH-LOW DICE PIT (18+ ONLY)
          </div>
          <h3 className="font-display text-lg font-bold">
            Push-Your-Luck Dice Pit
          </h3>
        </div>
        <div className="text-right font-mono text-xs font-bold tabular-nums">
          CASH: £{player.cash}
        </div>
      </div>

      {error && (
        <div className="border-2 border-[#9e1b1b] bg-[#f6f2e8] px-3 py-2 font-mono text-xs text-[#9e1b1b] font-bold">
          {error}
        </div>
      )}

      {settledNote && (
        <div className="border-2 border-[#161513] bg-[#ebe3d0] px-3 py-2 font-mono text-xs font-semibold">
          {settledNote}
        </div>
      )}

      {!game || game.status === 'BUSTED' ? (
        <div className="flex flex-col gap-2">
          <p className="font-sans text-xs text-[#57534a] leading-snug">
            Roll 2d6 across up to 3 rounds. Call <strong>HIGH (7–12)</strong> or <strong>LOW (2–6)</strong> to double your pot each round — or <strong>Cash Out</strong> before the Paparazzi/Hangover meter catches you outside!
          </p>
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[25, 50, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={player.age < 18 || player.cash < amt}
                onClick={() => handleBuyIn(amt)}
                className="sketch-btn-primary px-3 py-2 font-mono text-xs font-bold disabled:opacity-40"
              >
                BUY IN £{amt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Dark broadcast table readout */}
          <div className="bg-[#161513] text-[#f6f2e8] p-3 grid grid-cols-3 gap-2 text-center font-mono crt-bloom-chalk">
            <div>
              <div className="text-[9px] opacity-70">ROUND</div>
              <div className="text-lg font-bold crt-bloom-ink">{game.round} / 3</div>
            </div>
            <div>
              <div className="text-[9px] opacity-70">LIVE POT</div>
              <div className="text-lg font-bold crt-bloom-ink">£{game.pot}</div>
            </div>
            <div>
              <div className="text-[9px] opacity-70">PAP / FINE RISK</div>
              <div className={`text-lg font-bold ${game.riskPct >= 50 ? 'text-[#f6f2e8] underline' : ''}`}>
                {game.riskPct}%
              </div>
            </div>
          </div>

          {game.status === 'ACTIVE' ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleCall('LOW')}
                className="sketch-btn-primary px-3 py-2 font-mono text-xs font-bold"
              >
                CALL LOW (2–6)
              </button>
              <button
                type="button"
                onClick={() => handleCall('HIGH')}
                className="sketch-btn-primary px-3 py-2 font-mono text-xs font-bold"
              >
                CALL HIGH (7–12)
              </button>
              <button
                type="button"
                onClick={handleCashOut}
                className="sketch-btn px-3 py-2 font-mono text-xs font-bold"
              >
                CASH OUT £{game.pot}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleCashOut}
              className="sketch-btn-primary px-4 py-2 font-mono text-xs font-bold"
            >
              ▸ TABLE CLEARED — COLLECT £{game.pot} & SLIP OUT
            </button>
          )}

          <div className="bg-[#ebe3d0] border border-[#161513]/30 p-2 font-mono text-[10px] flex flex-col gap-1 max-h-24 overflow-y-auto">
            {game.log.map((line, idx) => (
              <div key={idx}>• {line}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
