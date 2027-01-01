import type {
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  GameEvent,
  MatchTicketStub,
  PlayerState,
  RollContext,
  SelectionStatus,
} from '../types';
import { addCareerTag, applyHeatDelta, getHeatZone } from './heat';
import { applyFameDelta } from './fame';
import { grantStatus } from '../statuses';
import { addMatchTicketStub } from './weekPrep';

export interface CallYourShotConfig {
  baseChoice: EventChoice;
  ballisticoChoice: EventChoice;
  energyCost: number;
  nerveCost: number;
  heatUpside: number;
  fameUpside: number;
  heatDownside: number;
}

export interface CallYourShotResolution {
  isBallistico: boolean;
  stamp: 'SCREAMER' | 'UNTOUCHABLE' | 'NAILED' | 'STEADY' | 'BOTTLED' | 'BOOKED' | 'STRAINED' | 'EXPOSED';
  stampTone: 'gold' | 'red' | 'ink';
  heatDelta: number;
  fameDelta: number;
  ratingBoost: number;
  approvalBoost: number;
  extraHeadline?: string;
  energyBurned: number;
  rivalRattled: boolean;
}

/**
 * Generates a "GO BALLISTICO" press-your-luck variant for any Match Day EventChoice.
 * Standard play stays DC 10-12; GO BALLISTICO pushes DC to 15-17 (burns 3 Stamina)
 * for huge rating, Heat (+26), Fame (+10), and Sunday Back Page glory — or Signal Red viral flop.
 */
export function buildCallYourShotVariant(
  choice: EventChoice,
  player: PlayerState,
): CallYourShotConfig {
  const zone = getHeatZone(player.heat ?? 0);
  const ballisticoDc = Math.max(15, Math.min(17, choice.dc + (zone === 'BALLISTICO' ? 2 : 3)));
  const ballisticoChoice: EventChoice = {
    ...choice,
    id: `${choice.id}_ballistico`,
    label: `GO BALLISTICO — ${choice.label}`,
    dc: ballisticoDc,
    reckless: true,
    riskTag: 'WILDCARD',
    outcomes: {
      critical_success: {
        ...choice.outcomes.critical_success,
        text: `ABSOLUTE SCENES! ${choice.outcomes.critical_success.text} The entire stand loses its mind.`,
        deltas: {
          ...choice.outcomes.critical_success.deltas,
          goals: Math.max(1, choice.outcomes.critical_success.deltas.goals ?? 0),
          form: (choice.outcomes.critical_success.deltas.form ?? 0) + 3,
          morale: (choice.outcomes.critical_success.deltas.morale ?? 0) + 4,
          approval: (choice.outcomes.critical_success.deltas.approval ?? 0) + 4,
        },
        log: `CALLED THE SHOT & DELIVERED: ${choice.outcomes.critical_success.log}`,
      },
      success: {
        ...choice.outcomes.success,
        text: `CALLED IT AND BURIED IT! ${choice.outcomes.success.text}`,
        deltas: {
          ...choice.outcomes.success.deltas,
          form: (choice.outcomes.success.deltas.form ?? 0) + 2,
          morale: (choice.outcomes.success.deltas.morale ?? 0) + 3,
          approval: (choice.outcomes.success.deltas.approval ?? 0) + 3,
        },
        log: `GO BALLISTICO HIT: ${choice.outcomes.success.log}`,
      },
      fail: {
        ...choice.outcomes.fail,
        text: `BOTTLED IT ON LIVE TV! ${choice.outcomes.fail.text} Rival smirks straight at the camera.`,
        deltas: {
          ...choice.outcomes.fail.deltas,
          morale: (choice.outcomes.fail.deltas.morale ?? 0) - 4,
          approval: (choice.outcomes.fail.deltas.approval ?? 0) - 4,
        },
        log: `BOTTLED BALLISTICO CALL: ${choice.outcomes.fail.log}`,
      },
      critical_fail: {
        ...choice.outcomes.critical_fail,
        text: `VIRAL MEME DISASTER! ${choice.outcomes.critical_fail.text} Clipped in 4K before the ball stops rolling.`,
        deltas: {
          ...choice.outcomes.critical_fail.deltas,
          morale: (choice.outcomes.critical_fail.deltas.morale ?? 0) - 7,
          approval: (choice.outcomes.critical_fail.deltas.approval ?? 0) - 6,
          yellowCards: (choice.outcomes.critical_fail.deltas.yellowCards ?? 0) + 1,
        },
        log: `CATASTROPHIC BALLISTICO FLOP: ${choice.outcomes.critical_fail.log}`,
      },
    },
  };

  return {
    baseChoice: choice,
    ballisticoChoice,
    energyCost: 3,
    nerveCost: zone === 'ON_TILT' ? 4 : 2,
    heatUpside: 26,
    fameUpside: 10,
    heatDownside: -28,
  };
}

/**
 * Evaluates kinetic stamp, Heat/Tilt pendulum swing, Fame spike, and meme headline after a Match Day roll.
 */
export function resolveCallYourShotImpact(params: {
  player: PlayerState;
  dice: DiceBreakdown;
  outcome: EventOutcome;
  isBallistico: boolean;
  isDerby: boolean;
}): CallYourShotResolution {
  const { player, dice, outcome, isBallistico, isDerby } = params;
  const shortName = player.name.split(' ').slice(-1)[0]?.toUpperCase() || 'KID';
  const scoredGoal = (outcome.deltas.goals ?? 0) > 0;
  const booked = (outcome.deltas.yellowCards ?? 0) > 0;
  const hurt = (outcome.deltas.injuryDays ?? 0) > 0;

  if (isBallistico) {
    if (dice.tier === 'critical_success') {
      return {
        isBallistico: true,
        stamp: scoredGoal ? 'SCREAMER' : 'UNTOUCHABLE',
        stampTone: 'gold',
        heatDelta: isDerby ? 34 : 28,
        fameDelta: isDerby ? 14 : 10,
        ratingBoost: 0.9,
        approvalBoost: 5,
        extraHeadline: `${shortName} GOES BALLISTICO — PURE FILTH UNDER THE FLOODLIGHTS!`,
        energyBurned: 3,
        rivalRattled: true,
      };
    }
    if (dice.tier === 'success') {
      return {
        isBallistico: true,
        stamp: scoredGoal ? 'SCREAMER' : 'NAILED',
        stampTone: 'gold',
        heatDelta: isDerby ? 24 : 20,
        fameDelta: isDerby ? 9 : 6,
        ratingBoost: 0.5,
        approvalBoost: 3,
        extraHeadline: `${shortName} CALLS THE SHOT AND SILENCES THE AWAY END!`,
        energyBurned: 3,
        rivalRattled: true,
      };
    }
    return {
      isBallistico: true,
      stamp: hurt ? 'STRAINED' : booked ? 'BOOKED' : 'BOTTLED',
      stampTone: 'red',
      heatDelta: dice.tier === 'critical_fail' ? -34 : -24,
      fameDelta: dice.tier === 'critical_fail' ? 6 : 2, // viral infamy still raises fame!
      ratingBoost: dice.tier === 'critical_fail' ? -0.9 : -0.4,
      approvalBoost: dice.tier === 'critical_fail' ? -6 : -3,
      extraHeadline:
        dice.tier === 'critical_fail'
          ? `VIRAL MEME: ${shortName} TRIES TO GO BALLISTICO AND FACE-PLANTS!`
          : `${shortName} BOTTLES AUDACIOUS CALL AS GAFFER FUMES!`,
      energyBurned: 3,
      rivalRattled: false,
    };
  }

  // Standard play resolution
  if (dice.tier === 'critical_success') {
    return {
      isBallistico: false,
      stamp: scoredGoal ? 'SCREAMER' : 'UNTOUCHABLE',
      stampTone: 'gold',
      heatDelta: 16,
      fameDelta: 5,
      ratingBoost: 0.4,
      approvalBoost: 2,
      energyBurned: 0,
      rivalRattled: true,
    };
  }
  if (dice.tier === 'success') {
    return {
      isBallistico: false,
      stamp: 'STEADY',
      stampTone: 'ink',
      heatDelta: 7,
      fameDelta: 2,
      ratingBoost: 0,
      approvalBoost: 0,
      energyBurned: 0,
      rivalRattled: false,
    };
  }
  if (dice.tier === 'fail') {
    return {
      isBallistico: false,
      stamp: booked ? 'BOOKED' : 'BOTTLED',
      stampTone: 'red',
      heatDelta: -10,
      fameDelta: 0,
      ratingBoost: -0.1,
      approvalBoost: 0,
      energyBurned: 0,
      rivalRattled: false,
    };
  }
  return {
    isBallistico: false,
    stamp: hurt ? 'STRAINED' : booked ? 'BOOKED' : 'BOTTLED',
    stampTone: 'red',
    heatDelta: -20,
    fameDelta: 2,
    ratingBoost: -0.3,
    approvalBoost: -2,
    energyBurned: 0,
    rivalRattled: false,
  };
}

/**
 * Rock Bottom is Playable: low Manager Trust / bench status puts you in a high-pressure 75' Touchline Cameo.
 */
export function getTouchlineCameoConfig(
  selectionStatus: SelectionStatus,
  injuryDays: number,
): {
  isCameo: boolean;
  entryMinute: number;
  eventMinutes: number[];
  banner: string;
} {
  if (selectionStatus === 'starter') {
    return {
      isCameo: false,
      entryMinute: 0,
      eventMinutes: [24, 58, 84],
      banner: 'STARTING XI · FULL 90 SHIFT',
    };
  }
  if (selectionStatus === 'sub') {
    return {
      isCameo: true,
      entryMinute: 75,
      eventMinutes: [78, 87],
      banner: 'TOUCHLINE CAMEO (75\') · 15 MINUTES TO STEAL THE SPOTLIGHT OR BLOW IT',
    };
  }
  return {
    isCameo: false,
    entryMinute: 90,
    eventMinutes: injuryDays > 0 ? [] : [82],
    banner:
      injuryDays > 0
        ? 'PHYSIO BOX · REHAB OR RUSH BACK GAMBLE'
        : 'OUT OF FAVOUR · LATE TOUCHLINE AUDITION (82\')',
  };
}

/**
 * Rush Back Early gamble when injured: lets you play Saturday with [-2 TWEAKED CALF] + [+1 GRIT]
 * on your Match Ticket, risking permanent Glass Ankles tag if aggravated.
 */
export function applyRushBackEarlyGamble(
  player: PlayerState,
  aggravated: boolean,
): { player: PlayerState; stub: MatchTicketStub; note: string } {
  const stub: MatchTicketStub = {
    id: `stub_rush_back_${player.dayIndex}`,
    label: 'RUSHED BACK',
    stat: 'all',
    bonus: -1,
    source: 'Played Through Injury Knock (-2 Calf / +1 Grit)',
    tone: 'red',
    detail: 'Net -1 Match Day checks, +6 Gaffer Trust if you score',
  };

  let next = addMatchTicketStub(player, stub);
  next = applyHeatDelta(next, 10).player;
  next = applyFameDelta(next, 4);

  if (aggravated) {
    next = grantStatus(next, 'glass_ankles', 6);
    next = addCareerTag(next, 'glass_ankles');
    next = {
      ...next,
      injuryDays: Math.max(3, (next.injuryDays ?? 1) + 2),
      playedThroughPain: true,
    };
    return {
      player: next,
      stub,
      note: 'Ankle popped under a late challenge — permanent Glass Ankles tag gained (+2d injury)!',
    };
  }

  return {
    player: { ...next, playedThroughPain: true },
    stub,
    note: 'Strapped tight with roofing tape. Rushed Back stub snapped onto Match Ticket.',
  };
}

export function getChalkboardZoneFromEvent(
  ev: GameEvent | null,
  pitchPressure: number,
): 'LEFT_WING' | 'BOX' | 'MIDFIELD' | 'RIGHT_WING' | 'DEFENSE' {
  if (!ev) {
    if (pitchPressure >= 72) return 'BOX';
    if (pitchPressure <= 28) return 'DEFENSE';
    return 'MIDFIELD';
  }
  const text = `${ev.title} ${ev.description}`.toLowerCase();
  if (text.includes('penalty') || text.includes('box') || text.includes('header') || text.includes('one-on-one')) {
    return 'BOX';
  }
  if (text.includes('wing') || text.includes('touchline') || text.includes('cut inside') || text.includes('cross')) {
    return text.includes('left') ? 'LEFT_WING' : 'RIGHT_WING';
  }
  if (text.includes('tackle') || text.includes('clearance') || text.includes('block') || text.includes('defend')) {
    return 'DEFENSE';
  }
  return 'MIDFIELD';
}

export function getStubSummaryForRoll(
  stubs: MatchTicketStub[],
  stat: EventChoice['stat'],
): MatchTicketStub[] {
  return stubs.filter((s) => s.stat === 'all' || s.stat === stat);
}

export function buildMatchRollContextWithStubs(
  baseCtx: RollContext,
  isBallistico: boolean,
): RollContext {
  return {
    ...baseCtx,
    isMatch: true,
    isBallisticoShot: isBallistico,
  };
}
