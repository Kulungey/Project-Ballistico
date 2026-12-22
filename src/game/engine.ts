import clubsJson from '../data/clubs.json';
import eventsJson from '../data/events.json';
import itemsJson from '../data/items.json';
import {
  formatCalendarDate,
  generateSeasonFixtures,
  getDayOfWeek,
  getEuropeanCompetition,
  getSeasonEndDay,
  getWeatherPassingDC,
} from './fixtures';
import {
  GOAL_BONUS_AMOUNT,
  GROCERIES_COST,
  NIGHT_TRAINER_COST,
  OVERDRAFT_FLOOR,
  RECOVERY_LOG_LINE,
  SCHOLAR_BASE_WAGE,
  SCHOLAR_BUS_KIT,
  SCHOLAR_DIGS_RENT,
  TRAINING_SKIP_FINE,
  addTraitToPlayer,
  affinityToScore,
  buildScholarPayslip,
  clampAffinity,
  clampAffinityScore,
  evaluateContractVerdict,
  evaluateSeasonAwards,
  evaluateTraitUnlock,
  generateBuddyAndRival,
  generateRandomPlayerName,
  generateTabloidHeadline,
  generateTransferOffers,
  getActiveTraitModifier,
  getBuddyAffinityScore,
  getRivalMatchBonus,
  getSquadTier,
  hasTrait,
  normalizeInjuryState,
  removeTraitFromPlayer,
} from './systems';
import type {
  BootCondition,
  CareerLogEntry,
  CityLocationId,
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
  RollBonusLine,
  RollContext,
  RollProbabilities,
  SaveData,
  SeasonRecord,
  SelectionStatus,
  ShopItem,
  StatDeltas,
  StatKey,
  TicketStub,
  TransferOffer,
} from './types';
import { NEWS_FEED_SIZE, generateDailyNewsFeed } from './newsPool';
import { PINBOARD_NOTICES, generateLeagueWireHeadlines } from './worldData';

export * from './newsPool';
export * from './systems';
export * from './worldData';

export const SAVE_STORAGE_KEY = 'project_ballistico_save_v2';
export const OPTIONS_STORAGE_KEY = 'project_ballistico_options_v1';
export const RETIREMENT_AGE = 36;
export const WEEKS_PER_SEASON = 18;

export const ALL_CLUBS: Club[] = clubsJson.clubs as Club[];
export const ALL_EVENTS: GameEvent[] = eventsJson.events as GameEvent[];
export const ALL_ITEMS: ShopItem[] = itemsJson.items as ShopItem[];

export const DEFAULT_OPTIONS: GameOptions = {
  matchSpeed: 2,
  offPitchChancePct: 40,
  showScheduleRules: true,
  sfxEnabled: false,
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
    deltas: { morale: 4, approval: 3, passing: 1, buddy: 1, cohesion: 3 },
    outcomeText: 'Pasta, bad power ballads, and genuine unity. The captain gives you a solemn nod.',
    log: 'Sat in the players lounge with the squad after full time.',
  },
  {
    id: 'alley_vending_physio',
    label: 'Physio Room & Alley Vending Drink',
    subtitle: 'Ice bath plus glowing canned tonic',
    deltas: { stamina: 3, form: 2, approval: 4, injuryDays: -1 },
    outcomeText: 'Cold plunge followed by a neon mystery can behind the stand. Legs feel suspiciously fresh.',
    log: 'Completed cooldown and bought a humming vending drink.',
  },
  {
    id: 'darts_detour',
    label: 'Dead-Serious Darts & Bowling Detour',
    subtitle: 'Big morale swing, slight heavy-legs tax',
    deltas: { morale: 6, stamina: -1, approval: 1, buddy: 1, cohesion: 2 },
    outcomeText: 'Three hours of silent, intense darts with the fullback. Spirits steady, calves mildly stiff.',
    log: 'Played a straight-faced post-match darts leg with teammates.',
  },
  {
    id: 'film_home',
    label: 'Quiet Flat & Fusion Vinyl Tape',
    subtitle: 'Rewatch touches with tea and clean guitar riffs',
    deltas: { passing: 1, form: 2, stamina: 1, approval: 2 },
    outcomeText: 'You rewind every run while breezy guitar solos calm the noise. Ready for tomorrow.',
    log: 'Rewatched match tape quietly with tea and vinyl.',
  },
];

export const GENERIC_COMMENTARY: string[] = [
  'Tidy triangle passing through the center circle.',
  'The away manager gestures flatly at the grass length.',
  'Long diagonal skips off wet turf into the far channel.',
  'Fullback nails a disciplined overlap right down the chalk.',
  'Crowd cheers a throw-in like a cup tie.',
  'Sharp high press forces a hurried clearance into the stand.',
  'Midfielders trade firm shoulder checks over second balls.',
  'Referee waves play on after a solid tackle in the mud.',
  'A curling cross drifts narrowly past the back post.',
  'Center-back stares down the striker with bizarrely calm posture.',
  'Kit man digs quietly for one un-ripped spare sock by the dugout.',
  'Home supporters hold a steady low chant behind the goal.',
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
  matchLine: 'Heavy legs from back-to-back sessions — recovery is overdue.',
};

export const HUNGRY_TAG: MoodTag = {
  id: 'hungry',
  label: 'Hungry',
  effectText: '-1 Stamina, -1 Morale',
  statKey: 'morale',
  statDelta: -1,
  daysLeft: 1,
  matchLine: 'Empty pantry left the morning sharp and irritable.',
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getClubById(clubId: string): Club {
  return ALL_CLUBS.find((c) => c.id === clubId) ?? ALL_CLUBS[0];
}

export function getItemById(itemId: string | null | undefined): ShopItem | null {
  if (!itemId) return null;
  return ALL_ITEMS.find((i) => i.id === itemId) ?? null;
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
  const cleanName = name.trim() || generateRandomPlayerName(rng);
  const club = getClubById(clubId);
  const euroCompetition = getEuropeanCompetition(club);
  const fixtures = generateSeasonFixtures(club.id, ALL_CLUBS, rng);
  const { buddy, rival } = generateBuddyAndRival(club.id, ALL_CLUBS, rng, cleanName);

  const startingCash = SCHOLAR_BASE_WAGE - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT; // £40 after digs & bus/kit kitty

  const baseSave: SaveData = {
    version: 5,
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
      injured: false,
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
      cash: startingCash,
      inventory: [],
      equippedItemId: null,
      teamCohesion: 46,
      pantry: 2,
      bootCondition: 'CLEAN',
      morningDone: false,
      morningSkippedCount: 0,
      buddyCoverUpUsed: false,
      coldOpenCompleted: false,
      lastPayslipWeek: 1,
      lastPayslip: {
        week: 1,
        gross: SCHOLAR_BASE_WAGE,
        digs: SCHOLAR_DIGS_RENT,
        busKit: SCHOLAR_BUS_KIT,
        goalBonus: 0,
        fines: 0,
        net: startingCash,
        balanceAfter: startingCash,
      },
      pendingGoalBonus: 0,
      pendingFines: 0,
      derbyPoints: 0,
      ratingSum: 0,
      ratedApps: 0,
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
        summary: `Signed scholar form with ${club.name} (${position}). Gross £${SCHOLAR_BASE_WAGE}/wk, digs -£${SCHOLAR_DIGS_RENT}, bus/kit -£${SCHOLAR_BUS_KIT}. Buddy: ${buddy.name}. Rival: ${rival.name}.`,
      },
    ],
    seasonHistory: [],
    lastEventIds: [],
    lastHeadline: undefined,
    pendingTransferOffers: [],
    pendingSeasonSummary: null,
    leagueWire: [
      {
        id: 'wire_init_1',
        dayLabel: formatCalendarDate(0),
        matchweek: 1,
        tag: 'PRESS',
        headline: `Scholar intake opens across the league. Midweek UCL and UEL slots confirmed.`,
      },
      {
        id: 'wire_init_2',
        dayLabel: formatCalendarDate(0),
        matchweek: 1,
        tag: 'RIVAL',
        headline: `${rival.name} (${getClubById(rival.clubId).name}) named in opening matchday squad.`,
      },
    ],
    ticketStubs: [],
    pinboardIndex: 0,
    pendingVerdict: null,
  };
  return refreshDailyNews(baseSave, rng);
}

export function refreshDailyNews(
  save: SaveData,
  rng: () => number = Math.random,
  excludeIds?: string[],
): SaveData {
  const { entries, recentNews } = generateDailyNewsFeed(save, ALL_CLUBS, NEWS_FEED_SIZE, {
    rng,
    excludeIds,
  });
  return {
    ...save,
    dailyNews: entries[0],
    dailyNewsFeed: entries,
    recentNews,
  };
}

export function cycleDailyNews(
  save: SaveData,
  rng: () => number = Math.random,
): SaveData {
  const currentIds =
    Array.isArray(save.dailyNewsFeed) && save.dailyNewsFeed.length > 0
      ? save.dailyNewsFeed.map((item) => item.id)
      : save.dailyNews
        ? [save.dailyNews.id]
        : [];
  return refreshDailyNews(save, rng, currentIds);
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
        matchLine: 'Still wearing borrowed kit-man shorts.',
      };
    }
    return {
      id: 'gaffers_fav',
      label: "Gaffer's Favourite",
      effectText: '+1 Trust gain',
      approvalBonus: 1,
      daysLeft: 3,
      matchLine: 'The dugout still mentions that sprint split.',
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
      matchLine: 'Moving to a quiet slap-bass rhythm.',
    };
  }
  if (event.id === 'goofy_metal_warmup') {
    return {
      id: 'mosh_pit_warmup',
      label: 'Heavy Warm-Up',
      effectText: '+1 Stamina',
      statKey: 'stamina',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Sharp tempo into every loose ball.',
    };
  }
  if (
    (event.id === 'off_party_rooftop' || event.id === 'goofy_strokes_tunnel') &&
    (tier === 'fail' || tier === 'critical_fail')
  ) {
    return {
      id: 'last_nite_hangover',
      label: 'Late Night Fog',
      effectText: '-1 Form',
      statKey: 'form',
      statDelta: -1,
      daysLeft: 2,
      matchLine: 'Daylight sits a little too bright on the touchline.',
    };
  }
  if (
    event.id === 'goofy_boxy_hatchback' &&
    (tier === 'success' || tier === 'critical_success')
  ) {
    return {
      id: 'gutter_hook_focus',
      label: 'Bizarrely Calm',
      effectText: '+1 Passing',
      statKey: 'passing',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Touch stays flat and level under pressure.',
    };
  }
  if (
    (event.id === 'goofy_laundry_ambush' || event.id === 'yakuza_laundry_bin_ambush') &&
    (tier === 'success' || tier === 'critical_success')
  ) {
    return {
      id: 'menacing_aura',
      label: 'Menacing Aura',
      effectText: '+1 Form',
      statKey: 'form',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Opposing fullback checks his shoulder twice.',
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
      matchLine: 'The lion mascot nods solemnly from the corner flag.',
    };
  }
  if (
    event.id === 'goofy_indie_boots' &&
    (tier === 'success' || tier === 'critical_success')
  ) {
    return {
      id: 'leather_boot_cool',
      label: 'Quiet Cool',
      effectText: '+1 Passing',
      statKey: 'passing',
      statDelta: 1,
      daysLeft: 2,
      matchLine: 'Wordless understanding with the winger in leather boots.',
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
  const skipPenalty = Math.min(8, (player.morningSkippedCount ?? 0) * 3);
  const score = Math.round(ovr * 0.45 + player.approval * 0.45 + player.stats.form * 0.1) - skipPenalty;
  const clubDemand = Math.round((club.reputation - 75) * 0.25);
  const starterThreshold = 58 + clubDemand;
  const subThreshold = 42 + clubDemand;

  const targetFromApproval = Math.ceil((starterThreshold + skipPenalty - ovr * 0.45 - player.stats.form * 0.1) / 0.45);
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

  const normalizedInj = normalizeInjuryState(player).player;
  if (normalizedInj.injuryDays > 0) {
    return {
      status: 'reserve',
      score,
      starterThreshold,
      subThreshold,
      label: `Injured (${normalizedInj.injuryDays}d)`,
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

export function getItemModifier(
  player: PlayerState,
  statKey: StatKey,
  ctx?: RollContext,
): { bonus: number; label?: string } {
  const item = getItemById(player.equippedItemId);
  if (!item || item.kind !== 'gear') return { bonus: 0 };
  if (item.id === 'vintage_boots' && statKey === 'passing') {
    return { bonus: 1, label: 'VINTAGE BOOTS' };
  }
  if (item.id === 'eurobeat_cassette' && statKey === 'pace' && ctx?.isAway) {
    return { bonus: 1, label: 'EUROBEAT TAPE' };
  }
  if (item.id === 'lucky_boxers' && statKey === 'morale') {
    return { bonus: 1, label: 'LUCKY BOXERS' };
  }
  return { bonus: 0 };
}

export function getEffectiveDC(choice: EventChoice, ctx?: RollContext): number {
  let dc = choice.dc;
  if (ctx?.isDerby) dc += 1;
  if (choice.stat === 'passing' && ctx?.weather) {
    dc += getWeatherPassingDC(ctx.weather);
  }
  return dc;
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
  itemBonus: number;
  buddyBonus: number;
  extraBonus: number;
  totalMod: number;
  bonusLineItems: RollBonusLine[];
} {
  const statValue = player.stats[statKey];
  const attributeMod = getAttributeModifier(statValue);
  const traitBonus = getTraitBonus(player.position, statKey);
  const formBonus = statKey === 'form' ? 0 : getFormBonus(player.stats.form);
  const moodBonus = getMoodModifier(player, statKey);
  const activeTraitBonus = getActiveTraitModifier(player, statKey, ctx);
  const rivalBonus = getRivalMatchBonus(player, ctx);
  const itemMod = getItemModifier(player, statKey, ctx);
  const itemBonus = itemMod.bonus;
  const buddyBonus =
    ctx?.isLinkUp && getBuddyAffinityScore(player.buddy) >= 70 ? 1 : 0;
  const extraBonus = ctx?.extraBonus ?? 0;

  const bonusLineItems: RollBonusLine[] = [];
  if (traitBonus !== 0) bonusLineItems.push({ label: `${player.position} ROLE`, value: traitBonus });
  if (formBonus !== 0) bonusLineItems.push({ label: 'FORM', value: formBonus });

  // Named active mood tags
  for (const tag of player.moodTags ?? []) {
    const val = (tag.rollBonus ?? 0) + (tag.statKey === statKey ? tag.statDelta ?? 0 : 0);
    if (val !== 0) {
      bonusLineItems.push({ label: tag.label.toUpperCase(), value: val });
    }
  }
  // Named active traits
  if (activeTraitBonus !== 0) {
    const matchingTrait = (player.traits ?? []).find((t) =>
      getActiveTraitModifier({ ...player, traits: [t] }, statKey, ctx) !== 0,
    );
    bonusLineItems.push({
      label: matchingTrait ? matchingTrait.label.toUpperCase() : 'TRAIT',
      value: activeTraitBonus,
    });
  }
  if (itemBonus !== 0 && itemMod.label) {
    bonusLineItems.push({ label: itemMod.label, value: itemBonus });
  }
  if (rivalBonus !== 0) {
    bonusLineItems.push({ label: 'RIVAL EDGE', value: rivalBonus });
  }
  if (buddyBonus !== 0) {
    bonusLineItems.push({ label: 'BUDDY LINK', value: buddyBonus });
  }
  if (extraBonus !== 0) {
    bonusLineItems.push({ label: (ctx?.extraBonusLabel ?? 'GAFFER').toUpperCase(), value: extraBonus });
  }

  return {
    statValue,
    attributeMod,
    traitBonus,
    formBonus,
    moodBonus,
    activeTraitBonus,
    rivalBonus,
    itemBonus,
    buddyBonus,
    extraBonus,
    totalMod:
      attributeMod +
      traitBonus +
      formBonus +
      moodBonus +
      activeTraitBonus +
      rivalBonus +
      itemBonus +
      buddyBonus +
      extraBonus,
    bonusLineItems,
  };
}

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function getRollProbabilities(
  player: PlayerState,
  choice: EventChoice,
  ctx?: RollContext,
): RollProbabilities {
  const dc = getEffectiveDC(choice, ctx);
  const mod = getTotalModifier(player, choice.stat, ctx).totalMod;
  let critFail = 0;
  let fail = 0;
  let success = 0;
  let critSuccess = 0;

  for (let face = 1; face <= 20; face++) {
    const total = face + mod;
    if (face === 1) {
      critFail += 1;
    } else if (face === 20 || total >= dc + 5) {
      critSuccess += 1;
    } else if (total >= dc) {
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
  const dc = getEffectiveDC(choice, ctx);
  const roll = forcedRoll !== undefined ? forcedRoll : Math.floor(Math.random() * 20) + 1;
  const mod = getTotalModifier(player, choice.stat, ctx);
  const total = roll + mod.totalMod;

  let tier: OutcomeTier;
  if (roll === 1) {
    tier = 'critical_fail';
  } else if (roll === 20 || total >= dc + 5) {
    tier = 'critical_success';
  } else if (total >= dc) {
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
    itemBonus: mod.itemBonus,
    buddyBonus: mod.buddyBonus,
    extraBonus: mod.extraBonus,
    totalMod: mod.totalMod,
    total,
    dc,
    tier,
    tierLabel: OUTCOME_LABELS[tier],
    stampLabel,
    bonusLineItems: mod.bonusLineItems,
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
  const pool = ALL_EVENTS.filter((ev) => subtypes.includes(ev.subtype) && !ev.quiet);
  const fallbackPool = ALL_EVENTS.filter((ev) => subtypes.includes(ev.subtype));
  const source = pool.length > 0 ? pool : fallbackPool.length > 0 ? fallbackPool : ALL_EVENTS;
  const fresh = source.filter((ev) => !recentIds.includes(ev.id));
  const candidates = fresh.length > 0 ? fresh : source;
  const index = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[index];
}

/**
 * Location-scoped event picker with the ~20% Quiet Slice-of-Life no-dice rule.
 */
export function pickEventForLocation(
  locationId: CityLocationId,
  recentIds: string[],
  rng: () => number = Math.random,
): GameEvent {
  const quietPool = ALL_EVENTS.filter((ev) => ev.quiet);
  if (quietPool.length > 0 && rng() < 0.2) {
    const locQuiet = quietPool.filter((ev) => ev.location === locationId);
    const qSource = locQuiet.length > 0 ? locQuiet : quietPool;
    const freshQ = qSource.filter((ev) => !recentIds.includes(ev.id));
    const pickFrom = freshQ.length > 0 ? freshQ : qSource;
    return pickFrom[Math.floor(rng() * pickFrom.length) % pickFrom.length];
  }

  const locPool = ALL_EVENTS.filter((ev) => ev.location === locationId && !ev.quiet);
  const source = locPool.length > 0 ? locPool : ALL_EVENTS.filter((ev) => ev.category === 'off_pitch' && !ev.quiet);
  const fresh = source.filter((ev) => !recentIds.includes(ev.id));
  const candidates = fresh.length > 0 ? fresh : source;
  return candidates[Math.floor(rng() * candidates.length) % candidates.length];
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
    const nextScore = clampAffinityScore(
      getBuddyAffinityScore(nextBuddy) + deltas.buddy * 10,
    );
    nextBuddy = {
      ...nextBuddy,
      affinity: clampAffinity(nextBuddy.affinity + deltas.buddy),
      affinityScore: nextScore,
    };
  }

  let nextRival = player.rival;
  if (nextRival && deltas.rival) {
    const nextScore = clampAffinityScore(
      (nextRival.affinityScore ?? affinityToScore(nextRival.affinity)) + deltas.rival * 10,
    );
    nextRival = {
      ...nextRival,
      affinity: clampAffinity(nextRival.affinity + deltas.rival),
      affinityScore: nextScore,
    };
  }

  const rawYellows = (player.yellowCards ?? 0) + (deltas.yellowCards ?? 0);
  let nextYellows = Math.max(0, rawYellows);
  let nextSuspended = player.suspendedMatches ?? 0;
  if (nextYellows >= 2) {
    nextSuspended += 1;
    nextYellows = 0;
  }

  const nextCash = clamp((player.cash ?? 0) + (deltas.cash ?? 0), OVERDRAFT_FLOOR, 99999);
  const nextCohesion = clamp((player.teamCohesion ?? 45) + (deltas.cohesion ?? 0), 0, 100);

  const baseUpdated: PlayerState = {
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
    buddy: nextBuddy,
    rival: nextRival,
    cash: nextCash,
    teamCohesion: nextCohesion,
  };

  return normalizeInjuryState(baseUpdated, deltas.injuryDays ?? 0).player;
}

/**
 * Shared day rollover helper: decrements injuryDays, checks pantry -> HUNGRY mood,
 * and posts Monday scholar payslip.
 */
function finishDayRollover(data: SaveData, player: PlayerState): { player: PlayerState; logs: CareerLogEntry[]; note: string } {
  const nextDay = player.dayIndex + 1;
  const nextWeek = Math.min(WEEKS_PER_SEASON, Math.floor(nextDay / 7) + 1);
  let nextPlayer: PlayerState = {
    ...player,
    dayIndex: nextDay,
    week: nextWeek,
    morningDone: false,
  };
  const logs: CareerLogEntry[] = [];
  let note = '';

  // Single source of truth: decrement injuryDays by 1 on every day advance & auto-clear injured flag
  const injRes = normalizeInjuryState(nextPlayer, nextPlayer.injuryDays > 0 ? -1 : 0);
  nextPlayer = injRes.player;
  if (injRes.cleared) {
    logs.push({
      season: nextPlayer.season,
      week: nextWeek,
      dayLabel: formatCalendarDate(nextDay),
      age: nextPlayer.age,
      kind: 'system',
      summary: RECOVERY_LOG_LINE,
    });
    note += ` ${RECOVERY_LOG_LINE}`;
  }

  // Consume 1 pantry slot each night; if already 0 -> Hungry mood next morning
  if ((nextPlayer.pantry ?? 0) > 0) {
    nextPlayer.pantry = Math.max(0, (nextPlayer.pantry ?? 0) - 1);
  } else {
    nextPlayer = applyDeltasToPlayer(nextPlayer, { stamina: -1, morale: -1 });
    nextPlayer.moodTags = upsertMoodTag(nextPlayer.moodTags, { ...HUNGRY_TAG });
    note += ' Empty pantry: Hungry mood (-1 Stamina, -1 Morale).';
  }

  // Weekly scholar payslip when rolling into a new week
  if (nextWeek > (nextPlayer.lastPayslipWeek ?? 1)) {
    const payslip = buildScholarPayslip(
      nextPlayer,
      nextPlayer.pendingGoalBonus ?? 0,
      nextPlayer.pendingFines ?? 0,
    );
    nextPlayer.cash = payslip.balanceAfter;
    nextPlayer.lastPayslip = payslip;
    nextPlayer.lastPayslipWeek = nextWeek;
    nextPlayer.pendingGoalBonus = 0;
    nextPlayer.pendingFines = 0;
    const msg = `W${nextWeek} Payslip: +£${payslip.gross} wage, -£${payslip.digs} digs, -£${payslip.busKit} bus/kit${
      payslip.goalBonus > 0 ? `, +£${payslip.goalBonus} goals` : ''
    }${payslip.fines > 0 ? `, -£${payslip.fines} fines` : ''} => ${payslip.net >= 0 ? `+£${payslip.net}` : `-£${Math.abs(payslip.net)}`} (Bal £${nextPlayer.cash}).`;
    logs.push({
      season: nextPlayer.season,
      week: nextWeek,
      dayLabel: formatCalendarDate(nextDay),
      age: nextPlayer.age,
      kind: 'system',
      summary: msg,
    });
    note += ` Payslip posted (${payslip.net >= 0 ? `+£${payslip.net}` : `-£${Math.abs(payslip.net)}`}).`;
  }

  return { player: nextPlayer, logs, note };
}

/**
 * Beat 1 (Morning Mandatory): Attend Club Training (09:30 / Pitch 3).
 */
export function performMorningTraining(
  data: SaveData,
  rng: () => number = Math.random,
): {
  save: SaveData;
  summary: string;
  event: GameEvent | null;
} {
  if (normalizeInjuryState(data.player).player.injuryDays > 0) {
    const rehabBase = applyDeltasToPlayer(data.player, {
      stamina: 2,
      cohesion: 1,
    });
    const injRes = normalizeInjuryState(rehabBase, -1);
    const healed = injRes.player;
    const summary = injRes.cleared
      ? `Physio Rehab: ${RECOVERY_LOG_LINE}`
      : `Physio Rehab: watched the lads train through the glass (${healed.injuryDays}d left).`;
    return {
      save: {
        ...data,
        player: { ...healed, morningDone: true },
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
      summary,
      event: null,
    };
  }

  const streak = data.player.trainStreak ?? 0;
  const alreadyFatigued = (data.player.moodTags ?? []).some((t) => t.id === 'fatigued');
  const stamCost = -Math.min(3, 1 + Math.floor(streak / 2));
  const formGain = rng() >= 0.45 ? 2 : 1;
  const cohesionGain = rng() >= 0.5 ? 4 : 3;
  const trustGain = rng() >= 0.5 ? 3 : 2;
  const hasShinPads = data.player.equippedItemId === 'carbon_shinpads';

  let injuredDays = 0;
  const baseInjChance = alreadyFatigued ? 0.35 + (hasTrait(data.player, 'glass_hamstring') ? 0.2 : 0) : 0;
  const adjInjChance = hasShinPads ? baseInjChance * 0.7 : baseInjChance;
  if (adjInjChance > 0 && rng() < adjInjChance) {
    injuredDays = 3 + Math.floor(rng() * 3);
  }

  const nextBoot: BootCondition =
    data.player.bootCondition === 'CLEAN'
      ? 'SCUFFED'
      : 'MUDDY';

  let updated = applyDeltasToPlayer(data.player, {
    stamina: stamCost,
    form: formGain,
    cohesion: cohesionGain,
    approval: trustGain,
    injuryDays: injuredDays,
  });

  const nextStreak = streak + 1;
  let nextTags = decayMoodTags(updated.moodTags ?? [], 1);
  let fatigued = false;
  if (nextStreak >= 3 || updated.stats.stamina <= 36) {
    nextTags = upsertMoodTag(nextTags, { ...FATIGUED_TAG });
    fatigued = true;
  }

  updated = {
    ...updated,
    trainStreak: nextStreak,
    moodTags: nextTags,
    bootCondition: nextBoot,
    morningDone: true,
  };

  const summary = `Morning training (Pitch 3): +${cohesionGain} Cohesion, +${trustGain} Trust, +${formGain} Form, ${stamCost} Stamina.${
    fatigued ? ' Fatigued (-2 rolls).' : ''
  }${injuredDays > 0 ? ` Knock: ${injuredDays}d out.` : ''}`;

  // Pick a grounded training/physio slice-of-life event
  const trainingIds = [
    'sol_wrong_bib',
    'sol_low_sun_glare',
    'sol_tape_dispenser',
    'sol_nettles_cones',
    'goofy_rogue_lawnmower',
    'yakuza_laundry_bin_ambush',
    'yakuza_white_suit_trialist',
  ];
  const trainingPool = ALL_EVENTS.filter((e) => trainingIds.includes(e.id));
  const fresh = trainingPool.filter((e) => !data.lastEventIds.includes(e.id));
  const pickPool = fresh.length > 0 ? fresh : trainingPool;
  const ev =
    pickPool.length > 0 && rng() < 0.72
      ? pickPool[Math.floor(rng() * pickPool.length) % pickPool.length]
      : null;

  return {
    save: {
      ...data,
      player: updated,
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
    summary,
    event: ev,
  };
}

/**
 * Beat 1 (Morning Mandatory): Skip Club Training (sneak out early).
 * Injury waives penalty. Buddy cover-up waives fine once if affinity >= 70.
 */
export function performSkipMorningTraining(data: SaveData): {
  save: SaveData;
  summary: string;
  fined: number;
  coverUpUsed: boolean;
} {
  if ((data.player.injuryDays ?? 0) > 0) {
    return {
      ...performMorningTraining(data),
      fined: 0,
      coverUpUsed: false,
    };
  }

  const buddyAffinity = getBuddyAffinityScore(data.player.buddy);
  const canCoverUp = buddyAffinity >= 70 && !data.player.buddyCoverUpUsed;

  const fine = canCoverUp ? 0 : TRAINING_SKIP_FINE;
  const trustDrop = canCoverUp ? -2 : -7;
  const cohesionDrop = canCoverUp ? -2 : -6;
  const moraleDrop = -2;

  const updated = applyDeltasToPlayer(data.player, {
    approval: trustDrop,
    cohesion: cohesionDrop,
    morale: moraleDrop,
    cash: -fine,
  });

  const summary = canCoverUp
    ? `Skipped training — ${data.player.buddy?.name ?? 'Buddy'} covered for you once. Fine waived (${trustDrop} Trust, ${cohesionDrop} Cohesion).`
    : `Skipped training: ${trustDrop} Trust, ${cohesionDrop} Cohesion, -£${fine} club fine${updated.cash < 0 ? ' (Overdraft)' : ''}.`;

  return {
    save: {
      ...data,
      player: {
        ...updated,
        morningDone: true,
        morningSkippedCount: (data.player.morningSkippedCount ?? 0) + (canCoverUp ? 0 : 1),
        buddyCoverUpUsed: data.player.buddyCoverUpUsed || canCoverUp,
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
    summary,
    fined: fine,
    coverUpUsed: canCoverUp,
  };
}

/**
 * Beat 2 (Evening): Corner Shop / Groceries (-£15, Pantry -> 3/3).
 */
export function performGroceries(data: SaveData): { save: SaveData; summary: string } {
  const afterBuy = applyDeltasToPlayer(data.player, {
    cash: -GROCERIES_COST,
    morale: 1,
  });
  const stocked = { ...afterBuy, pantry: 3 };
  const rolled = finishDayRollover(data, stocked);
  const summary = `Corner shop run (-£${GROCERIES_COST}): Pantry stocked 3/3.${
    rolled.player.cash < 0 ? ' Balance dipped into Club Advance overdraft.' : ''
  }${rolled.note}`;

  return {
    save: refreshDailyNews({
      ...data,
      player: rolled.player,
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'system',
          summary,
        },
        ...rolled.logs,
        ...data.log,
      ],
    }),
    summary,
  };
}

/**
 * Beat 2 (Evening Tue/Thu): Backstreet Car Park Night Trainer (-£25, permanent +1 growth).
 */
export function performNightTrainer(
  data: SaveData,
  statKey: 'passing' | 'shooting' | 'pace',
): { save: SaveData; summary: string } {
  const afterDrill = applyDeltasToPlayer(data.player, {
    cash: -NIGHT_TRAINER_COST,
    stamina: -3,
    [statKey]: 1,
    form: 2,
  });
  const rolled = finishDayRollover(data, afterDrill);
  const statName = statKey === 'shooting' ? 'Finishing' : STAT_LABELS[statKey];
  const summary = `Night trainer under sodium floodlights (-£${NIGHT_TRAINER_COST}): +1 ${statName}, +2 Form, -3 Stamina.${rolled.note}`;

  return {
    save: refreshDailyNews({
      ...data,
      player: rolled.player,
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'train',
          summary,
        },
        ...rolled.logs,
        ...data.log,
      ],
    }),
    summary,
  };
}

/**
 * Beat 2 (Evening Free): Stay In / Rest (recovers Stamina, clears Fatigued, optional Clean Boots ritual).
 */
export function performEveningStayIn(
  data: SaveData,
  cleanBoots = false,
): { save: SaveData; summary: string } {
  const wasFatigued = (data.player.moodTags ?? []).some((t) => t.id === 'fatigued');
  const clearedTags = decayMoodTags(
    (data.player.moodTags ?? []).filter((t) => t.id !== 'fatigued'),
    1,
  );
  const hammyPenalty = hasTrait(data.player, 'glass_hamstring') ? -1 : 0;
  const baseStamGain = wasFatigued ? 4 : 2;
  const bootMorale = cleanBoots && data.player.bootCondition !== 'CLEAN' ? 1 : 0;

  let updated = applyDeltasToPlayer(data.player, {
    stamina: Math.max(1, baseStamGain + hammyPenalty),
    morale: 1 + bootMorale,
  });
  updated = {
    ...updated,
    trainStreak: 0,
    moodTags: clearedTags,
    bootCondition: cleanBoots ? 'CLEAN' : updated.bootCondition,
  };

  // Single daily -1 injury decrement happens inside finishDayRollover
  const rolled = finishDayRollover(data, updated);
  const summary = `Stayed in: +${Math.max(1, baseStamGain + hammyPenalty)} Stamina${
    wasFatigued ? ', Fatigue cleared' : ''
  }${bootMorale ? ', boots cleaned (POLISHED, +1 Morale)' : ''}.${rolled.note}`;

  return {
    save: refreshDailyNews({
      ...data,
      player: rolled.player,
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'system',
          summary,
        },
        ...rolled.logs,
        ...data.log,
      ],
    }),
    summary,
  };
}

/**
 * Legacy helper kept for compatibility and unit tests: Rest / Recovery Day.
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
  const basePlayer = applyDeltasToPlayer(data.player, {
    stamina: Math.max(1, baseStamGain + hammyPenalty),
    morale: 1,
  });
  const injRes = normalizeInjuryState(
    {
      ...basePlayer,
      dayIndex: nextDay,
      week: nextWeek,
      trainStreak: 0,
      moodTags: clearedTags,
      morningDone: false,
    },
    -1,
  );
  const recoveryLogs: CareerLogEntry[] = injRes.cleared
    ? [
        {
          season: injRes.player.season,
          week: nextWeek,
          dayLabel: formatCalendarDate(nextDay),
          age: injRes.player.age,
          kind: 'system',
          summary: RECOVERY_LOG_LINE,
        },
      ]
    : [];

  return refreshDailyNews({
    ...data,
    player: injRes.player,
    log: [...recoveryLogs, ...data.log],
  });
}

/**
 * Legacy quick-train helper preserved for tests and Godot parity.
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

  const hasShinPads = data.player.equippedItemId === 'carbon_shinpads';
  let injuredDays = 0;
  const baseInjChance = alreadyFatigued ? 0.35 + (hasTrait(data.player, 'glass_hamstring') ? 0.2 : 0) : 0;
  const injuryChance = hasShinPads ? baseInjChance * 0.7 : baseInjChance;
  if (injuryChance > 0 && rng() < injuryChance) {
    injuredDays = 3 + Math.floor(rng() * 4);
  }

  const updatedPlayer = applyDeltasToPlayer(data.player, {
    [statKey]: gain,
    stamina: staminaCost,
    form: formGain,
    approval: approvalGain,
    cohesion: 3,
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
  const summary = `Trained ${STAT_LABELS[statKey]}: +${gain} ${STAT_LABELS[statKey]}, +${approvalGain} Trust${
    staminaCost < 0 ? `, ${staminaCost} Stamina` : ''
  }${fatigued ? ' — FATIGUED (-2 rolls)' : ''}${
    injuredDays > 0 ? ` / Knock: ${injuredDays}d injury` : ''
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
        morningDone: false,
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

/**
 * Buy or equip a gear item, or buy & instantly use a consumable.
 * Respects soft -£50 Club Advance overdraft floor.
 */
export function purchaseOrEquipItem(
  data: SaveData,
  itemId: string,
): { save: SaveData; ok: boolean; message: string } {
  const item = getItemById(itemId);
  if (!item) return { save: data, ok: false, message: 'Item not found on the shelf.' };

  const owned = (data.player.inventory ?? []).includes(item.id);
  if (item.kind === 'gear' && owned) {
    return {
      save: {
        ...data,
        player: { ...data.player, equippedItemId: item.id },
      },
      ok: true,
      message: `Equipped ${item.name} (${item.effectText}).`,
    };
  }

  if (data.player.cash - item.price < OVERDRAFT_FLOOR) {
    return {
      save: data,
      ok: false,
      message: `Overdraft floor reached (-£${Math.abs(OVERDRAFT_FLOOR)}). Secretary will not extend further.`,
    };
  }

  let updated = applyDeltasToPlayer(data.player, { cash: -item.price });
  let msg = '';

  if (item.kind === 'gear') {
    updated = {
      ...updated,
      inventory: [...(updated.inventory ?? []), item.id],
      equippedItemId: item.id,
    };
    msg = `Bought & equipped ${item.name} (-£${item.price}).`;
  } else if (item.id === 'alley_energy_drink') {
    updated = applyDeltasToPlayer(updated, { stamina: 3 });
    updated.moodTags = (updated.moodTags ?? []).filter((t) => t.id !== 'fatigued');
    msg = `Drank ${item.name} (-£${item.price}): cleared Fatigued, +3 Stamina.`;
  } else if (item.id === 'fusion_guitar_lp') {
    updated = applyDeltasToPlayer(updated, { form: 2, morale: 2 });
    msg = `Spun ${item.name} (-£${item.price}): +2 Form, +2 Morale.`;
  } else if (item.id === 'suspicious_physio_tape') {
    const injRes = normalizeInjuryState(updated, -2);
    updated = injRes.player;
    msg = injRes.cleared
      ? `Applied ${item.name} (-£${item.price}): ${RECOVERY_LOG_LINE}`
      : `Applied ${item.name} (-£${item.price}): -2 Injury days (${updated.injuryDays}d left).`;
  }

  return {
    save: {
      ...data,
      player: updated,
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'system',
          summary: msg,
        },
        ...data.log,
      ],
    },
    ok: true,
    message: msg,
  };
}

export function applyOffPitchPopupResult(
  data: SaveData,
  event: GameEvent,
  tier: OutcomeTier,
  deltas: StatDeltas,
  logSummary: string,
  rawRoll?: number,
  advanceDay = false,
): SaveData {
  const bonusDeltas: StatDeltas = { ...deltas };
  // Lucky Striped Boxers prevent kit-room prank setbacks
  if (
    data.player.equippedItemId === 'lucky_boxers' &&
    event.id === 'goofy_underwear_heist' &&
    (tier === 'fail' || tier === 'critical_fail')
  ) {
    bonusDeltas.morale = Math.max(0, bonusDeltas.morale ?? 0);
  }
  // Oversized Club Scarf grants +1 Manager Trust on pressers
  if (
    data.player.equippedItemId === 'club_scarf' &&
    (event.id.includes('presser') || event.id === 'sol_press_cliches')
  ) {
    bonusDeltas.approval = (bonusDeltas.approval ?? 0) + 1;
  }
  if (hasTrait(data.player, 'karaoke_captain') && event.subtype === 'party') {
    bonusDeltas.morale = (bonusDeltas.morale ?? 0) + 2;
    bonusDeltas.approval = (bonusDeltas.approval ?? 0) + 2;
  }

  let updatedPlayer = applyDeltasToPlayer(data.player, bonusDeltas);
  let nextTags = updatedPlayer.moodTags ?? [];
  let nextStreak = updatedPlayer.trainStreak ?? 0;

  if (event.subtype === 'home' && !event.quiet) {
    nextStreak = 0;
    nextTags = nextTags.filter((t) => t.id !== 'fatigued');
  }

  const newTag = getMoodTagForEvent(event, tier);
  if (newTag && !(data.player.equippedItemId === 'lucky_boxers' && newTag.id === 'missing_boxers')) {
    nextTags = upsertMoodTag(nextTags, newTag);
  }

  const traitCheck = evaluateTraitUnlock(updatedPlayer, event, tier, rawRoll ?? 10);
  let traitLog = '';
  if (traitCheck.clearedId) {
    updatedPlayer = removeTraitFromPlayer(updatedPlayer, traitCheck.clearedId);
    traitLog += ' [Cleared: Bottle Job]';
  }
  if (traitCheck.unlocked) {
    const added = addTraitToPlayer(updatedPlayer, traitCheck.unlocked.id);
    updatedPlayer = added.player;
    if (added.unlocked) {
      traitLog += ` [Trait: ${added.unlocked.label}]`;
    }
  }

  updatedPlayer = {
    ...updatedPlayer,
    trainStreak: nextStreak,
    moodTags: nextTags,
  };

  let extraLogs: CareerLogEntry[] = [];
  if (advanceDay) {
    const rolled = finishDayRollover(data, updatedPlayer);
    updatedPlayer = rolled.player;
    extraLogs = rolled.logs;
  }

  const recentIds = [event.id, ...data.lastEventIds.filter((id) => id !== event.id)].slice(0, 8);
  const nextSave: SaveData = {
    ...data,
    player: updatedPlayer,
    lastEventIds: recentIds,
    log: [
      {
        season: data.player.season,
        week: data.player.week,
        dayLabel: formatCalendarDate(data.player.dayIndex),
        age: data.player.age,
        kind: 'event',
        summary: event.quiet
          ? `${event.title}: ${logSummary}`
          : `[${OUTCOME_LABELS[tier]}] ${event.title}: ${logSummary}${
              newTag ? ` [Tag: ${newTag.label}]` : ''
            }${traitLog}`,
      },
      ...extraLogs,
      ...data.log,
    ],
  };
  return advanceDay ? refreshDailyNews(nextSave) : nextSave;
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
  options?: {
    gotRed?: boolean;
    unlockedTraitIds?: string[];
    clearedBottleJob?: boolean;
    headlineOverride?: string;
    isDecisiveWon?: boolean;
  },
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
  const wasInjured = normalizeInjuryState(data.player).player.injuryDays > 0;

  // Derby doubles Manager Trust swing
  const effectiveApprovalDelta = fixture.isDerby ? approvalDelta * 2 : approvalDelta;
  const goalBonusEarned = playerGoals * GOAL_BONUS_AMOUNT;

  const destDeltas = postMatchDest?.deltas ?? {};
  const mergedDeltas: StatDeltas = {
    pace: (eventStatDeltas.pace ?? 0) + (destDeltas.pace ?? 0),
    shooting: (eventStatDeltas.shooting ?? 0) + (destDeltas.shooting ?? 0),
    passing: (eventStatDeltas.passing ?? 0) + (destDeltas.passing ?? 0),
    stamina: (eventStatDeltas.stamina ?? 0) + (destDeltas.stamina ?? 0),
    morale: (eventStatDeltas.morale ?? 0) + (destDeltas.morale ?? 0),
    form: (eventStatDeltas.form ?? 0) + (destDeltas.form ?? 0),
    approval: effectiveApprovalDelta + (eventStatDeltas.approval ?? 0) + (destDeltas.approval ?? 0),
    goals: playerGoals,
    assists: playerAssists,
    appearances: playerPlayed ? 1 : 0,
    yellowCards: eventStatDeltas.yellowCards ?? 0,
    injuryDays: (eventStatDeltas.injuryDays ?? 0) + (destDeltas.injuryDays ?? 0) + (wasInjured ? -1 : 0),
    buddy: (eventStatDeltas.buddy ?? 0) + (destDeltas.buddy ?? 0),
    rival: (eventStatDeltas.rival ?? 0) + (destDeltas.rival ?? 0),
    cohesion: (eventStatDeltas.cohesion ?? 0) + (destDeltas.cohesion ?? 0),
    cash: goalBonusEarned,
  };

  let updatedPlayer = applyDeltasToPlayer(data.player, mergedDeltas);
  updatedPlayer.pendingGoalBonus = (updatedPlayer.pendingGoalBonus ?? 0) + goalBonusEarned;

  if (playerPlayed) {
    updatedPlayer.ratingSum = (updatedPlayer.ratingSum ?? 0) + playerRating;
    updatedPlayer.ratedApps = (updatedPlayer.ratedApps ?? 0) + 1;
  }

  const homeClub = getClubById(fixture.homeClubId);
  const awayClub = getClubById(fixture.awayClubId);
  const playerIsHome = fixture.homeClubId === data.player.clubId;
  const oppClub = playerIsHome ? awayClub : homeClub;
  const won = playerIsHome ? homeGoals > awayGoals : awayGoals > homeGoals;
  const drawn = homeGoals === awayGoals;

  if (fixture.isDerby) {
    updatedPlayer.derbyPoints = (updatedPlayer.derbyPoints ?? 0) + (won ? 3 : drawn ? 1 : 0);
  }

  // Update living Buddy squad status & form
  if (updatedPlayer.buddy) {
    const squadTier = getSquadTier(updatedPlayer);
    const nextBuddyStatus: 'STARTING' | 'BENCH' | 'DROPPED' =
      rng() < 0.42 ? 'STARTING' : rng() < 0.85 ? 'BENCH' : 'DROPPED';
    const nextBuddyForm = clamp((updatedPlayer.buddy.form ?? 55) + Math.round((rng() - 0.45) * 10), 35, 88);
    // Matched starter status gives subtle cohesion bump
    if (squadTier === 'FIRST XI' && nextBuddyStatus === 'STARTING') {
      updatedPlayer.teamCohesion = clamp((updatedPlayer.teamCohesion ?? 45) + 2, 0, 100);
    }
    updatedPlayer.buddy = {
      ...updatedPlayer.buddy,
      squadStatus: nextBuddyStatus,
      form: nextBuddyForm,
    };
  }

  // Update living Rival season numbers
  if (updatedPlayer.rival) {
    const rApps = (updatedPlayer.rival.appearances ?? 0) + 1;
    const rG = (updatedPlayer.rival.goals ?? 0) + (rng() < 0.42 ? 1 : 0);
    const rA = (updatedPlayer.rival.assists ?? 0) + (rng() < 0.25 ? 1 : 0);
    const rRate = 6.6 + rng() * 1.6;
    updatedPlayer.rival = {
      ...updatedPlayer.rival,
      appearances: rApps,
      goals: rG,
      assists: rA,
      ratingSum: +((updatedPlayer.rival.ratingSum ?? 0) + rRate).toFixed(2),
    };
  }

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
  updatedPlayer.bootCondition = fixture.weather === 'HEAVY' ? 'MUDDY' : 'SCUFFED';
  updatedPlayer.morningDone = false;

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
          gotRed: Boolean(
            options?.gotRed ||
              (eventStatDeltas.yellowCards ?? 0) + (data.player.yellowCards ?? 0) >= 2,
          ),
          gotYellow: (eventStatDeltas.yellowCards ?? 0) > 0,
          wasSuspended,
          wasInjured,
          hasUnderwearTag: (data.player.moodTags ?? []).some(
            (t) => t.id === 'missing_boxers' || t.id === 'gaffers_fav',
          ),
          opponentName: oppClub.name,
          isDerby: fixture.isDerby,
          rng,
        });

  const ticketStub: TicketStub = {
    fixtureId: fixture.id,
    dateLabel: fixture.dateLabel,
    competition: fixture.competition,
    opponentName: oppClub.name,
    opponentCode: oppClub.code,
    score: `${homeGoals}-${awayGoals}`,
    weather: fixture.weather ?? 'DRY',
    rating: playerPlayed ? +playerRating.toFixed(1) : null,
    headline,
    isDerby: Boolean(fixture.isDerby),
    derbyLabel: fixture.derbyLabel,
    won,
    drawn,
  };

  const rivalClub = updatedPlayer.rival ? getClubById(updatedPlayer.rival.clubId) : oppClub;
  const rivalAvg =
    updatedPlayer.rival && (updatedPlayer.rival.appearances ?? 0) > 0
      ? (updatedPlayer.rival.ratingSum ?? 0) / (updatedPlayer.rival.appearances ?? 1)
      : 7.0;

  const newWire = generateLeagueWireHeadlines({
    matchweek: fixture.matchweek,
    dayLabel: fixture.dateLabel,
    sortedLeague: sortLeagueTable(updatedLeague),
    clubs: ALL_CLUBS,
    playerClubId: updatedPlayer.clubId,
    rivalName: updatedPlayer.rival?.name ?? 'League Rival',
    rivalClubName: rivalClub.name,
    rivalGoals: updatedPlayer.rival?.goals ?? 0,
    rivalAssists: updatedPlayer.rival?.assists ?? 0,
    rivalAvg,
    rng,
  });

  const injuryClearedAfterMatch = wasInjured && updatedPlayer.injuryDays <= 0;
  const newLogs: CareerLogEntry[] = [
    ...(injuryClearedAfterMatch
      ? [
          {
            season: data.player.season,
            week: fixture.matchweek,
            dayLabel: fixture.dateLabel,
            age: data.player.age,
            kind: 'system' as const,
            summary: RECOVERY_LOG_LINE,
          },
        ]
      : []),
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
      summary: `[${fixture.competition}${fixture.isDerby ? ' DERBY' : ''}] ${homeClub.name} ${homeGoals}-${awayGoals} ${awayClub.name} (${
        wasSuspended
          ? 'Suspended'
          : wasInjured
            ? 'Injured'
            : playerPlayed
              ? `Rating ${playerRating.toFixed(1)}, G:${playerGoals} A:${playerAssists}${
                  goalBonusEarned > 0 ? `, +£${goalBonusEarned}` : ''
                }`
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
  const nextHistory = [...data.seasonHistory];
  let pendingTransferOffers: TransferOffer[] = [];
  let pendingSeasonSummary = data.pendingSeasonSummary ?? null;
  let pendingVerdict = data.pendingVerdict ?? null;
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

    // Build Contract Review Verdict at season end
    pendingVerdict = evaluateContractVerdict({
      ...data,
      player: updatedPlayer,
      league: updatedLeague,
    });

    mergedLogs.unshift({
      season: updatedPlayer.season,
      week: WEEKS_PER_SEASON,
      dayLabel: formatCalendarDate(getSeasonEndDay(updatedFixtures)),
      age: updatedPlayer.age,
      kind: 'season',
      summary: `Season ${updatedPlayer.season} complete: #${rank} (${record.points} pts) with ${club.name}. Verdict: ${pendingVerdict.title}.`,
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
    updatedPlayer.injured = false;
    updatedPlayer.seasonGoals = 0;
    updatedPlayer.seasonAssists = 0;
    updatedPlayer.morningDone = false;
    updatedPlayer.morningSkippedCount = 0;

    if (updatedPlayer.age >= RETIREMENT_AGE) {
      retired = true;
      mergedLogs.unshift({
        season: updatedPlayer.season - 1,
        week: WEEKS_PER_SEASON,
        age: updatedPlayer.age,
        kind: 'system',
        summary: `Retired at age ${updatedPlayer.age}. Full time.`,
      });
    } else {
      nextLeague = createInitialLeague();
      nextFixtures = generateSeasonFixtures(updatedPlayer.clubId, ALL_CLUBS, rng);
      pendingTransferOffers = generateTransferOffers(updatedPlayer, ALL_CLUBS);
      pendingSeasonSummary = summaryObj;
    }
  }

  return {
    save: refreshDailyNews(
      {
        ...data,
        player: updatedPlayer,
        league: nextLeague,
        fixtures: nextFixtures,
        log: mergedLogs,
        seasonHistory: nextHistory,
        lastHeadline: headline,
        pendingTransferOffers,
        pendingSeasonSummary,
        pendingVerdict,
        leagueWire: [...newWire, ...(data.leagueWire ?? [])].slice(0, 18),
        ticketStubs: [ticketStub, ...(data.ticketStubs ?? [])].slice(0, 24),
        pinboardIndex: ((data.pinboardIndex ?? 0) + 1) % PINBOARD_NOTICES.length,
      },
      rng,
    ),
    retired,
    seasonFinished,
    headline,
  };
}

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
    morningDone: false,
  };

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
    pendingVerdict: null,
    log: [
      {
        season: updatedPlayer.season,
        week: 1,
        dayLabel: formatCalendarDate(0),
        age: updatedPlayer.age,
        kind: 'system',
        summary:
          offer.kind === 'stay'
            ? `Signed extension at ${newClub.name} (+${offer.approvalDelta} Trust).`
            : `TRANSFER: Joined ${newClub.name} (${offer.tag}).`,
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
    { key: 'approval', label: 'Trust' },
    { key: 'cohesion', label: 'Cohesion' },
    { key: 'cash', label: 'Cash' },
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
      const formatted =
        e.key === 'cash'
          ? val > 0
            ? `+£${val}`
            : `-£${Math.abs(val)}`
          : val > 0
            ? `+${val}`
            : `${val}`;
      return {
        label: e.label,
        value: formatted,
        positive: isGood,
      };
    });
}

export function saveCareerToStorage(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ ...data, lastSavedAt: Date.now() }));
  } catch {
    // Ignore quota errors
  }
}

export function loadCareerFromStorage(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed?.player?.name || !Array.isArray(parsed?.fixtures)) return null;
    const { buddy, rival } =
      parsed.player.buddy && parsed.player.rival
        ? {
            buddy: {
              ...parsed.player.buddy,
              affinityScore:
                parsed.player.buddy.affinityScore ??
                affinityToScore(parsed.player.buddy.affinity),
              squadStatus: parsed.player.buddy.squadStatus ?? 'BENCH',
              form: parsed.player.buddy.form ?? 55,
            },
            rival: {
              ...parsed.player.rival,
              goals: parsed.player.rival.goals ?? 1,
              assists: parsed.player.rival.assists ?? 0,
              appearances: parsed.player.rival.appearances ?? 1,
              ratingSum: parsed.player.rival.ratingSum ?? 7.0,
            },
          }
        : generateBuddyAndRival(parsed.player.clubId, ALL_CLUBS, Math.random, parsed.player.name);

    const normalizedLoadedPlayer = normalizeInjuryState({
      ...parsed.player,
      trainStreak: parsed.player.trainStreak ?? 0,
      moodTags: Array.isArray(parsed.player.moodTags) ? parsed.player.moodTags : [],
      traits: Array.isArray(parsed.player.traits) ? parsed.player.traits : [],
      yellowCards: parsed.player.yellowCards ?? 0,
      suspendedMatches: parsed.player.suspendedMatches ?? 0,
      injuryDays: parsed.player.injuryDays ?? 0,
      injured: parsed.player.injured,
      buddy,
      rival,
      trophies: Array.isArray(parsed.player.trophies) ? parsed.player.trophies : [],
      seasonGoals: parsed.player.seasonGoals ?? parsed.player.goals ?? 0,
      seasonAssists: parsed.player.seasonAssists ?? parsed.player.assists ?? 0,
      cash: parsed.player.cash ?? 40,
      inventory: Array.isArray(parsed.player.inventory) ? parsed.player.inventory : [],
      equippedItemId: parsed.player.equippedItemId ?? null,
      teamCohesion: parsed.player.teamCohesion ?? 46,
      pantry: parsed.player.pantry ?? 2,
      bootCondition: parsed.player.bootCondition ?? 'CLEAN',
      morningDone: parsed.player.morningDone ?? false,
      morningSkippedCount: parsed.player.morningSkippedCount ?? 0,
      buddyCoverUpUsed: parsed.player.buddyCoverUpUsed ?? false,
      coldOpenCompleted: parsed.player.coldOpenCompleted ?? true,
      lastPayslipWeek: parsed.player.lastPayslipWeek ?? parsed.player.week ?? 1,
      lastPayslip: parsed.player.lastPayslip ?? null,
      pendingGoalBonus: parsed.player.pendingGoalBonus ?? 0,
      pendingFines: parsed.player.pendingFines ?? 0,
      derbyPoints: parsed.player.derbyPoints ?? 0,
      ratingSum: parsed.player.ratingSum ?? 0,
      ratedApps: parsed.player.ratedApps ?? 0,
    }).player;

    const loadedSave: SaveData = {
      version: 5,
      euroCompetition: parsed.euroCompetition ?? null,
      league: Array.isArray(parsed.league) ? parsed.league : createInitialLeague(),
      fixtures: parsed.fixtures,
      log: Array.isArray(parsed.log) ? parsed.log : [],
      seasonHistory: Array.isArray(parsed.seasonHistory) ? parsed.seasonHistory : [],
      lastEventIds: Array.isArray(parsed.lastEventIds) ? parsed.lastEventIds : [],
      lastHeadline: parsed.lastHeadline,
      pendingTransferOffers: Array.isArray(parsed.pendingTransferOffers)
        ? parsed.pendingTransferOffers
        : [],
      pendingSeasonSummary: parsed.pendingSeasonSummary ?? null,
      pendingVerdict: parsed.pendingVerdict ?? null,
      leagueWire: Array.isArray(parsed.leagueWire) ? parsed.leagueWire : [],
      ticketStubs: Array.isArray(parsed.ticketStubs) ? parsed.ticketStubs : [],
      pinboardIndex: parsed.pinboardIndex ?? 0,
      dailyNews:
        parsed.dailyNews &&
        typeof parsed.dailyNews.id === 'string' &&
        typeof parsed.dailyNews.text === 'string'
          ? parsed.dailyNews
          : null,
      dailyNewsFeed:
        Array.isArray(parsed.dailyNewsFeed) && parsed.dailyNewsFeed.length > 0
          ? parsed.dailyNewsFeed.filter(
              (item) => item && typeof item.id === 'string' && typeof item.text === 'string',
            )
          : undefined,
      recentNews: Array.isArray(parsed.recentNews) ? parsed.recentNews : [],
      player: normalizedLoadedPlayer,
    };
    const hasFullFeed =
      Array.isArray(loadedSave.dailyNewsFeed) && loadedSave.dailyNewsFeed.length >= NEWS_FEED_SIZE;
    return hasFullFeed ? loadedSave : refreshDailyNews(loadedSave);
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
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : false,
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
  return recordCompletedFixture(
    data,
    nextUnplayed,
    homeGoals,
    awayGoals,
    true,
    0,
    0,
    7.0,
    playerBoost * 2,
    null,
    rng,
  );
}

export function getDayOfWeekLabel(dayIndex: number): string {
  return getDayOfWeek(dayIndex);
}
