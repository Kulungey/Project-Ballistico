import type {
  ActiveStatus,
  DressingRoomMood,
  InjurySeverity,
  PlayerState,
  RollBonusLine,
  RollContext,
  StatKey,
  StatusId,
} from './types';

export const MAX_ACTIVE_STATUSES = 6;

export const STATUS_CATALOG: Record<
  StatusId,
  Omit<ActiveStatus, 'daysLeft'> & { defaultDays: number }
> = {
  // --- Buffs ---
  fired_up: {
    id: 'fired_up',
    label: 'Fired Up',
    kind: 'buff',
    effectText: '+2 match rolls',
    rollBonus: 2,
    matchOnly: true,
    defaultDays: 2,
  },
  in_the_zone: {
    id: 'in_the_zone',
    label: 'In the Zone',
    kind: 'buff',
    effectText: '+2 Composure',
    statKey: 'morale',
    statDelta: 2,
    defaultDays: 2,
  },
  well_rested: {
    id: 'well_rested',
    label: 'Well Rested',
    kind: 'buff',
    effectText: '+2 Stamina checks',
    statKey: 'stamina',
    statDelta: 2,
    defaultDays: 2,
  },
  media_darling: {
    id: 'media_darling',
    label: 'Media Darling',
    kind: 'buff',
    effectText: '+1 Trust/day & sponsor buzz',
    dailyTrust: 1,
    defaultDays: 3,
  },
  lucky_boots: {
    id: 'lucky_boots',
    label: 'Lucky Boots',
    kind: 'buff',
    effectText: '+1 Finishing',
    statKey: 'shooting',
    statDelta: 1,
    defaultDays: 3,
  },
  hot_streak: {
    id: 'hot_streak',
    label: 'Hot Streak',
    kind: 'buff',
    effectText: '+1 Morale/day',
    dailyMorale: 1,
    defaultDays: 3,
  },

  // --- Debuffs ---
  sleep_deprived: {
    id: 'sleep_deprived',
    label: 'Sleep-Deprived',
    kind: 'debuff',
    effectText: '-2 all checks',
    rollBonus: -2,
    defaultDays: 2,
  },
  heavy_legs: {
    id: 'heavy_legs',
    label: 'Heavy Legs',
    kind: 'debuff',
    effectText: '-2 Pace',
    statKey: 'pace',
    statDelta: -2,
    defaultDays: 2,
  },
  tabloid_heat: {
    id: 'tabloid_heat',
    label: 'Tabloid Heat',
    kind: 'debuff',
    effectText: '-2 Composure, higher fine risk',
    statKey: 'morale',
    statDelta: -2,
    higherFineRisk: true,
    defaultDays: 3,
  },
  debt_stress: {
    id: 'debt_stress',
    label: 'Debt Stress',
    kind: 'debuff',
    effectText: '-2 decision rolls',
    rollBonus: -2,
    defaultDays: 3,
  },
  tight_pockets: {
    id: 'tight_pockets',
    label: 'Tight Pockets',
    kind: 'debuff',
    effectText: '-1 social/Buddy rolls',
    defaultDays: 2,
  },
  locker_room_pariah: {
    id: 'locker_room_pariah',
    label: 'Locker-Room Pariah',
    kind: 'debuff',
    effectText: '-2 Trust/day',
    dailyTrust: -2,
    defaultDays: 3,
  },
  financial_distress: {
    id: 'financial_distress',
    label: 'Financial Distress',
    kind: 'debuff',
    effectText: '-2 morale/rolls, High Street locked',
    rollBonus: -2,
    defaultDays: 4,
  },
  restless: {
    id: 'restless',
    label: 'Restless',
    kind: 'debuff',
    effectText: '-1 Form & Composure',
    statKey: 'morale',
    statDelta: -1,
    defaultDays: 3,
  },
  sugar_crash: {
    id: 'sugar_crash',
    label: 'Sugar Crash',
    kind: 'debuff',
    effectText: '-1 all checks',
    rollBonus: -1,
    defaultDays: 1,
  },
  rallied: {
    id: 'rallied',
    label: 'Rallied',
    kind: 'buff',
    effectText: '+2 match rolls today',
    rollBonus: 2,
    matchOnly: true,
    defaultDays: 1,
  },
  giant_killer: {
    id: 'giant_killer',
    label: 'Giant Killer',
    kind: 'buff',
    effectText: '+3 Finishing & Composure today',
    rollBonus: 3,
    matchOnly: true,
    defaultDays: 1,
  },
  flat_speech: {
    id: 'flat_speech',
    label: 'Flat Speech',
    kind: 'debuff',
    effectText: '-1 Composure today',
    statKey: 'morale',
    statDelta: -1,
    defaultDays: 1,
  },
  casino_hangover: {
    id: 'casino_hangover',
    label: 'Casino Hangover',
    kind: 'debuff',
    effectText: '-2 all checks & sluggish legs',
    rollBonus: -2,
    higherFineRisk: true,
    defaultDays: 1,
  },
  locked_in: {
    id: 'locked_in',
    label: 'Locked In',
    kind: 'buff',
    effectText: '+1 all checks & training focus',
    rollBonus: 1,
    defaultDays: 2,
  },
  paparazzi_circus: {
    id: 'paparazzi_circus',
    label: 'Paparazzi Circus',
    kind: 'debuff',
    effectText: '-2 match composure & tabloid glare',
    rollBonus: -2,
    matchOnly: true,
    higherFineRisk: true,
    defaultDays: 3,
  },
  tweaked_calf: {
    id: 'tweaked_calf',
    label: 'Tweaked Calf',
    kind: 'debuff',
    effectText: '-2 Pace until rehabbed',
    statKey: 'pace',
    statDelta: -2,
    defaultDays: 2,
  },
  glass_ankles: {
    id: 'glass_ankles',
    label: 'Glass Ankles',
    kind: 'debuff',
    effectText: '-1 Stamina checks & higher knock risk',
    statKey: 'stamina',
    statDelta: -1,
    defaultDays: 6,
  },
};

export function createStatus(id: StatusId, daysOverride?: number): ActiveStatus {
  const def = STATUS_CATALOG[id];
  const { defaultDays, ...rest } = def;
  return {
    ...rest,
    daysLeft: Math.max(1, Math.min(6, Math.round(daysOverride ?? defaultDays))),
  };
}

export function hasStatus(player: PlayerState, id: StatusId): boolean {
  return (player.activeStatuses ?? []).some((s) => s.id === id);
}

/**
 * Adds or refreshes an active status while enforcing MAX_ACTIVE_STATUSES cap.
 * Prevents duplicate entries for the same StatusId.
 */
export function grantStatus(
  player: PlayerState,
  id: StatusId,
  daysOverride?: number,
): PlayerState {
  const next = createStatus(id, daysOverride);
  const existing = (player.activeStatuses ?? []).filter((s) => s.id !== id);
  const merged = [next, ...existing];
  if (merged.length > MAX_ACTIVE_STATUSES) {
    // Keep all critical financial/pariah debuffs if possible, drop oldest buff/low entry
    merged.length = MAX_ACTIVE_STATUSES;
  }
  return {
    ...player,
    activeStatuses: merged,
  };
}

export function removeStatus(player: PlayerState, id: StatusId): PlayerState {
  return {
    ...player,
    activeStatuses: (player.activeStatuses ?? []).filter((s) => s.id !== id),
  };
}

/**
 * Advances activeStatuses by `days`, applying daily morale/trust ticks and removing expired entries.
 */
export function tickActiveStatuses(
  player: PlayerState,
  days = 1,
): { player: PlayerState; expired: ActiveStatus[]; notes: string[] } {
  const notes: string[] = [];
  let moraleDelta = 0;
  let trustDelta = 0;
  const kept: ActiveStatus[] = [];
  const expired: ActiveStatus[] = [];

  for (const s of player.activeStatuses ?? []) {
    if (s.dailyMorale) moraleDelta += s.dailyMorale * days;
    if (s.dailyTrust) trustDelta += s.dailyTrust * days;
    const rem = s.daysLeft - days;
    if (rem > 0) {
      kept.push({ ...s, daysLeft: rem });
    } else {
      expired.push(s);
    }
  }

  const nextMorale = Math.max(1, Math.min(99, player.stats.morale + moraleDelta));
  const nextTrust = Math.max(0, Math.min(100, (player.gafferTrust ?? player.approval) + trustDelta));

  if (moraleDelta !== 0) {
    notes.push(`Status morale ${moraleDelta > 0 ? `+${moraleDelta}` : moraleDelta}.`);
  }
  if (trustDelta !== 0) {
    notes.push(`Status trust ${trustDelta > 0 ? `+${trustDelta}` : trustDelta}.`);
  }

  return {
    player: {
      ...player,
      stats: { ...player.stats, morale: nextMorale },
      approval: nextTrust,
      gafferTrust: nextTrust,
      activeStatuses: kept,
    },
    expired,
    notes,
  };
}

export function getStatusRollModifier(
  player: PlayerState,
  statKey: StatKey,
  ctx?: RollContext,
): { bonus: number; items: RollBonusLine[] } {
  let bonus = 0;
  const items: RollBonusLine[] = [];

  for (const s of player.activeStatuses ?? []) {
    let val = 0;
    if (s.id === 'fired_up' || s.id === 'rallied') {
      if (ctx?.isMatch || ctx?.eventSubtype === 'match') val += 2;
    } else if (s.id === 'giant_killer') {
      if ((ctx?.isMatch || ctx?.eventSubtype === 'match') && (statKey === 'shooting' || statKey === 'morale')) {
        val += 3;
      } else if (ctx?.isMatch || ctx?.eventSubtype === 'match') {
        val += 1;
      }
    } else if (s.id === 'tight_pockets') {
      if (ctx?.isSocial || ctx?.isLinkUp) val -= 1;
    } else if (s.id === 'debt_stress') {
      if (ctx?.isDecision || ctx?.eventSubtype === 'pre_match' || ctx?.eventSubtype === 'post_match') {
        val -= 2;
      } else {
        val -= 1;
      }
    } else if (s.id === 'financial_distress') {
      val -= 2;
    } else {
      if (s.rollBonus) val += s.rollBonus;
      if (s.statKey && s.statKey === statKey && s.statDelta) val += s.statDelta;
    }

    if (val !== 0) {
      bonus += val;
      items.push({ label: s.label.toUpperCase(), value: val });
    }
  }

  return { bonus, items };
}

export function getInjurySeverity(days: number): InjurySeverity {
  if (!Number.isFinite(days) || days <= 0) return 'NONE';
  if (days <= 2) return 'KNOCK';
  if (days <= 5) return 'STRAIN';
  return 'SERIOUS';
}

export function getDressingRoomMood(
  teamCohesion: number,
  player?: Pick<PlayerState, 'activeStatuses'>,
): DressingRoomMood {
  const hasPariah = (player?.activeStatuses ?? []).some((s) => s.id === 'locker_room_pariah');
  if (teamCohesion >= 68 && !hasPariah) return 'ELECTRIC';
  if (teamCohesion <= 32 || hasPariah) return 'MUTINY';
  return 'TENSE';
}

/**
 * Splits Fitness/Stamina from Match Sharpness (rolling 3-match momentum).
 * Resting cools sharpness slightly if overused while restoring stamina.
 */
export function applySharpnessFromRatings(recentRatings: number[], rating: number): {
  recentRatings: number[];
  sharpness: number;
} {
  const next = [rating, ...recentRatings].slice(0, 3);
  const avg = next.reduce((sum, r) => sum + r, 0) / Math.max(1, next.length);
  const sharpness = Math.max(20, Math.min(100, Math.round(50 + (avg - 6.2) * 18)));
  return { recentRatings: next, sharpness };
}

export function coolMatchSharpness(current: number, amount = 3): number {
  return Math.max(20, Math.min(100, Math.round(current - amount)));
}
