import {
  formatDisplayLabel,
  getRoleTrainingCurriculum,
  getRollProbabilities,
  grantStatus,
  resolveDiceRoll,
  type RoleTrainingCurriculum,
} from '../engine';
import type {
  DiceBreakdown,
  EventChoice,
  MatchTicketStub,
  OutcomeTier,
  PlayerState,
  RollContext,
  RollProbabilities,
  StatKey,
} from '../types';
import { applyHeatDelta } from './heat';
import { applyFameDelta } from './fame';
import { addMatchTicketStub, advanceWeekBeat } from './weekPrep';

export const PIPS_PER_LEVEL = 5;

export type TrainingStance = 'safe_rep' | 'focus_drill' | 'edge_duel';

export interface RoleTrainingResult {
  player: PlayerState;
  stance: TrainingStance;
  curriculum: RoleTrainingCurriculum;
  pipsAddedPrimary: number;
  pipsAddedSecondary: number;
  statLeveledUp: StatKey[];
  breakdown: DiceBreakdown | null;
  tier: OutcomeTier | null;
  stamp: 'NAILED' | 'STEADY' | 'BOTCHED' | 'STRAINED';
  headline: string;
  details: string[];
  trustDelta: number;
  moraleDelta: number;
  staminaDelta: number;
  sharpnessDelta: number;
  injuryAddedDays: number;
  newsHeadline?: string;
}

export interface EnhancedTrainingResult extends RoleTrainingResult {
  stubAdded?: MatchTicketStub;
  heatDelta: number;
  fameDelta: number;
}

export function formatPipBar(pips: number, total = PIPS_PER_LEVEL): string {
  const filled = Math.max(0, Math.min(total, Math.floor(pips)));
  return '■'.repeat(filled) + '□'.repeat(total - filled);
}

export function buildTrainingStanceChoice(
  player: PlayerState,
  stance: Exclude<TrainingStance, 'safe_rep'>,
  isDerby = false,
): {
  curriculum: RoleTrainingCurriculum;
  choice: EventChoice;
  ctx: RollContext;
  dc: number;
  probabilities: RollProbabilities;
} {
  const curriculum = getRoleTrainingCurriculum(player);
  const fatigueDcMod = player.stats.stamina < 40 ? 2 : player.stats.stamina < 55 ? 1 : 0;
  const derbyDcMod = isDerby ? 1 : 0;
  const stanceOffset = stance === 'edge_duel' ? 2 : 0;
  const dc = curriculum.baseDc + fatigueDcMod + derbyDcMod + stanceOffset;

  const ctx: RollContext = {
    isTraining: true,
    isCoachInstruction: true,
    isLinkUp: (player.buddyTrust ?? 50) >= 65,
    isRivalMatch: stance === 'edge_duel',
    isPhysicalDuel: stance === 'edge_duel',
    isDerby,
  };

  const choice: EventChoice = {
    id: `train_${stance}_${curriculum.archetypeId}`,
    label:
      stance === 'focus_drill'
        ? `Focus Drill — ${curriculum.checkLabel}`
        : `Edge / Rival Duel — Full Intensity`,
    stat: curriculum.checkStat,
    dc,
    riskTag: stance === 'edge_duel' ? 'WILDCARD' : 'BALANCED',
    outcomes: {
      critical_success: { text: 'Electric session. Staff replayed your reps.', deltas: {}, log: `Nailed ${curriculum.drillTitle}.` },
      success: { text: 'Sharp work from whistle to whistle.', deltas: {}, log: `Completed ${curriculum.drillTitle}.` },
      fail: { text: 'Legs drifted late — messy finish.', deltas: {}, log: `Botched ${curriculum.drillTitle}.` },
      critical_fail: { text: 'Overcooked the final duel and tweaked something.', deltas: {}, log: `Strained in ${curriculum.drillTitle}.` },
    },
  };

  const probabilities = getRollProbabilities(player, choice, ctx);
  return { curriculum, choice, ctx, dc, probabilities };
}

function addPips(
  stats: PlayerState['stats'],
  pipProgress: Partial<Record<StatKey, number>>,
  key: StatKey,
  amount: number,
  leveled: StatKey[],
): { stats: PlayerState['stats']; pipProgress: Partial<Record<StatKey, number>> } {
  const nextPips = { ...pipProgress };
  const nextStats = { ...stats };
  let total = Math.max(0, (nextPips[key] ?? 0) + Math.round(amount));
  while (total >= PIPS_PER_LEVEL && nextStats[key] < 99) {
    total -= PIPS_PER_LEVEL;
    nextStats[key] = Math.min(99, nextStats[key] + 1);
    if (!leveled.includes(key)) leveled.push(key);
  }
  nextPips[key] = total;
  return { stats: nextStats, pipProgress: nextPips };
}

/**
 * Unified 3-Stance Role-Locked Pip Training Engine (merged from roleTraining.ts):
 * - safe_rep: +1 pip primary, light recovery, 0 injury risk; spamming 2+ cools Match Sharpness.
 * - focus_drill: Match-Prep D20 tied to next fixture; snaps Match Ticket stub.
 * - edge_duel: High-DC clash vs Rival; huge pips/Trust/Heat upside, real strain risk (extra for Glass Hamstring).
 */
export function executeStanceTraining(
  player: PlayerState,
  stance: TrainingStance,
  opts?: { rng?: () => number; forcedRoll?: number; isDerby?: boolean },
): RoleTrainingResult {
  const rng = opts?.rng ?? Math.random;
  const curriculum = getRoleTrainingCurriculum(player);
  const leveled: StatKey[] = [];
  const hasGlassHamstring = (player.v1TraitIds ?? []).includes('TR_GLASS_HAMSTRING');
  let pipState = {
    stats: { ...player.stats },
    pipProgress: { ...(player.pipProgress ?? {}) },
  };

  let primaryPips = 0;
  let secondaryPips = 0;
  let trustDelta = 0;
  let moraleDelta = 0;
  let staminaDelta = -2;
  let sharpnessDelta = 0;
  let injuryAddedDays = 0;
  let hotStreak = player.hotStreak ?? 0;
  let safeRepStreak = player.safeRepStreak ?? 0;
  let matchPrepTag = player.matchPrepTag ?? null;
  let breakdown: DiceBreakdown | null = null;
  let tier: OutcomeTier | null = null;
  let stamp: RoleTrainingResult['stamp'] = 'STEADY';
  let newsHeadline: string | undefined;
  let nextPlayer: PlayerState = { ...player };
  const details: string[] = [];

  if (stance === 'safe_rep') {
    primaryPips = 1;
    staminaDelta = 2;
    safeRepStreak += 1;
    hotStreak = Math.max(0, hotStreak - 1);
    stamp = 'STEADY';
    details.push(`+1 pip ${formatDisplayLabel(curriculum.primaryStat)} (zero injury risk).`);
    if (safeRepStreak >= 2) {
      sharpnessDelta = -3;
      details.push('Coasting warning: Rival smirked at cruise-control reps (-3 Match Sharpness).');
    }
  } else {
    safeRepStreak = 0;
    const { choice, ctx } = buildTrainingStanceChoice(player, stance, opts?.isDerby);
    const face = opts?.forcedRoll !== undefined ? opts.forcedRoll : Math.floor(rng() * 20) + 1;
    breakdown = resolveDiceRoll(player, choice, face, ctx);
    tier = breakdown.tier;

    if (stance === 'focus_drill') {
      staminaDelta = -4;
      if (tier === 'critical_success') {
        primaryPips = 3;
        secondaryPips = 1;
        trustDelta = 3;
        moraleDelta = 3;
        sharpnessDelta = 5;
        hotStreak += 1;
        stamp = 'NAILED';
        matchPrepTag = {
          label: curriculum.matchTagLabel,
          stat: curriculum.primaryStat,
          bonus: 2,
          createdDay: player.dayIndex,
        };
        nextPlayer = grantStatus(nextPlayer, 'locked_in', 2);
        details.push(`+${primaryPips} pips ${formatDisplayLabel(curriculum.primaryStat)}, +1 ${formatDisplayLabel(curriculum.secondaryStat)}.`);
        details.push(`Match Tag earned: ${curriculum.matchTagLabel} (+2 on Match Day ${formatDisplayLabel(curriculum.primaryStat)} checks).`);
      } else if (tier === 'success') {
        primaryPips = 2;
        secondaryPips = 1;
        trustDelta = 2;
        moraleDelta = 2;
        sharpnessDelta = 3;
        hotStreak += 1;
        stamp = 'NAILED';
        matchPrepTag = {
          label: curriculum.matchTagLabel,
          stat: curriculum.primaryStat,
          bonus: 1,
          createdDay: player.dayIndex,
        };
        details.push(`+${primaryPips} pips ${formatDisplayLabel(curriculum.primaryStat)}, +1 ${formatDisplayLabel(curriculum.secondaryStat)}.`);
        details.push(`Match Tag earned: ${curriculum.matchTagLabel} (+1 on Match Day ${formatDisplayLabel(curriculum.primaryStat)} checks).`);
      } else if (tier === 'fail') {
        primaryPips = 1;
        trustDelta = -1;
        moraleDelta = -1;
        sharpnessDelta = -1;
        hotStreak = 0;
        stamp = 'BOTCHED';
        details.push('Missed drill target — kept +1 pip baseline, slight fatigue.');
      } else {
        primaryPips = 0;
        trustDelta = -2;
        moraleDelta = -3;
        sharpnessDelta = -3;
        staminaDelta = -6;
        hotStreak = 0;
        injuryAddedDays = hasGlassHamstring ? 2 : 1;
        stamp = 'STRAINED';
        nextPlayer = grantStatus(nextPlayer, 'heavy_legs', 2);
        details.push(`Strained on final rep: 0 pips, ${injuryAddedDays}-day knock, Heavy Legs (-2 Pace).`);
      }
    } else {
      // edge_duel (high-risk vs Rival)
      staminaDelta = -6;
      if (tier === 'critical_success') {
        primaryPips = 4;
        secondaryPips = 2;
        trustDelta = 5;
        moraleDelta = 5;
        sharpnessDelta = 7;
        hotStreak += 2;
        stamp = 'NAILED';
        matchPrepTag = {
          label: 'Duel Winner',
          stat: 'all',
          bonus: 2,
          createdDay: player.dayIndex,
        };
        nextPlayer = grantStatus(nextPlayer, 'fired_up', 2);
        nextPlayer = { ...nextPlayer, rivalHeat: Math.min(100, (nextPlayer.rivalHeat ?? 40) + 10) };
        newsHeadline = `LOCAL: ${player.name.split(' ').slice(-1)[0]} embarrassed ${player.rival?.name ?? 'his rival'} in heated training duel.`;
        details.push(`CRUSHED RIVAL DUEL! +${primaryPips} pips ${formatDisplayLabel(curriculum.primaryStat)}, +2 ${formatDisplayLabel(curriculum.secondaryStat)}.`);
        details.push('Match Tag: Duel Winner (+2 all Match Day checks) + Fired Up.');
      } else if (tier === 'success') {
        primaryPips = 3;
        secondaryPips = 1;
        trustDelta = 3;
        moraleDelta = 3;
        sharpnessDelta = 5;
        hotStreak += 1;
        stamp = 'NAILED';
        matchPrepTag = {
          label: 'Duel Edge',
          stat: curriculum.primaryStat,
          bonus: 1,
          createdDay: player.dayIndex,
        };
        nextPlayer = { ...nextPlayer, rivalHeat: Math.min(100, (nextPlayer.rivalHeat ?? 40) + 6) };
        details.push(`Won the duel! +${primaryPips} pips ${formatDisplayLabel(curriculum.primaryStat)}, +1 ${formatDisplayLabel(curriculum.secondaryStat)}, +3 Trust.`);
      } else if (tier === 'fail') {
        primaryPips = 0;
        trustDelta = -2;
        moraleDelta = -3;
        sharpnessDelta = -3;
        hotStreak = 0;
        if (hasGlassHamstring) {
          injuryAddedDays = 1;
          stamp = 'STRAINED';
          nextPlayer = grantStatus(nextPlayer, 'heavy_legs', 2);
          details.push('Glass Hamstring twanged chasing the rival: 1-day knock, -2 Trust.');
        } else {
          stamp = 'BOTCHED';
          details.push('Rival won the duel cleanly. Zero pips, -2 Trust, locker-room chirps.');
        }
      } else {
        primaryPips = 0;
        trustDelta = -4;
        moraleDelta = -5;
        sharpnessDelta = -5;
        staminaDelta = -8;
        hotStreak = 0;
        injuryAddedDays = hasGlassHamstring ? 3 : 2;
        stamp = 'STRAINED';
        nextPlayer = grantStatus(nextPlayer, 'heavy_legs', 2);
        newsHeadline = `RUMOUR: ${player.name.split(' ').slice(-1)[0]} limped out of fiery training bust-up (${injuryAddedDays}d knock).`;
        details.push(`NAT 1! Pulled up lame chasing the rival — ${injuryAddedDays}-day knock, Heavy Legs, -4 Trust.`);
      }
    }
  }

  if (hotStreak >= 2) {
    nextPlayer = grantStatus(nextPlayer, 'hot_streak', 3);
    details.push(`Hot Streak active (${hotStreak} sharp sessions — +1 live bonus).`);
  }

  if (primaryPips > 0) pipState = addPips(pipState.stats, pipState.pipProgress, curriculum.primaryStat, primaryPips, leveled);
  if (secondaryPips > 0) pipState = addPips(pipState.stats, pipState.pipProgress, curriculum.secondaryStat, secondaryPips, leveled);

  pipState.stats.morale = Math.max(1, Math.min(99, pipState.stats.morale + moraleDelta));
  pipState.stats.stamina = Math.max(1, Math.min(99, pipState.stats.stamina + staminaDelta));
  pipState.stats.form = Math.max(1, Math.min(99, pipState.stats.form + (stamp === 'NAILED' ? 2 : stamp === 'STRAINED' ? -2 : 0)));

  const nextTrust = Math.max(0, Math.min(100, (nextPlayer.gafferTrust ?? nextPlayer.approval) + trustDelta));
  nextPlayer = {
    ...nextPlayer,
    stats: pipState.stats,
    pipProgress: pipState.pipProgress,
    approval: nextTrust,
    gafferTrust: nextTrust,
    hotStreak,
    safeRepStreak,
    matchPrepTag,
    morningDone: true,
    trainStreak: (nextPlayer.trainStreak ?? 0) + 1,
    matchSharpness: Math.max(20, Math.min(100, (nextPlayer.matchSharpness ?? 55) + sharpnessDelta)),
    injuryDays: Math.max(nextPlayer.injuryDays ?? 0, (nextPlayer.injuryDays ?? 0) + injuryAddedDays),
  };

  if (
    stamp === 'NAILED' &&
    nextPlayer.noticeboardMission &&
    nextPlayer.noticeboardMission.status === 'ACTIVE' &&
    nextPlayer.noticeboardMission.metric === 'SHARP_SESSIONS'
  ) {
    const nb = nextPlayer.noticeboardMission;
    const nextProg = Math.min(nb.target, nb.progress + 1);
    nextPlayer.noticeboardMission = { ...nb, progress: nextProg };
    details.push(`Noticeboard: ${nb.title} (${nextProg}/${nb.target}).`);
  }

  if (leveled.length > 0) {
    details.push(`LEVEL UP: ${leveled.map((s) => `${formatDisplayLabel(s)} +1`).join(', ')}!`);
  }

  const headline = `${curriculum.archetypeName} · ${
    stance === 'safe_rep' ? 'Safe Rep' : stance === 'focus_drill' ? 'Focus Drill' : 'Edge Duel'
  } — ${stamp}`;

  return {
    player: nextPlayer,
    stance,
    curriculum,
    pipsAddedPrimary: primaryPips,
    pipsAddedSecondary: secondaryPips,
    statLeveledUp: leveled,
    breakdown,
    tier,
    stamp,
    headline,
    details,
    trustDelta,
    moraleDelta,
    staminaDelta,
    sharpnessDelta,
    injuryAddedDays,
    newsHeadline,
  };
}

/**
 * Role-Locked 3-Stance Pip Training beat with Match Ticket Stubs, Heat/Fame & Week Beat transition.
 */
export function runRoleLockedTrainingBeat(
  player: PlayerState,
  stance: TrainingStance,
  opts?: { rng?: () => number; forcedRoll?: number; isDerby?: boolean },
): EnhancedTrainingResult {
  const base = executeStanceTraining(player, stance, opts);
  let next = base.player;
  let stubAdded: MatchTicketStub | undefined;
  let heatDelta = 0;
  let fameDelta = 0;

  if (stance === 'safe_rep') {
    heatDelta = (next.safeRepStreak ?? 0) >= 2 ? -8 : -4;
  } else if (stance === 'focus_drill') {
    if (base.tier === 'critical_success') {
      heatDelta = 14;
      fameDelta = 2;
      stubAdded = {
        id: `stub_focus_${player.dayIndex}`,
        label: base.curriculum.matchTagLabel.toUpperCase(),
        stat: base.curriculum.primaryStat,
        bonus: 2,
        source: 'Nailed Focus Drill (Nat 20)',
        tone: 'gold',
        detail: `+2 Match Day ${formatDisplayLabel(base.curriculum.primaryStat)} checks`,
      };
    } else if (base.tier === 'success') {
      heatDelta = 8;
      stubAdded = {
        id: `stub_focus_${player.dayIndex}`,
        label: base.curriculum.matchTagLabel.toUpperCase(),
        stat: base.curriculum.primaryStat,
        bonus: 1,
        source: 'Clean Focus Drill',
        tone: 'neutral',
        detail: `+1 Match Day ${formatDisplayLabel(base.curriculum.primaryStat)} checks`,
      };
    } else if (base.tier === 'fail') {
      heatDelta = -6;
    } else {
      heatDelta = -14;
      stubAdded = {
        id: `stub_strain_${player.dayIndex}`,
        label: 'TWEAKED CALF',
        stat: 'pace',
        bonus: -2,
        source: 'Strained on Final Drill Rep',
        tone: 'red',
        detail: '-2 Pace on Saturday until cryo/rehab',
      };
    }
  } else {
    if (base.tier === 'critical_success') {
      heatDelta = 24;
      fameDelta = 6;
      stubAdded = {
        id: `stub_duel_${player.dayIndex}`,
        label: 'DUEL WINNER',
        stat: 'all',
        bonus: 2,
        source: 'Crushed Rival Duel in Front of Gaffer',
        tone: 'gold',
        detail: '+2 all Saturday Match Day checks',
      };
    } else if (base.tier === 'success') {
      heatDelta = 15;
      fameDelta = 3;
      stubAdded = {
        id: `stub_duel_${player.dayIndex}`,
        label: 'DUEL EDGE',
        stat: base.curriculum.primaryStat,
        bonus: 1,
        source: 'Won Training Ground Rival Duel',
        tone: 'gold',
        detail: `+1 Match Day ${formatDisplayLabel(base.curriculum.primaryStat)} checks`,
      };
    } else if (base.tier === 'fail') {
      heatDelta = -14;
    } else {
      heatDelta = -22;
      fameDelta = 2;
      stubAdded = {
        id: `stub_duel_bust_${player.dayIndex}`,
        label: 'TWEAKED CALF',
        stat: 'pace',
        bonus: -2,
        source: 'Nat 1 Rival Duel Bust-Up',
        tone: 'red',
        detail: `-2 Pace on Saturday + ${base.injuryAddedDays}-day knock`,
      };
    }
  }

  if (stubAdded) next = addMatchTicketStub(next, stubAdded);
  if (heatDelta !== 0) next = applyHeatDelta(next, heatDelta).player;
  if (fameDelta !== 0) next = applyFameDelta(next, fameDelta);

  next = {
    ...next,
    sharpSessionsTotal: (next.sharpSessionsTotal ?? 0) + (base.stamp === 'NAILED' ? 1 : 0),
  };
  next = advanceWeekBeat(next, 'CITY_NIGHT');

  return {
    ...base,
    player: next,
    stubAdded,
    heatDelta,
    fameDelta,
  };
}
