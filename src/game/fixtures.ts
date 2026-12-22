import type { Club, Competition, DayOfWeek, Fixture, WeatherTag } from './types';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MONTH_NAMES = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
const MONTH_DAYS = [31, 30, 31, 30, 31, 31, 28, 31, 30, 31];
const SEASON_START_DAY_OF_MONTH = 10; // Starts Monday, Aug 10

const WEATHER_OPTIONS: WeatherTag[] = ['DRY', 'DRIZZLE', 'WINDY', 'HEAVY'];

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

export function getEuropeanCompetition(club: Club): Competition | null {
  if (club.reputation >= 90) return 'UCL';
  if (club.reputation >= 80) return 'UEL';
  return null;
}

/**
 * Broadcast-legal parody rivalry & derby lookup using stable internal club IDs.
 */
export function getDerbyInfo(
  homeClubId: string,
  awayClubId: string,
): { isDerby: boolean; derbyLabel?: string } {
  const pair = [homeClubId, awayClubId].sort().join('__');
  const map: Record<string, string> = {
    manchest_shity__manchest_unite: 'MANCHESTER DERBY',
    livepool__manchest_unite: 'NORTH-WEST CLASSIC',
    arsnal__totnum: 'NORTH LONDON DERBY',
    arsnal__chelsee: 'WEST LONDON CLASH',
    chelsee__west_ham: 'EAST-WEST RIVALRY',
    totnum__west_ham: 'EAST-WEST RIVALRY',
  };
  const label = map[pair];
  return label ? { isDerby: true, derbyLabel: label } : { isDerby: false };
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

export function generateSeasonFixtures(
  playerClubId: string,
  allClubs: Club[],
  rng: () => number = Math.random,
): Fixture[] {
  const playerClub = allClubs.find((c) => c.id === playerClubId) ?? allClubs[0];
  const euroComp = getEuropeanCompetition(playerClub);
  const opponents = allClubs.filter((c) => c.id !== playerClub.id);

  const firstHalf = [...opponents].sort(() => rng() - 0.5);
  const secondHalf = [...opponents].sort(() => rng() - 0.5);

  const euroOpponents = allClubs
    .filter((c) => c.id !== playerClub.id && c.reputation >= 78)
    .sort(() => rng() - 0.5);

  const euroWeeks = new Set([2, 4, 6, 8, 11, 14]);
  const euroDaySet = new Set<number>();
  if (euroComp !== null) {
    const euroOffset = euroComp === 'UCL' ? 2 : 3;
    for (const mw of euroWeeks) {
      euroDaySet.add((mw - 1) * 7 + euroOffset);
    }
  }

  const fixtures: Fixture[] = [];

  for (let mw = 1; mw <= 18; mw++) {
    const weekStartDay = (mw - 1) * 7;
    const hasEuroThisWeek = euroComp !== null && euroWeeks.has(mw);

    if (hasEuroThisWeek && euroComp) {
      const opp = euroOpponents[(mw + 1) % euroOpponents.length] ?? opponents[0];
      const isHome = mw % 4 === 2;
      const euroOffset = euroComp === 'UCL' ? 2 : 3;
      const euroDay = weekStartDay + euroOffset;
      const homeId = isHome ? playerClub.id : opp.id;
      const awayId = isHome ? opp.id : playerClub.id;
      const derby = getDerbyInfo(homeId, awayId);
      const weather = WEATHER_OPTIONS[Math.floor(rng() * WEATHER_OPTIONS.length) % WEATHER_OPTIONS.length];

      fixtures.push({
        id: `s_mw${mw}_${euroComp.toLowerCase()}`,
        matchweek: mw,
        dayIndex: euroDay,
        dayOfWeek: getDayOfWeek(euroDay),
        dateLabel: formatCalendarDate(euroDay),
        kickoff: euroComp === 'UCL' ? '20:00' : '18:00',
        competition: euroComp,
        homeClubId: homeId,
        awayClubId: awayId,
        played: false,
        scheduleNote:
          euroComp === 'UCL'
            ? 'Champions League midweek night (Wed)'
            : 'Europa League midweek night (Thu)',
        restRuleTag: euroComp === 'UCL' ? 'MIDWEEK UCL (WED)' : 'MIDWEEK UEL (THU)',
        isDerby: derby.isDerby,
        derbyLabel: derby.derbyLabel,
        weather,
      });
    }

    let eplOffset = 5;
    let kickoff = '15:00';
    let scheduleNote = 'Standard Saturday 15:00 kickoff';
    let restRuleTag = 'STANDARD SAT';

    if (hasEuroThisWeek && euroComp === 'UEL') {
      const moveMonday = mw === 8 || mw === 14;
      eplOffset = moveMonday ? 7 : 6;
      kickoff = moveMonday ? '20:00' : '14:00';
      scheduleNote = moveMonday
        ? 'Moved off Saturday (Thu UEL No-Saturday rule) - Monday Night'
        : 'Moved off Saturday (Thu UEL No-Saturday rule) - Sunday';
      restRuleTag = moveMonday ? 'NO-SAT UEL / MON / >=2D REST' : 'NO-SAT UEL / SUN / >=2D REST';
    } else if (hasEuroThisWeek && euroComp === 'UCL') {
      if (mw % 2 === 0) {
        eplOffset = 6;
        kickoff = '16:30';
        scheduleNote = 'Shifted to Sunday for post-UCL recovery';
        restRuleTag = 'POST-UCL / SUN / >=2D REST';
      } else {
        eplOffset = 5;
        kickoff = '17:30';
        scheduleNote = 'Late Saturday TV slot after Wednesday UCL';
        restRuleTag = 'POST-UCL / SAT LATE';
      }
    } else {
      const roll = rng();
      if (roll > 0.84) {
        eplOffset = 7;
        kickoff = '20:00';
        scheduleNote = 'Monday Night Football TV selection';
        restRuleTag = 'TV SLOT / MON';
      } else if (roll > 0.6) {
        eplOffset = 6;
        kickoff = '16:30';
        scheduleNote = 'Sunday Super Broadcast slot';
        restRuleTag = 'TV SLOT / SUN';
      }
    }

    let eplDay = weekStartDay + eplOffset;
    const violatesEuroBuffer = (day: number): boolean => {
      for (const euroDay of euroDaySet) {
        if (Math.abs(day - euroDay) < 2) return true;
      }
      return false;
    };

    if (violatesEuroBuffer(eplDay)) {
      const sundayDay = weekStartDay + 6;
      if (!violatesEuroBuffer(sundayDay) && !fixtures.some((f) => f.dayIndex === sundayDay)) {
        eplDay = sundayDay;
        kickoff = '14:00';
        scheduleNote = 'Pulled to Sunday to keep >=2-day buffer before next European tie';
        restRuleTag = 'EURO BUFFER / >=2D REST';
      } else {
        while (fixtures.some((f) => f.dayIndex === eplDay) || violatesEuroBuffer(eplDay)) {
          eplDay += 1;
        }
        restRuleTag = 'SHIFTED / >=2D REST';
        scheduleNote = `${scheduleNote} (adjusted for >=2-day rest buffer)`;
      }
    } else {
      while (fixtures.some((f) => f.dayIndex === eplDay)) {
        eplDay += 1;
      }
    }

    const opp = mw <= 9 ? firstHalf[mw - 1] : secondHalf[mw - 10];
    const isHome = mw <= 9 ? mw % 2 === 1 : mw % 2 === 0;
    const homeId = isHome ? playerClub.id : opp.id;
    const awayId = isHome ? opp.id : playerClub.id;
    const derby = getDerbyInfo(homeId, awayId);
    const weather = pickWeatherTag(rng);

    fixtures.push({
      id: `s_mw${mw}_epl`,
      matchweek: mw,
      dayIndex: eplDay,
      dayOfWeek: getDayOfWeek(eplDay),
      dateLabel: formatCalendarDate(eplDay),
      kickoff,
      competition: 'EPL',
      homeClubId: homeId,
      awayClubId: awayId,
      played: false,
      scheduleNote,
      restRuleTag,
      isDerby: derby.isDerby,
      derbyLabel: derby.derbyLabel,
      weather,
    });
  }

  return fixtures.sort((a, b) => a.dayIndex - b.dayIndex);
}

export function getFixtureOnDay(fixtures: Fixture[], dayIndex: number): Fixture | null {
  return fixtures.find((f) => f.dayIndex === dayIndex && !f.played) ?? null;
}

export function getNextUpcomingFixture(fixtures: Fixture[], dayIndex: number): Fixture | null {
  return fixtures.find((f) => f.dayIndex >= dayIndex && !f.played) ?? null;
}

export function getSeasonEndDay(fixtures: Fixture[]): number {
  const last = fixtures[fixtures.length - 1];
  return last ? last.dayIndex + 2 : 128;
}
