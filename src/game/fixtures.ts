import type { Club, Competition, DayOfWeek, Fixture } from './types';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MONTH_NAMES = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];
const MONTH_DAYS = [31, 30, 31, 30, 31, 31, 28, 31, 30, 31];
const SEASON_START_DAY_OF_MONTH = 10; // Starts Monday, Aug 10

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
 * Determines European competition qualification from club reputation (seeded like EPL top-7):
 *   reputation >= 90 -> UEFA Champions League (UCL, played Tue/Wed)
 *   reputation 80..89 -> UEFA Europa League (UEL, played Thu)
 *   below 80 -> Domestic EPL only
 */
export function getEuropeanCompetition(club: Club): Competition | null {
  if (club.reputation >= 90) return 'UCL';
  if (club.reputation >= 80) return 'UEL';
  return null;
}

/**
 * Generates a realistic 18-matchweek EPL double round-robin schedule for the player's club,
 * plus midweek UCL (Wed) / UEL (Thu) fixtures following real Premier League rest rules:
 *   - Clubs playing UEL on Thursday CANNOT play EPL on Saturday ("No Saturday Rule" -> moved to Sun/Mon).
 *   - Clubs playing UCL on Wednesday play EPL on Saturday late (17:30) or Sunday.
 *   - Clubs without midweek Europe play primarily Saturday 15:00 (with occasional Sun/Mon TV slots).
 */
export function generateSeasonFixtures(
  playerClubId: string,
  allClubs: Club[],
  rng: () => number = Math.random,
): Fixture[] {
  const playerClub = allClubs.find((c) => c.id === playerClubId) ?? allClubs[0];
  const euroComp = getEuropeanCompetition(playerClub);
  const opponents = allClubs.filter((c) => c.id !== playerClub.id);

  // Build double round-robin opponent list (9 home + 9 away = 18 EPL matches)
  const firstHalf = [...opponents].sort(() => rng() - 0.5);
  const secondHalf = [...opponents].sort(() => rng() - 0.5);

  const euroOpponents = allClubs
    .filter((c) => c.id !== playerClub.id && c.reputation >= 78)
    .sort(() => rng() - 0.5);

  // Precompute European fixture day indices so shifted EPL matches keep a >= 2-day buffer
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
    const weekStartDay = (mw - 1) * 7; // Mon = 0, Tue = 1, Wed = 2, Thu = 3, Fri = 4, Sat = 5, Sun = 6

    const hasEuroThisWeek = euroComp !== null && euroWeeks.has(mw);

    if (hasEuroThisWeek && euroComp) {
      const opp = euroOpponents[(mw + 1) % euroOpponents.length] ?? opponents[0];
      const isHome = mw % 4 === 2;
      const euroOffset = euroComp === 'UCL' ? 2 : 3; // Wed (2) for UCL, Thu (3) for UEL
      const euroDay = weekStartDay + euroOffset;
      fixtures.push({
        id: `s_mw${mw}_${euroComp.toLowerCase()}`,
        matchweek: mw,
        dayIndex: euroDay,
        dayOfWeek: getDayOfWeek(euroDay),
        dateLabel: formatCalendarDate(euroDay),
        kickoff: euroComp === 'UCL' ? '20:00' : '18:00',
        competition: euroComp,
        homeClubId: isHome ? playerClub.id : opp.id,
        awayClubId: isHome ? opp.id : playerClub.id,
        played: false,
        scheduleNote:
          euroComp === 'UCL'
            ? 'Champions League midweek night (Wed)'
            : 'Europa League midweek night (Thu)',
        restRuleTag: euroComp === 'UCL' ? 'MIDWEEK UCL (WED)' : 'MIDWEEK UEL (THU)',
      });
    }

    // Determine EPL fixture day following real Premier League rest rules
    let eplOffset = 5; // Default Saturday 15:00
    let kickoff = '15:00';
    let scheduleNote = 'Standard Saturday 15:00 kickoff';
    let restRuleTag = 'STANDARD SAT';

    if (hasEuroThisWeek && euroComp === 'UEL') {
      // Real EPL "No Saturday Rule" for Thursday Europa League clubs!
      const moveMonday = mw === 8 || mw === 14;
      eplOffset = moveMonday ? 7 : 6; // Next Mon (7) or Sun (6) — never Sat!
      kickoff = moveMonday ? '20:00' : '14:00';
      scheduleNote = moveMonday
        ? 'Moved off Saturday (Thu UEL No-Saturday rule) → Monday Night'
        : 'Moved off Saturday (Thu UEL No-Saturday rule) → Sunday';
      restRuleTag = moveMonday ? 'NO-SAT UEL · MON · ≥2D REST' : 'NO-SAT UEL · SUN · ≥2D REST';
    } else if (hasEuroThisWeek && euroComp === 'UCL') {
      // Wednesday UCL club -> Sat late (17:30) or Sunday rest window
      if (mw % 2 === 0) {
        eplOffset = 6; // Sunday
        kickoff = '16:30';
        scheduleNote = 'Shifted to Sunday for post-UCL recovery';
        restRuleTag = 'POST-UCL · SUN · ≥2D REST';
      } else {
        eplOffset = 5; // Saturday evening
        kickoff = '17:30';
        scheduleNote = 'Late Saturday TV slot after Wednesday UCL';
        restRuleTag = 'POST-UCL · SAT LATE';
      }
    } else {
      // Regular domestic week: mostly Sat, occasional Sun or Mon TV pick
      const roll = rng();
      if (roll > 0.84) {
        eplOffset = 7; // Monday night slot
        kickoff = '20:00';
        scheduleNote = 'Monday Night Football TV selection';
        restRuleTag = 'TV SLOT · MON';
      } else if (roll > 0.6) {
        eplOffset = 6;
        kickoff = '16:30';
        scheduleNote = 'Sunday Super Broadcast slot';
        restRuleTag = 'TV SLOT · SUN';
      }
    }

    // Collision & 2-day European rest buffer guard:
    // never land on an existing match day or within < 2 days of any European fixture
    let eplDay = weekStartDay + eplOffset;
    const violatesEuroBuffer = (day: number): boolean => {
      for (const euroDay of euroDaySet) {
        if (Math.abs(day - euroDay) < 2) return true;
      }
      return false;
    };

    if (violatesEuroBuffer(eplDay)) {
      // Prefer pulling backward to Sunday (keeping Saturday rule for UEL) before pushing forward
      const sundayDay = weekStartDay + 6;
      if (!violatesEuroBuffer(sundayDay) && !fixtures.some((f) => f.dayIndex === sundayDay)) {
        eplDay = sundayDay;
        kickoff = '14:00';
        scheduleNote = 'Pulled to Sunday to keep ≥2-day buffer before next European tie';
        restRuleTag = 'EURO BUFFER · ≥2D REST';
      } else {
        while (fixtures.some((f) => f.dayIndex === eplDay) || violatesEuroBuffer(eplDay)) {
          eplDay += 1;
        }
        restRuleTag = 'SHIFTED · ≥2D REST';
        scheduleNote = `${scheduleNote} (adjusted for ≥2-day rest buffer)`;
      }
    } else {
      while (fixtures.some((f) => f.dayIndex === eplDay)) {
        eplDay += 1;
      }
    }

    const opp = mw <= 9 ? firstHalf[mw - 1] : secondHalf[mw - 10];
    const isHome = mw <= 9 ? mw % 2 === 1 : mw % 2 === 0;

    fixtures.push({
      id: `s_mw${mw}_epl`,
      matchweek: mw,
      dayIndex: eplDay,
      dayOfWeek: getDayOfWeek(eplDay),
      dateLabel: formatCalendarDate(eplDay),
      kickoff,
      competition: 'EPL',
      homeClubId: isHome ? playerClub.id : opp.id,
      awayClubId: isHome ? opp.id : playerClub.id,
      played: false,
      scheduleNote,
      restRuleTag,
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
