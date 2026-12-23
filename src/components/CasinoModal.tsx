import { useEffect, useState } from 'react';
import {
  BLACKJACK_BETS,
  CASINO_LOANS_ALLOWED,
  CASINO_TILT_LOSS_THRESHOLD,
  blackjackDouble,
  blackjackHit,
  blackjackStand,
  canPlaceCasinoBet,
  evaluateHand,
  startBlackjackHand,
  type BlackjackBet,
  type BlackjackHandState,
} from '../game/minigames';
import {
  playCardDeal,
  playCash,
  playClick,
  playCloseModal,
  playDecline,
  playOpenModal,
  playStamp,
} from '../game/sound';
import type { PlayerState, RivalryTier } from '../game/types';

interface CasinoModalProps {
  open: boolean;
  player: PlayerState;
  rivalryTier: RivalryTier;
  sfxEnabled: boolean;
  onClose: () => void;
  onHandSettled: (payload: {
    payoutDelta: number;
    winStreak: number;
    sessionLoss: number;
  }) => { notes: string[]; tabloidHeadline?: string };
}

const INITIAL_HAND: BlackjackHandState = {
  phase: 'IDLE',
  bet: 10,
  deck: [],
  playerHand: [],
  dealerHand: [],
  result: 'NONE',
  payoutDelta: 0,
  message: 'Select a stake and press [DEAL]. UK U18 £0 floor strictly enforced.',
  canDouble: false,
};

const LOCKED_TABLES = [
  '[ROULETTE — IN DEVELOPMENT]',
  '[SLOTS — IN DEVELOPMENT]',
  '[POKER ROOM — IN DEVELOPMENT]',
];

export function CasinoModal({
  open,
  player,
  rivalryTier,
  sfxEnabled,
  onClose,
  onHandSettled,
}: CasinoModalProps) {
  const [selectedBet, setSelectedBet] = useState<BlackjackBet>(10);
  const [hand, setHand] = useState<BlackjackHandState>(INITIAL_HAND);
  const [winStreak, setWinStreak] = useState(0);
  const [sessionLoss, setSessionLoss] = useState(0);
  const [sessionNet, setSessionNet] = useState(0);
  const [leakNotes, setLeakNotes] = useState<string[]>([]);
  const [shaking, setShaking] = useState(false);

  const triggerShake = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 200);
  };

  useEffect(() => {
    if (!open) return;
    playOpenModal(sfxEnabled);
    setHand(INITIAL_HAND);
    setWinStreak(0);
    setSessionLoss(0);
    setSessionNet(0);
    setLeakNotes([]);
  }, [open, sfxEnabled]);

  const settleHand = (finished: BlackjackHandState) => {
    if (finished.phase !== 'FINISHED') return;
    const isWin = finished.result === 'WIN' || finished.result === 'BLACKJACK';
    const isLoss = finished.result === 'LOSE' || finished.result === 'BUST';
    const nextStreak = isWin ? winStreak + 1 : isLoss ? 0 : winStreak;
    const nextLoss = finished.payoutDelta < 0 ? sessionLoss + Math.abs(finished.payoutDelta) : sessionLoss;

    setWinStreak(nextStreak);
    setSessionLoss(nextLoss);
    setSessionNet((n) => n + finished.payoutDelta);

    const res = onHandSettled({
      payoutDelta: finished.payoutDelta,
      winStreak: nextStreak,
      sessionLoss: nextLoss,
    });
    setLeakNotes(res.tabloidHeadline ? [res.tabloidHeadline, ...res.notes] : res.notes);

    if (isWin) {
      playCash(sfxEnabled);
    } else if (isLoss) {
      playDecline(sfxEnabled);
      triggerShake();
    } else {
      playStamp(sfxEnabled);
    }
  };

  const handleDeal = () => {
    const check = canPlaceCasinoBet(player, selectedBet);
    if (!check.ok) {
      playDecline(sfxEnabled);
      triggerShake();
      setHand((prev) => ({
        ...prev,
        phase: 'IDLE',
        message: check.reason ?? 'Declined.',
      }));
      return;
    }

    const res = startBlackjackHand(player.cash, selectedBet);
    if (!res.ok) {
      playDecline(sfxEnabled);
      triggerShake();
      setHand(res.state);
      return;
    }

    playCardDeal(sfxEnabled);
    setHand(res.state);
    if (res.state.phase === 'FINISHED') {
      settleHand(res.state);
    }
  };

  const handleHit = () => {
    if (hand.phase !== 'PLAYER_TURN') return;
    playCardDeal(sfxEnabled);
    const next = blackjackHit(hand);
    setHand(next);
    if (next.phase === 'FINISHED') settleHand(next);
  };

  const handleStand = () => {
    if (hand.phase !== 'PLAYER_TURN') return;
    playClick(sfxEnabled);
    const next = blackjackStand(hand);
    setHand(next);
    if (next.phase === 'FINISHED') settleHand(next);
  };

  const handleDouble = () => {
    if (hand.phase !== 'PLAYER_TURN' || !hand.canDouble) return;
    if (player.cash < hand.bet * 2) {
      playDecline(sfxEnabled);
      triggerShake();
      return;
    }
    playCardDeal(sfxEnabled);
    const next = blackjackDouble(hand, player.cash);
    setHand(next);
    if (next.phase === 'FINISHED') settleHand(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playCloseModal(sfxEnabled);
        onClose();
      } else if (e.key === 'Enter' && !e.repeat && hand.phase !== 'PLAYER_TURN') {
        e.preventDefault();
        handleDeal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const pEval = evaluateHand(hand.playerHand);
  const dEval = evaluateHand(hand.dealerHand);
  const hideDealerHole = hand.phase === 'PLAYER_TURN';
  const displayedDealerTotal = hideDealerHole
    ? evaluateHand(hand.dealerHand.slice(0, 1)).total
    : dEval.total;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="casino-modal-title"
    >
      <div
        className={`zine-modal w-full max-w-[780px] text-[#111111] overflow-hidden animate-reveal-up ${
          shaking ? 'animate-micro-shake' : ''
        }`}
      >
        <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              BACK-ROOM CARD TABLE / SINGLE-DECK BLACKJACK / [OPEN]
            </div>
            <h2 id="casino-modal-title" className="font-display text-2xl font-bold tracking-tight">
              THE CANAL CARD ROOM
            </h2>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span>
              BAL: <strong>{player.cash < 0 ? `-£${Math.abs(player.cash)}` : `£${player.cash}`}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                playCloseModal(sfxEnabled);
                onClose();
              }}
              className="border border-[#F4F3EE] px-2.5 py-1 text-[10px] font-bold hover:bg-[#F4F3EE] hover:text-[#111111]"
            >
              [ESC] LEAVE
            </button>
          </div>
        </header>

        {/* Compliance & Rivalry Warnings */}
        <div className="px-5 py-2 border-b border-[#111111] bg-[#E6E4DC] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold">
          <span>
            {CASINO_LOANS_ALLOWED ? 'LOANS OPEN' : '[U18 RULE: NO LOANS IN CASINO / £0 FLOOR]'}
          </span>
          <span className="flex items-center gap-2">
            <span>STREAK: {winStreak}</span>
            <span>SESSION: {sessionNet >= 0 ? `+£${sessionNet}` : `-£${Math.abs(sessionNet)}`}</span>
            {rivalryTier === 'BITTER' && (
              <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5">
                [BITTER RIVALS WEEK: PRESS RISK]
              </span>
            )}
          </span>
        </div>

        {/* Main Blackjack Felt (Newsprint) */}
        <div className="p-5 bg-[#F4F3EE] flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Dealer Hand */}
            <div className="border-2 border-[#111111] bg-[#E6E4DC] p-3 flex flex-col gap-2 min-h-[112px]">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                <span>DEALER (STANDS ON 17)</span>
                <span className="tabular-nums">
                  {hand.dealerHand.length > 0 ? `TOTAL: ${displayedDealerTotal}${hideDealerHole ? '+?' : ''}` : 'WAITING'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {hand.dealerHand.length === 0 ? (
                  <span className="font-mono text-xs text-[#9A9890]">[ -- ] [ -- ]</span>
                ) : (
                  hand.dealerHand.map((card, i) => (
                    <span
                      key={`d-${i}-${card.code}`}
                      style={{ animationDelay: `${i * 90}ms` }}
                      className="card-deal-snap border border-[#111111] bg-[#F4F3EE] px-2.5 py-2 font-mono text-sm font-bold tracking-wider"
                    >
                      {hideDealerHole && i === 1 ? '[??]' : card.code}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Player Hand */}
            <div className="border-2 border-[#111111] bg-[#F4F3EE] p-3 flex flex-col gap-2 min-h-[112px]">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                <span>YOUR HAND ({player.name.split(/\s+/).pop()?.toUpperCase()})</span>
                <span className="tabular-nums">
                  {hand.playerHand.length > 0
                    ? `TOTAL: ${pEval.total}${pEval.soft ? ' (SOFT)' : ''}`
                    : 'WAITING'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {hand.playerHand.length === 0 ? (
                  <span className="font-mono text-xs text-[#9A9890]">[ -- ] [ -- ]</span>
                ) : (
                  hand.playerHand.map((card, i) => (
                    <span
                      key={`p-${i}-${card.code}`}
                      style={{ animationDelay: `${i * 90}ms` }}
                      className="card-deal-snap border border-[#111111] bg-[#111111] text-[#F4F3EE] px-2.5 py-2 font-mono text-sm font-bold tracking-wider"
                    >
                      {card.code}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Outcome / Status Bar */}
          <div className="border border-[#111111] bg-[#E6E4DC] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold">{hand.message}</span>
            {hand.phase === 'FINISHED' && hand.result !== 'NONE' && (
              <span className="animate-stamp-slam bg-[#111111] text-[#F4F3EE] px-2 py-0.5 text-[10px] font-bold">
                [{hand.result}]
              </span>
            )}
          </div>

          {leakNotes.length > 0 && (
            <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-2 font-mono text-[10px] flex flex-col gap-0.5">
              {leakNotes.map((n, i) => (
                <div key={i}>[WIRE/LEAK] {n}</div>
              ))}
            </div>
          )}

          {/* Bet Selector + Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="text-[10px] font-bold text-[#9A9890] mr-1">STAKE:</span>
              {BLACKJACK_BETS.map((bet) => {
                const active = selectedBet === bet;
                const unaffordable = player.cash < bet || player.financialDistress;
                return (
                  <button
                    key={bet}
                    type="button"
                    disabled={hand.phase === 'PLAYER_TURN'}
                    onClick={() => {
                      playClick(sfxEnabled);
                      setSelectedBet(bet);
                    }}
                    className={`px-2.5 py-1.5 font-mono text-xs font-bold ${
                      active ? 'zine-btn-ink' : 'zine-btn'
                    } ${unaffordable && !active ? 'opacity-50' : ''}`}
                  >
                    £{bet}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 font-mono text-xs font-bold">
              {hand.phase !== 'PLAYER_TURN' ? (
                <button
                  type="button"
                  onClick={handleDeal}
                  className="zine-btn-ink px-5 py-2"
                >
                  [DEAL £{selectedBet}]
                </button>
              ) : (
                <>
                  <button type="button" onClick={handleHit} className="zine-btn-ink px-4 py-2">
                    [HIT]
                  </button>
                  <button type="button" onClick={handleStand} className="zine-btn px-4 py-2">
                    [STAND]
                  </button>
                  <button
                    type="button"
                    disabled={!hand.canDouble || player.cash < hand.bet * 2}
                    onClick={handleDouble}
                    className="zine-btn px-4 py-2"
                  >
                    [DOUBLE]
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="font-mono text-[10px] text-[#9A9890] flex flex-wrap justify-between gap-2 border-t border-[#111111]/30 pt-2">
            <span>2+ wins in a row: [HOT HAND] (+1 COM, 1d)</span>
            <span>Lose £{CASINO_TILT_LOSS_THRESHOLD}+ in one visit: [TILTED] (-1 COM, 1d)</span>
          </div>

          {/* Locked Coming Soon Tables */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            {LOCKED_TABLES.map((stamp) => (
              <div
                key={stamp}
                className="border border-dashed border-[#111111]/60 bg-[#E6E4DC]/60 px-2 py-2 text-center font-mono text-[9px] font-bold text-[#9A9890]"
              >
                {stamp}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
