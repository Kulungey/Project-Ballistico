import type { CareerTagId, HeatZone, PlayerState, RollBonusLine, RollContext } from '../types';
import { hasStatus } from '../statuses';

export const HEAT_MIN = -100;
export const HEAT_MAX = 100;
export const BALLISTICO_THRESHOLD = 60;
export const TILT_THRESHOLD = -60;

export interface CareerTagDef {
  id: CareerTagId;
  label: string;
  tone: 'gold' | 'red' | 'ink';
  summary: string;
}

export const CAREER_TAG_DEFS: Record<CareerTagId, CareerTagDef> = {
  tabloid_darling: {
    id: 'tabloid_darling',
    label: 'Tabloid Darling',
    tone: 'gold',
    summary: 'Back-page favourite — higher sponsor offers, louder scrutiny.',
  },
  casino_rat: {
    id: 'casino_rat',
    label: 'Casino Rat',
    tone: 'red',
    summary: 'Floor bosses know your order. Paparazzi camp outside velvet doors.',
  },
  gaffers_favourite: {
    id: 'gaffers_favourite',
    label: "Gaffer's Favourite",
    tone: 'gold',
    summary: 'Trusted on the whiteboard. Extra leash when form dips.',
  },
  glass_ankles: {
    id: 'glass_ankles',
    label: 'Glass Ankles',
    tone: 'red',
    summary: 'Rushed back once too often. Hard challenges bite deeper.',
  },
  derby_villain: {
    id: 'derby_villain',
    label: 'Derby Villain',
    tone: 'red',
    summary: 'Away stands chant your name with venom (+1 derby edge, hotter fouls).',
  },
  training_beast: {
    id: 'training_beast',
    label: 'Training Beast',
    tone: 'gold',
    summary: 'First on Pitch Three, last off. Coaches quietly smile.',
  },
  peoples_champ: {
    id: 'peoples_champ',
    label: "People's Champ",
    tone: 'gold',
    summary: 'Signed every wet programme. Home end roars when you touch the ball.',
  },
};

export function clampHeat(value: number): number {
  return Math.max(HEAT_MIN, Math.min(HEAT_MAX, Math.round(value)));
}

export function getHeatValue(player: Pick<PlayerState, 'heat'>): number {
  return clampHeat(player.heat ?? 0);
}

export function getHeatZone(heat: number): HeatZone {
  if (heat >= BALLISTICO_THRESHOLD) return 'BALLISTICO';
  if (heat <= TILT_THRESHOLD) return 'ON_TILT';
  return 'STEADY';
}

export function getHeatZoneMeta(heat: number): {
  zone: HeatZone;
  label: string;
  tone: 'gold' | 'red' | 'ink';
  pitchNote: string;
} {
  const zone = getHeatZone(heat);
  if (zone === 'BALLISTICO') {
    return {
      zone,
      label: 'BALLISTICO MODE',
      tone: 'gold',
      pitchNote: '+1 live momentum · Showboat & Go Ballistico options unlocked.',
    };
  }
  if (zone === 'ON_TILT') {
    return {
      zone,
      label: 'ON TILT',
      tone: 'red',
      pitchNote: 'Rival smells blood · -1 composure checks, reckless gambles tempt you.',
    };
  }
  return {
    zone,
    label: 'STEADY',
    tone: 'ink',
    pitchNote: 'Monochrome focus · Land bold calls to swing toward Ballistico.',
  };
}

export function applyHeatDelta(player: PlayerState, delta: number): {
  player: PlayerState;
  prevZone: HeatZone;
  nextZone: HeatZone;
  enteredBallistico: boolean;
  enteredTilt: boolean;
} {
  const current = getHeatValue(player);
  const prevZone = getHeatZone(current);
  const nextHeat = clampHeat(current + delta);
  const nextZone = getHeatZone(nextHeat);
  const updated: PlayerState = {
    ...player,
    heat: nextHeat,
  };
  return {
    player: syncCareerTags(updated),
    prevZone,
    nextZone,
    enteredBallistico: prevZone !== 'BALLISTICO' && nextZone === 'BALLISTICO',
    enteredTilt: prevZone !== 'ON_TILT' && nextZone === 'ON_TILT',
  };
}

export function getHeatRollModifier(
  player: PlayerState,
  ctx?: RollContext,
): { bonus: number; items: RollBonusLine[] } {
  const heat = getHeatValue(player);
  const zone = getHeatZone(heat);
  const items: RollBonusLine[] = [];
  let bonus = 0;

  if (zone === 'BALLISTICO' && (ctx?.isMatch || ctx?.isTraining || ctx?.isBallisticoShot)) {
    bonus += 1;
    items.push({ label: 'BALLISTICO MODE', value: 1 });
  } else if (zone === 'ON_TILT' && (ctx?.isMatch || ctx?.isPresser || ctx?.isDecision)) {
    bonus -= 1;
    items.push({ label: 'ON TILT', value: -1 });
  }

  if ((player.careerTags ?? []).includes('derby_villain') && ctx?.isDerby) {
    bonus += 1;
    items.push({ label: 'DERBY VILLAIN', value: 1 });
  }

  return { bonus, items };
}

export function addCareerTag(player: PlayerState, tag: CareerTagId): PlayerState {
  const existing = player.careerTags ?? [];
  if (existing.includes(tag)) return player;
  return {
    ...player,
    careerTags: [...existing, tag].slice(0, 5),
  };
}

/**
 * Evaluates live player state and awards dynamic identity flags cleanly.
 */
export function syncCareerTags(player: PlayerState): PlayerState {
  let next = { ...player, careerTags: [...(player.careerTags ?? [])] };
  const add = (tag: CareerTagId) => {
    if (!next.careerTags.includes(tag)) next.careerTags.push(tag);
  };

  if ((next.casinoTrips ?? 0) >= 2) add('casino_rat');
  if ((next.gafferTrust ?? next.approval) >= 75) add('gaffers_favourite');
  if ((next.sharpSessionsTotal ?? 0) >= 3 || (next.hotStreak ?? 0) >= 3) add('training_beast');
  if ((next.fame ?? 0) >= 55 && hasStatus(next, 'media_darling')) add('tabloid_darling');
  if ((next.derbyPoints ?? 0) >= 3 && (next.rivalHeat ?? 0) >= 65) add('derby_villain');
  if (hasStatus(next, 'glass_ankles')) add('glass_ankles');

  next.careerTags = next.careerTags.slice(0, 5);
  return next;
}
