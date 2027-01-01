import type {
  Club,
  ClubDynamicState,
  GameEvent,
  OriginTraitDef,
  OriginTraitId,
  PlayerState,
  RivalryTier,
  SquadRespectTier,
  TeammatePersonality,
  TeammateRecord,
} from './types';
import { grantStatus } from './statuses';

export const ORIGIN_TRAITS: Record<OriginTraitId, OriginTraitDef> = {
  academy_golden_boy: {
    id: 'academy_golden_boy',
    name: 'Academy Golden Boy',
    statMods: { passing: 2, morale: 1 },
    statStamp: '+2 TEC / +1 COM',
    perkStamp: '+10 GAFFER TRUST / MEDIA DARLING AURA',
    tradeoffStamp: '-10 HARD LEADER & QUIET GRINDER',
    gafferTrustDelta: 10,
    hardLeaderDelta: -10,
    quietGrinderDelta: -10,
    mediaDarlingAura: true,
  },
  street_cage_baller: {
    id: 'street_cage_baller',
    name: 'Street Cage Baller',
    statMods: { pace: 2, shooting: 2 },
    statStamp: '+2 PAC / +2 FIN',
    perkStamp: '+2 CHAOS, HOTEL & UNDERDOG ROLLS',
    tradeoffStamp: '-1 COM VS AUTHORITY / -5 TRUST',
    gafferTrustDelta: -5,
    hardLeaderDelta: -4,
    quietGrinderDelta: 0,
  },
  old_head: {
    id: 'old_head',
    name: 'Old Head',
    statMods: { morale: 2, stamina: 1, pace: -1 },
    statStamp: '+2 COM / +1 STA / -1 PAC',
    perkStamp: 'IGNORES U19 PENALTY / +2 RALLY SPEECH',
    tradeoffStamp: '-1 PACE CEILING / SLOWER SPRINT',
    gafferTrustDelta: 0,
    ignoreU19Penalty: true,
    hardLeaderDelta: 6,
    quietGrinderDelta: 4,
  },
  grafter: {
    id: 'grafter',
    name: 'Grafter',
    statMods: { stamina: 2, form: 2, passing: -1 },
    statStamp: '+2 STA / +2 STR / -1 TEC',
    perkStamp: '1ST HEAVY LEGS/WK IGNORED / +10 VETS',
    tradeoffStamp: '-1 TEC ON FLAIR & FREE-KICKS',
    gafferTrustDelta: 3,
    hardLeaderDelta: 10,
    quietGrinderDelta: 10,
  },
  silver_tongued_maverick: {
    id: 'silver_tongued_maverick',
    name: 'Silver-Tongued Maverick',
    statMods: { morale: 2, shooting: 1 },
    statStamp: '+2 COM / +1 FIN',
    perkStamp: '+2 LOAN, PRESS & FINE CHECKS',
    tradeoffStamp: '2X PENALTY IF CAUGHT LYING',
    gafferTrustDelta: -2,
    hardLeaderDelta: -5,
    quietGrinderDelta: -2,
  },
};

export const ORIGIN_TRAIT_LIST: OriginTraitDef[] = Object.values(ORIGIN_TRAITS);

export const PERSONALITY_LABELS: Record<TeammatePersonality, string> = {
  HARD_LEADER: '[HARD LEADER]',
  CHILL_VET: '[CHILL VET]',
  MAVERICK: '[MAVERICK]',
  COMPANY_MAN: '[COMPANY MAN]',
  QUIET_GRINDER: '[QUIET GRINDER]',
};

export const RESPECT_TIER_BADGES: Record<SquadRespectTier, string> = {
  OUTCAST: '[OUTCAST]',
  TOLERATED: '[TOLERATED]',
  BACKED: '[BACKED]',
  TALISMAN: '[TALISMAN]',
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function getSquadRespectTier(respect: number): SquadRespectTier {
  if (respect >= 85) return 'TALISMAN';
  if (respect >= 65) return 'BACKED';
  if (respect >= 30) return 'TOLERATED';
  return 'OUTCAST';
}

export function getRespectLoanModifier(respect: number): number {
  const tier = getSquadRespectTier(respect);
  if (tier === 'OUTCAST') return -2;
  if (tier === 'BACKED' || tier === 'TALISMAN') return 1;
  return 0;
}

export function getClubBaseOvr(club: Club): number {
  return Math.round((club.attack + club.defense) / 2);
}

export function createInitialClubStates(clubs: Club[]): Record<string, ClubDynamicState> {
  const map: Record<string, ClubDynamicState> = {};
  for (const club of clubs) {
    map[club.id] = {
      clubId: club.id,
      morale: club.morale ?? 55,
      momentum: club.momentum ?? 0,
    };
  }
  return map;
}

/**
 * Computes effective club strength from base OVR, morale (0-100), and momentum (-3..+3).
 * Below/at 25 morale ([MELTDOWN]), applies an extra -10 penalty so even a 99 OVR giant can fall.
 */
export function getEffectiveClubOvr(
  club: Club,
  dynamic?: Partial<ClubDynamicState>,
): { effectiveOvr: number; baseOvr: number; morale: number; momentum: number; isMeltdown: boolean } {
  const baseOvr = getClubBaseOvr(club);
  const morale = clamp(dynamic?.morale ?? club.morale ?? 55, 0, 100);
  const momentum = clamp(dynamic?.momentum ?? club.momentum ?? 0, -3, 3);
  const isMeltdown = morale <= 25;
  const moraleAdj = Math.round((morale - 50) * 0.35);
  const momentumAdj = momentum * 4;
  const meltdownPenalty = isMeltdown ? -10 : 0;
  return {
    effectiveOvr: baseOvr + moraleAdj + momentumAdj + meltdownPenalty,
    baseOvr,
    morale,
    momentum,
    isMeltdown,
  };
}

export function updateClubMoraleAndMomentum(
  current: ClubDynamicState,
  result: 'WIN' | 'DRAW' | 'LOSS',
  rivalryTier: RivalryTier = 'NEUTRAL',
): ClubDynamicState {
  const rivalrySwing = rivalryTier === 'BITTER' ? 8 : rivalryTier === 'MODERATE' ? 4 : 0;
  if (result === 'WIN') {
    return {
      ...current,
      morale: clamp(current.morale + 7 + rivalrySwing, 0, 100),
      momentum: clamp(current.momentum + 1, -3, 3),
    };
  }
  if (result === 'LOSS') {
    return {
      ...current,
      morale: clamp(current.morale - 7 - rivalrySwing, 0, 100),
      momentum: clamp(current.momentum - 1, -3, 3),
    };
  }
  // Draw gently moves momentum toward 0
  return {
    ...current,
    morale: clamp(current.morale + (current.morale < 45 ? 1 : -1), 0, 100),
    momentum: current.momentum > 0 ? current.momentum - 1 : current.momentum < 0 ? current.momentum + 1 : 0,
  };
}

/**
 * Match pressure linked to rivalry tier, underdog gap, and team morale.
 * Clamped to 1..10.
 */
export function calculateMatchPressure(params: {
  base?: number;
  rivalryTier: RivalryTier;
  oppEffectiveOvr: number;
  playerEffectiveOvr: number;
  teamMorale: number;
}): {
  pressure: number;
  rivalryPressureBonus: number;
  underdogBonus: number;
  moraleRelief: number;
} {
  const base = params.base ?? 4;
  const rivalryPressureBonus =
    params.rivalryTier === 'BITTER' ? 2 : params.rivalryTier === 'MODERATE' ? 1 : 0;
  const gap = params.oppEffectiveOvr - params.playerEffectiveOvr;
  const underdogBonus = gap >= 12 ? 2 : gap >= 8 ? 1 : 0;
  const moraleRelief = Math.round((params.teamMorale - 50) / 15);
  const pressure = clamp(base + rivalryPressureBonus + underdogBonus - moraleRelief, 1, 10);
  return { pressure, rivalryPressureBonus, underdogBonus, moraleRelief };
}

export function shouldTriggerStepUp(params: {
  oppEffectiveOvr: number;
  playerEffectiveOvr: number;
  teamMorale: number;
  rivalryTier: RivalryTier;
  rng?: () => number;
}): boolean {
  const eligible =
    params.oppEffectiveOvr - params.playerEffectiveOvr >= 8 ||
    params.teamMorale < 45 ||
    params.rivalryTier === 'BITTER';
  if (!eligible) return false;
  const rng = params.rng ?? Math.random;
  return rng() < 1 / 3;
}

export interface StepUpResolution {
  rolled: number;
  composureMod: number;
  respectBonus: number;
  originBonus: number;
  total: number;
  dc: number;
  tier: 'CRIT' | 'SUCCESS' | 'FAIL';
  statusGrant: 'giant_killer' | 'rallied' | 'flat_speech';
  bonusStatus?: 'fired_up';
  moraleDelta: number;
  headline: string;
  summary: string;
}

export function resolveStepUpSpeech(
  player: PlayerState,
  clubName: string,
  forcedRoll?: number,
  dc = 12,
  rng: () => number = Math.random,
): StepUpResolution {
  const rolled = forcedRoll !== undefined ? forcedRoll : Math.floor(rng() * 20) + 1;
  const composureMod = Math.floor((player.stats.morale - 50) / 5);
  const respectBonus = (player.squadRespect ?? 45) >= 60 ? 2 : 0;
  const originBonus = player.originTraitId === 'old_head' ? 2 : 0;
  const total = rolled + composureMod + respectBonus + originBonus;
  const surname = player.name.trim().split(/\s+/).pop()?.toUpperCase() || 'KID';

  if (rolled === 20 || (rolled !== 1 && total >= dc + 5)) {
    return {
      rolled,
      composureMod,
      respectBonus,
      originBonus,
      total,
      dc,
      tier: 'CRIT',
      statusGrant: 'giant_killer',
      bonusStatus: 'fired_up',
      moraleDelta: 15,
      headline: `${surname} ROARS: ${clubName.toUpperCase()} BELIEVE`,
      summary: '[GIANT KILLER] Dead-quiet dressing room erupts. +3 Finishing/Composure today, Fired Up (2d), team morale +15.',
    };
  }
  if (rolled !== 1 && total >= dc) {
    return {
      rolled,
      composureMod,
      respectBonus,
      originBonus,
      total,
      dc,
      tier: 'SUCCESS',
      statusGrant: 'rallied',
      moraleDelta: 15,
      headline: `${surname} STEADIES THE ROOM BEFORE KICKOFF`,
      summary: '[RALLIED] Short, grounded words. Everybody knocks their studs and nods. +2 match rolls today, team morale +15.',
    };
  }
  return {
    rolled,
    composureMod,
    respectBonus,
    originBonus,
    total,
    dc,
    tier: 'FAIL',
    statusGrant: 'flat_speech',
    moraleDelta: -5,
    headline: `AWKWARD SILENCE IN ${clubName.toUpperCase()} TUNNEL`,
    summary: '[FLAT SPEECH] Voice cracks on the final line. Someone coughs beside the laundry basket. -1 Composure today, team morale -5.',
  };
}

export function computeInitialSquadRespect(age: number, originTraitId?: OriginTraitId): number {
  const origin = originTraitId ? ORIGIN_TRAITS[originTraitId] : undefined;
  const base = 52;
  const agePenalty = age <= 19 && !origin?.ignoreU19Penalty ? -10 : 0;
  return clamp(base + agePenalty, 0, 100);
}

export function buildClubTeammates(
  buddyName: string,
  age: number,
  originTraitId?: OriginTraitId,
): TeammateRecord[] {
  const origin = originTraitId ? ORIGIN_TRAITS[originTraitId] : undefined;
  const isU19 = age <= 19 && !origin?.ignoreU19Penalty;

  const hardLeaderStart = clamp(
    55 + (isU19 ? -15 : 0) + (origin?.hardLeaderDelta ?? 0),
    0,
    100,
  );
  const chillVetStart = clamp(55 + 10 + (origin?.chillVetDelta ?? 0), 0, 100);
  const quietGrinderStart = clamp(
    52 + (isU19 ? -5 : 0) + (origin?.quietGrinderDelta ?? 0),
    0,
    100,
  );
  const companyManStart = clamp(50 + Math.round((origin?.gafferTrustDelta ?? 0) * 0.5), 0, 100);

  return [
    {
      id: 'tm_captain',
      name: 'G. Barrow',
      pos: 'CB',
      age: 31,
      personality: 'HARD_LEADER',
      approval: hardLeaderStart,
      isCaptain: true,
    },
    {
      id: 'tm_buddy',
      name: buddyName,
      pos: 'MF',
      age: 25,
      personality: 'CHILL_VET',
      approval: chillVetStart,
      isBuddy: true,
    },
    {
      id: 'tm_maverick',
      name: 'D. Kowal',
      pos: 'RW',
      age: 23,
      personality: 'MAVERICK',
      approval: 48,
    },
    {
      id: 'tm_company',
      name: 'R. Penn',
      pos: 'CM',
      age: 27,
      personality: 'COMPANY_MAN',
      approval: companyManStart,
    },
    {
      id: 'tm_grinder',
      name: 'T. Hesketh',
      pos: 'LB',
      age: 29,
      personality: 'QUIET_GRINDER',
      approval: quietGrinderStart,
    },
  ];
}

export function reactTeammatesToEvent(
  teammates: TeammateRecord[],
  trigger:
    | 'TRAINING_GRIND'
    | 'SKIP_TRAINING'
    | 'DEBT_DEFAULT'
    | 'TABLOID_HEAT'
    | 'BOLD_QUOTE'
    | 'GOOD_MATCH'
    | 'POOR_MATCH'
    | 'PLAY_HURT'
    | 'BALLISTICO_MOMENT'
    | 'TILT_MELTDOWN',
): TeammateRecord[] {
  return teammates.map((tm) => {
    let delta = 0;
    if (tm.personality === 'HARD_LEADER') {
      if (trigger === 'TRAINING_GRIND' || trigger === 'GOOD_MATCH' || trigger === 'PLAY_HURT') delta = 4;
      if (trigger === 'BALLISTICO_MOMENT') delta = 5;
      if (trigger === 'SKIP_TRAINING' || trigger === 'DEBT_DEFAULT' || trigger === 'POOR_MATCH' || trigger === 'TILT_MELTDOWN') delta = -6;
      if (trigger === 'TABLOID_HEAT') delta = -4;
    } else if (tm.personality === 'CHILL_VET') {
      if (trigger === 'BOLD_QUOTE' || trigger === 'GOOD_MATCH' || trigger === 'BALLISTICO_MOMENT') delta = 3;
      if (trigger === 'TABLOID_HEAT' || trigger === 'TILT_MELTDOWN') delta = -2;
    } else if (tm.personality === 'MAVERICK') {
      if (trigger === 'BOLD_QUOTE' || trigger === 'BALLISTICO_MOMENT') delta = 6;
      if (trigger === 'TRAINING_GRIND') delta = -1;
      if (trigger === 'GOOD_MATCH') delta = -2; // jealous of spotlight
      if (trigger === 'TILT_MELTDOWN') delta = 2; // enjoys drama
    } else if (tm.personality === 'COMPANY_MAN') {
      if (trigger === 'TRAINING_GRIND') delta = 4;
      if (trigger === 'TABLOID_HEAT' || trigger === 'SKIP_TRAINING' || trigger === 'TILT_MELTDOWN') delta = -7;
    } else if (tm.personality === 'QUIET_GRINDER') {
      if (trigger === 'TRAINING_GRIND' || trigger === 'PLAY_HURT' || trigger === 'BALLISTICO_MOMENT') delta = 5;
      if (trigger === 'SKIP_TRAINING' || trigger === 'TILT_MELTDOWN') delta = -5;
    }
    return { ...tm, approval: clamp(tm.approval + delta, 0, 100) };
  });
}

export function getLockerRoomHeatWhisper(player: PlayerState): string {
  const heat = player.heat ?? 0;
  const captain = (player.teammates ?? []).find((t) => t.isCaptain)?.name ?? 'G. Barrow';
  if (heat >= 70) {
    return `${captain} taps your shinpad in the tunnel: "Nobody can live with you right now. Demand the ball."`;
  }
  if (heat <= -40) {
    return `${captain} catches your eye by the boot rack: "Head up, kid. Simple five-yard passes until the noise drops."`;
  }
  return `${captain} checks the tactics board: "Clean first touch on Saturday and the gaffer keeps you in."`;
}

export function applyOriginTraitToPlayer(
  player: PlayerState,
  originTraitId?: OriginTraitId,
): PlayerState {
  if (!originTraitId) return player;
  const def = ORIGIN_TRAITS[originTraitId];
  const nextStats = { ...player.stats };
  for (const [key, delta] of Object.entries(def.statMods)) {
    const k = key as keyof typeof nextStats;
    if (delta) {
      nextStats[k] = clamp(nextStats[k] + delta, 1, 99);
    }
  }
  const nextTrust = clamp(player.approval + def.gafferTrustDelta, 0, 100);
  let next: PlayerState = {
    ...player,
    originTraitId,
    stats: nextStats,
    approval: nextTrust,
    gafferTrust: nextTrust,
    squadRespect: computeInitialSquadRespect(player.age, originTraitId),
    teammates: buildClubTeammates(player.buddy?.name ?? 'Kenji Sato', player.age, originTraitId),
  };
  if (def.mediaDarlingAura) {
    next = grantStatus(next, 'media_darling', 3);
  }
  return next;
}

/**
 * 6 dedicated dressing-room friction/approval events keyed to personality + age.
 */
export const LOCKER_ROOM_EVENTS: GameEvent[] = [
  {
    id: 'lr_hard_leader_bollocking',
    category: 'off_pitch',
    subtype: 'home',
    title: 'The Captain Locks the Boot Room',
    illustration_placeholder: 'FIG. 07 / BOOT ROOM',
    placeholder_color: '#161513',
    description:
      'G. Barrow [HARD LEADER] taps the radiator pipe twice. "You are nineteen. Track back or carry the bib bag till Christmas."',
    choices: [
      {
        id: 'own_it',
        label: 'Take it straight-faced & stay late',
        stat: 'stamina',
        dc: 11,
        riskTag: 'SAFE',
        statusOnSuccess: { id: 'well_rested', days: 1 },
        outcomes: {
          critical_success: { text: 'Barrow nods once and hands you the spare match ball. Respect earned.', deltas: { approval: 6, cohesion: 5, stamina: 1 }, log: 'Won over the HARD LEADER with quiet work.' },
          success: { text: 'Twenty minutes of shuttle runs in drizzle. Tension clears.', deltas: { approval: 3, cohesion: 3 }, log: 'Absorbed captain criticism and stayed late.' },
          fail: { text: 'Legs heavy, pride dented, still no apology.', deltas: { morale: -2, cohesion: -2 }, log: 'Struggled through the extra boot-room shift.' },
          critical_fail: { text: 'You slip on a soapy stud mat right in front of him.', deltas: { morale: -4, approval: -3, cohesion: -3 }, log: 'Turned the captain lecture into comedy.' },
        },
      },
      {
        id: 'talk_back',
        label: 'Answer back with calm eye contact',
        stat: 'morale',
        dc: 14,
        riskTag: 'WILDCARD',
        minStat: { stat: 'morale', value: 62, label: 'COM 62' },
        outcomes: {
          critical_success: { text: 'The room goes dead silent. Barrow smirks once — he rates the spine.', deltas: { morale: 4, cohesion: 4, form: 2 }, log: 'Held ground calmly against the HARD LEADER.' },
          success: { text: 'Point landed without shouting. Both of you move on.', deltas: { morale: 2, cohesion: 2 }, log: 'Defused the boot-room callout evenly.' },
          fail: { text: 'Wrong day to lecture a 31-year-old center-back.', deltas: { approval: -4, cohesion: -4, morale: -3 }, log: 'Escalated a row with the HARD LEADER.' },
          critical_fail: { text: 'You are on bib duty until Tuesday week.', deltas: { approval: -7, cohesion: -6, morale: -5 }, log: 'Lost the room to the captain.' },
        },
      },
    ],
  },
  {
    id: 'lr_chill_vet_derby_tip',
    category: 'off_pitch',
    subtype: 'explore',
    title: 'Tea & Quiet Derby Advice',
    illustration_placeholder: 'FIG. 08 / CANTEEN TABLE',
    placeholder_color: '#161513',
    description:
      'Your [CHILL VET] teammate slides a chipped mug across the table. "Before a bitter derby, forget the badge. Watch the left-back’s standing heel."',
    choices: [
      {
        id: 'listen_close',
        label: 'Listen and memorize the trigger',
        stat: 'passing',
        dc: 10,
        riskTag: 'SAFE',
        statusOnSuccess: { id: 'in_the_zone', days: 2 },
        outcomes: {
          critical_success: { text: 'Sharpest five minutes of tactics all month.', deltas: { passing: 2, morale: 3, buddy: 2 }, log: 'Absorbed derby intel from the CHILL VET.' },
          success: { text: 'Calm mind, hot tea, clearer picture.', deltas: { passing: 1, morale: 2, buddy: 1 }, log: 'Took calm advice from the CHILL VET.' },
          fail: { text: 'You nod through half of it staring at a toast crumb.', deltas: { morale: 1 }, log: 'Drifted during canteen derby tips.' },
          critical_fail: { text: 'You spill tea straight onto his tactics notebook.', deltas: { buddy: -1, morale: -2 }, log: 'Soaked the CHILL VET notebook.' },
        },
      },
    ],
  },
  {
    id: 'lr_maverick_spotlight',
    category: 'off_pitch',
    subtype: 'party',
    title: 'Spotlight Friction With the Winger',
    illustration_placeholder: 'FIG. 09 / MIXED ZONE',
    placeholder_color: '#161513',
    description:
      'D. Kowal [MAVERICK] scowls at your shirt hanging near the TV mic. "One decent turn and the kid thinks he gets penalties now."',
    choices: [
      {
        id: 'trade_banter',
        label: 'Out-swagger him calmly',
        stat: 'shooting',
        dc: 13,
        riskTag: 'WILDCARD',
        pressToneShift: 'MAVERICK',
        quoteTemplate: 'Top bins settle arguments faster than hashtags.',
        outcomes: {
          critical_success: { text: 'He bursts out laughing. Respect grudgingly unlocked.', deltas: { form: 3, morale: 3, cohesion: 2 }, log: 'Won over the MAVERICK with dry swagger.' },
          success: { text: 'Clean shrug, quick grin. Tension stays playful.', deltas: { form: 2, morale: 1 }, log: 'Matched the MAVERICK energy.' },
          fail: { text: 'Sounds forced. He posts a cryptic training clip later.', deltas: { morale: -2, cohesion: -2 }, log: 'Lost a spotlight exchange with the MAVERICK.' },
          critical_fail: { text: 'Now he refuses to square it on the counter.', deltas: { cohesion: -4, morale: -4, rivalHeat: 8 }, log: 'Turned the MAVERICK cold.' },
        },
      },
      {
        id: 'defer',
        label: 'Tell him penalties are his — for now',
        stat: 'morale',
        dc: 10,
        riskTag: 'SAFE',
        outcomes: {
          critical_success: { text: 'Classy silence. Even the kit man approves.', deltas: { cohesion: 4, approval: 3, morale: 2 }, log: 'Defused MAVERICK ego for the squad.' },
          success: { text: 'He softens immediately and grabs an extra ball.', deltas: { cohesion: 2, morale: 1 }, log: 'Smoothed over spotlight friction.' },
          fail: { text: 'Looks slightly timid to older vets.', deltas: { morale: -1 }, log: 'Backtracked softly near the winger.' },
          critical_fail: { text: 'He calls you a teacher’s pet within earshot of the coach.', deltas: { morale: -3, cohesion: -2 }, log: 'Got teased for backing down.' },
        },
      },
    ],
  },
  {
    id: 'lr_company_man_leak',
    category: 'off_pitch',
    subtype: 'explore',
    title: 'Whispered Report to the Gaffer',
    illustration_placeholder: 'FIG. 10 / CORRIDOR',
    placeholder_color: '#161513',
    description:
      'R. Penn [COMPANY MAN] lingers outside the manager’s door holding a clipboard. You heard your surname once through the frosted glass.',
    choices: [
      {
        id: 'confront_calm',
        label: 'Step in cleanly and smile',
        stat: 'morale',
        dc: 12,
        riskTag: 'BALANCED',
        outcomes: {
          critical_success: { text: 'Caught flat-footed. The gaffer actually respects your timing.', deltas: { approval: 5, morale: 3 }, log: 'Intercepted the COMPANY MAN corridor whisper.' },
          success: { text: 'He mutters about bus times and moves along.', deltas: { approval: 2, morale: 1 }, log: 'Kept the COMPANY MAN honest.' },
          fail: { text: 'Looks defensive in front of the frosted door.', deltas: { approval: -3, cohesion: -2 }, log: 'Awkward corridor stand-off.' },
          critical_fail: { text: 'Your tabloid heat just doubled inside the building.', deltas: { approval: -6, morale: -4 }, log: 'Walked into a COMPANY MAN trap.' },
        },
      },
    ],
  },
  {
    id: 'lr_grinder_respect',
    category: 'off_pitch',
    subtype: 'home',
    title: '7:00 AM Rain Shuttle With the Fullback',
    illustration_placeholder: 'FIG. 11 / PITCH FOUR',
    placeholder_color: '#161513',
    description:
      'T. Hesketh [QUIET GRINDER] is already laying cones in horizontal rain. He doesn’t look up. "Two laps. No headphones."',
    choices: [
      {
        id: 'match_pace',
        label: 'Match him stride for stride',
        stat: 'stamina',
        dc: 11,
        riskTag: 'SAFE',
        statusOnSuccess: { id: 'well_rested', days: 2 },
        outcomes: {
          critical_success: { text: 'He taps your shoulder once at the gate. That means you are family.', deltas: { stamina: 2, approval: 5, cohesion: 4 }, log: 'Matched the QUIET GRINDER dawn session.' },
          success: { text: 'Wet socks, clean lungs, silent respect.', deltas: { stamina: 1, approval: 3, cohesion: 3 }, log: 'Ran dawn shuttles with the QUIET GRINDER.' },
          fail: { text: 'Blew up after lap one. He leaves without a word.', deltas: { stamina: -1, morale: -2 }, log: 'Faded in dawn rain shuttles.' },
          critical_fail: { text: 'Cramped right by the corner flag in full view.', deltas: { stamina: -2, injuryDays: 1, morale: -3 }, log: 'Tweaked calf chasing the QUIET GRINDER.' },
        },
      },
    ],
  },
  {
    id: 'lr_u19_vet_prank',
    category: 'off_pitch',
    subtype: 'home',
    title: 'Rookies’ Frozen Bootlaces',
    illustration_placeholder: 'FIG. 12 / LOCKER BENCH',
    placeholder_color: '#161513',
    description:
      'Someone tied your boots into the locker grate and swapped your tape for masking paper. Two senior pros wait to see how an 18-year-old reacts.',
    choices: [
      {
        id: 'laugh_it_off',
        label: 'Cut the laces calmly & grin',
        stat: 'morale',
        dc: 11,
        riskTag: 'BALANCED',
        outcomes: {
          critical_success: { text: 'Whole row applauds softly. Rookie tax officially paid.', deltas: { cohesion: 6, morale: 4, approval: 3 }, log: 'Passed the U19 boot-lace hazing cleanly.' },
          success: { text: 'Deadpan grin earns a spare pair of laces.', deltas: { cohesion: 3, morale: 2 }, log: 'Took the locker prank in stride.' },
          fail: { text: 'A brief mutter gives the vets a smirk.', deltas: { morale: -2, cohesion: -2 }, log: 'Let the U19 prank rattle you.' },
          critical_fail: { text: 'Snapped a stud wrench kicking the bench.', deltas: { cohesion: -5, approval: -4, morale: -4 }, log: 'Failed the locker room composure test.' },
        },
      },
    ],
  },
];

export const BITTER_RIVALRY_CHAOS_LINES = [
  '2 AM away-hotel fireworks rattled the sash windows until dawn. Sleep-Deprived risk!',
  'Someone left an unmarked brown parcel containing a dead plastic rat beside your locker.',
  'Tunnel stare-off turned shoulder-to-shoulder before kickoff. Crowd shaking the glass.',
];
