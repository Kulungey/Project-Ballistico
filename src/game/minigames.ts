/**
 * Pure simulation logic for 0.2.1 Casino (Blackjack) & Street RPS minigames.
 * Zero Unicode suits or emojis — plain ASCII card codes only (e.g., [AS], [KH], [10D], [2C]).
 */

import { UK_U18_CARD_FLOOR, syncDebtTotal } from './economy';
import { grantStatus } from './statuses';
import type { PlayerState, RivalryTier } from './types';

export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
export type CardSuit = 'S' | 'H' | 'D' | 'C';

export interface PlayingCard {
  rank: CardRank;
  suit: CardSuit;
  code: string; // e.g. "[AS]", "[KH]", "[10D]"
}

export type BlackjackBet = 5 | 10 | 20 | 40;
export const BLACKJACK_BETS: BlackjackBet[] = [5, 10, 20, 40];
export const CASINO_LOANS_ALLOWED = false;
export const CASINO_TILT_LOSS_THRESHOLD = 40;
export const CASINO_HOT_HAND_STREAK = 2;
export const RPS_CHALLENGE_CHANCE = 0.25;
export const RPS_STAKE = 10;

export type BlackjackPhase = 'IDLE' | 'PLAYER_TURN' | 'FINISHED';
export type BlackjackResultKind = 'NONE' | 'WIN' | 'BLACKJACK' | 'PUSH' | 'LOSE' | 'BUST';

export interface BlackjackHandState {
  phase: BlackjackPhase;
  bet: BlackjackBet;
  deck: PlayingCard[];
  playerHand: PlayingCard[];
  dealerHand: PlayingCard[];
  result: BlackjackResultKind;
  payoutDelta: number; // net cash change relative to start of hand
  message: string;
  canDouble: boolean;
}

const RANKS: CardRank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS: CardSuit[] = ['S', 'H', 'D', 'C'];

export function createCard(rank: CardRank, suit: CardSuit): PlayingCard {
  return { rank, suit, code: `[${rank}${suit}]` };
}

export function createDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(createCard(rank, suit));
    }
  }
  return deck;
}

export function shuffleDeck(deck: PlayingCard[], rng: () => number = Math.random): PlayingCard[] {
  const next = [...deck];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Computes optimal Blackjack hand total with Ace soft (11) / hard (1) conversion.
 */
export function evaluateHand(hand: PlayingCard[]): {
  total: number;
  soft: boolean;
  isBust: boolean;
  isBlackjack: boolean;
} {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.rank === 'A') {
      total += 11;
      aces += 1;
    } else if (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J') {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }

  let softAces = aces;
  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }

  const isBlackjack = hand.length === 2 && total === 21;
  return {
    total,
    soft: softAces > 0 && total <= 21,
    isBust: total > 21,
    isBlackjack,
  };
}

export function canPlaceCasinoBet(
  player: Pick<PlayerState, 'cash' | 'financialDistress'>,
  bet: number,
): { ok: boolean; reason?: string } {
  if (player.financialDistress) {
    return {
      ok: false,
      reason: 'CARD FROZEN: Financial Distress active. Clear debt before stepping to the felt.',
    };
  }
  if (bet <= 0 || player.cash - bet < UK_U18_CARD_FLOOR) {
    return {
      ok: false,
      reason: `DECLINED (UK U18 £0 FLOOR): £${player.cash} available, bet requires £${bet}. No loans in casino.`,
    };
  }
  return { ok: true };
}

export function startBlackjackHand(
  cash: number,
  bet: BlackjackBet,
  rng: () => number = Math.random,
  forcedDeck?: PlayingCard[],
): { ok: boolean; state: BlackjackHandState; reason?: string } {
  if (cash - bet < UK_U18_CARD_FLOOR) {
    return {
      ok: false,
      reason: `DECLINED (UK U18 £0 FLOOR): Cannot wager £${bet} with £${cash} balance.`,
      state: {
        phase: 'IDLE',
        bet,
        deck: [],
        playerHand: [],
        dealerHand: [],
        result: 'NONE',
        payoutDelta: 0,
        message: 'Insufficient balance under UK U18 £0 floor.',
        canDouble: false,
      },
    };
  }

  const deck = forcedDeck ? [...forcedDeck] : shuffleDeck(createDeck(), rng);
  const p1 = deck.shift()!;
  const d1 = deck.shift()!;
  const p2 = deck.shift()!;
  const d2 = deck.shift()!;
  const playerHand = [p1, p2];
  const dealerHand = [d1, d2];

  const pEval = evaluateHand(playerHand);
  const dEval = evaluateHand(dealerHand);

  if (pEval.isBlackjack || dEval.isBlackjack) {
    if (pEval.isBlackjack && dEval.isBlackjack) {
      return {
        ok: true,
        state: {
          phase: 'FINISHED',
          bet,
          deck,
          playerHand,
          dealerHand,
          result: 'PUSH',
          payoutDelta: 0,
          message: 'DOUBLE BLACKJACK. Push — stake returned.',
          canDouble: false,
        },
      };
    }
    if (pEval.isBlackjack) {
      const win = Math.round(bet * 1.5);
      return {
        ok: true,
        state: {
          phase: 'FINISHED',
          bet,
          deck,
          playerHand,
          dealerHand,
          result: 'BLACKJACK',
          payoutDelta: win,
          message: `BLACKJACK! +£${win} paid across the green baize.`,
          canDouble: false,
        },
      };
    }
    return {
      ok: true,
      state: {
        phase: 'FINISHED',
        bet,
        deck,
        playerHand,
        dealerHand,
        result: 'LOSE',
        payoutDelta: -bet,
        message: `DEALER BLACKJACK. -£${bet} swept.`,
        canDouble: false,
      },
    };
  }

  return {
    ok: true,
    state: {
      phase: 'PLAYER_TURN',
      bet,
      deck,
      playerHand,
      dealerHand,
      result: 'NONE',
      payoutDelta: 0,
      message: 'HIT, STAND, or DOUBLE.',
      canDouble: cash >= bet * 2,
    },
  };
}

export function blackjackHit(state: BlackjackHandState): BlackjackHandState {
  if (state.phase !== 'PLAYER_TURN' || state.deck.length === 0) return state;
  const deck = [...state.deck];
  const card = deck.shift()!;
  const playerHand = [...state.playerHand, card];
  const pEval = evaluateHand(playerHand);

  if (pEval.isBust) {
    return {
      ...state,
      phase: 'FINISHED',
      deck,
      playerHand,
      result: 'BUST',
      payoutDelta: -state.bet,
      message: `BUST (${pEval.total}). -£${state.bet} lost.`,
      canDouble: false,
    };
  }

  if (pEval.total === 21) {
    return blackjackStand({ ...state, deck, playerHand, canDouble: false });
  }

  return {
    ...state,
    deck,
    playerHand,
    canDouble: false,
    message: `Drew ${card.code}. Total ${pEval.total}.`,
  };
}

/**
 * Dealer stands on all 17s (soft or hard).
 */
export function blackjackStand(state: BlackjackHandState): BlackjackHandState {
  if (state.phase !== 'PLAYER_TURN') return state;
  const deck = [...state.deck];
  const dealerHand = [...state.dealerHand];

  while (evaluateHand(dealerHand).total < 17 && deck.length > 0) {
    dealerHand.push(deck.shift()!);
  }

  const pEval = evaluateHand(state.playerHand);
  const dEval = evaluateHand(dealerHand);

  if (dEval.isBust || pEval.total > dEval.total) {
    return {
      ...state,
      phase: 'FINISHED',
      deck,
      dealerHand,
      result: 'WIN',
      payoutDelta: state.bet,
      message: dEval.isBust
        ? `DEALER BUSTS (${dEval.total}). +£${state.bet} won.`
        : `WIN ${pEval.total} vs ${dEval.total}. +£${state.bet}.`,
      canDouble: false,
    };
  }

  if (pEval.total < dEval.total) {
    return {
      ...state,
      phase: 'FINISHED',
      deck,
      dealerHand,
      result: 'LOSE',
      payoutDelta: -state.bet,
      message: `DEALER WINS ${dEval.total} vs ${pEval.total}. -£${state.bet}.`,
      canDouble: false,
    };
  }

  return {
    ...state,
    phase: 'FINISHED',
    deck,
    dealerHand,
    result: 'PUSH',
    payoutDelta: 0,
    message: `PUSH at ${pEval.total}. Stake returned.`,
    canDouble: false,
  };
}

export function blackjackDouble(state: BlackjackHandState, cash: number): BlackjackHandState {
  if (state.phase !== 'PLAYER_TURN' || !state.canDouble || cash < state.bet * 2) return state;
  const doubled: BlackjackHandState = {
    ...state,
    bet: (state.bet * 2) as BlackjackBet,
    canDouble: false,
  };
  const afterHit = blackjackHit(doubled);
  if (afterHit.phase === 'FINISHED') return afterHit;
  return blackjackStand(afterHit);
}

/**
 * Applies a finished Blackjack hand result + cross-system leaks to PlayerState.
 */
export function applyCasinoHandToPlayer(
  player: PlayerState,
  payoutDelta: number,
  nextWinStreak: number,
  sessionLoss: number,
  rivalryTier: RivalryTier,
): { player: PlayerState; notes: string[]; tabloidHeadline?: string; triggeredHardLeaderFriction: boolean } {
  const notes: string[] = [];
  const nextCash = Math.max(UK_U18_CARD_FLOOR, player.cash + payoutDelta);
  let next: PlayerState = {
    ...player,
    cash: nextCash,
  };

  let tabloidHeadline: string | undefined;
  let triggeredHardLeaderFriction = false;

  if (payoutDelta > 0 && (player.activeStatuses ?? []).some((s) => s.id === 'debt_stress')) {
    next = {
      ...next,
      stats: { ...next.stats, morale: Math.min(99, next.stats.morale + 3) },
    };
    notes.push('Win under Debt Stress eased pressure (+3 Morale).');
  }

  if (nextWinStreak >= CASINO_HOT_HAND_STREAK) {
    next = grantStatus(next, 'hot_hand', 1);
    notes.push('[HOT HAND] 2+ wins in a row (+1 Composure, 1d).');
  }

  if (sessionLoss >= CASINO_TILT_LOSS_THRESHOLD) {
    next = grantStatus(next, 'tilted', 1);
    notes.push('[TILTED] Down £40+ in one visit (-1 Composure, 1d).');
  }

  if (rivalryTier === 'BITTER' && !(player.activeStatuses ?? []).some((s) => s.id === 'tabloid_heat')) {
    next = grantStatus(next, 'tabloid_heat', 2);
    triggeredHardLeaderFriction = true;
    const nextTrust = Math.max(0, (next.gafferTrust ?? next.approval) - 5);
    const nextRespect = Math.max(0, (next.squadRespect ?? 42) - 6);
    const updatedTeammates = (next.teammates ?? []).map((tm) =>
      tm.personality === 'HARD_LEADER' ? { ...tm, approval: Math.max(0, tm.approval - 8) } : tm,
    );
    next = {
      ...next,
      approval: nextTrust,
      gafferTrust: nextTrust,
      squadRespect: nextRespect,
      teammates: updatedTeammates,
    };
    const surname = player.name.trim().split(/\s+/).pop()?.toUpperCase() || 'PROSPECT';
    tabloidHeadline = `DERBY WEEK SHOCK: ${surname} SNAPPED AT BACK-ROOM CARD TABLE`;
    notes.push('[TABLOID HEAT] Caught out during Bitter Rivals week! Hard Leader furious.');
  }

  next.debt = syncDebtTotal(next);
  return { player: next, notes, tabloidHeadline, triggeredHardLeaderFriction };
}

// ---------------------------------------------------------------------------
// Street Rock-Paper-Scissors (Best-of-3)
// ---------------------------------------------------------------------------

export type RpsMove = 'ROCK' | 'PAPER' | 'SCISSORS';
export type RpsRoundOutcome = 'WIN' | 'LOSE' | 'DRAW';

export interface RpsMatchState {
  playerWins: number;
  hustlerWins: number;
  roundsPlayed: number;
  stake: number; // £10 if cash >= 10, else 0 (pride only)
  isPrideOnly: boolean;
  finished: boolean;
  winner: 'PLAYER' | 'HUSTLER' | null;
  lastPlayerMove: RpsMove | null;
  lastHustlerMove: RpsMove | null;
  lastOutcome: RpsRoundOutcome | null;
  log: string[];
}

export const RPS_MOVES: RpsMove[] = ['ROCK', 'PAPER', 'SCISSORS'];

export function shouldTriggerRpsChallenge(rng: () => number = Math.random): boolean {
  return rng() < RPS_CHALLENGE_CHANCE;
}

export function createRpsMatch(playerCash: number): RpsMatchState {
  const isPrideOnly = playerCash < RPS_STAKE;
  return {
    playerWins: 0,
    hustlerWins: 0,
    roundsPlayed: 0,
    stake: isPrideOnly ? 0 : RPS_STAKE,
    isPrideOnly,
    finished: false,
    winner: null,
    lastPlayerMove: null,
    lastHustlerMove: null,
    lastOutcome: null,
    log: [
      isPrideOnly
        ? 'Broke? Fine — best-of-3 for street pride only.'
        : 'Hustler flicks a tenner on the crate. Best-of-3 for £10.',
    ],
  };
}

export function judgeRpsRound(playerMove: RpsMove, hustlerMove: RpsMove): RpsRoundOutcome {
  if (playerMove === hustlerMove) return 'DRAW';
  if (
    (playerMove === 'ROCK' && hustlerMove === 'SCISSORS') ||
    (playerMove === 'PAPER' && hustlerMove === 'ROCK') ||
    (playerMove === 'SCISSORS' && hustlerMove === 'PAPER')
  ) {
    return 'WIN';
  }
  return 'LOSE';
}

export function playRpsRound(
  state: RpsMatchState,
  playerMove: RpsMove,
  isStreetCageBaller = false,
  rng: () => number = Math.random,
  forcedHustlerMove?: RpsMove,
): RpsMatchState {
  if (state.finished) return state;

  let hustlerMove = forcedHustlerMove ?? RPS_MOVES[Math.floor(rng() * 3)];
  let outcome = judgeRpsRound(playerMove, hustlerMove);

  // Street Cage Baller instinct: slight read edge (re-rolls one losing move 20% of the time if not forced)
  if (!forcedHustlerMove && isStreetCageBaller && outcome === 'LOSE' && rng() < 0.2) {
    hustlerMove = RPS_MOVES[Math.floor(rng() * 3)];
    outcome = judgeRpsRound(playerMove, hustlerMove);
  }

  const playerWins = state.playerWins + (outcome === 'WIN' ? 1 : 0);
  const hustlerWins = state.hustlerWins + (outcome === 'LOSE' ? 1 : 0);
  const roundsPlayed = state.roundsPlayed + 1;

  const roundNote =
    outcome === 'WIN'
      ? `R${roundsPlayed}: ${playerMove} beats ${hustlerMove}. Point yours.`
      : outcome === 'LOSE'
        ? `R${roundsPlayed}: ${hustlerMove} beats ${playerMove}. Hustler grins.`
        : `R${roundsPlayed}: Both threw ${playerMove}. Dead heat.`;

  let winner: 'PLAYER' | 'HUSTLER' | null = null;
  let finished = false;
  if (playerWins >= 2) {
    winner = 'PLAYER';
    finished = true;
  } else if (hustlerWins >= 2) {
    winner = 'HUSTLER';
    finished = true;
  }

  return {
    ...state,
    playerWins,
    hustlerWins,
    roundsPlayed,
    finished,
    winner,
    lastPlayerMove: playerMove,
    lastHustlerMove: hustlerMove,
    lastOutcome: outcome,
    log: [roundNote, ...state.log].slice(0, 6),
  };
}

export function applyRpsResultToPlayer(
  player: PlayerState,
  winner: 'PLAYER' | 'HUSTLER',
  stake: number,
): { player: PlayerState; summary: string } {
  if (winner === 'PLAYER') {
    let next = grantStatus(player, 'sharp', 1);
    next = {
      ...next,
      cash: next.cash + stake,
      stats: { ...next.stats, morale: Math.min(99, next.stats.morale + 2) },
    };
    next.debt = syncDebtTotal(next);
    return {
      player: next,
      summary:
        stake > 0
          ? `Street RPS won! +£${stake} and [SHARP] (+1 Pace & Finishing, 1d).`
          : 'Street RPS won for pride! [SHARP] (+1 Pace & Finishing, 1d).',
    };
  }

  const nextCash = Math.max(UK_U18_CARD_FLOOR, player.cash - stake);
  const actualLoss = player.cash - nextCash;
  let next = grantStatus(player, 'hustled', 1);
  next = {
    ...next,
    cash: nextCash,
    stats: { ...next.stats, morale: Math.max(1, next.stats.morale - 2) },
  };
  next.debt = syncDebtTotal(next);
  return {
    player: next,
    summary:
      actualLoss > 0
        ? `Hustled in Street RPS. -£${actualLoss} and [HUSTLED] (-1 Composure, 1d).`
        : 'Outread in Street RPS (pride only). [HUSTLED] (-1 Composure, 1d).',
  };
}
