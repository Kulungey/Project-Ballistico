import type {
  BuddyTier,
  Club,
  DressingRoomMood,
  PlayerState,
  PressTone,
  RivalTier,
  TransferOffer,
} from './types';
import { getBuddyAffinityScore } from './systems';
import { getDressingRoomMood, hasStatus } from './statuses';

export function getBuddyTier(buddyTrust: number): BuddyTier {
  if (buddyTrust >= 70) return 'RIDE_OR_DIE';
  if (buddyTrust >= 35) return 'COOL';
  return 'COLD';
}

export function getBuddyTierLabel(tier: BuddyTier): string {
  if (tier === 'RIDE_OR_DIE') return 'RIDE-OR-DIE';
  if (tier === 'COOL') return 'COOL';
  return 'COLD';
}

export function getRivalTier(rivalHeat: number): RivalTier {
  if (rivalHeat >= 70) return 'OBSESSED';
  if (rivalHeat >= 35) return 'PETULANT';
  return 'DISMISSIVE';
}

export function getRivalTierLabel(tier: RivalTier): string {
  if (tier === 'OBSESSED') return 'OBSESSED';
  if (tier === 'PETULANT') return 'PETULANT';
  return 'DISMISSIVE';
}

export function syncNpcMeters(player: PlayerState): PlayerState {
  const gafferTrust = Math.max(0, Math.min(100, Math.round(player.approval ?? player.gafferTrust ?? 48)));
  const buddyTrust = Math.max(
    0,
    Math.min(100, Math.round(player.buddyTrust ?? getBuddyAffinityScore(player.buddy) ?? 55)),
  );
  const rivalHeat = Math.max(0, Math.min(100, Math.round(player.rivalHeat ?? 35)));
  const dressingRoomMood: DressingRoomMood = getDressingRoomMood(player.teamCohesion ?? 46, player);

  return {
    ...player,
    approval: gafferTrust,
    gafferTrust,
    buddyTrust,
    rivalHeat,
    dressingRoomMood,
    buddy: player.buddy ? { ...player.buddy, affinityScore: buddyTrust } : null,
  };
}

export function formatPressQuoteHeadline(
  quote: string,
  playerName: string,
  tone: PressTone,
): string {
  const surname = playerName.trim().split(/\s+/).pop()?.toUpperCase() || 'PROSPECT';
  const cleaned = quote.replace(/["\u201C\u201D]/g, '').trim();
  const prefix =
    tone === 'VILLAIN' ? `${surname} SPARKS FURY` : tone === 'MAVERICK' ? `${surname} SMIRKS` : `${surname} PLAYS IT STRAIGHT`;
  return `${prefix}: "${cleaned}"`;
}

export function generateLeakQuote(player: PlayerState, tone: PressTone): string {
  if (tone === 'VILLAIN') {
    return 'Nobody in this league keeps up with me when the floodlights come on.';
  }
  if (tone === 'MAVERICK') {
    return `Tell ${player.rival?.name ?? 'them'} I left my boots by the radiator. I am ready.`;
  }
  return 'Keep your head down, hit the grass early, let the scoreline talk.';
}

/**
 * Generates scouting-driven transfer offers factoring Form, Media Darling, Finishing, and Composure.
 */
export function evaluateTransferInterest(
  player: PlayerState,
  clubs: Club[],
): TransferOffer[] {
  const currentClub = clubs.find((c) => c.id === player.clubId) ?? clubs[0];
  const isMediaDarling = hasStatus(player, 'media_darling');
  const fame = player.fame ?? 8;
  const heat = player.heat ?? 0;
  const scoutingScore =
    player.stats.form * 0.4 +
    player.stats.shooting * 0.25 +
    player.stats.morale * 0.2 +
    fame * 0.18 +
    (heat >= 60 ? 10 : heat <= -40 ? -8 : 0) +
    (isMediaDarling ? 14 : 0);

  const higher = [...clubs]
    .filter((c) => c.id !== currentClub.id && c.reputation >= currentClub.reputation + 2)
    .sort((a, b) => b.reputation - a.reputation)[0];
  const fallbackHigh = [...clubs]
    .filter((c) => c.id !== currentClub.id)
    .sort((a, b) => b.reputation - a.reputation)[0];
  const stepUpClub = higher ?? fallbackHigh;

  const midClub = [...clubs]
    .filter((c) => c.id !== currentClub.id && c.id !== stepUpClub.id)
    .sort((a, b) => a.reputation - b.reputation)[0];

  const fameWageBoost = Math.round(fame * 1.4);
  const baseWage = (scoutingScore >= 72 ? 380 : scoutingScore >= 58 ? 290 : 210) + fameWageBoost;
  const scoutingReason =
    heat >= 70
      ? 'Ballistico Mode highlight reel sparked a late bidding war.'
      : fame >= 55
        ? 'Box-office Fame tier pushed commercial directors to back the bid.'
        : isMediaDarling
          ? 'Media Darling buzz drove bidding up.'
          : player.stats.shooting >= 68
            ? 'Clinical Finishing caught their chief scout.'
            : player.stats.morale >= 70
              ? 'Cool Composure in tight games tipped the report.'
              : 'Tracked on steady match sharpness.';

  const offers: TransferOffer[] = [
    {
      id: `stay_${currentClub.id}`,
      kind: 'stay',
      clubId: currentClub.id,
      title: `Stay at ${currentClub.name}`,
      pitch: 'Keep your locker, steady trust (+10), and rebuild momentum.',
      approvalDelta: 10,
      moraleDelta: 4,
      tag: 'LOYALTY +10',
      wageOffer: Math.max(160, baseWage - 40),
      scoutingReason: 'Club wants another year on home grass.',
    },
    {
      id: `up_${stepUpClub.id}`,
      kind: 'step_up',
      clubId: stepUpClub.id,
      title: `Move to ${stepUpClub.name}`,
      pitch: `Step up (Rep ${stepUpClub.reputation}). Harder Starting XI bar, European nights.`,
      approvalDelta: -6,
      moraleDelta: 6,
      tag: stepUpClub.reputation >= 90 ? 'UCL STEP UP' : 'BIGGER CLUB',
      wageOffer: baseWage + 75,
      scoutingReason,
    },
  ];

  if (midClub) {
    offers.push({
      id: `mid_${midClub.id}`,
      kind: 'starter',
      clubId: midClub.id,
      title: `Sign for ${midClub.name}`,
      pitch: `Fresh start (Rep ${midClub.reputation}). Guaranteed trust (+14) and calmer press.`,
      approvalDelta: 14,
      moraleDelta: 3,
      tag: 'GUARANTEED XI',
      wageOffer: baseWage,
      scoutingReason: 'Promised regular minutes and calmer headlines.',
    });
  }

  return offers;
}

export interface DeadlineCounterResult {
  rolled: number;
  bonus: number;
  total: number;
  dc: number;
  tier: 'CRIT' | 'SUCCESS' | 'COLLAPSED';
  offer: TransferOffer;
  headline: string;
}

/**
 * Beat 2 of Deadline Day: Agent pushes for bigger wages & signing bonus via D20.
 */
export function resolveDeadlineCounterOffer(
  player: PlayerState,
  offer: TransferOffer,
  forcedRoll?: number,
  rng: () => number = Math.random,
): DeadlineCounterResult {
  const rolled = forcedRoll !== undefined ? forcedRoll : Math.floor(rng() * 20) + 1;
  const fameEdge = Math.floor((player.fame ?? 8) / 25);
  const composureEdge = Math.floor((player.stats.morale - 50) / 10);
  const originEdge = player.originTraitId === 'silver_tongued_maverick' ? 2 : 0;
  const bonus = fameEdge + composureEdge + originEdge;
  const total = rolled + bonus;
  const dc = offer.kind === 'step_up' ? 14 : 11;

  if (rolled === 20 || (rolled !== 1 && total >= dc + 5)) {
    return {
      rolled,
      bonus,
      total,
      dc,
      tier: 'CRIT',
      offer: {
        ...offer,
        wageOffer: (offer.wageOffer ?? 260) + 140,
        approvalDelta: offer.approvalDelta + 4,
        tag: `${offer.tag} + BONUS`,
      },
      headline: `AGENT MASTERCLASS: Wage bumped by +£140/wk before the 11 PM fax shuts!`,
    };
  }
  if (rolled !== 1 && total >= dc) {
    return {
      rolled,
      bonus,
      total,
      dc,
      tier: 'SUCCESS',
      offer: {
        ...offer,
        wageOffer: (offer.wageOffer ?? 260) + 65,
      },
      headline: `COUNTER ACCEPTED: Club chairman blinked — +£65/wk added to the contract.`,
    };
  }
  return {
    rolled,
    bonus,
    total,
    dc,
    tier: 'COLLAPSED',
    offer: {
      ...offer,
      wageOffer: Math.max(120, (offer.wageOffer ?? 260) - 55),
      approvalDelta: offer.approvalDelta - 4,
    },
    headline: `BLUFF CALLED: Chairman slammed the phone down — wage shaved £55/wk, take it or leave it!`,
  };
}
