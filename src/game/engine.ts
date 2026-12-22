import clubsJson from '../data/clubs.json';
import eventsJson from '../data/events.json';
import {
  formatCalendarDate,
  generateSeasonFixtures,
  getEuropeanCompetition,
  getSeasonEndDay,
} from './fixtures';
import {
  addTraitToPlayer,
  clampAffinity,
  evaluateSeasonAwards,
  evaluateTraitUnlock,
  generateBuddyAndRival,
  generateTabloidHeadline,
  generateTransferOffers,
  getActiveTraitModifier,
  getRivalMatchBonus,
  hasTrait,
  removeTraitFromPlayer,
} from './systems';
import type {
  CareerLogEntry,
  Club,
  DiceBreakdown,
  EventCategory,
  EventChoice,
  EventSubtype,
  Fixture,
  GameEvent,
  GameOptions,
  LeagueRow,
  MoodTag,
  OutcomeTier,
  PlayerState,
  Position,
  PostMatchDestination,
  RollContext,
  RollProbabilities,
  SaveData,
  SeasonRecord,
  SelectionStatus,
  StatDeltas,
  StatKey,
  TransferOffer,
} from './types';

export * from './systems';

export const SAVE_STORAGE_KEY = 'project_ballistico_save_v2';
export const OPTIONS_STORAGE_KEY = 'project_ballistico_options_v1';
export const RETIREMENT_AGE = 36;
export const WEEKS_PER_SEASON = 18;

export const ALL_CLUBS: Club[] = clubsJson.clubs as Club[];
export const ALL_EVENTS: GameEvent[] = eventsJson.events as GameEvent[];

export const DEFAULT_OPTIONS: GameOptions = {
  matchSpeed: 2,
  offPitchChancePct: 40,
  showScheduleRules: true,
};

export const STAT_LABELS: Record<StatKey, string> = {
  pace: 'Pace',
  shooting: 'Shooting',
  passing: 'Passing',
  stamina: 'Stamina',
  morale: 'Morale',
  form: 'Form',
};

export const OUTCOME_LABELS: Record<OutcomeTier, string> = {
  critical_fail: 'Critical Fail',
  fail: 'Fail',
  success: 'Success',
  critical_success: 'Critical Success',
};

export const POSITION_TRAITS: Record<Position, StatKey[]> = {
  ST: ['shooting', 'pace'],
  MID: ['passing', 'stamina'],
  DEF: ['stamina', 'passing'],
};

export const POST_MATCH_DESTINATIONS: PostMatchDestination[] = [
  {
    id: 'team_lounge',
    label: 'Team Lounge & Late-Night Karaoke',
    subtitle: 'Settle bench banter properly with the squad',
    deltas: { morale: 4, approval: 3, passing: 1, buddy: 1 },
    outcomeText: 'Pasta, bad power ballads, and genuine unity. The captain gives you a solemn nod.',
    log: 'Hit the players’ lounge and karaoke mic with the squad.',
  },
  {
    id: 'alley_vending_physio',
    label: 'Physio Room & Alley Vending Drink',
    subtitle: 'Ice bath + questionable glowing canned tonic',
    deltas: { stamina: 3, form: 2, approval: 4, injuryDays: -1 },
    outcomeText: 'Cold plunge followed by a neon mystery can behind the stand. Legs feel suspiciously fresh.',
    log: 'Completed cooldown and gambled on a mysterious alley vending drink.',
  },
  {
    id: 'darts_detour',
    label: 'Dead-Serious Darts & Bowling Detour',
    subtitle: 'Big morale swing, slight heavy-legs tax',
    deltas: { morale: 6, stamina: -1, approval: 1, buddy: 1 },
    outcomeText: 'Three hours of silent, intense darts with the fullback. Spirits sky-high, calves mildly stiff.',
    log: 'Fought a weirdly intense post-match darts match with teammates.',
  },
  {
    id: 'film_home',
    label: 'Quiet Flat & Fusion Vinyl Tape',
    subtitle: 'Rewatch touches with tea and sunny guitar riffs',
    deltas: { passing: 1, form: 2, stamina: 1, approval: 2 },
    outcomeText: 'You rewind every run while breezy guitar solos calm the noise. Ready for tomorrow.',
    log: 'Rewatched match tape quietly with tea and vinyl.',
  },
];

export const GENERIC_COMMENTARY: string[] = [
  'Tidy triangle passing through the center circle.',
  'The away manager furiously gestures at the grass length.',
  'Long diagonal skips off wet turf on this cold, windy night.',
  'Fullback nails a gutter-hook overlap right down the chalk.',
  'Crowd cheers a throw-in like a cup final.',
  'Team bus eurobeat still seems to be humming in the winger’s legs.',
  'Sharp high press forces a panicked hoof into the stand.',
  'Midfielders trade crisp shoulder checks over second balls.',
  'Referee waves play on after a firm crunch in the mud.',
  'A curling cross drifts narrowly past the back post.',
  'Center-back stares down the striker with bizarrely calm posture.',
  'Kit man frantically digs for one un-ripped spare sock on the touchline.',
  'Home supporters break into a deafening chorus behind the goal.',
  'Quick one-two in tight quarters opens space down the flank.',
  'Fourth official checks his watch as fresh legs warm up nearby.',
  'Calm back-pass resets possession while the back four slides across.',
];

export const FATIGUED_TAG: MoodTag = {
  id: 'fatigued',
  label: 'Fatigued',
  effectText: '-2 all rolls',
  rollBonus: -2,
  daysLeft: 2,
  matchLine: 'Heavy legs from back-to-back double sessions—you need a proper recovery day.',
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getClubById(clubId: string): Club {
  return ALL_CLUBS.find((c) => c.id === clubId) ?? ALL_CLUBS[0];
}

export function createStartingStats(position: Position): PlayerState['stats'] {
  if (position === 'ST') {
    return { pace: 60, shooting: 62, passing: 50, stamina: 55, morale: 65, form: 52 };
  }
  if (position === 'MID') {
    return { pace: 56, shooting: 52, passing: 62, stamina: 60, morale: 65, form: 52 };
  }
  return { pace: 54, shooting: 45, passing: 55, stamina: 64, morale: 65, form: 52 };
}

export function createInitialLeague(): LeagueRow[] {
  return ALL_CLUBS.map((club) => ({
    clubId: club.id,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));
}

export function createNewCareer(
  name: string,
  position: Position,
  clubId: string,
  rng: () => number = Math.random,
): SaveData {
  const cleanName = name.trim() || 'Jamie Vance';
  const club = getClubById(clubId);
  const euroCompetition = getEuropeanCompetition(club);
  const fixtures = generateSeasonFixtures(club.id, ALL_CLUBS, rng);
  const { buddy, rival } = generateBuddyAndRival(club.id, ALL_CLUBS, rng, cleanName);

  return {
    version: 4,
    euroCompetition,
    player: {
      name: cleanName,
      position,
      clubId: club.id,
      age: 18,
      season: 1,
      week: 1,
      dayIndex: 0,
      approval: 48,
      trainStreak: 0,
      moodTags: [],
      traits: [],
      yellowCards: 0,
      suspendedMatches: 0,
      injuryDays: 0,
      buddy,
      rival,
      trophies: [],
      seasonGoals: 0,
      seasonAssists: 0,
      stats: createStartingStats(position),
      goals: 0,
      assists: 0,
      appearances: 0,
      titles: 0,
    },
    league: createInitialLeague(),
    fixtures,
    log: [
      {
        season: 1,
        week: 1,
        dayLabel: formatCalendarDate(0),
        age: 18,
        kind: 'system',
        summary: `Signed pro deal with ${club.name} (${position}).${
          euroCompetition ? ` Qualified for ${euroCompetition} midweek nights.` : ''
        } Buddy: ${buddy.name}. Rival: ${rival.name}.`,
      },
    ],
    seasonHistory: [],
    lastEventIds: [],
    lastHeadline: undefined,
    pendingTransferOffers: [],
    pendingSeasonSummary: null,
  };
}

export function upsertMoodTag(tags: MoodTag[], nextTag: MoodTag): MoodTag[] {
  const filtered = (tags ?? []).filter((t) => t.id !== nextTag.id);
  return [nextTag, ...filtered].slice(0, 4);
}

export function decayMoodTags(tags: MoodTag[], days = 1): MoodTag[] {
  return (tags ?? [])
    .map((t) => ({ ...t, daysLeft: t.daysLeft - days }))
    .filter((t) => t.daysLeft > 0);
}

export function getMoodTagForEvent(event: GameEvent, tier: OutcomeTier): MoodTag | null {
  if (event.id === 'goofy_underwear_heist') {
    if (tier === 'fail' || tier === 'critical_fail') {
      return {
        id: 'missing_boxers',
        label: 'Missing Lucky Boxers',
        effectText: '-1 Morale',
        statKey: 'morale',
        statDelta: -1,
        daysLeft: 2,
        matchLine: 'Commentators still wonder why you’re wearing suspiciously oversized kit-man shorts.',
      };
    }
    return {
      id: 'gaffers_fav',
      label: "Gaffer's Favourite",
      effectText: '+1 Approval gain',
      approvalBonus: 1,
      daysLeft: 3,
      matchLine: 'The dugout grins—your sprint split after the boxer prank is still folklore.',
    };
  }
  if (event.id === 'goofy_fusion_physio' || event.id === 'goofy_casiopea_bus') {
    return {
      id: 'fusion_groove',
      label: 'Fusion Groove',
      effectText: '+1 Passing',
      statKey: 'passing',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'You move to a breezy slap-bass rhythm nobody else on the pitch can hear.',
    };
  }
  if (event.id === 'goofy_metal_warmup') {
    return {
      id: 'mosh_pit_warmup',
      label: 'Mosh-Pit Warm-Up',
      effectText: '+1 Stamina',
      statKey: 'stamina',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Double-kick riffs echo in your ears—zero hesitation into every challenge.',
    };
  }
  if ((event.id === 'off_party_rooftop' || event.id === 'goofy_strokes_tunnel') && (tier === 'fail' || tier === 'critical_fail')) {
    return {
      id: 'last_nite_hangover',
      label: 'Last-Nite Hangover',
      effectText: '-1 Form',
      statKey: 'form',
      statDelta: -1,
      daysLeft: 2,
      matchLine: 'Sunlight hits the grass a bit too bright after that late garage-rock rooftop.',
    };
  }
  if (event.id === 'goofy_boxy_hatchback' && (tier === 'success' || tier === 'critical_success')) {
    return {
      id: 'gutter_hook_focus',
      label: 'Bizarrely Calm',
      effectText: '+1 Passing',
      statKey: 'passing',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Morning coffee stayed flat in that hatchback—your touch feels equally unshakeable.',
    };
  }
  if (event.id === 'goofy_laundry_ambush' && (tier === 'success' || tier === 'critical_success')) {
    return {
      id: 'menacing_aura',
      label: 'Menacing Aura',
      effectText: '+1 Form',
      statKey: 'form',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Even the opposing fullback hesitates—something oddly intimidating radiates off you today.',
    };
  }
  if (event.id === 'goofy_locked_carpark') {
    return {
      id: 'mascot_pact',
      label: 'Mascot Pact',
      effectText: '+1 Morale',
      statKey: 'morale',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'The giant lion mascot furiously waves from the corner flag, awaiting your secret celebration.',
    };
  }
  if (event.id === 'goofy_indie_boots' && (tier === 'success' || tier === 'critical_success')) {
    return {
      id: 'leather_boot_cool',
      label: 'Quiet Cool',
      effectText: '+1 Passing',
      statKey: 'passing',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Wordless eye contact with the winger in leather boots—pure deadpan chemistry.',
    };
  }
  return null;
}

export function getMoodMatchCommentary(player: PlayerState): string | null {
  const tags = player.moodTags ?? [];
  const withLine = tags.find((t) => Boolean(t.matchLine));
  return withLine?.matchLine ?? null;
}

export function getPlayerOverall(player: PlayerState): number {
  const { pace, shooting, passing, stamina } = player.stats;
  return Math.round((pace + shooting + passing + stamina) / 4);
}

/**
 * Selection decision driven by stats, form, Manager Approval, injury, and suspension.
 */
export function getSelectionInfo(
  player: PlayerState,
  club: Club,
): {
  status: SelectionStatus;
  score: number;
  starterThreshold: number;
  subThreshold: number;
  label: string;
  approvalNeededForStart: number;
  blockedReason?: 'suspended' | 'injured';
} {
  const ovr = getPlayerOverall(player);
  const score = Math.round(ovr * 0.45 + player.approval * 0.45 + player.stats.form * 0.1);
  const clubDemand = Math.round((club.reputation - 75) * 0.25);
  const starterThreshold = 58 + clubDemand;
  const subThreshold = 42 + clubDemand;

  const targetFromApproval = Math.ceil((starterThreshold - ovr * 0.45 - player.stats.form * 0.1) / 0.45);
  const approvalNeededForStart = Math.max(0, targetFromApproval - player.approval);

  if ((player.suspendedMatches ?? 0) > 0) {
    return {
      status: 'reserve',
      score,
      starterThreshold,
      subThreshold,
      label: 'Suspended',
      approvalNeededForStart,
      blockedReason: 'suspended',
    };
  }

  if ((player.injuryDays ?? 0) > 0) {
    return {
      status: 'reserve',
      score,
      starterThreshold,
      subThreshold,
      label: `Injured (${player.injuryDays}d)`,
      approvalNeededForStart,
      blockedReason: 'injured',
    };
  }

  if (score >= starterThreshold) {
    return { status: 'starter', score, starterThreshold, subThreshold, label: 'Starting XI', approvalNeededForStart: 0 };
  }
  if (score >= subThreshold) {
    return { status: 'sub', score, starterThreshold, subThreshold, label: 'Bench (Sub)', approvalNeededForStart };
  }
  return { status: 'reserve', score, starterThreshold, subThreshold, label: 'Not Selected', approvalNeededForStart };
}

export function getAttributeModifier(statValue: number): number {
  return Math.floor((statValue - 50) / 5);
}

export function getTraitBonus(position: Position, statKey: StatKey): number {
  return POSITION_TRAITS[position].includes(statKey) ? 2 : 0;
}

export function getFormBonus(formValue: number): number {
  return Math.floor((formValue - 50) / 10);
}

export function getMoodModifier(player: PlayerState, statKey: StatKey): number {
  let bonus = 0;
  for (const tag of player.moodTags ?? []) {
    if (tag.rollBonus) bonus += tag.rollBonus;
    if (tag.statKey === statKey && tag.statDelta) bonus += tag.statDelta;
  }
  return bonus;
}

export function getTotalModifier(
  player: PlayerState,
  statKey: StatKey,
  ctx?: RollContext,
): {
  statValue: number;
  attributeMod: number;
  traitBonus: number;
  formBonus: number;
  moodBonus: number;
  activeTraitBonus: number;
  rivalBonus: number;
  totalMod: number;
} {
  const statValue = player.stats[statKey];
  const attributeMod = getAttributeModifier(statValue);
  const traitBonus = getTraitBonus(player.position, statKey);
  const formBonus = statKey === 'form' ? 0 : getFormBonus(player.stats.form);
  const moodBonus = getMoodModifier(player, statKey);
  const activeTraitBonus = getActiveTraitModifier(player, statKey, ctx);
  const rivalBonus = getRivalMatchBonus(player, ctx);
  return {
    statValue,
    attributeMod,
    traitBonus,
    formBonus,
    moodBonus,
    activeTraitBonus,
    rivalBonus,
    totalMod: attributeMod + traitBonus + formBonus + moodBonus + activeTraitBonus + rivalBonus,
  };
}

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

/**
 * Exact d20 probability breakdown across all 20 faces (guaranteed sum = 100%).
 */
export function getRollProbabilities(
  player: PlayerState,
  choice: EventChoice,
  ctx?: RollContext,
): RollProbabilities {
  const mod = getTotalModifier(player, choice.stat, ctx).totalMod;
  let critFail = 0;
  let fail = 0;
  let success = 0;
  let critSuccess = 0;

  for (let face = 1; face <= 20; face++) {
    const total = face + mod;
    if (face === 1) {
      critFail += 1;
    } else if (face === 20 || total >= choice.dc + 5) {
      critSuccess += 1;
    } else if (total >= choice.dc) {
      success += 1;
    } else {
      fail += 1;
    }
  }

  const critFailPct = critFail * 5;
  const failPct = fail * 5;
  const successPct = success * 5;
  const critSuccessPct = critSuccess * 5;

  return {
    critFailPct,
    failPct,
    successPct,
    critSuccessPct,
    totalSuccessPct: successPct + critSuccessPct,
  };
}

export function resolveDiceRoll(
  player: PlayerState,
  choice: EventChoice,
  forcedRoll?: number,
  ctx?: RollContext,
): DiceBreakdown {
  const roll = forcedRoll !== undefined ? forcedRoll : Math.floor(Math.random() * 20) + 1;
  const mod = getTotalModifier(player, choice.stat, ctx);
  const total = roll + mod.totalMod;

  let tier: OutcomeTier;
  if (roll === 1) {
    tier = 'critical_fail';
  } else if (roll === 20 || total >= choice.dc + 5) {
    tier = 'critical_success';
  } else if (total >= choice.dc) {
    tier = 'success';
  } else {
    tier = 'fail';
  }

  const outcome = choice.outcomes[tier];
  const gotBooked = (outcome.deltas.yellowCards ?? 0) > 0;
  const stampLabel = gotBooked
    ? 'BOOKED!'
    : roll === 20
      ? 'NAT 20!'
      : tier === 'critical_success'
        ? 'CLEAN!'
        : tier === 'success'
          ? 'PASS'
          : roll === 1
            ? 'DISASTER!'
            : 'FLOP';

  return {
    roll,
    statKey: choice.stat,
    statValue: mod.statValue,
    attributeMod: mod.attributeMod,
    traitBonus: mod.traitBonus,
    formBonus: mod.formBonus,
    moodBonus: mod.moodBonus,
    activeTraitBonus: mod.activeTraitBonus,
    rivalBonus: mod.rivalBonus,
    totalMod: mod.totalMod,
    total,
    dc: choice.dc,
    tier,
    tierLabel: OUTCOME_LABELS[tier],
    stampLabel,
  };
}

export function pickEvent(
  category: EventCategory,
  recentIds: string[],
  rng: () => number = Math.random,
): GameEvent {
  const pool = ALL_EVENTS.filter((ev) => ev.category === category);
  const fresh = pool.filter((ev) => !recentIds.includes(ev.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  const index = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[index];
}

export function pickEventBySubtypes(
  subtypes: EventSubtype[],
  recentIds: string[],
  rng: () => number = Math.random,
): GameEvent {
  const pool = ALL_EVENTS.filter((ev) => subtypes.includes(ev.subtype));
  const fresh = pool.filter((ev) => !recentIds.includes(ev.id));
  const candidates = fresh.length > 0 ? fresh : pool.length > 0 ? pool : ALL_EVENTS;
  const index = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[index];
}

export function sortLeagueTable(rows: LeagueRow[]): LeagueRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return getClubById(a.clubId).name.localeCompare(getClubById(b.clubId).name);
  });
}

export function simulateOtherLeagueFixtures(
  rows: LeagueRow[],
  homeClubId: string,
  awayClubId: string,
  homeGoals: number,
  awayGoals: number,
  rng: () => number = Math.random,
): LeagueRow[] {
  const next = rows.map((r) => ({ ...r }));

  const applyScore = (h: LeagueRow, a: LeagueRow, hg: number, ag: number) => {
    h.played += 1;
    a.played += 1;
    h.gf += hg;
    h.ga += ag;
    a.gf += ag;
    a.ga += hg;
    if (hg > ag) {
      h.won += 1;
      h.points += 3;
      a.lost += 1;
    } else if (ag > hg) {
      a.won += 1;
      a.points += 3;
      h.lost += 1;
    } else {
      h.drawn += 1;
      a.drawn += 1;
      h.points += 1;
      a.points += 1;
    }
  };

  const homeRow = next.find((r) => r.clubId === homeClubId);
  const awayRow = next.find((r) => r.clubId === awayClubId);
  if (homeRow && awayRow) {
    applyScore(homeRow, awayRow, homeGoals, awayGoals);
  }

  const others = next
    .filter((r) => r.clubId !== homeClubId && r.clubId !== awayClubId)
    .sort(() => rng() - 0.5);

  for (let i = 0; i < others.length; i += 2) {
    const h = others[i];
    const a = others[i + 1];
    if (!h || !a) continue;
    const hc = getClubById(h.clubId);
    const ac = getClubById(a.clubId);
    const hp = hc.attack - ac.defense * 0.55 + 3;
    const ap = ac.attack - hc.defense * 0.55;
    const hg = clamp(Math.round(hp / 24 + (rng() * 2.4 - 0.4)), 0, 5);
    const ag = clamp(Math.round(ap / 24 + (rng() * 2.4 - 0.6)), 0, 4);
    applyScore(h, a, hg, ag);
  }

  return sortLeagueTable(next);
}

export function applyDeltasToPlayer(player: PlayerState, deltas: StatDeltas): PlayerState {
  const nextStats = { ...player.stats };
  const statKeys: StatKey[] = ['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'];
  for (const key of statKeys) {
    const delta = deltas[key];
    if (delta !== undefined) {
      nextStats[key] = clamp(nextStats[key] + delta, 1, 99);
    }
  }

  let nextBuddy = player.buddy;
  if (nextBuddy && deltas.buddy) {
    nextBuddy = { ...nextBuddy, affinity: clampAffinity(nextBuddy.affinity + deltas.buddy) };
  }

  let nextRival = player.rival;
  if (nextRival && deltas.rival) {
    nextRival = { ...nextRival, affinity: clampAffinity(nextRival.affinity + deltas.rival) };
  }

  const rawYellows = (player.yellowCards ?? 0) + (deltas.yellowCards ?? 0);
  let nextYellows = Math.max(0, rawYellows);
  let nextSuspended = player.suspendedMatches ?? 0;
  if (nextYellows >= 2) {
    nextSuspended += 1;
    nextYellows = 0;
  }

  const nextInjury = Math.max(0, (player.injuryDays ?? 0) + (deltas.injuryDays ?? 0));

  return {
    ...player,
    stats: nextStats,
    approval: clamp(player.approval + (deltas.approval ?? 0), 0, 100),
    goals: Math.max(0, player.goals + (deltas.goals ?? 0)),
    assists: Math.max(0, player.assists + (deltas.assists ?? 0)),
    seasonGoals: Math.max(0, (player.seasonGoals ?? 0) + (deltas.goals ?? 0)),
    seasonAssists: Math.max(0, (player.seasonAssists ?? 0) + (deltas.assists ?? 0)),
    appearances: Math.max(0, player.appearances + (deltas.appearances ?? 0)),
    yellowCards: nextYellows,
    suspendedMatches: nextSuspended,
    injuryDays: nextInjury,
    buddy: nextBuddy,
    rival: nextRival,
  };
}

/**
 * Rest / Recovery Day: resets streak, restores stamina (-1 if Glass Hamstring), clears Fatigued, heals 1 injury day.
 */
export function performRestDay(data: SaveData): SaveData {
  const nextDay = data.player.dayIndex + 1;
  const nextWeek = Math.min(WEEKS_PER_SEASON, Math.floor(nextDay / 7) + 1);
  const wasFatigued = (data.player.moodTags ?? []).some((t) => t.id === 'fatigued');
  const clearedTags = decayMoodTags(
    (data.player.moodTags ?? []).filter((t) => t.id !== 'fatigued'),
    1,
  );
  const hammyPenalty = hasTrait(data.player, 'glass_hamstring') ? -1 : 0;
  const baseStamGain = wasFatigued ? 4 : 2;
  const updatedPlayer = applyDeltasToPlayer(data.player, {
    stamina: Math.max(1, baseStamGain + hammyPenalty),
    morale: 1,
    injuryDays: (data.player.injuryDays ?? 0) > 0 ? -1 : 0,
  });

  return {
    ...data,
    player: {
      ...updatedPlayer,
      dayIndex: nextDay,
      week: nextWeek,
      trainStreak: 0,
      moodTags: clearedTags,
    },
  };
}

/**
 * Training with escalating fatigue & injury risk when pushing through Fatigue!
 */
export function performQuickTrain(
  data: SaveData,
  statKey: StatKey,
  rng: () => number = Math.random,
): {
  save: SaveData;
  gain: number;
  approvalGain: number;
  staminaCost: number;
  fatigued: boolean;
  injuredDays: number;
  summary: string;
} {
  const streak = data.player.trainStreak ?? 0;
  const alreadyFatigued = (data.player.moodTags ?? []).some((t) => t.id === 'fatigued');
  const gain = rng() >= 0.72 ? 2 : 1;
  const approvalBonusFromTag = (data.player.moodTags ?? []).reduce(
    (sum, t) => sum + (t.approvalBonus ?? 0),
    0,
  );
  const approvalGain = (rng() >= 0.5 ? 5 : 4) + approvalBonusFromTag;

  const baseCost = Math.min(3, 1 + streak);
  const staminaCost = statKey === 'stamina' ? -(baseCost - 1) : -baseCost;
  const formGain = rng() >= 0.5 ? 2 : 1;

  // Pushing through Fatigued risks a minor hamstring/knock (3-6 days)!
  let injuredDays = 0;
  const injuryChance = alreadyFatigued ? 0.35 + (hasTrait(data.player, 'glass_hamstring') ? 0.2 : 0) : 0;
  if (injuryChance > 0 && rng() < injuryChance) {
    injuredDays = 3 + Math.floor(rng() * 4);
  }

  const updatedPlayer = applyDeltasToPlayer(data.player, {
    [statKey]: gain,
    stamina: staminaCost,
    form: formGain,
    approval: approvalGain,
    morale: injuredDays > 0 ? -3 : 1,
    injuryDays: injuredDays,
  });

  const nextStreak = streak + 1;
  let nextTags = decayMoodTags(data.player.moodTags ?? [], 1);
  let fatigued = false;

  if (nextStreak >= 3 || updatedPlayer.stats.stamina <= 38) {
    nextTags = upsertMoodTag(nextTags, { ...FATIGUED_TAG });
    fatigued = true;
  }

  const nextDay = data.player.dayIndex + 1;
  const nextWeek = Math.min(WEEKS_PER_SEASON, Math.floor(nextDay / 7) + 1);
  const summary = `Trained ${STAT_LABELS[statKey]}: +${gain} ${STAT_LABELS[statKey]}, +${approvalGain} Approval${
    staminaCost < 0 ? `, ${staminaCost} Stamina` : ''
  }${fatigued ? ' — FATIGUED (-2 rolls)!' : ''}${
    injuredDays > 0 ? ` · KNOCK: Injured ${injuredDays}d! Sent to physio.` : ''
  }`;

  return {
    save: {
      ...data,
      player: {
        ...updatedPlayer,
        dayIndex: nextDay,
        week: nextWeek,
        trainStreak: nextStreak,
        moodTags: nextTags,
      },
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'train',
          summary,
        },
        ...data.log,
      ],
    },
    gain,
    approvalGain,
    staminaCost,
    fatigued,
    injuredDays,
    summary,
  };
}

export function applyOffPitchPopupResult(
  data: SaveData,
  event: GameEvent,
  tier: OutcomeTier,
  deltas: StatDeltas,
  logSummary: string,
  rawRoll?: number,
): SaveData {
  const bonusDeltas: StatDeltas = { ...deltas };
  if (hasTrait(data.player, 'karaoke_captain') && event.subtype === 'party') {
    bonusDeltas.morale = (bonusDeltas.morale ?? 0) + 2;
    bonusDeltas.approval = (bonusDeltas.approval ?? 0) + 2;
  }

  let updatedPlayer = applyDeltasToPlayer(data.player, bonusDeltas);
  let nextTags = data.player.moodTags ?? [];
  let nextStreak = data.player.trainStreak ?? 0;

  if (event.subtype === 'home') {
    nextStreak = 0;
    nextTags = nextTags.filter((t) => t.id !== 'fatigued');
  }

  const newTag = getMoodTagForEvent(event, tier);
  if (newTag) {
    nextTags = upsertMoodTag(nextTags, newTag);
  }

  // Evaluate earnable Traits & Quirks
  const traitCheck = evaluateTraitUnlock(updatedPlayer, event, tier, rawRoll ?? 10);
  let traitLog = '';
  if (traitCheck.clearedId) {
    updatedPlayer = removeTraitFromPlayer(updatedPlayer, traitCheck.clearedId);
    traitLog += ' [Cleared: Bottle Job!]';
  }
  if (traitCheck.unlocked) {
    const added = addTraitToPlayer(updatedPlayer, traitCheck.unlocked.id);
    updatedPlayer = added.player;
    if (added.unlocked) {
      traitLog += ` [Trait Unlocked: ${added.unlocked.label}]`;
    }
  }

  const recentIds = [event.id, ...data.lastEventIds.filter((id) => id !== event.id)].slice(0, 6);
  return {
    ...data,
    player: {
      ...updatedPlayer,
      trainStreak: nextStreak,
      moodTags: nextTags,
    },
    lastEventIds: recentIds,
    log: [
      {
        season: data.player.season,
        week: data.player.week,
        dayLabel: formatCalendarDate(data.player.dayIndex),
        age: data.player.age,
        kind: 'event',
        summary: `[${OUTCOME_LABELS[tier]}] ${event.title}: ${logSummary}${
          newTag ? ` [Tag: ${newTag.label}]` : ''
        }${traitLog}`,
      },
      ...data.log,
    ],
  };
}

export function recordCompletedFixture(
  data: SaveData,
  fixture: Fixture,
  homeGoals: number,
  awayGoals: number,
  playerPlayed: boolean,
  playerGoals: number,
  playerAssists: number,
  playerRating: number,
  approvalDelta: number,
  postMatchDest: PostMatchDestination | null,
  rng: () => number = Math.random,
  eventStatDeltas: StatDeltas = {},
  options?: { gotRed?: boolean; unlockedTraitIds?: string[]; clearedBottleJob?: boolean; headlineOverride?: string },
): { save: SaveData; retired: boolean; seasonFinished: SeasonRecord | null; headline: string } {
  const updatedFixtures = data.fixtures.map((f) =>
    f.id === fixture.id
      ? {
          ...f,
          played: true,
          homeGoals,
          awayGoals,
          playerPlayed,
          playerGoals,
          playerAssists,
          playerRating,
        }
      : f,
  );

  let updatedLeague = data.league;
  if (fixture.competition === 'EPL') {
    updatedLeague = simulateOtherLeagueFixtures(
      data.league,
      fixture.homeClubId,
      fixture.awayClubId,
      homeGoals,
      awayGoals,
      rng,
    );
  }

  const wasSuspended = (data.player.suspendedMatches ?? 0) > 0;
  const wasInjured = (data.player.injuryDays ?? 0) > 0;

  const destDeltas = postMatchDest?.deltas ?? {};
  const mergedDeltas: StatDeltas = {
    pace: (eventStatDeltas.pace ?? 0) + (destDeltas.pace ?? 0),
    shooting: (eventStatDeltas.shooting ?? 0) + (destDeltas.shooting ?? 0),
    passing: (eventStatDeltas.passing ?? 0) + (destDeltas.passing ?? 0),
    stamina: (eventStatDeltas.stamina ?? 0) + (destDeltas.stamina ?? 0),
    morale: (eventStatDeltas.morale ?? 0) + (destDeltas.morale ?? 0),
    form: (eventStatDeltas.form ?? 0) + (destDeltas.form ?? 0),
    approval: approvalDelta + (eventStatDeltas.approval ?? 0) + (destDeltas.approval ?? 0),
    goals: playerGoals,
    assists: playerAssists,
    appearances: playerPlayed ? 1 : 0,
    yellowCards: eventStatDeltas.yellowCards ?? 0,
    injuryDays: (eventStatDeltas.injuryDays ?? 0) + (destDeltas.injuryDays ?? 0),
    buddy: (eventStatDeltas.buddy ?? 0) + (destDeltas.buddy ?? 0),
    rival: (eventStatDeltas.rival ?? 0) + (destDeltas.rival ?? 0),
  };

  let updatedPlayer = applyDeltasToPlayer(data.player, mergedDeltas);

  // Serve 1 match of suspension if sidelined on matchday
  if (wasSuspended) {
    updatedPlayer.suspendedMatches = Math.max(0, (data.player.suspendedMatches ?? 0) - 1);
  }
  if (options?.gotRed) {
    updatedPlayer.suspendedMatches = (updatedPlayer.suspendedMatches ?? 0) + 1;
    updatedPlayer.yellowCards = 0;
  }

  if (options?.clearedBottleJob) {
    updatedPlayer = removeTraitFromPlayer(updatedPlayer, 'bottle_job');
  }
  for (const tid of options?.unlockedTraitIds ?? []) {
    updatedPlayer = addTraitToPlayer(updatedPlayer, tid).player;
  }

  updatedPlayer.moodTags = decayMoodTags(data.player.moodTags ?? [], 1);

  const homeClub = getClubById(fixture.homeClubId);
  const awayClub = getClubById(fixture.awayClubId);
  const playerIsHome = fixture.homeClubId === data.player.clubId;
  const oppClub = playerIsHome ? awayClub : homeClub;
  const won = playerIsHome ? homeGoals > awayGoals : awayGoals > homeGoals;

  const headline =
    options?.headlineOverride && options.headlineOverride.trim().length > 0
      ? options.headlineOverride.trim()
      : generateTabloidHeadline({
          playerName: updatedPlayer.name,
          competition: fixture.competition,
          playerGoals,
          playerAssists,
          playerRating,
          playerPlayed,
          won,
          gotRed: Boolean(options?.gotRed || ((eventStatDeltas.yellowCards ?? 0) + (data.player.yellowCards ?? 0)) >= 2),
          gotYellow: (eventStatDeltas.yellowCards ?? 0) > 0,
          wasSuspended,
          wasInjured,
          hasUnderwearTag: (data.player.moodTags ?? []).some((t) => t.id === 'missing_boxers' || t.id === 'gaffers_fav'),
          opponentName: oppClub.name,
          rng,
        });

  const newLogs: CareerLogEntry[] = [
    {
      season: data.player.season,
      week: fixture.matchweek,
      dayLabel: fixture.dateLabel,
      age: data.player.age,
      kind: 'headline',
      summary: `BACK PAGE: "${headline}"`,
    },
    {
      season: data.player.season,
      week: fixture.matchweek,
      dayLabel: fixture.dateLabel,
      age: data.player.age,
      kind: 'match',
      summary: `[${fixture.competition}] ${homeClub.name} ${homeGoals}-${awayGoals} ${awayClub.name} (${
        wasSuspended
          ? 'Suspended'
          : wasInjured
            ? 'Injured'
            : playerPlayed
              ? `Rating ${playerRating.toFixed(1)}, G:${playerGoals} A:${playerAssists}`
              : 'Unused'
      }).`,
    },
  ];
  if (postMatchDest) {
    newLogs.push({
      season: data.player.season,
      week: fixture.matchweek,
      dayLabel: fixture.dateLabel,
      age: data.player.age,
      kind: 'event',
      summary: `Post-match: ${postMatchDest.log}`,
    });
  }

  updatedPlayer.dayIndex = fixture.dayIndex + 1;
  updatedPlayer.week = Math.min(WEEKS_PER_SEASON, Math.floor(updatedPlayer.dayIndex / 7) + 1);

  const remaining = updatedFixtures.filter((f) => !f.played);
  let seasonFinished: SeasonRecord | null = null;
  let retired = false;
  let nextFixtures = updatedFixtures;
  let nextLeague = updatedLeague;
  let nextHistory = [...data.seasonHistory];
  let pendingTransferOffers: TransferOffer[] = [];
  let pendingSeasonSummary = data.pendingSeasonSummary ?? null;
  const mergedLogs = [...newLogs, ...data.log];

  if (remaining.length === 0) {
    const sorted = sortLeagueTable(updatedLeague);
    const rank = sorted.findIndex((r) => r.clubId === updatedPlayer.clubId) + 1;
    const row = sorted[rank - 1];
    const club = getClubById(updatedPlayer.clubId);

    const record: SeasonRecord = {
      season: updatedPlayer.season,
      clubName: club.name,
      finishPosition: rank,
      points: row?.points ?? 0,
      goals: updatedPlayer.seasonGoals ?? updatedPlayer.goals,
      assists: updatedPlayer.seasonAssists ?? updatedPlayer.assists,
    };
    seasonFinished = record;
    nextHistory.push(record);
    if (rank === 1) updatedPlayer.titles += 1;

    const summaryObj = evaluateSeasonAwards(
      { ...data, player: updatedPlayer, league: updatedLeague },
      rank,
      club.name,
    );
    if (summaryObj.awards.length > 0) {
      updatedPlayer.trophies = [...(updatedPlayer.trophies ?? []), ...summaryObj.awards];
    }

    mergedLogs.unshift({
      season: updatedPlayer.season,
      week: WEEKS_PER_SEASON,
      dayLabel: formatCalendarDate(getSeasonEndDay(updatedFixtures)),
      age: updatedPlayer.age,
      kind: 'season',
      summary: `Season ${updatedPlayer.season} complete: finished #${rank} (${record.points} pts) with ${club.name}.${
        summaryObj.awards.length > 0 ? ` Won: ${summaryObj.awards.map((a) => a.title).join(', ')}.` : ''
      }`,
    });

    updatedPlayer.age += 1;
    updatedPlayer.season += 1;
    updatedPlayer.week = 1;
    updatedPlayer.dayIndex = 0;
    updatedPlayer.trainStreak = 0;
    updatedPlayer.moodTags = [];
    updatedPlayer.yellowCards = 0;
    updatedPlayer.suspendedMatches = 0;
    updatedPlayer.injuryDays = 0;
    updatedPlayer.seasonGoals = 0;
    updatedPlayer.seasonAssists = 0;

    if (updatedPlayer.age >= RETIREMENT_AGE) {
      retired = true;
      mergedLogs.unshift({
        season: updatedPlayer.season - 1,
        week: WEEKS_PER_SEASON,
        age: updatedPlayer.age,
        kind: 'system',
        summary: `Retired at age ${updatedPlayer.age}. What a career.`,
      });
    } else {
      nextLeague = createInitialLeague();
      nextFixtures = generateSeasonFixtures(updatedPlayer.clubId, ALL_CLUBS, rng);
      pendingTransferOffers = generateTransferOffers(updatedPlayer, ALL_CLUBS);
      pendingSeasonSummary = summaryObj;
    }
  }

  return {
    save: {
      ...data,
      player: updatedPlayer,
      league: nextLeague,
      fixtures: nextFixtures,
      log: mergedLogs,
      seasonHistory: nextHistory,
      lastHeadline: headline,
      pendingTransferOffers,
      pendingSeasonSummary,
    },
    retired,
    seasonFinished,
    headline,
  };
}

/**
 * Resolve Summer Transfer Window modal decision before Season 2+.
 */
export function applyTransferOffer(
  data: SaveData,
  offer: TransferOffer,
  rng: () => number = Math.random,
): SaveData {
  const newClub = getClubById(offer.clubId);
  const euroComp = getEuropeanCompetition(newClub);
  const newFixtures = generateSeasonFixtures(newClub.id, ALL_CLUBS, rng);
  let updatedPlayer = applyDeltasToPlayer(data.player, {
    approval: offer.approvalDelta,
    morale: offer.moraleDelta,
  });
  updatedPlayer = {
    ...updatedPlayer,
    clubId: newClub.id,
    dayIndex: 0,
    week: 1,
  };

  // If transferring to rival's club, swap rival to a new opposing club
  if (updatedPlayer.rival && updatedPlayer.rival.clubId === newClub.id) {
    const fresh = generateBuddyAndRival(newClub.id, ALL_CLUBS, rng, updatedPlayer.name);
    updatedPlayer.rival = fresh.rival;
  }

  return {
    ...data,
    euroCompetition: euroComp,
    player: updatedPlayer,
    league: createInitialLeague(),
    fixtures: newFixtures,
    pendingTransferOffers: [],
    pendingSeasonSummary: null,
    log: [
      {
        season: updatedPlayer.season,
        week: 1,
        dayLabel: formatCalendarDate(0),
        age: updatedPlayer.age,
        kind: 'system',
        summary:
          offer.kind === 'stay'
            ? `Signed loyalty extension at ${newClub.name} (+${offer.approvalDelta} Approval).`
            : `SUMMER TRANSFER: Joined ${newClub.name} (${offer.tag})!${
                euroComp ? ` Qualified for ${euroComp}.` : ''
              }`,
      },
      ...data.log,
    ],
  };
}

export function formatDeltasList(deltas: StatDeltas): Array<{ label: string; value: string; positive: boolean }> {
  const entries: Array<{ key: keyof StatDeltas; label: string }> = [
    { key: 'pace', label: 'Pace' },
    { key: 'shooting', label: 'Shooting' },
    { key: 'passing', label: 'Passing' },
    { key: 'stamina', label: 'Stamina' },
    { key: 'morale', label: 'Morale' },
    { key: 'form', label: 'Form' },
    { key: 'approval', label: 'Approval' },
    { key: 'goals', label: 'Goals' },
    { key: 'assists', label: 'Assists' },
    { key: 'appearances', label: 'Apps' },
    { key: 'yellowCards', label: 'Yellow Card' },
    { key: 'injuryDays', label: 'Injury Days' },
    { key: 'buddy', label: 'Buddy' },
    { key: 'rival', label: 'Rival' },
  ];

  return entries
    .filter((e) => (deltas[e.key] ?? 0) !== 0)
    .map((e) => {
      const val = deltas[e.key] ?? 0;
      const isGood =
        e.key === 'yellowCards' || e.key === 'injuryDays' ? val < 0 : val > 0;
      return {
        label: e.label,
        value: val > 0 ? `+${val}` : `${val}`,
        positive: isGood,
      };
    });
}

export function saveCareerToStorage(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCareerFromStorage(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed?.player?.name || !Array.isArray(parsed?.fixtures)) return null;
    const { buddy, rival } =
      parsed.player.buddy && parsed.player.rival
        ? { buddy: parsed.player.buddy, rival: parsed.player.rival }
        : generateBuddyAndRival(parsed.player.clubId, ALL_CLUBS, Math.random, parsed.player.name);

    return {
      ...parsed,
      pendingTransferOffers: Array.isArray(parsed.pendingTransferOffers)
        ? parsed.pendingTransferOffers
        : [],
      pendingSeasonSummary: parsed.pendingSeasonSummary ?? null,
      player: {
        ...parsed.player,
        trainStreak: parsed.player.trainStreak ?? 0,
        moodTags: Array.isArray(parsed.player.moodTags) ? parsed.player.moodTags : [],
        traits: Array.isArray(parsed.player.traits) ? parsed.player.traits : [],
        yellowCards: parsed.player.yellowCards ?? 0,
        suspendedMatches: parsed.player.suspendedMatches ?? 0,
        injuryDays: parsed.player.injuryDays ?? 0,
        buddy,
        rival,
        trophies: Array.isArray(parsed.player.trophies) ? parsed.player.trophies : [],
        seasonGoals: parsed.player.seasonGoals ?? parsed.player.goals ?? 0,
        seasonAssists: parsed.player.seasonAssists ?? parsed.player.assists ?? 0,
      },
    };
  } catch {
    return null;
  }
}

export function hasSavedCareer(): boolean {
  return loadCareerFromStorage() !== null;
}

export function saveOptionsToStorage(opts: GameOptions): void {
  try {
    localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(opts));
  } catch {
    // Ignore
  }
}

export function loadOptionsFromStorage(): GameOptions {
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_OPTIONS;
    const parsed = JSON.parse(raw) as Partial<GameOptions>;
    return {
      matchSpeed: parsed.matchSpeed === 1 || parsed.matchSpeed === 2 || parsed.matchSpeed === 4 ? parsed.matchSpeed : 2,
      offPitchChancePct: typeof parsed.offPitchChancePct === 'number' ? clamp(parsed.offPitchChancePct, 10, 90) : 40,
      showScheduleRules: typeof parsed.showScheduleRules === 'boolean' ? parsed.showScheduleRules : true,
    };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

export function advanceWeekAndCheckSeason(
  data: SaveData,
  playerBoost: number,
  rng: () => number = Math.random,
): { save: SaveData; retired: boolean; seasonFinished: SeasonRecord | null; headline: string } {
  const nextUnplayed = data.fixtures.find((f) => !f.played);
  if (!nextUnplayed) {
    return { save: data, retired: false, seasonFinished: null, headline: '' };
  }
  const homeGoals = playerBoost >= 1 ? 2 : 1;
  const awayGoals = playerBoost >= 1 ? 1 : 2;
  return recordCompletedFixture(data, nextUnplayed, homeGoals, awayGoals, true, 0, 0, 7.0, playerBoost * 2, null, rng);
}
