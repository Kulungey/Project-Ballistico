import type {
  Fixture,
  MatchTicketStub,
  PlayerState,
  RollBonusLine,
  RollContext,
  StatKey,
  WeekBeat,
} from '../types';

export const MAX_TICKET_STUBS = 5;

export interface WeekBeatMeta {
  beat: WeekBeat;
  index: 1 | 2 | 3 | 4;
  label: string;
  shortLabel: string;
  prompt: string;
}

export const WEEK_BEAT_META: Record<WeekBeat, WeekBeatMeta> = {
  TRAINING_GROUND: {
    beat: 'TRAINING_GROUND',
    index: 1,
    label: 'Beat 1 · Training Ground',
    shortLabel: '1. TRAINING',
    prompt: 'Pick your stance on Pitch Three to load pips and snap your first Saturday stub.',
  },
  CITY_NIGHT: {
    beat: 'CITY_NIGHT',
    index: 2,
    label: 'Beat 2 · City Night',
    shortLabel: '2. CITY NIGHT',
    prompt: 'Hit the City Map, Shop, Casino, or rest up — your Fame shapes every street.',
  },
  MATCH_EVE: {
    beat: 'MATCH_EVE',
    index: 3,
    label: 'Beat 3 · Match Eve',
    shortLabel: '3. MATCH EVE',
    prompt: 'Final locker-room prep, sponsor audit, or grudge beat before kickoff.',
  },
  MATCH_DAY: {
    beat: 'MATCH_DAY',
    index: 4,
    label: 'Match Day · Kickoff',
    shortLabel: 'KICKOFF',
    prompt: 'Your Match Ticket is loaded. Step onto the chalkboard.',
  },
};

export function getCurrentWeekBeat(player: PlayerState, isMatchDayToday: boolean): WeekBeat {
  if (isMatchDayToday) return 'MATCH_DAY';
  if (!player.morningDone) return 'TRAINING_GROUND';
  if (player.weekBeat === 'MATCH_EVE') return 'MATCH_EVE';
  return 'CITY_NIGHT';
}

export function advanceWeekBeat(player: PlayerState, nextBeat: WeekBeat): PlayerState {
  return {
    ...player,
    weekBeat: nextBeat,
  };
}

/**
 * Snaps a modifier stub onto Saturday's Match Ticket (replaces matching label to prevent spam stacking).
 */
export function addMatchTicketStub(player: PlayerState, stub: MatchTicketStub): PlayerState {
  const existing = (player.matchTicketStubs ?? []).filter(
    (s) => s.label.toUpperCase() !== stub.label.toUpperCase(),
  );
  return {
    ...player,
    matchTicketStubs: [stub, ...existing].slice(0, MAX_TICKET_STUBS),
  };
}

export function removeMatchTicketStubById(player: PlayerState, idPart: string): PlayerState {
  return {
    ...player,
    matchTicketStubs: (player.matchTicketStubs ?? []).filter(
      (s) => !s.id.toLowerCase().includes(idPart.toLowerCase()),
    ),
  };
}

export function clearMatchTicketStubs(player: PlayerState): PlayerState {
  return {
    ...player,
    matchTicketStubs: [],
    matchPrepTag: null,
  };
}

/**
 * Evaluates all active Match Ticket Stubs that apply to a Match Day D20 check.
 */
export function getMatchTicketRollBonus(
  player: PlayerState,
  statKey: StatKey,
  ctx?: RollContext,
): { bonus: number; items: RollBonusLine[]; matchingStubs: MatchTicketStub[] } {
  if (!ctx?.isMatch && ctx?.eventSubtype !== 'match') {
    return { bonus: 0, items: [], matchingStubs: [] };
  }
  const stubs = player.matchTicketStubs ?? [];
  let bonus = 0;
  const items: RollBonusLine[] = [];
  const matchingStubs: MatchTicketStub[] = [];

  for (const stub of stubs) {
    if (stub.stat === 'all' || stub.stat === statKey) {
      bonus += stub.bonus;
      items.push({ label: `TICKET: ${stub.label.toUpperCase()}`, value: stub.bonus });
      matchingStubs.push(stub);
    }
  }

  return { bonus, items, matchingStubs };
}

/**
 * Monthly Anchor Calendar badge so every fourth matchweek carries a concrete story stake.
 */
export function getMonthlyAnchorBadge(fixture: Fixture | null, player: PlayerState): {
  label: string;
  tone: 'gold' | 'red' | 'ink';
} | null {
  if (!fixture) return null;
  if (fixture.isDerby || fixture.rivalryTier === 'BITTER') {
    return { label: 'ANCHOR · DERBY DAY', tone: 'red' };
  }
  if ((player.gafferTrust ?? player.approval) <= 32) {
    return { label: 'ANCHOR · GAFFER ULTIMATUM', tone: 'red' };
  }
  if (fixture.matchweek % 6 === 0) {
    return { label: 'ANCHOR · TINPOT CUP TIE', tone: 'gold' };
  }
  if (fixture.matchweek % 4 === 0) {
    return { label: 'ANCHOR · SCOUT IN STANDS', tone: 'gold' };
  }
  return null;
}
