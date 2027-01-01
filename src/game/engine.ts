import clubsJson from '../data/clubs.json';
import eventsJson from '../data/events.json';
import itemsJson from '../data/items.json';
export {
  formatCalendarDate,
  generateSeasonFixtures,
  getDayOfWeek,
  getEuropeanCompetition,
  getRivalryTier,
  getSeasonEndDay,
  getWeatherPassingDC,
} from './fixtures';
import {
  formatCalendarDate,
  generateSeasonFixtures,
  getEuropeanCompetition,
  getRivalryTier,
  getSeasonEndDay,
  getWeatherPassingDC,
} from './fixtures';
import {
  GOAL_BONUS_AMOUNT,
  GROCERIES_COST,
  NIGHT_TRAINER_COST,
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
import {
  applySharpnessFromRatings,
  coolMatchSharpness,
  getDressingRoomMood,
  getInjurySeverity,
  getStatusRollModifier,
  grantStatus,
  tickActiveStatuses,
} from './statuses';
import {
  UK_U18_EMERGENCY_BUFFER,
  applyMandatoryCharge,
  canAffordCardPurchase,
  compoundWeeklyLoans,
  pawnOrSellGear,
  repayLoan,
  requestBuddyLoan,
  requestLenderAdvance,
  syncDebtTotal,
} from './economy';
import {
  evaluateTransferInterest,
  formatPressQuoteHeadline,
  generateLeakQuote,
  syncNpcMeters,
} from './npc';
import {
  SAVE_SCHEMA_VERSION,
  migrateSave,
} from './migration';
import {
  LOCKER_ROOM_EVENTS,
  applyOriginTraitToPlayer,
  buildClubTeammates,
  computeInitialSquadRespect,
  createInitialClubStates,
  getEffectiveClubOvr,
  getRespectLoanModifier,
  getSquadRespectTier,
  reactTeammatesToEvent,
  updateClubMoraleAndMomentum,
} from './lockerRoom';
import { getExpandedRollModifiers } from './coreData';
import type { ClubDynamicState, OriginTraitId, StatusId, SundayBackPageData } from './types';
import { applyHeatDelta, getHeatRollModifier, syncCareerTags } from './state/heat';
import { applyFameDelta, auditActiveSponsor } from './state/fame';
import { addMatchTicketStub, clearMatchTicketStubs, getMatchTicketRollBonus } from './state/weekPrep';
import { ensureRunningGrudge, generateSundayBackPage } from './state/storyArcs';

export * from './newsPool';
export * from './systems';
export * from './worldData';
export * from './statuses';
export * from './economy';
export * from './npc';
export * from './postMatch';
export * from './migration';
export * from './lockerRoom';
export * from './displayLabels';
export * from './coreData';
export * from './state/heat';
export * from './state/fame';
export * from './state/weekPrep';
export * from './state/training';
export * from './state/matchResolver';
export * from './state/storyArcs';
export * from './state/compass';
export * from './state/phone';
export * from './state/scrapbook';
export * from './state/cityCulture';

import { generateNoticeboardMission } from './state/compass';
import { createWelcomePagerMessage } from './state/phone';
import { applyPostMatchCultureProgression } from './postMatch';

export const SAVE_STORAGE_KEY = 'project_ballistico_save_v2';
export const OPTIONS_STORAGE_KEY = 'project_ballistico_options_v1';
export const RETIREMENT_AGE = 36;
export const WEEKS_PER_SEASON = 38;

export const ALL_CLUBS: Club[] = clubsJson.clubs as Club[];
export const ALL_EVENTS: GameEvent[] = eventsJson.events as GameEvent[];
export const ALL_ITEMS: ShopItem[] = itemsJson.items as ShopItem[];

export const DEFAULT_OPTIONS: GameOptions = {
  matchSpeed: 2,
  offPitchChancePct: 40,
  showScheduleRules: true,
  sfxEnabled: false,
  crtMode: 'light',
  crtBloom: true,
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
  GK: ['form', 'morale'],
};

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
  if (position === 'GK') {
    return { pace: 48, shooting: 38, passing: 56, stamina: 58, morale: 68, form: 62 };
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
  originTraitId?: OriginTraitId,
): SaveData {
  const cleanName = name.trim() || generateRandomPlayerName(rng);
  const club = getClubById(clubId);
  const euroCompetition = getEuropeanCompetition(club);
  const fixtures = generateSeasonFixtures(club.id, ALL_CLUBS, rng);
  const { buddy, rival } = generateBuddyAndRival(club.id, ALL_CLUBS, rng, cleanName);

  const startingCash = SCHOLAR_BASE_WAGE - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT; // £40 after digs & bus/kit kitty

  const baseSave: SaveData = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    version: 6,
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
      gafferTrust: 48,
      trainStreak: 0,
      moodTags: [],
      activeStatuses: [],
      traits: [],
      yellowCards: 0,
      suspendedMatches: 0,
      injuryDays: 0,
      injured: false,
      injurySeverity: 'NONE',
      playedThroughPain: false,
      buddy,
      rival,
      buddyTrust: buddy.affinityScore ?? 55,
      rivalHeat: 35,
      dressingRoomMood: 'TENSE',
      pressTone: 'HUMILITY',
      matchSharpness: 54,
      recentRatings: [],
      debt: 0,
      loans: [],
      financialDistress: false,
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
      originTraitId,
      squadRespect: computeInitialSquadRespect(18, originTraitId),
      heavyLegsImmuneUsedWeek: 0,
      teammates: buildClubTeammates(buddy.name, 18, originTraitId),
      heat: 0,
      fame: 8,
      careerTags: [],
      weekBeat: 'TRAINING_GROUND',
      matchTicketStubs: [],
      activeSponsor: null,
      activeGrudges: [],
      scandalPending: null,
      casinoTrips: 0,
      sharpSessionsTotal: 0,
      studSetup: 'STANDARD',
      noticeboardMission: null,
      completedMissions: 0,
      careerLadderRung: 1,
      pagerInbox: [],
      scrapbookCuttings: [],
      terraceChant: null,
      activeFines: [],
      cultHeroPoints: 0,
      bestMatchRating: 0,
      derbyWins: 0,
      derbyLosses: 0,
      cursedTrimDays: 0,
    },
    league: createInitialLeague(),
    clubStates: createInitialClubStates(ALL_CLUBS),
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
    eventCooldowns: {},
    newsCooldowns: {},
    followUpQueue: [],
    lastHeadline: undefined,
    pendingTransferOffers: [],
    pendingSeasonSummary: null,
    leagueWire: [
      {
        id: 'wire_init_1',
        dayLabel: formatCalendarDate(0),
        matchweek: 1,
        tag: 'PRESS',
        headline: `Scholar intake opens across 20 EPL clubs. Domestic cups & continental ties frozen for 0.2.1.`,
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
  if (originTraitId) {
    baseSave.player = applyOriginTraitToPlayer(baseSave.player, originTraitId);
  }
  baseSave.player.activeGrudges = ensureRunningGrudge(baseSave.player);
  baseSave.player.noticeboardMission = generateNoticeboardMission(baseSave, ALL_CLUBS, rng);
  baseSave.player.pagerInbox = [createWelcomePagerMessage(baseSave.player, club)];
  return refreshDailyNews(baseSave, rng);
}

export function refreshDailyNews(
  save: SaveData,
  rng: () => number = Math.random,
  excludeIds?: string[],
): SaveData {
  const { entries, recentNews, newsCooldowns } = generateDailyNewsFeed(save, ALL_CLUBS, NEWS_FEED_SIZE, {
    rng,
    excludeIds,
  });
  return {
    ...save,
    dailyNews: entries[0],
    dailyNewsFeed: entries,
    recentNews,
    newsCooldowns,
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

const EVENT_MOOD_RULES: Array<{ ids: string[]; on?: 'fail' | 'success'; tag: MoodTag }> = [
  { ids: ['goofy_underwear_heist'], on: 'fail', tag: { id: 'missing_boxers', label: 'Missing Lucky Boxers', effectText: '-1 Morale', statKey: 'morale', statDelta: -1, daysLeft: 2, matchLine: 'Still wearing borrowed kit-man shorts.' } },
  { ids: ['goofy_underwear_heist'], on: 'success', tag: { id: 'gaffers_fav', label: "Gaffer's Favourite", effectText: '+1 Trust gain', approvalBonus: 1, daysLeft: 3, matchLine: 'The dugout still mentions that sprint split.' } },
  { ids: ['goofy_fusion_physio', 'goofy_casiopea_bus'], tag: { id: 'fusion_groove', label: 'Fusion Groove', effectText: '+1 Passing', statKey: 'passing', statDelta: 1, daysLeft: 2, matchLine: 'Moving to a quiet slap-bass rhythm.' } },
  { ids: ['goofy_metal_warmup'], tag: { id: 'mosh_pit_warmup', label: 'Heavy Warm-Up', effectText: '+1 Stamina', statKey: 'stamina', statDelta: 1, daysLeft: 2, matchLine: 'Sharp tempo into every loose ball.' } },
  { ids: ['off_party_rooftop', 'goofy_strokes_tunnel'], on: 'fail', tag: { id: 'last_nite_hangover', label: 'Late Night Fog', effectText: '-1 Form', statKey: 'form', statDelta: -1, daysLeft: 2, matchLine: 'Daylight sits a little too bright on the touchline.' } },
  { ids: ['goofy_boxy_hatchback'], on: 'success', tag: { id: 'gutter_hook_focus', label: 'Bizarrely Calm', effectText: '+1 Passing', statKey: 'passing', statDelta: 1, daysLeft: 2, matchLine: 'Touch stays flat and level under pressure.' } },
  { ids: ['goofy_laundry_ambush', 'yakuza_laundry_bin_ambush'], on: 'success', tag: { id: 'menacing_aura', label: 'Menacing Aura', effectText: '+1 Form', statKey: 'form', statDelta: 1, daysLeft: 2, matchLine: 'Opposing fullback checks his shoulder twice.' } },
  { ids: ['goofy_locked_carpark'], tag: { id: 'mascot_pact', label: 'Mascot Pact', effectText: '+1 Morale', statKey: 'morale', statDelta: 1, daysLeft: 2, matchLine: 'The lion mascot nods solemnly from the corner flag.' } },
  { ids: ['goofy_indie_boots'], on: 'success', tag: { id: 'leather_boot_cool', label: 'Quiet Cool', effectText: '+1 Passing', statKey: 'passing', statDelta: 1, daysLeft: 2, matchLine: 'Wordless understanding with the winger in leather boots.' } },
];

export function getMoodTagForEvent(event: GameEvent, tier: OutcomeTier): MoodTag | null {
  const isFail = tier === 'fail' || tier === 'critical_fail';
  const hit = EVENT_MOOD_RULES.find((r) => r.ids.includes(event.id) && (!r.on || (r.on === 'fail' ? isFail : !isFail)));
  return hit ? { ...hit.tag } : null;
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
  if (item.id === 'vintage_boots' && (statKey === 'passing' || (ctx?.isTraining && statKey === 'shooting'))) {
    return { bonus: 1, label: 'VINTAGE BOOTS' };
  }
  if (item.id === 'eurobeat_cassette' && statKey === 'pace' && (ctx?.isAway || ctx?.isTraining)) {
    return { bonus: 1, label: 'EUROBEAT TAPE' };
  }
  if (item.id === 'lucky_boxers' && (statKey === 'morale' || (ctx?.isTraining && statKey === 'stamina'))) {
    return { bonus: 1, label: 'LUCKY BOXERS' };
  }
  if (item.statKey && item.statKey === statKey && item.rollBonus && (ctx?.isMatch || ctx?.isTraining)) {
    return { bonus: item.rollBonus, label: item.name.toUpperCase() };
  }
  return { bonus: 0 };
}

export function getEffectiveDC(choice: EventChoice, ctx?: RollContext): number {
  let dc = choice.dc;
  if (ctx?.rivalryTier === 'BITTER') dc += 2;
  else if (ctx?.rivalryTier === 'MODERATE') dc += 1;
  else if (ctx?.isDerby) dc += 1;
  if (ctx?.pressureDCBonus) dc += ctx.pressureDCBonus;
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
  const statusMod = getStatusRollModifier(player, statKey, ctx);
  const v1Mod = getExpandedRollModifiers(player, statKey, ctx);
  const hotStreakBonus = (player.hotStreak ?? 0) >= 2 && (ctx?.isMatch || ctx?.isTraining) ? 1 : 0;
  const activeTraitBonus = getActiveTraitModifier(player, statKey, ctx);
  const rivalBonus = getRivalMatchBonus(player, ctx);
  const itemMod = getItemModifier(player, statKey, ctx);
  const itemBonus = itemMod.bonus;
  const buddyBonus =
    ctx?.isLinkUp && getBuddyAffinityScore(player.buddy) >= 70 ? 1 : 0;
  const painPenalty = ctx?.playingThroughPain ? -2 : 0;
  // v0.2.1 Origin Trait conditional roll perks / trade-offs
  let originBonus = 0;
  let originLabel = 'ORIGIN';
  if (player.originTraitId === 'street_cage_baller') {
    if (ctx?.isChaosEvent || ctx?.isUnderdog) {
      originBonus += 2;
      originLabel = 'CAGE BALLER';
    } else if (ctx?.isAuthorityCheck && statKey === 'morale') {
      originBonus -= 1;
      originLabel = 'CAGE VS AUTH';
    }
  } else if (player.originTraitId === 'old_head' && ctx?.isRallySpeech) {
    originBonus += 2;
    originLabel = 'OLD HEAD';
  } else if (player.originTraitId === 'grafter' && ctx?.isFlairCheck && statKey === 'passing') {
    originBonus -= 1;
    originLabel = 'GRAFTER FLAIR';
  } else if (player.originTraitId === 'silver_tongued_maverick' && (ctx?.isPresser || ctx?.isLoanCheck)) {
    originBonus += 2;
    originLabel = 'SILVER TONGUE';
  }
  const extraBonus = (ctx?.extraBonus ?? 0) + painPenalty + originBonus;

  const bonusLineItems: RollBonusLine[] = [];
  if (traitBonus !== 0) bonusLineItems.push({ label: `${player.position} ROLE`, value: traitBonus });
  if (formBonus !== 0) bonusLineItems.push({ label: 'FORM', value: formBonus });
  if (originBonus !== 0) bonusLineItems.push({ label: originLabel, value: originBonus });

  // Named active mood tags
  for (const tag of player.moodTags ?? []) {
    const val = (tag.rollBonus ?? 0) + (tag.statKey === statKey ? tag.statDelta ?? 0 : 0);
    if (val !== 0) {
      bonusLineItems.push({ label: tag.label.toUpperCase(), value: val });
    }
  }
  // Named active statuses (0.2 buffs/debuffs)
  for (const sItem of statusMod.items) {
    bonusLineItems.push(sItem);
  }
  // Named v1/core modifiers (Midweek Drill Match Tag, biometrics, traits, skills, agent)
  for (const vItem of v1Mod.items) {
    bonusLineItems.push(vItem);
  }
  if (hotStreakBonus !== 0) {
    bonusLineItems.push({ label: 'HOT STREAK', value: hotStreakBonus });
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
  if (painPenalty !== 0) {
    bonusLineItems.push({ label: 'PLAYING HURT', value: painPenalty });
  }
  const heatMod = getHeatRollModifier(player, ctx);
  const ticketMod = getMatchTicketRollBonus(player, statKey, ctx);

  // Kit Man Boot Room stud setup modifiers
  let studBonus = 0;
  if (player.studSetup === 'LONG_STUDS' && statKey === 'passing' && ctx?.weather) {
    const wetPenalty = getWeatherPassingDC(ctx.weather);
    if (wetPenalty > 0) {
      studBonus = wetPenalty;
      bonusLineItems.push({ label: 'KIT MAN: LONG STUDS', value: studBonus });
    }
  } else if (player.studSetup === 'BLADES' && statKey === 'pace' && ctx?.weather === 'DRY' && ctx?.isMatch) {
    studBonus = 1;
    bonusLineItems.push({ label: 'KIT MAN: BLADES', value: 1 });
  }

  for (const hItem of heatMod.items) {
    bonusLineItems.push(hItem);
  }
  for (const tItem of ticketMod.items) {
    bonusLineItems.push(tItem);
  }
  if ((ctx?.extraBonus ?? 0) !== 0) {
    bonusLineItems.push({ label: (ctx?.extraBonusLabel ?? 'GAFFER').toUpperCase(), value: ctx?.extraBonus ?? 0 });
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
    extraBonus: extraBonus + studBonus,
    totalMod:
      attributeMod +
      traitBonus +
      formBonus +
      moodBonus +
      statusMod.bonus +
      v1Mod.bonus +
      hotStreakBonus +
      activeTraitBonus +
      rivalBonus +
      itemBonus +
      buddyBonus +
      heatMod.bonus +
      ticketMod.bonus +
      studBonus +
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
    statusBonus: mod.bonusLineItems
      .filter((l) => !['FORM', 'RIVAL EDGE', 'BUDDY LINK', 'PLAYING HURT', 'GAFFER', 'TRAIT', 'VINTAGE BOOTS', 'EUROBEAT TAPE', 'LUCKY BOXERS'].includes(l.label))
      .reduce((s, l) => s + l.value, 0) - (player.moodTags ?? []).reduce((s, t) => s + (t.rollBonus ?? 0) + (t.statKey === choice.stat ? t.statDelta ?? 0 : 0), 0),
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

/**
 * Picks an Away-Day Hotel Chaos event (fireworks, buffet, bus breakdown, tunnel stare, snoring).
 */
export function pickAwayHotelChaosEvent(
  recentIds: string[],
  rng: () => number = Math.random,
): GameEvent | null {
  const pool = ALL_EVENTS.filter((ev) => ev.awayOnly);
  if (pool.length === 0) return null;
  const fresh = pool.filter((ev) => !recentIds.includes(ev.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  return candidates[Math.floor(rng() * candidates.length) % candidates.length] ?? pool[0];
}

export function pickNextDueFollowUp(save: SaveData): { event: GameEvent; remainingQueue: SaveData['followUpQueue']; reason: string } | null {
  const queue = save.followUpQueue ?? [];
  const idx = queue.findIndex((q) => q.triggerDayIndex <= save.player.dayIndex);
  if (idx < 0) return null;
  const entry = queue[idx];
  const event = ALL_EVENTS.find((e) => e.id === entry.eventId);
  if (!event) {
    return null;
  }
  return {
    event,
    remainingQueue: queue.filter((_, i) => i !== idx),
    reason: entry.reason,
  };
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
  clubStates?: Record<string, ClubDynamicState>,
): LeagueRow[] {
  const next = rows.map((r) => ({ ...r }));

  const applyScore = (h: LeagueRow, a: LeagueRow, hg: number, ag: number) => {
    h.played += 1;
    a.played += 1;
    h.gf += hg;
    h.ga += ag;
    a.gf += ag;
    a.ga += hg;
    const rivalry = getRivalryTier(h.clubId, a.clubId, ALL_CLUBS);
    if (hg > ag) {
      h.won += 1;
      h.points += 3;
      a.lost += 1;
      if (clubStates) {
        clubStates[h.clubId] = updateClubMoraleAndMomentum(
          clubStates[h.clubId] ?? { clubId: h.clubId, morale: 55, momentum: 0 },
          'WIN',
          rivalry,
        );
        clubStates[a.clubId] = updateClubMoraleAndMomentum(
          clubStates[a.clubId] ?? { clubId: a.clubId, morale: 55, momentum: 0 },
          'LOSS',
          rivalry,
        );
      }
    } else if (ag > hg) {
      a.won += 1;
      a.points += 3;
      h.lost += 1;
      if (clubStates) {
        clubStates[a.clubId] = updateClubMoraleAndMomentum(
          clubStates[a.clubId] ?? { clubId: a.clubId, morale: 55, momentum: 0 },
          'WIN',
          rivalry,
        );
        clubStates[h.clubId] = updateClubMoraleAndMomentum(
          clubStates[h.clubId] ?? { clubId: h.clubId, morale: 55, momentum: 0 },
          'LOSS',
          rivalry,
        );
      }
    } else {
      h.drawn += 1;
      a.drawn += 1;
      h.points += 1;
      a.points += 1;
      if (clubStates) {
        clubStates[h.clubId] = updateClubMoraleAndMomentum(
          clubStates[h.clubId] ?? { clubId: h.clubId, morale: 55, momentum: 0 },
          'DRAW',
          rivalry,
        );
        clubStates[a.clubId] = updateClubMoraleAndMomentum(
          clubStates[a.clubId] ?? { clubId: a.clubId, morale: 55, momentum: 0 },
          'DRAW',
          rivalry,
        );
      }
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
    const hEff = getEffectiveClubOvr(hc, clubStates?.[h.clubId]);
    const aEff = getEffectiveClubOvr(ac, clubStates?.[a.clubId]);
    const hp = hEff.effectiveOvr - aEff.effectiveOvr * 0.55 + 3;
    const ap = aEff.effectiveOvr - hEff.effectiveOvr * 0.55;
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

  const nextCash = clamp((player.cash ?? 0) + (deltas.cash ?? 0), UK_U18_EMERGENCY_BUFFER, 99999);
  const nextCohesion = clamp((player.teamCohesion ?? 45) + (deltas.cohesion ?? 0), 0, 100);
  const nextGaffer = clamp((player.approval ?? player.gafferTrust) + (deltas.approval ?? 0), 0, 100);
  const nextBuddyTrust = clamp((player.buddyTrust ?? getBuddyAffinityScore(player.buddy)) + (deltas.buddy ?? 0) * 10, 0, 100);
  const nextRivalHeat = clamp((player.rivalHeat ?? 35) + (deltas.rivalHeat ?? 0) + (deltas.rival ? -deltas.rival * 6 : 0), 0, 100);
  const nextSharpness = clamp((player.matchSharpness ?? 54) + (deltas.sharpness ?? 0), 20, 100);

  const baseUpdated: PlayerState = {
    ...player,
    stats: nextStats,
    approval: nextGaffer,
    gafferTrust: nextGaffer,
    buddyTrust: nextBuddyTrust,
    rivalHeat: nextRivalHeat,
    matchSharpness: nextSharpness,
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

  const injNorm = normalizeInjuryState(baseUpdated, deltas.injuryDays ?? 0).player;
  injNorm.injurySeverity = getInjurySeverity(injNorm.injuryDays);
  injNorm.dressingRoomMood = getDressingRoomMood(injNorm.teamCohesion, injNorm);
  injNorm.debt = syncDebtTotal(injNorm);
  return syncNpcMeters(injNorm);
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
  nextPlayer.injurySeverity = getInjurySeverity(nextPlayer.injuryDays);
  if (injRes.cleared) {
    nextPlayer.playedThroughPain = false;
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

  // Tick 0.2 activeStatuses[] (daily morale/trust ticks & expiry)
  const statusTick = tickActiveStatuses(nextPlayer, 1);
  nextPlayer = statusTick.player;
  if (statusTick.notes.length > 0) note += ` ${statusTick.notes.join(' ')}`;

  // Consume 1 pantry slot each night; if already 0 -> Hungry mood next morning
  if ((nextPlayer.pantry ?? 0) > 0) {
    nextPlayer.pantry = Math.max(0, (nextPlayer.pantry ?? 0) - 1);
  } else {
    nextPlayer = applyDeltasToPlayer(nextPlayer, { stamina: -1, morale: -1 });
    nextPlayer.moodTags = upsertMoodTag(nextPlayer.moodTags, { ...HUNGRY_TAG });
    note += ' Empty pantry: Hungry mood (-1 Stamina, -1 Morale).';
  }

  // Weekly scholar payslip & compounding loan interest when rolling into a new week
  if (nextWeek > (nextPlayer.lastPayslipWeek ?? 1)) {
    const loanTick = compoundWeeklyLoans(nextPlayer, nextDay);
    nextPlayer = loanTick.player;
    for (const ln of loanTick.notes) {
      logs.push({
        season: nextPlayer.season,
        week: nextWeek,
        dayLabel: formatCalendarDate(nextDay),
        age: nextPlayer.age,
        kind: 'system',
        summary: ln,
      });
    }
    const payslip = buildScholarPayslip(
      nextPlayer,
      nextPlayer.pendingGoalBonus ?? 0,
      nextPlayer.pendingFines ?? 0,
      loanTick.interestCharged,
    );
    const netDelta = payslip.net;
    if (netDelta < 0) {
      const charged = applyMandatoryCharge(nextPlayer, Math.abs(netDelta));
      nextPlayer = charged.player;
      if (charged.note) note += ` ${charged.note}`;
    } else {
      nextPlayer.cash = Math.min(99999, nextPlayer.cash + netDelta);
    }
    nextPlayer.lastPayslip = { ...payslip, balanceAfter: nextPlayer.cash };
    nextPlayer.lastPayslipWeek = nextWeek;
    nextPlayer.pendingGoalBonus = 0;
    nextPlayer.pendingFines = 0;
    nextPlayer.debt = syncDebtTotal(nextPlayer);
    const msg = `W${nextWeek} Payslip: +£${payslip.gross} wage, -£${payslip.digs} digs, -£${payslip.busKit} bus/kit${
      payslip.goalBonus > 0 ? `, +£${payslip.goalBonus} goals` : ''
    }${payslip.fines > 0 ? `, -£${payslip.fines} fines` : ''}${
      loanTick.interestCharged > 0 ? `, -£${loanTick.interestCharged} loan int.` : ''
    } => ${payslip.net >= 0 ? `+£${payslip.net}` : `-£${Math.abs(payslip.net)}`} (Bal £${nextPlayer.cash}).`;
    logs.push({
      season: nextPlayer.season,
      week: nextWeek,
      dayLabel: formatCalendarDate(nextDay),
      age: nextPlayer.age,
      kind: 'system',
      summary: msg,
    });
    // Active dirty/commercial sponsor weekly payout + scandal breach audit
    if (nextPlayer.activeSponsor) {
      const sponsorAudit = auditActiveSponsor(nextPlayer);
      nextPlayer = sponsorAudit.player;
      if (sponsorAudit.breached && sponsorAudit.note) {
        logs.push({
          season: nextPlayer.season,
          week: nextWeek,
          dayLabel: formatCalendarDate(nextDay),
          age: nextPlayer.age,
          kind: 'headline',
          summary: sponsorAudit.note,
        });
        note += ` ${sponsorAudit.note}`;
      } else if (nextPlayer.activeSponsor) {
        const fee = nextPlayer.activeSponsor.weeklyCash;
        nextPlayer.cash = Math.min(99999, nextPlayer.cash + fee);
        logs.push({
          season: nextPlayer.season,
          week: nextWeek,
          dayLabel: formatCalendarDate(nextDay),
          age: nextPlayer.age,
          kind: 'system',
          summary: `Sponsor payout (${nextPlayer.activeSponsor.name}): +£${fee}.`,
        });
        note += ` Sponsor +£${fee}.`;
      }
    }

    note += ` Payslip posted (${payslip.net >= 0 ? `+£${payslip.net}` : `-£${Math.abs(payslip.net)}`}).`;
  }

  return { player: syncNpcMeters(nextPlayer), logs, note };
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
  const overtraining = streak >= 3;
  const stamCost = -Math.min(3, 1 + Math.floor(streak / 2)) - (overtraining ? 1 : 0);
  const formGain = (rng() >= 0.45 ? 2 : 1) + (overtraining ? 1 : 0);
  const cohesionGain = rng() >= 0.5 ? 4 : 3;
  const trustGain = rng() >= 0.5 ? 3 : 2;
  const hasShinPads = data.player.equippedItemId === 'carbon_shinpads';

  let injuredDays = 0;
  const streakInjRisk = overtraining ? 0.08 : 0;
  const baseInjChance = alreadyFatigued
    ? 0.35 + streakInjRisk + (hasTrait(data.player, 'glass_hamstring') ? 0.2 : 0)
    : streakInjRisk + (overtraining && hasTrait(data.player, 'glass_hamstring') ? 0.1 : 0);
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
    squadRespect: clamp((updated.squadRespect ?? 42) + 2, 0, 100),
    teammates: reactTeammatesToEvent(updated.teammates ?? [], 'TRAINING_GRIND'),
  };

  // Grafter perk: immune to the first Heavy Legs debuff each week
  if (fatigued) {
    const isGrafterImmune =
      updated.originTraitId === 'grafter' && updated.heavyLegsImmuneUsedWeek !== data.player.week;
    if (isGrafterImmune) {
      updated.heavyLegsImmuneUsedWeek = data.player.week;
    } else {
      updated = grantStatus(updated, 'heavy_legs', 2);
    }
  }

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
  const trainingPool = [
    ...ALL_EVENTS.filter((e) => trainingIds.includes(e.id)),
    ...LOCKER_ROOM_EVENTS.filter((e) => e.id === 'lr_hard_leader_bollocking' || e.id === 'lr_grinder_respect' || e.id === 'lr_u19_vet_prank'),
  ];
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
        squadRespect: clamp((updated.squadRespect ?? 42) - (canCoverUp ? 2 : 5), 0, 100),
        teammates: reactTeammatesToEvent(updated.teammates ?? [], 'SKIP_TRAINING'),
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
    activeStatuses: (updated.activeStatuses ?? []).filter((s) => s.id !== 'sleep_deprived'),
    matchSharpness: coolMatchSharpness(updated.matchSharpness ?? 54, 2),
  };
  if (wasFatigued || (data.player.activeStatuses ?? []).some((s) => s.id === 'sleep_deprived')) {
    updated = grantStatus(updated, 'well_rested', 1);
  }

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
      activeStatuses: (basePlayer.activeStatuses ?? []).filter((s) => s.id !== 'sleep_deprived'),
      matchSharpness: coolMatchSharpness(basePlayer.matchSharpness ?? 54, 3),
      morningDone: false,
    },
    -1,
  );
  injRes.player.injurySeverity = getInjurySeverity(injRes.player.injuryDays);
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

  const affordCheck = canAffordCardPurchase(data.player, item.price);
  if (!affordCheck.ok) {
    return {
      save: data,
      ok: false,
      message: affordCheck.reason ?? 'Card declined (UK U18 £0 floor).',
    };
  }

  let updated = applyDeltasToPlayer(data.player, { cash: -item.price });
  let msg = '';

  if (item.kind === 'gear') {
    const isPassiveCover = item.id === 'stealth_hoodie' || item.id === 'vip_backroom_pass';
    updated = {
      ...updated,
      inventory: [...(updated.inventory ?? []), item.id],
      equippedItemId: isPassiveCover ? updated.equippedItemId : item.id,
    };
    if (item.statusGrant) {
      updated = grantStatus(updated, item.statusGrant, item.statusDuration ?? 2);
    }
    msg = isPassiveCover
      ? `Purchased ${item.name} (-£${item.price}). Active passively in City & Casino.`
      : `Bought & equipped ${item.name} (-£${item.price}).`;
  } else if (item.id === 'alley_energy_drink') {
    updated = applyDeltasToPlayer(updated, { stamina: 3 });
    updated.moodTags = (updated.moodTags ?? []).filter((t) => t.id !== 'fatigued');
    updated = grantStatus(updated, 'fired_up', 1);
    updated = grantStatus(updated, 'sugar_crash', 1);
    msg = `Drank ${item.name} (-£${item.price}): cleared Fatigued, +3 Fitness, Fired Up (Sugar Crash echoes).`;
  } else if (item.id === 'fusion_guitar_lp') {
    updated = applyDeltasToPlayer(updated, { form: 2, morale: 2 });
    updated = grantStatus(updated, 'in_the_zone', 2);
    updated = applyHeatDelta(updated, 8).player;
    msg = `Spun ${item.name} (-£${item.price}): +2 Form, +2 Composure, +8 Heat, In the Zone (2d).`;
  } else if (item.id === 'suspicious_physio_tape') {
    const injRes = normalizeInjuryState(updated, -2);
    updated = injRes.player;
    updated.injurySeverity = getInjurySeverity(updated.injuryDays);
    updated = grantStatus(updated, 'heavy_legs', 1);
    msg = injRes.cleared
      ? `Applied ${item.name} (-£${item.price}): ${RECOVERY_LOG_LINE} (Heavy Legs 1d)`
      : `Applied ${item.name} (-£${item.price}): -2 Injury days (${updated.injuryDays}d left, Heavy Legs 1d).`;
  } else if (item.id === 'cryo_session') {
    const injRes = normalizeInjuryState(updated, -1);
    updated = injRes.player;
    updated.injurySeverity = getInjurySeverity(updated.injuryDays);
    updated = applyDeltasToPlayer(updated, { stamina: 6 });
    updated.moodTags = (updated.moodTags ?? []).filter((t) => t.id !== 'fatigued');
    updated.activeStatuses = (updated.activeStatuses ?? []).filter(
      (s) => s.id !== 'heavy_legs' && s.id !== 'sleep_deprived',
    );
    updated.matchTicketStubs = (updated.matchTicketStubs ?? []).filter(
      (st) => !st.label.includes('HEAVY LEGS'),
    );
    updated = addMatchTicketStub(updated, {
      id: `stub_cryo_${updated.dayIndex}`,
      label: 'CRYO FRESH',
      stat: 'stamina',
      bonus: 1,
      source: 'Cryo Pod Session',
      tone: 'gold',
      detail: '+1 Stamina on Saturday (cleared Heavy Legs)',
    });
    msg = `Completed ${item.name} (-£${item.price}): +6 Stamina, Heavy Legs flushed, [+1 CRYO FRESH] snapped onto Saturday!`;
  } else if (item.id === 'shady_match_tonic') {
    updated = applyHeatDelta(updated, 15).player;
    updated = addMatchTicketStub(updated, {
      id: `stub_tonic_${updated.dayIndex}`,
      label: 'SHADY TONIC',
      stat: 'all',
      bonus: 2,
      source: 'Back-Alley Match Tonic',
      tone: 'gold',
      detail: '+2 all Saturday checks (high scandal risk if exposed)',
    });
    updated = {
      ...updated,
      scandalPending: {
        headline: 'TABLOID WATCH: Unlabelled match tonic spotted in player kit bag.',
        dayIndex: updated.dayIndex,
        fineRisk: 80,
      },
    };
    msg = `Downed ${item.name} (-£${item.price}): [+2 SHADY TONIC] snapped onto Saturday! Press rumours swirling.`;
  } else if (item.id === 'squad_night_out') {
    updated = applyDeltasToPlayer(updated, { cohesion: 8, morale: 4, buddy: 1 });
    updated = applyHeatDelta(updated, 10).player;
    updated = applyFameDelta(updated, 4);
    updated = addMatchTicketStub(updated, {
      id: `stub_squad_bond_${updated.dayIndex}`,
      label: 'SQUAD CHEMISTRY',
      stat: 'passing',
      bonus: 1,
      source: 'Squad Night Out Tab',
      tone: 'gold',
      detail: '+1 Passing link-up on Saturday',
    });
    msg = `Picked up the ${item.name} (-£${item.price}): +8 Cohesion, +4 Composure, [+1 SQUAD CHEMISTRY] snapped onto Saturday!`;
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
  choiceMeta?: EventChoice,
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

  // Apply 0.2 status echoes from choice metadata
  const isSuccess = tier === 'success' || tier === 'critical_success';
  const statusEcho = isSuccess ? choiceMeta?.statusOnSuccess : choiceMeta?.statusOnFail;
  const statusEchoId = statusEcho ? (typeof statusEcho === 'string' ? statusEcho : statusEcho.id) : null;
  const statusEchoDays = statusEcho && typeof statusEcho !== 'string' ? statusEcho.days : undefined;
  if (statusEchoId) {
    updatedPlayer = grantStatus(updatedPlayer, statusEchoId as StatusId, statusEchoDays);
  }

  // Apply 0.2 press tone shift & quoted wire headline
  let nextLastNewsQuote = data.lastNewsQuote;
  if (choiceMeta?.pressToneShift) {
    updatedPlayer.pressTone = choiceMeta.pressToneShift;
  }
  if (choiceMeta?.quoteTemplate) {
    const tone = updatedPlayer.pressTone ?? 'HUMILITY';
    updatedPlayer.lastQuote = choiceMeta.quoteTemplate;
    nextLastNewsQuote = {
      id: `quote_${data.player.dayIndex}_${event.id}`,
      dayIndex: data.player.dayIndex,
      category: 'QUOTE',
      text: formatPressQuoteHeadline(choiceMeta.quoteTemplate, updatedPlayer.name, tone),
    };
  }

  // Queue multi-stage follow-up consequence chain if configured
  const nextFollowUps = [...(data.followUpQueue ?? [])];
  if (choiceMeta?.followUpEventId) {
    const dueDay = data.player.dayIndex + (choiceMeta.followUpDelayDays ?? 2);
    if (!nextFollowUps.some((f) => f.eventId === choiceMeta.followUpEventId)) {
      nextFollowUps.push({
        eventId: choiceMeta.followUpEventId,
        triggerDayIndex: dueDay,
        sourceEventId: event.id,
        reason: choiceMeta.followUpReason ?? 'Previous decision echoed back.',
      });
    }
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
    player: syncNpcMeters(updatedPlayer),
    lastEventIds: recentIds,
    eventCooldowns: {
      ...(data.eventCooldowns ?? {}),
      [event.id]: data.player.dayIndex + 4,
    },
    followUpQueue: nextFollowUps,
    lastNewsQuote: nextLastNewsQuote,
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
            }${statusEchoId ? ` [Status: ${statusEchoId}]` : ''}${traitLog}`,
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
    preMatchStatuses?: StatusId[];
    teamMoraleDelta?: number;
    heatDelta?: number;
    fameDelta?: number;
    sundayBackPage?: SundayBackPageData;
    tunnelMicResult?: import('./types').TunnelMicResult | null;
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
  const nextClubStates: Record<string, ClubDynamicState> = {
    ...(data.clubStates ?? createInitialClubStates(ALL_CLUBS)),
  };
  if (fixture.competition === 'EPL') {
    updatedLeague = simulateOtherLeagueFixtures(
      data.league,
      fixture.homeClubId,
      fixture.awayClubId,
      homeGoals,
      awayGoals,
      rng,
      nextClubStates,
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
    const sharp = applySharpnessFromRatings(updatedPlayer.recentRatings ?? [], playerRating);
    updatedPlayer.recentRatings = sharp.recentRatings;
    updatedPlayer.matchSharpness = sharp.sharpness;
  }

  // Handle "Play Through the Pain" match gamble
  if (data.player.playedThroughPain && playerPlayed) {
    if (playerGoals > 0) {
      updatedPlayer = grantStatus(updatedPlayer, 'fired_up', 2);
      updatedPlayer.approval = clamp(updatedPlayer.approval + 6, 0, 100);
      updatedPlayer.gafferTrust = updatedPlayer.approval;
    } else if (rng() < 0.45) {
      const aggravated = normalizeInjuryState(updatedPlayer, Math.max(2, updatedPlayer.injuryDays));
      updatedPlayer = aggravated.player;
      updatedPlayer.injurySeverity = getInjurySeverity(updatedPlayer.injuryDays);
    }
    updatedPlayer.playedThroughPain = false;
  }

  // Apply post-match destination status echo & press quote
  let nextLastNewsQuote = data.lastNewsQuote;
  if (postMatchDest?.statusGrant) {
    updatedPlayer = grantStatus(updatedPlayer, postMatchDest.statusGrant, 2);
  }
  if (postMatchDest?.pressToneShift) {
    updatedPlayer.pressTone = postMatchDest.pressToneShift;
  }
  if (postMatchDest?.quoteTemplate) {
    updatedPlayer.lastQuote = postMatchDest.quoteTemplate;
    nextLastNewsQuote = {
      id: `quote_${data.player.dayIndex}_${fixture.id}`,
      dayIndex: data.player.dayIndex,
      category: 'QUOTE',
      text: formatPressQuoteHeadline(
        postMatchDest.quoteTemplate,
        updatedPlayer.name,
        updatedPlayer.pressTone ?? 'HUMILITY',
      ),
    };
  }

  // Apply v0.2.1 pre-match statuses (Step Up speech / Bitter rivalry chaos)
  if (options?.preMatchStatuses?.length) {
    for (const sid of options.preMatchStatuses) {
      updatedPlayer = grantStatus(updatedPlayer, sid, sid === 'fired_up' ? 2 : 1);
    }
  }
  if (options?.teamMoraleDelta) {
    const pState = nextClubStates[data.player.clubId] ?? {
      clubId: data.player.clubId,
      morale: 55,
      momentum: 0,
    };
    nextClubStates[data.player.clubId] = {
      ...pState,
      morale: clamp(pState.morale + options.teamMoraleDelta, 0, 100),
    };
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
    // Straight red card does NOT erase unrelated accumulated yellow cards.
    // Two-yellow resets are already handled inside applyDeltasToPlayer() when yellows >= 2.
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

  // Apply Heat/Tilt & Fame/Spotlight match shifts before clearing consumed weekday Match Ticket stubs
  const consumedStubs = [...(data.player.matchTicketStubs ?? [])];
  const baseHeatShift =
    options?.heatDelta !== undefined
      ? options.heatDelta
      : options?.gotRed
        ? -25
        : playerPlayed
          ? playerGoals > 0
            ? 14 + playerGoals * 6
            : playerRating >= 7.4
              ? 12
              : playerRating <= 5.6
                ? -14
                : 3
          : -4;
  const baseFameShift =
    options?.fameDelta !== undefined
      ? options.fameDelta
      : (playerGoals * 5) + (playerAssists * 2) + (fixture.isDerby && won ? 6 : 0) + (options?.gotRed ? 4 : 0) + (playerRating >= 8.0 ? 5 : 0);

  updatedPlayer = applyHeatDelta(updatedPlayer, baseHeatShift).player;
  updatedPlayer = applyFameDelta(updatedPlayer, baseFameShift);
  updatedPlayer = syncCareerTags(updatedPlayer);
  updatedPlayer = clearMatchTicketStubs(updatedPlayer);
  updatedPlayer.weekBeat = 'TRAINING_GROUND';
  updatedPlayer.activeGrudges = ensureRunningGrudge(updatedPlayer);

  const sundayBackPageRaw: SundayBackPageData =
    options?.sundayBackPage ??
    generateSundayBackPage({
      player: updatedPlayer,
      homeCode: homeClub.code,
      awayCode: awayClub.code,
      homeGoals,
      awayGoals,
      won,
      drew: drawn,
      isDerby: Boolean(fixture.isDerby),
      playerGoals,
      playerAssists,
      playerRating,
      playerPlayed,
      gotRed: Boolean(options?.gotRed),
      ballisticoCallsLanded: 0,
      ballisticoCallsBottled: 0,
      stubsUsed: consumedStubs,
      fameDelta: baseFameShift,
      heatDelta: baseHeatShift,
      opponentName: oppClub.name,
    });

  const sortedBefore = sortLeagueTable(data.league);
  const sortedAfter = sortLeagueTable(updatedLeague);
  const leaguePosBefore = Math.max(1, sortedBefore.findIndex((r) => r.clubId === updatedPlayer.clubId) + 1);
  const leaguePosAfter = Math.max(1, sortedAfter.findIndex((r) => r.clubId === updatedPlayer.clubId) + 1);

  const culturePost = applyPostMatchCultureProgression({
    save: { ...data, league: updatedLeague, fixtures: updatedFixtures },
    player: updatedPlayer,
    clubs: ALL_CLUBS,
    fixture,
    backPage: sundayBackPageRaw,
    won,
    drew: drawn,
    playerPlayed,
    playerGoals,
    playerAssists,
    playerRating,
    gotRed: Boolean(options?.gotRed),
    gotYellow: (eventStatDeltas.yellowCards ?? 0) > 0,
    leaguePosBefore,
    leaguePosAfter,
    tunnelMic: options?.tunnelMicResult ?? null,
    rng,
  });
  updatedPlayer = culturePost.player;
  const sundayBackPage = culturePost.backPage;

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
      pendingTransferOffers = evaluateTransferInterest(updatedPlayer, ALL_CLUBS);
      pendingSeasonSummary = summaryObj;
    }
  }

  return {
    save: refreshDailyNews(
      {
        ...data,
        player: syncNpcMeters({
          ...updatedPlayer,
          squadRespect: clamp(
            (updatedPlayer.squadRespect ?? 42) +
              (playerPlayed ? (playerRating >= 7.5 ? 5 : playerRating >= 6.5 ? 2 : playerRating <= 5.5 ? -4 : 0) : 0),
            0,
            100,
          ),
          stats: {
            ...updatedPlayer.stats,
            morale: clamp(
              updatedPlayer.stats.morale +
                (won && getSquadRespectTier(updatedPlayer.squadRespect ?? 42) === 'TALISMAN' ? 2 : 0),
              1,
              99,
            ),
          },
          teammates: reactTeammatesToEvent(
            updatedPlayer.teammates ?? [],
            playerRating >= 7.0 ? 'GOOD_MATCH' : playerRating <= 5.5 ? 'POOR_MATCH' : 'GOOD_MATCH',
          ),
        }),
        league: nextLeague,
        clubStates: nextClubStates,
        fixtures: nextFixtures,
        log: mergedLogs,
        seasonHistory: nextHistory,
        lastHeadline: headline,
        lastSundayBackPage: sundayBackPage,
        lastNewsQuote: nextLastNewsQuote,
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

const DELTA_LABELS: Array<[keyof StatDeltas, string]> = [
  ['pace', 'Pace'], ['shooting', 'Shooting'], ['passing', 'Passing'], ['stamina', 'Stamina'],
  ['morale', 'Morale'], ['form', 'Form'], ['approval', 'Trust'], ['cohesion', 'Cohesion'],
  ['cash', 'Cash'], ['goals', 'Goals'], ['assists', 'Assists'], ['appearances', 'Apps'],
  ['yellowCards', 'Yellow Card'], ['injuryDays', 'Injury Days'], ['buddy', 'Buddy'], ['rival', 'Rival'],
];

export function formatDeltasList(deltas: StatDeltas): Array<{ label: string; value: string; positive: boolean }> {
  return DELTA_LABELS
    .filter(([k]) => (deltas[k] ?? 0) !== 0)
    .map(([k, label]) => {
      const val = deltas[k] ?? 0;
      const positive = k === 'yellowCards' || k === 'injuryDays' ? val < 0 : val > 0;
      const value = k === 'cash' ? (val > 0 ? `+£${val}` : `-£${Math.abs(val)}`) : val > 0 ? `+${val}` : `${val}`;
      return { label, value, positive };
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
    return migrateSave(parsed, ALL_CLUBS, createInitialLeague());
  } catch {
    return null;
  }
}

export function askBuddyForLoan(
  data: SaveData,
  amount: number,
  forcedRoll?: number,
  rng: () => number = Math.random,
): { save: SaveData; ok: boolean; roll: number; total: number; dc: number; message: string } {
  const respectMod = getRespectLoanModifier(data.player.squadRespect ?? 42);
  const originMod = data.player.originTraitId === 'silver_tongued_maverick' ? 2 : 0;
  const res = requestBuddyLoan(
    {
      ...data.player,
      buddyTrust: clamp((data.player.buddyTrust ?? 55) + (respectMod + originMod) * 10, 0, 100),
    },
    amount,
    forcedRoll,
    rng,
  );
  // Restore real buddyTrust delta cleanly without keeping temporary modifier inflation
  const realTrustDelta = res.ok ? 0 : -5;
  res.player.buddyTrust = clamp((data.player.buddyTrust ?? 55) + realTrustDelta, 0, 100);
  const nextSave: SaveData = {
    ...data,
    player: syncNpcMeters(res.player),
    log: [
      {
        season: data.player.season,
        week: data.player.week,
        dayLabel: formatCalendarDate(data.player.dayIndex),
        age: data.player.age,
        kind: 'system',
        summary: res.message,
      },
      ...data.log,
    ],
  };
  return { save: nextSave, ok: res.ok, roll: res.roll, total: res.total, dc: res.dc, message: res.message };
}

export function takeLenderAdvance(
  data: SaveData,
  amount: number,
  interestPct = 0.2,
): { save: SaveData; ok: boolean; message: string } {
  const res = requestLenderAdvance(data.player, amount, interestPct);
  if (!res.ok) return { save: data, ok: false, message: res.message };
  const nextSave: SaveData = {
    ...data,
    player: syncNpcMeters(res.player),
    log: [
      {
        season: data.player.season,
        week: data.player.week,
        dayLabel: formatCalendarDate(data.player.dayIndex),
        age: data.player.age,
        kind: 'system',
        summary: res.message,
      },
      ...data.log,
    ],
  };
  return { save: nextSave, ok: true, message: res.message };
}

export function repayPlayerLoan(
  data: SaveData,
  loanId: string,
  paymentAmount?: number,
): { save: SaveData; ok: boolean; message: string } {
  const res = repayLoan(data.player, loanId, paymentAmount);
  if (!res.ok) return { save: data, ok: false, message: res.message };
  return {
    save: {
      ...data,
      player: syncNpcMeters(res.player),
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'system',
          summary: res.message,
        },
        ...data.log,
      ],
    },
    ok: true,
    message: res.message,
  };
}

export function pawnPlayerItem(
  data: SaveData,
  itemId: string,
): { save: SaveData; ok: boolean; message: string } {
  const item = getItemById(itemId);
  if (!item) return { save: data, ok: false, message: 'Item not found.' };
  const res = pawnOrSellGear(data.player, item);
  if (!res.ok) return { save: data, ok: false, message: res.message };
  return {
    save: {
      ...data,
      player: syncNpcMeters(res.player),
      log: [
        {
          season: data.player.season,
          week: data.player.week,
          dayLabel: formatCalendarDate(data.player.dayIndex),
          age: data.player.age,
          kind: 'system',
          summary: res.message,
        },
        ...data.log,
      ],
    },
    ok: true,
    message: res.message,
  };
}

export function leakPressQuote(
  data: SaveData,
  tone: 'HUMILITY' | 'MAVERICK' | 'VILLAIN',
): { save: SaveData; headline: string } {
  const quote = generateLeakQuote(data.player, tone);
  const headline = formatPressQuoteHeadline(quote, data.player.name, tone);
  let updated: PlayerState = {
    ...data.player,
    pressTone: tone,
    lastQuote: quote,
  };
  if (tone === 'VILLAIN') {
    updated.rivalHeat = clamp((updated.rivalHeat ?? 35) + 12, 0, 100);
    updated = grantStatus(updated, 'tabloid_heat', 2);
  } else if (tone === 'MAVERICK') {
    updated.rivalHeat = clamp((updated.rivalHeat ?? 35) + 6, 0, 100);
    updated = grantStatus(updated, 'media_darling', 2);
  } else {
    updated.approval = clamp(updated.approval + 3, 0, 100);
    updated.gafferTrust = updated.approval;
  }
  const quoteEntry = {
    id: `quote_${data.player.dayIndex}_${Date.now()}`,
    dayIndex: data.player.dayIndex,
    category: 'QUOTE' as const,
    text: headline,
  };
  const nextSave = refreshDailyNews({
    ...data,
    player: syncNpcMeters(updated),
    lastNewsQuote: quoteEntry,
    log: [
      {
        season: data.player.season,
        week: data.player.week,
        dayLabel: formatCalendarDate(data.player.dayIndex),
        age: data.player.age,
        kind: 'headline',
        summary: `LEAKED TO WIRE: ${headline}`,
      },
      ...data.log,
    ],
  });
  return { save: nextSave, headline };
}

export function setPlayThroughPain(data: SaveData, enabled: boolean): SaveData {
  return {
    ...data,
    player: {
      ...data.player,
      playedThroughPain: enabled,
    },
  };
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
      crtMode:
        parsed.crtMode === 'off' || parsed.crtMode === 'light' || parsed.crtMode === 'late-night'
          ? parsed.crtMode
          : 'light',
      crtBloom: typeof parsed.crtBloom === 'boolean' ? parsed.crtBloom : true,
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
