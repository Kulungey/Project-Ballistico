import type { Club, Competition, DayOfWeek, Fixture, RivalryTier, WeatherTag } from './types';
import clubsJson from '../data/clubs.json';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const CUPS_FROZEN_BADGE = '[DOMESTIC CUPS — FROZEN FOR 0.2.1]';
export const CONTINENTAL_FROZEN_BADGE = '[CONTINENTAL — FROZEN]';
export const RIVALRY_BADGE: Record<RivalryTier, string | null> = {
  NEUTRAL: null,
  MODERATE: '[GRUDGE]',
  BITTER: '[BITTER RIVALS]',
};

const MONTH_NAMES = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
const MONTH_DAYS = [31, 30, 31, 30, 31, 31, 28, 31, 30, 31];
const SEASON_START_DAY_OF_MONTH = 10; // Starts Monday, Aug 10

const WEATHER_OPTIONS: WeatherTag[] = ['DRY', 'DRIZZLE', 'WINDY', 'HEAVY'];
const DEFAULT_CLUBS = (clubsJson.clubs ?? []) as Club[];

export function getDayOfWeek(dayIndex: number): DayOfWeek {
  return DAYS_OF_WEEK[((dayIndex % 7) + 7) % 7];
}

export function formatCalendarDate(dayIndex: number): string {
  let remaining = SEASON_START_DAY_OF_MONTH - 1 + dayIndex;
  for (let m = 0; m < MONTH_NAMES.length; m++) {
    const daysInMonth = MONTH_DAYS[m];
    if (remaining < daysInMonth) {
      return `${getDayOfWeek(dayIndex)} ${MONTH_NAMES[m]} ${remaining + 1}`;
    }
    remaining -= daysInMonth;
  }
  return `${getDayOfWeek(dayIndex)} May ${remaining + 1}`;
}

export function getShortDate(dayIndex: number): string {
  let remaining = SEASON_START_DAY_OF_MONTH - 1 + dayIndex;
  for (let m = 0; m < MONTH_NAMES.length; m++) {
    const daysInMonth = MONTH_DAYS[m];
    if (remaining < daysInMonth) {
      return `${MONTH_NAMES[m]} ${remaining + 1}`;
    }
    remaining -= daysInMonth;
  }
  return `May ${remaining + 1}`;
}

/**
 * Frozen for v0.2.1 — domestic cups, UCL, and Europa League are paused while the
 * 20-club EPL Berger round-robin runs cleanly.
 */
export function getEuropeanCompetition(_club: Club): Competition | null {
  return null;
}

function findClub(idOrCode: string, clubs: Club[]): Club | undefined {
  const key = idOrCode.trim();
  const upper = key.toUpperCase();
  return clubs.find((c) => c.id === key || c.code.toUpperCase() === upper);
}

/**
 * Symmetric 3-tier club rivalry lookup using clubs.json `rivalries`.
 * Accepts either club IDs (`"arsnal"`) or 3-letter codes (`"ARS"`).
 */
export function getRivalryTier(
  homeId: string,
  awayId: string,
  clubs: Club[] = DEFAULT_CLUBS,
): RivalryTier {
  if (!homeId || !awayId || homeId === awayId) return 'NEUTRAL';
  const home = findClub(homeId, clubs);
  const away = findClub(awayId, clubs);
  if (!home || !away || home.id === away.id) return 'NEUTRAL';

  const hCode = home.code.toUpperCase();
  const aCode = away.code.toUpperCase();
  const isBitter =
    (home.rivalries?.bitter ?? []).includes(aCode) ||
    (away.rivalries?.bitter ?? []).includes(hCode);
  if (isBitter) return 'BITTER';

  const isModerate =
    (home.rivalries?.moderate ?? []).includes(aCode) ||
    (away.rivalries?.moderate ?? []).includes(hCode);
  if (isModerate) return 'MODERATE';

  return 'NEUTRAL';
}

export function getDerbyInfo(
  homeClubId: string,
  awayClubId: string,
  clubs: Club[] = DEFAULT_CLUBS,
): { isDerby: boolean; rivalryTier: RivalryTier; derbyLabel?: string } {
  const tier = getRivalryTier(homeClubId, awayClubId, clubs);
  if (tier === 'BITTER') {
    return { isDerby: true, rivalryTier: 'BITTER', derbyLabel: 'BITTER RIVALS' };
  }
  if (tier === 'MODERATE') {
    return { isDerby: true, rivalryTier: 'MODERATE', derbyLabel: 'GRUDGE' };
  }
  return { isDerby: false, rivalryTier: 'NEUTRAL' };
}

export function pickWeatherTag(rng: () => number = Math.random): WeatherTag {
  const r = rng();
  if (r < 0.34) return 'DRY';
  if (r < 0.68) return 'DRIZZLE';
  if (r < 0.86) return 'WINDY';
  return 'HEAVY';
}

export function getWeatherPassingDC(weather?: WeatherTag): number {
  if (!weather) return 0;
  return weather === 'WINDY' || weather === 'HEAVY' ? 1 : 0;
}

export function getWeatherSensoryNote(weather?: WeatherTag): string {
  switch (weather) {
    case 'DRIZZLE':
      return 'Fine mist collects on the floodlight glass and slicks the first five yards of touchline.';
    case 'WINDY':
      return 'A crosswind flattens high clearances and snaps the corner flags straight sideways.';
    case 'HEAVY':
      return 'Mud holds the bounce dead around the six-yard box and darkens the hem of every shirt.';
    default:
      return 'Crisp, flat air under grey light with chalk lines bright on dry turf.';
  }
}

/**
 * Generates a full double round-robin schedule using the Berger/circle method.
 * For 20 clubs:
 *   - Half season (`halfOnly: true`): 19 matchweeks, 190 fixtures (zero duplicate pairings)
 *   - Full season: 38 matchweeks, 380 fixtures (mirrored home/away second half)
 * Zero self-matches.
 */
export function generateLeagueRoundRobin(
  allClubs: Club[],
  rng: () => number = Math.random,
  options?: { halfOnly?: boolean },
): Fixture[] {
  const n = allClubs.length;
  if (n < 2) return [];
  const teams: Array<Club | null> = [...allClubs];
  if (teams.length % 2 === 1) teams.push(null); // bye slot if odd count
  const m = teams.length;
  const halfWeeks = m - 1;
  const totalWeeks = options?.halfOnly ? halfWeeks : halfWeeks * 2;
  const matchesPerWeek = m / 2;

  const rotating = [...teams];
  const fixtures: Fixture[] = [];

  // First half via circle method
  const firstHalfWeeks: Array<Array<{ home: Club; away: Club }>> = [];
  for (let round = 0; round < halfWeeks; round++) {
    const pairs: Array<{ home: Club; away: Club }> = [];
    for (let i = 0; i < matchesPerWeek; i++) {
      const tA = rotating[i];
      const tB = rotating[m - 1 - i];
      if (!tA || !tB) continue;
      // Alternate home/away for fixed team and interior pairings to keep balance
      const flip = i === 0 ? round % 2 === 1 : (round + i) % 2 === 1;
      pairs.push(flip ? { home: tB, away: tA } : { home: tA, away: tB });
    }
    firstHalfWeeks.push(pairs);

    // Rotate indices 1..m-1 clockwise keeping index 0 fixed
    const last = rotating.pop()!;
    rotating.splice(1, 0, last);
  }

  for (let mw = 1; mw <= totalWeeks; mw++) {
    const isSecondHalf = mw > halfWeeks;
    const basePairs = firstHalfWeeks[(mw - 1) % halfWeeks];
    const weekStartDay = (mw - 1) * 7;

    basePairs.forEach((pair, idx) => {
      const home = isSecondHalf ? pair.away : pair.home;
      const away = isSecondHalf ? pair.home : pair.away;
      const roll = rng();
      let eplOffset = 5; // Saturday
      let kickoff = '15:00';
      let scheduleNote = 'Standard Saturday 15:00 kickoff';
      let restRuleTag = 'STANDARD SAT';

      if (roll > 0.86) {
        eplOffset = 7;
        kickoff = '20:00';
        scheduleNote = 'Monday Night Football TV selection';
        restRuleTag = 'TV SLOT / MON';
      } else if (roll > 0.64) {
        eplOffset = 6;
        kickoff = '16:30';
        scheduleNote = 'Sunday Super Broadcast slot';
        restRuleTag = 'TV SLOT / SUN';
      }

      const dayIndex = weekStartDay + eplOffset;
      const derby = getDerbyInfo(home.id, away.id, allClubs);
      const weather = WEATHER_OPTIONS[Math.floor(rng() * WEATHER_OPTIONS.length) % WEATHER_OPTIONS.length];

      fixtures.push({
        id: `epl_mw${mw}_${idx + 1}_${home.code.toLowerCase()}_${away.code.toLowerCase()}`,
        matchweek: mw,
        dayIndex,
        dayOfWeek: getDayOfWeek(dayIndex),
        dateLabel: formatCalendarDate(dayIndex),
        kickoff,
        competition: 'EPL',
        homeClubId: home.id,
        awayClubId: away.id,
        played: false,
        scheduleNote,
        restRuleTag,
        isDerby: derby.isDerby,
        derbyLabel: derby.derbyLabel,
        rivalryTier: derby.rivalryTier,
        weather,
      });
    });
  }

  return fixtures.sort((a, b) => a.dayIndex - b.dayIndex || a.id.localeCompare(b.id));
}

/**
 * Generates the player club's 38-matchweek EPL season using the 20-club Berger round-robin.
 * Domestic cups & continental ties are frozen for v0.2.1.
 */
export function generateSeasonFixtures(
  playerClubId: string,
  allClubs: Club[],
  rng: () => number = Math.random,
): Fixture[] {
  const full = generateLeagueRoundRobin(allClubs, rng);
  return full
    .filter((f) => f.homeClubId === playerClubId || f.awayClubId === playerClubId)
    .map((f) => ({
      ...f,
      id: `s_mw${f.matchweek}_epl`,
    }))
    .sort((a, b) => a.dayIndex - b.dayIndex);
}

export function getFixtureOnDay(fixtures: Fixture[], dayIndex: number): Fixture | null {
  return fixtures.find((f) => f.dayIndex === dayIndex && !f.played) ?? null;
}

export function getNextUpcomingFixture(fixtures: Fixture[], dayIndex: number): Fixture | null {
  return fixtures.find((f) => f.dayIndex >= dayIndex && !f.played) ?? null;
}

export function getSeasonEndDay(fixtures: Fixture[]): number {
  const last = fixtures[fixtures.length - 1];
  return last ? last.dayIndex + 2 : 268;
}
