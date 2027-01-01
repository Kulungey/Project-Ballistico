import type {
  CareerLadderStatus,
  Club,
  Fixture,
  NoticeboardMission,
  PlayerState,
  SaveData,
} from '../types';
import { clampFame } from './fame';
import { clampHeat } from './heat';

export interface RollingWeekSlot {
  week: number;
  status: 'PAST' | 'NOW' | 'UPCOMING';
  label: string;
  anchorTag: 'DERBY!' | 'CUP TIE' | 'SCOUT' | 'DEADLINE' | null;
  opponentCode?: string;
}

export interface DramaStickyNote {
  label: string;
  text: string;
  urgent: boolean;
}

const SCOUT_WEEKS = new Set([6, 12, 18, 24, 30, 36]);
const DEADLINE_WEEKS = new Set([4, 16, 22]);

function getFixtureForWeek(fixtures: Fixture[], week: number): Fixture | undefined {
  return fixtures.find((f) => f.matchweek === week);
}

function getOpponentCode(fixture: Fixture, clubId: string, clubs: Club[]): string {
  const oppId = fixture.homeClubId === clubId ? fixture.awayClubId : fixture.homeClubId;
  return clubs.find((c) => c.id === oppId)?.code ?? 'OPP';
}

export function buildRollingMonthStrip(save: SaveData, clubs: Club[]): RollingWeekSlot[] {
  const currentWeek = Math.max(1, save.player.week);
  const startWeek = Math.max(1, Math.min(34, currentWeek - 2));
  const slots: RollingWeekSlot[] = [];

  for (let w = startWeek; w < startWeek + 5; w += 1) {
    const fixture = getFixtureForWeek(save.fixtures, w);
    const status: RollingWeekSlot['status'] =
      w < currentWeek ? 'PAST' : w === currentWeek ? 'NOW' : 'UPCOMING';

    let label = status === 'NOW' ? 'NOW' : `WK ${w}`;
    let opponentCode: string | undefined;
    let anchorTag: RollingWeekSlot['anchorTag'] = null;

    if (fixture) {
      opponentCode = getOpponentCode(fixture, save.player.clubId, clubs);
      if (fixture.played && typeof fixture.homeGoals === 'number' && typeof fixture.awayGoals === 'number') {
        const isHome = fixture.homeClubId === save.player.clubId;
        const myGoals = isHome ? fixture.homeGoals : fixture.awayGoals;
        const oppGoals = isHome ? fixture.awayGoals : fixture.homeGoals;
        const letter = myGoals > oppGoals ? 'W' : myGoals < oppGoals ? 'L' : 'D';
        label = `${letter} ${myGoals}-${oppGoals}`;
      } else {
        label = status === 'NOW' ? `v ${opponentCode}` : `v ${opponentCode}`;
      }

      if (fixture.isDerby) {
        anchorTag = 'DERBY!';
      } else if (fixture.competition !== 'EPL') {
        anchorTag = 'CUP TIE';
      } else if (DEADLINE_WEEKS.has(w)) {
        anchorTag = 'DEADLINE';
      } else if (SCOUT_WEEKS.has(w)) {
        anchorTag = 'SCOUT';
      }
    } else if (DEADLINE_WEEKS.has(w)) {
      anchorTag = 'DEADLINE';
    } else if (SCOUT_WEEKS.has(w)) {
      anchorTag = 'SCOUT';
    }

    slots.push({
      week: w,
      status,
      label,
      anchorTag,
      opponentCode,
    });
  }

  return slots;
}

export function generateNoticeboardMission(
  save: SaveData,
  clubs: Club[],
  rng: () => number = Math.random,
): NoticeboardMission {
  const player = save.player;
  const club = clubs.find((c) => c.id === player.clubId);
  const gafferName = club?.manager ?? 'The Gaffer';
  const rivalName = player.rival?.name ?? 'Your Rival';
  const week = Math.max(1, player.week);
  const upcomingDerby = save.fixtures.some(
    (f) => !f.played && f.isDerby && f.matchweek >= week && f.matchweek <= week + 3,
  );

  const templates: Array<() => NoticeboardMission> = [
    () => ({
      id: `nb_goals_w${week}`,
      issuer: 'GAFFER',
      issuerName: gafferName,
      title: 'Put the Ball in the Onion Bag',
      description: 'Score 2 goals inside the next 3 matchweeks to lock down your shirt.',
      metric: 'GOALS',
      target: 2,
      progress: 0,
      startWeek: week,
      deadlineWeek: week + 3,
      rewardText: '+8 Trust · +£350 Bonus · +6 Cult Hero',
      consequenceText: '-6 Trust · Hairdryer team talk',
      status: 'ACTIVE',
    }),
    () => ({
      id: `nb_rating_w${week}`,
      issuer: 'AGENT',
      issuerName: 'Your Agent',
      title: 'Give the Scouts a Clip Reel',
      description: 'Post two 7.5+ match ratings in the next 3 weeks while scouts are watching.',
      metric: 'RATING_7_5',
      target: 2,
      progress: 0,
      startWeek: week,
      deadlineWeek: week + 3,
      rewardText: '+8 Fame · +£400 Retainer · +6 Heat',
      consequenceText: '-4 Fame · Agent leaks "unsettled" gossip',
      status: 'ACTIVE',
    }),
    () => ({
      id: `nb_sharp_w${week}`,
      issuer: 'GAFFER',
      issuerName: gafferName,
      title: 'First In, Last Off the Grass',
      description: 'Nail 3 Sharp training sessions before the fortnight is up.',
      metric: 'SHARP_SESSIONS',
      target: 3,
      progress: 0,
      startWeek: week,
      deadlineWeek: week + 3,
      rewardText: '+7 Trust · +6 Stamina Form · +5 Respect',
      consequenceText: '-5 Trust · Put on bibs duty',
      status: 'ACTIVE',
    }),
    () => ({
      id: `nb_assists_w${week}`,
      issuer: 'RIVAL',
      issuerName: rivalName,
      title: 'Shut Up the Dressing-Room Critic',
      description: 'Create 2 assists over the next 4 weeks and kill the "selfish kid" tag.',
      metric: 'ASSISTS',
      target: 2,
      progress: 0,
      startWeek: week,
      deadlineWeek: week + 4,
      rewardText: '+8 Respect · +8 Heat · Rival rattled',
      consequenceText: '+10 Rival Heat · Dressing-room banter turns sour',
      status: 'ACTIVE',
    }),
    () => ({
      id: `nb_clean_w${week}`,
      issuer: 'GAFFER',
      issuerName: gafferName,
      title: 'Keep Your Name Off the Back Pages',
      description: 'Survive 2 straight matchweeks without a booking or tabloid fine.',
      metric: 'CLEAN_WEEKS',
      target: 2,
      progress: 0,
      startWeek: week,
      deadlineWeek: week + 3,
      rewardText: '+6 Trust · +5 Cohesion · +£250 Clean Bonus',
      consequenceText: '-5 Trust · £100 Conduct Fine',
      status: 'ACTIVE',
    }),
  ];

  if (upcomingDerby) {
    return {
      id: `nb_derby_w${week}`,
      issuer: 'GAFFER',
      issuerName: gafferName,
      title: 'Leave It All on the Derby Grass',
      description: 'Take at least 1 point or goal contribution in the upcoming derby.',
      metric: 'DERBY_POINTS',
      target: 1,
      progress: 0,
      startWeek: week,
      deadlineWeek: week + 3,
      rewardText: '+10 Trust · +15 Cult Hero · +10 Heat',
      consequenceText: '-8 Trust · Terrace grumbles all month',
      status: 'ACTIVE',
    };
  }

  const prevMetric = player.noticeboardMission?.metric;
  const filtered = templates.filter((_, idx) => {
    const metrics = ['GOALS', 'RATING_7_5', 'SHARP_SESSIONS', 'ASSISTS', 'CLEAN_WEEKS'];
    return metrics[idx] !== prevMetric;
  });
  const pool = filtered.length > 0 ? filtered : templates;
  const picked = pool[Math.floor(rng() * pool.length) % pool.length];
  return picked();
}

export interface NoticeboardEvaluationInput {
  goalsScored?: number;
  assistsMade?: number;
  matchRating?: number | null;
  sharpSessionCompleted?: boolean;
  wasCleanMatchWeek?: boolean;
  derbyContribution?: number;
}

export function evaluateNoticeboardProgress(
  save: SaveData,
  clubs: Club[],
  input: NoticeboardEvaluationInput,
  rng: () => number = Math.random,
): { player: PlayerState; updateNote: string | null; rotated: boolean } {
  let player = { ...save.player };
  let mission = player.noticeboardMission
    ? { ...player.noticeboardMission }
    : generateNoticeboardMission(save, clubs, rng);

  let delta = 0;
  if (mission.metric === 'GOALS' && input.goalsScored) delta = input.goalsScored;
  if (mission.metric === 'ASSISTS' && input.assistsMade) delta = input.assistsMade;
  if (mission.metric === 'RATING_7_5' && typeof input.matchRating === 'number' && input.matchRating >= 7.5) {
    delta = 1;
  }
  if (mission.metric === 'SHARP_SESSIONS' && input.sharpSessionCompleted) delta = 1;
  if (mission.metric === 'CLEAN_WEEKS' && input.wasCleanMatchWeek) delta = 1;
  if (mission.metric === 'DERBY_POINTS' && input.derbyContribution && input.derbyContribution > 0) {
    delta = input.derbyContribution;
  }

  mission.progress = Math.min(mission.target, mission.progress + delta);
  let updateNote: string | null = null;
  let rotated = false;

  if (mission.progress >= mission.target) {
    mission.status = 'COMPLETED';
    const nextTrust = Math.min(100, player.gafferTrust + (mission.issuer === 'GAFFER' ? 8 : 3));
    const nextFame = clampFame((player.fame ?? 8) + (mission.issuer === 'AGENT' ? 8 : 4));
    const nextHeat = clampHeat((player.heat ?? 0) + 8);
    const cashBonus = mission.metric === 'RATING_7_5' ? 400 : mission.metric === 'GOALS' ? 350 : 250;
    const nextCult = (player.cultHeroPoints ?? 0) + (mission.metric === 'DERBY_POINTS' ? 15 : 6);
    player = {
      ...player,
      gafferTrust: nextTrust,
      approval: nextTrust,
      fame: nextFame,
      heat: nextHeat,
      cash: player.cash + cashBonus,
      cultHeroPoints: nextCult,
      squadRespect: Math.min(100, (player.squadRespect ?? 50) + 5),
      completedMissions: (player.completedMissions ?? 0) + 1,
    };
    updateNote = `NOTICEBOARD CLEARED: ${mission.title} (${mission.rewardText})`;
    player.noticeboardMission = generateNoticeboardMission({ ...save, player }, clubs, rng);
    rotated = true;
  } else if (player.week > mission.deadlineWeek) {
    mission.status = 'FAILED';
    const nextTrust = Math.max(0, player.gafferTrust - 6);
    const nextHeat = clampHeat((player.heat ?? 0) - 6);
    player = {
      ...player,
      gafferTrust: nextTrust,
      approval: nextTrust,
      heat: nextHeat,
      rivalHeat: Math.min(100, player.rivalHeat + (mission.issuer === 'RIVAL' ? 10 : 3)),
    };
    updateNote = `NOTICEBOARD MISSED: ${mission.title} (${mission.consequenceText})`;
    player.noticeboardMission = generateNoticeboardMission({ ...save, player }, clubs, rng);
    rotated = true;
  } else {
    player.noticeboardMission = mission;
    if (delta > 0) {
      const wksLeft = Math.max(0, mission.deadlineWeek - player.week);
      updateNote = `NOTICEBOARD PROGRESS: ${mission.title} (${mission.progress}/${mission.target} · ${wksLeft} wks left)`;
    }
  }

  return { player, updateNote, rotated };
}

const LADDER_TITLES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Academy Trialist',
  2: 'Impact Sub',
  3: 'First-Team Starter',
  4: 'Club Cult Hero',
  5: 'Ballistico Superstar',
};

export function evaluateCareerLadder(player: PlayerState): CareerLadderStatus {
  const apps = player.appearances ?? 0;
  const trust = player.gafferTrust ?? player.approval ?? 45;
  const ga = (player.goals ?? 0) + (player.assists ?? 0);
  const fame = player.fame ?? 8;
  const cult = player.cultHeroPoints ?? 0;
  const avgRating = player.ratedApps > 0 ? player.ratingSum / player.ratedApps : 0;

  let rung: 1 | 2 | 3 | 4 | 5 = 1;
  if (apps >= 1 || trust >= 48) rung = 2;
  if (apps >= 4 && trust >= 58) rung = 3;
  if (apps >= 8 && (cult >= 20 || ga >= 6) && trust >= 65) rung = 4;
  if (apps >= 14 && fame >= 60 && ga >= 12 && avgRating >= 7.2) rung = 5;

  const currentFloor = player.careerLadderRung ?? 1;
  if (currentFloor > rung) {
    rung = currentFloor;
  }

  const nextRung = rung < 5 ? ((rung + 1) as 2 | 3 | 4 | 5) : null;
  const nextRequirements: string[] = [];

  if (nextRung === 2) {
    nextRequirements.push(`Make 1st senior appearance (${Math.min(apps, 1)}/1)`);
    nextRequirements.push(`Reach 48+ Gaffer Trust (${Math.round(trust)}/48)`);
  } else if (nextRung === 3) {
    nextRequirements.push(`Log 4 senior appearances (${Math.min(apps, 4)}/4)`);
    nextRequirements.push(`Hold 58+ Gaffer Trust (${Math.round(trust)}/58)`);
  } else if (nextRung === 4) {
    nextRequirements.push(`Reach 8 appearances (${Math.min(apps, 8)}/8) & 65+ Trust`);
    nextRequirements.push(`Earn 20 Cult Hero pts (${Math.min(cult, 20)}/20) or 6 G+A (${Math.min(ga, 6)}/6)`);
  } else if (nextRung === 5) {
    nextRequirements.push(`Hit 60+ Fame (${Math.min(fame, 60)}/60) & 12 G+A (${Math.min(ga, 12)}/12)`);
    nextRequirements.push(`Hold 7.2+ Avg Rating (${avgRating.toFixed(1)}/7.2) across 14+ apps`);
  }

  return {
    rung,
    title: LADDER_TITLES[rung],
    nextTitle: nextRung ? LADDER_TITLES[nextRung] : null,
    nextRequirements,
    unlockedChant: rung >= 4 || Boolean(player.terraceChant),
  };
}

export function getPinnedDramaSticky(save: SaveData, clubs: Club[]): DramaStickyNote | null {
  const player = save.player;
  const unpaidFine = (player.activeFines ?? []).find((f) => f.status === 'UNPAID');
  if (unpaidFine) {
    return {
      label: 'FINES BOARD',
      text: `Unpaid £${unpaidFine.amount} fine (${unpaidFine.reason}) — settle in Scrapbook before the captain kicks off.`,
      urgent: true,
    };
  }

  if (player.scandalPending) {
    return {
      label: 'FLEET ST. LEAK',
      text: `Paps sat on a Sunday splash: "${player.scandalPending.headline}" — expect heat.`,
      urgent: true,
    };
  }

  if ((player.cursedTrimDays ?? 0) > 0) {
    return {
      label: 'CURSED TRIM',
      text: `Sweeney's clippers did you dirty (${player.cursedTrimDays}d left). Expect dressing-room abuse.`,
      urgent: true,
    };
  }

  const activeGrudge = (player.activeGrudges ?? []).find((g) => !g.resolved);
  if (activeGrudge) {
    return {
      label: 'LIVE DRAMA',
      text: `${activeGrudge.title} — ${activeGrudge.summary}`,
      urgent: activeGrudge.kind === 'tabloid_hunt' || activeGrudge.kind === 'rival_bet',
    };
  }

  const nextFixture = save.fixtures.find((f) => !f.played);
  if (nextFixture?.isDerby) {
    const oppId = nextFixture.homeClubId === player.clubId ? nextFixture.awayClubId : nextFixture.homeClubId;
    const oppName = clubs.find((c) => c.id === oppId)?.name ?? 'Derby Rivals';
    return {
      label: 'DERBY WEEK',
      text: `${oppName} up next — boots cleaned, studs checked, zero excuses on the grass.`,
      urgent: true,
    };
  }

  return null;
}
