import type { Club, SaveData } from './types';
import { affinityToScore, generateBuddyAndRival, normalizeInjuryState } from './systems';
import { getDressingRoomMood, getInjurySeverity } from './statuses';
import { syncDebtTotal } from './economy';
import { generateDailyNewsFeed, NEWS_FEED_SIZE } from './newsPool';
import {
  buildClubTeammates,
  computeInitialSquadRespect,
  createInitialClubStates,
} from './lockerRoom';

export const SAVE_SCHEMA_VERSION = 2;

/**
 * Picks an item using a day-based cooldown bag to stop repetitive event/news rolls.
 */
export function pickFromCooldownBag<T extends { id: string }>(
  pool: T[],
  cooldowns: Record<string, number>,
  currentDay: number,
  cooldownDays: number,
  rng: () => number = Math.random,
): { item: T; nextCooldowns: Record<string, number> } {
  const safePool = pool;
  if (safePool.length === 0) {
    throw new Error('Cannot pick from empty cooldown bag pool');
  }
  const fresh = safePool.filter((entry) => {
    const expiry = cooldowns[entry.id];
    return expiry === undefined || currentDay >= expiry;
  });
  const candidates = fresh.length > 0 ? fresh : safePool;
  const picked = candidates[Math.floor(rng() * candidates.length) % candidates.length] ?? safePool[0];
  const nextCooldowns = {
    ...cooldowns,
    [picked.id]: currentDay + cooldownDays,
  };
  return { item: picked, nextCooldowns };
}

/**
 * Strict legacy save migration (0.1.x schemaVersion 1 -> 0.2 schemaVersion 2).
 * Safely backfills debt, loans, activeStatuses, buddyTrust, rivalHeat, gafferTrust, pressTone, followUpQueue, and cooldowns.
 */
export function migrateSave(
  raw: Partial<SaveData>,
  clubs: Club[],
  fallbackLeague: SaveData['league'],
): SaveData {
  const rawPlayer = raw.player!;
  const { buddy, rival } =
    rawPlayer.buddy && rawPlayer.rival
      ? {
          buddy: {
            ...rawPlayer.buddy,
            affinityScore:
              rawPlayer.buddy.affinityScore ?? affinityToScore(rawPlayer.buddy.affinity),
            squadStatus: rawPlayer.buddy.squadStatus ?? 'BENCH',
            form: rawPlayer.buddy.form ?? 55,
          },
          rival: {
            ...rawPlayer.rival,
            goals: rawPlayer.rival.goals ?? 1,
            assists: rawPlayer.rival.assists ?? 0,
            appearances: rawPlayer.rival.appearances ?? 1,
            ratingSum: rawPlayer.rival.ratingSum ?? 7.0,
          },
        }
      : generateBuddyAndRival(rawPlayer.clubId, clubs, Math.random, rawPlayer.name);

  const normalizedInjury = normalizeInjuryState({
    ...rawPlayer,
    injuryDays: rawPlayer.injuryDays ?? 0,
    injured: rawPlayer.injured,
    moodTags: Array.isArray(rawPlayer.moodTags) ? rawPlayer.moodTags : [],
  }).player;

  const gafferTrust =
    typeof rawPlayer.gafferTrust === 'number'
      ? Math.max(0, Math.min(100, rawPlayer.gafferTrust))
      : Math.max(0, Math.min(100, rawPlayer.approval ?? 48));
  const buddyTrust =
    typeof rawPlayer.buddyTrust === 'number'
      ? Math.max(0, Math.min(100, rawPlayer.buddyTrust))
      : buddy.affinityScore ?? 55;
  const rivalHeat =
    typeof rawPlayer.rivalHeat === 'number'
      ? Math.max(0, Math.min(100, rawPlayer.rivalHeat))
      : 35;

  const loans = Array.isArray(rawPlayer.loans) ? rawPlayer.loans : [];
  const activeStatuses = Array.isArray(rawPlayer.activeStatuses) ? rawPlayer.activeStatuses : [];
  const teamCohesion = rawPlayer.teamCohesion ?? 46;
  const cash = typeof rawPlayer.cash === 'number' && Number.isFinite(rawPlayer.cash) ? rawPlayer.cash : 40;
  const recentRatings = Array.isArray(rawPlayer.recentRatings) ? rawPlayer.recentRatings.slice(0, 3) : [];
  const matchSharpness =
    typeof rawPlayer.matchSharpness === 'number'
      ? Math.max(20, Math.min(100, rawPlayer.matchSharpness))
      : Math.max(30, Math.min(90, rawPlayer.stats?.form ?? 52));

  const player: SaveData['player'] = {
    ...normalizedInjury,
    approval: gafferTrust,
    gafferTrust,
    trainStreak: rawPlayer.trainStreak ?? 0,
    activeStatuses,
    traits: Array.isArray(rawPlayer.traits) ? rawPlayer.traits : [],
    yellowCards: rawPlayer.yellowCards ?? 0,
    suspendedMatches: rawPlayer.suspendedMatches ?? 0,
    injurySeverity: getInjurySeverity(normalizedInjury.injuryDays),
    playedThroughPain: Boolean(rawPlayer.playedThroughPain),
    buddy,
    rival,
    buddyTrust,
    rivalHeat,
    dressingRoomMood: rawPlayer.dressingRoomMood ?? getDressingRoomMood(teamCohesion, { activeStatuses }),
    pressTone: rawPlayer.pressTone ?? 'HUMILITY',
    lastQuote: rawPlayer.lastQuote,
    trophies: Array.isArray(rawPlayer.trophies) ? rawPlayer.trophies : [],
    seasonGoals: rawPlayer.seasonGoals ?? rawPlayer.goals ?? 0,
    seasonAssists: rawPlayer.seasonAssists ?? rawPlayer.assists ?? 0,
    matchSharpness,
    recentRatings,
    cash,
    loans,
    debt: 0,
    financialDistress: Boolean(rawPlayer.financialDistress) || cash <= -25,
    inventory: Array.isArray(rawPlayer.inventory) ? rawPlayer.inventory : [],
    equippedItemId: rawPlayer.equippedItemId ?? null,
    teamCohesion,
    pantry: rawPlayer.pantry ?? 2,
    bootCondition: rawPlayer.bootCondition ?? 'CLEAN',
    morningDone: rawPlayer.morningDone ?? false,
    morningSkippedCount: rawPlayer.morningSkippedCount ?? 0,
    buddyCoverUpUsed: rawPlayer.buddyCoverUpUsed ?? false,
    coldOpenCompleted: rawPlayer.coldOpenCompleted ?? true,
    lastPayslipWeek: rawPlayer.lastPayslipWeek ?? rawPlayer.week ?? 1,
    lastPayslip: rawPlayer.lastPayslip ?? null,
    pendingGoalBonus: rawPlayer.pendingGoalBonus ?? 0,
    pendingFines: rawPlayer.pendingFines ?? 0,
    derbyPoints: rawPlayer.derbyPoints ?? 0,
    ratingSum: rawPlayer.ratingSum ?? 0,
    ratedApps: rawPlayer.ratedApps ?? 0,
    originTraitId: rawPlayer.originTraitId,
    squadRespect:
      typeof rawPlayer.squadRespect === 'number'
        ? Math.max(0, Math.min(100, rawPlayer.squadRespect))
        : computeInitialSquadRespect(rawPlayer.age ?? 18, rawPlayer.originTraitId),
    heavyLegsImmuneUsedWeek: rawPlayer.heavyLegsImmuneUsedWeek ?? 0,
    teammates:
      Array.isArray(rawPlayer.teammates) && rawPlayer.teammates.length > 0
        ? rawPlayer.teammates
        : buildClubTeammates(buddy.name, rawPlayer.age ?? 18, rawPlayer.originTraitId),
    heat: typeof rawPlayer.heat === 'number' && Number.isFinite(rawPlayer.heat)
      ? Math.max(-100, Math.min(100, Math.round(rawPlayer.heat)))
      : 0,
    fame: typeof rawPlayer.fame === 'number' && Number.isFinite(rawPlayer.fame)
      ? Math.max(0, Math.min(100, Math.round(rawPlayer.fame)))
      : 8,
    careerTags: Array.isArray(rawPlayer.careerTags) ? rawPlayer.careerTags : [],
    weekBeat: rawPlayer.weekBeat ?? (rawPlayer.morningDone ? 'CITY_NIGHT' : 'TRAINING_GROUND'),
    matchTicketStubs: Array.isArray(rawPlayer.matchTicketStubs) ? rawPlayer.matchTicketStubs : [],
    activeSponsor: rawPlayer.activeSponsor ?? null,
    activeGrudges: Array.isArray(rawPlayer.activeGrudges) ? rawPlayer.activeGrudges : [],
    scandalPending: rawPlayer.scandalPending ?? null,
    casinoTrips: rawPlayer.casinoTrips ?? 0,
    sharpSessionsTotal: rawPlayer.sharpSessionsTotal ?? 0,
    studSetup: rawPlayer.studSetup ?? 'STANDARD',
    noticeboardMission: rawPlayer.noticeboardMission ?? null,
    completedMissions: rawPlayer.completedMissions ?? 0,
    careerLadderRung: rawPlayer.careerLadderRung ?? 1,
    pagerInbox: Array.isArray(rawPlayer.pagerInbox) ? rawPlayer.pagerInbox : [],
    scrapbookCuttings: Array.isArray(rawPlayer.scrapbookCuttings) ? rawPlayer.scrapbookCuttings : [],
    terraceChant: rawPlayer.terraceChant ?? null,
    activeFines: Array.isArray(rawPlayer.activeFines) ? rawPlayer.activeFines : [],
    cultHeroPoints: rawPlayer.cultHeroPoints ?? 0,
    bestMatchRating: rawPlayer.bestMatchRating ?? 0,
    derbyWins: rawPlayer.derbyWins ?? 0,
    derbyLosses: rawPlayer.derbyLosses ?? 0,
    cursedTrimDays: rawPlayer.cursedTrimDays ?? 0,
    lastBarberWeek: rawPlayer.lastBarberWeek ?? 0,
    lastPubWeek: rawPlayer.lastPubWeek ?? 0,
    lastBootRoomWeek: rawPlayer.lastBootRoomWeek ?? 0,
    lastPodcastWeek: rawPlayer.lastPodcastWeek ?? 0,
  };
  player.debt = syncDebtTotal(player);

  const save: SaveData = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    version: 6,
    euroCompetition: raw.euroCompetition ?? null,
    league: Array.isArray(raw.league) ? raw.league : fallbackLeague,
    fixtures: Array.isArray(raw.fixtures) ? raw.fixtures : [],
    log: Array.isArray(raw.log) ? raw.log : [],
    seasonHistory: Array.isArray(raw.seasonHistory) ? raw.seasonHistory : [],
    lastEventIds: Array.isArray(raw.lastEventIds) ? raw.lastEventIds : [],
    eventCooldowns: raw.eventCooldowns && typeof raw.eventCooldowns === 'object' ? raw.eventCooldowns : {},
    newsCooldowns: raw.newsCooldowns && typeof raw.newsCooldowns === 'object' ? raw.newsCooldowns : {},
    followUpQueue: Array.isArray(raw.followUpQueue) ? raw.followUpQueue : [],
    lastHeadline: raw.lastHeadline,
    lastNewsQuote: raw.lastNewsQuote,
    pendingTransferOffers: Array.isArray(raw.pendingTransferOffers) ? raw.pendingTransferOffers : [],
    pendingSeasonSummary: raw.pendingSeasonSummary ?? null,
    pendingVerdict: raw.pendingVerdict ?? null,
    clubStates:
      raw.clubStates && Object.keys(raw.clubStates).length >= clubs.length
        ? raw.clubStates
        : createInitialClubStates(clubs),
    leagueWire: Array.isArray(raw.leagueWire) ? raw.leagueWire : [],
    ticketStubs: Array.isArray(raw.ticketStubs) ? raw.ticketStubs : [],
    pinboardIndex: raw.pinboardIndex ?? 0,
    dailyNews:
      raw.dailyNews && typeof raw.dailyNews.id === 'string' && typeof raw.dailyNews.text === 'string'
        ? raw.dailyNews
        : null,
    dailyNewsFeed:
      Array.isArray(raw.dailyNewsFeed) && raw.dailyNewsFeed.length > 0
        ? raw.dailyNewsFeed.filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string')
        : undefined,
    recentNews: Array.isArray(raw.recentNews) ? raw.recentNews : [],
    player,
  };

  if (!save.dailyNewsFeed || save.dailyNewsFeed.length < NEWS_FEED_SIZE) {
    const { entries, recentNews } = generateDailyNewsFeed(save, clubs, NEWS_FEED_SIZE);
    save.dailyNews = entries[0];
    save.dailyNewsFeed = entries;
    save.recentNews = recentNews;
  }

  return save;
}
