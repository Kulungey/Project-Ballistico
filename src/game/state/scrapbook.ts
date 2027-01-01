import type {
  Club,
  DressingRoomFine,
  PlayerState,
  SaveData,
  ScrapbookCutting,
  SundayBackPageData,
  TerraceChant,
} from '../types';
import { clampFame } from './fame';
import { clampHeat } from './heat';

export const MAX_SCRAPBOOK_CUTTINGS = 12;

export function archiveTabloidCutting(
  player: PlayerState,
  backPage: SundayBackPageData,
  season: number,
  week: number,
): PlayerState {
  const existing = player.scrapbookCuttings ?? [];
  const id = `cut_s${season}_w${week}`;
  const nextCutting: ScrapbookCutting = {
    id,
    season,
    week,
    kicker: backPage.kicker,
    headline: backPage.headline,
    subhead: backPage.subhead,
    scoreline: backPage.scoreline,
    rating: backPage.rating,
    tone: backPage.tone,
  };

  const filtered = existing.filter((c) => c.id !== id);
  const merged = [nextCutting, ...filtered];
  // Prioritize most memorable/recent up to 12 cuttings
  const trimmed = merged.slice(0, MAX_SCRAPBOOK_CUTTINGS);
  return {
    ...player,
    scrapbookCuttings: trimmed,
  };
}

export function generateTerraceChant(player: PlayerState, club: Club | undefined): TerraceChant {
  const parts = player.name.trim().split(/\s+/);
  const surname = (parts[parts.length - 1] || player.name || 'Kid').toUpperCase();
  const clubShort = club?.name ?? 'The Club';
  const roleFlavours: Record<PlayerState['position'], string> = {
    ST: 'Bangs them in from thirty yards out',
    MID: 'Runs the gaff in the pouring rain',
    DEF: 'Crunches strikers in the mud and sleet',
    GK: 'Flies across the stick in the driving rain',
  };
  const signatureLine = roleFlavours[player.position] ?? 'Leaves defenders on their backsides';

  return {
    title: `THE ${surname} TERRACE ANTHEM`,
    lines: [
      `Ohhh ${surname}! He came from nowhere at all,`,
      `${signatureLine},`,
      `Cold rainy Tuesday? He doesn't care at all,`,
      `${clubShort}'s own Ballistico — give him the ball!`,
    ],
    unlockedReason: 'Terrace Cult Status',
    seasonUnlocked: player.season,
    weekUnlocked: player.week,
  };
}

export function maybeUnlockTerraceChant(
  player: PlayerState,
  club: Club | undefined,
  context: {
    ladderRung: 1 | 2 | 3 | 4 | 5;
    wonDerby?: boolean;
    goalsScored?: number;
    assistsMade?: number;
  },
): { player: PlayerState; unlockedNow: boolean } {
  if (player.terraceChant) {
    return { player, unlockedNow: false };
  }

  let reason: string | null = null;
  if ((context.goalsScored ?? 0) >= 3) {
    reason = 'Matchday Hat-Trick Hero';
  } else if (context.wonDerby && ((context.goalsScored ?? 0) > 0 || (context.assistsMade ?? 0) > 0)) {
    reason = 'Derby Day Matchwinner';
  } else if (context.ladderRung >= 4) {
    reason = 'Reached Club Cult Hero';
  }

  if (!reason) {
    return { player, unlockedNow: false };
  }

  const chant = {
    ...generateTerraceChant(player, club),
    unlockedReason: reason,
  };

  return {
    player: {
      ...player,
      terraceChant: chant,
      fame: clampFame((player.fame ?? 8) + 6),
      heat: clampHeat((player.heat ?? 0) + 8),
    },
    unlockedNow: true,
  };
}

export function issueDressingRoomFine(
  player: PlayerState,
  reason: string,
  amount: number,
  week: number,
): PlayerState {
  const existing = player.activeFines ?? [];
  const id = `fine_w${week}_${existing.length + 1}_${Math.abs(amount)}`;
  const fine: DressingRoomFine = {
    id,
    reason,
    amount: Math.max(25, Math.round(amount)),
    week,
    status: 'UNPAID',
  };
  return {
    ...player,
    activeFines: [fine, ...existing].slice(0, 14),
  };
}

export function resolveDressingRoomFine(
  player: PlayerState,
  fineId: string,
  action: 'PAY' | 'REFUSE',
): { player: PlayerState; message: string; ok: boolean } {
  const fines = player.activeFines ?? [];
  const target = fines.find((f) => f.id === fineId);
  if (!target || target.status !== 'UNPAID') {
    return { player, message: 'Fine already settled.', ok: false };
  }

  if (action === 'PAY') {
    const isU18 = player.age < 18;
    if (isU18 && player.cash < target.amount) {
      return {
        player,
        message: `Need £${target.amount} to clear the kitty (U18 accounts cannot go below £0).`,
        ok: false,
      };
    }

    const updatedFines = fines.map((f) =>
      f.id === fineId ? { ...f, status: 'PAID' as const } : f,
    );
    const nextCash = isU18 ? Math.max(0, player.cash - target.amount) : player.cash - target.amount;
    const nextPlayer: PlayerState = {
      ...player,
      cash: nextCash,
      activeFines: updatedFines,
      teamCohesion: Math.min(100, player.teamCohesion + 4),
      squadRespect: Math.min(100, (player.squadRespect ?? 50) + 5),
      stats: {
        ...player.stats,
        morale: Math.min(99, player.stats.morale + 2),
      },
    };
    return {
      player: nextPlayer,
      message: `Dropped £${target.amount} into the captain's fine tin (${target.reason}). Lads applaud — +5 Respect, +4 Cohesion.`,
      ok: true,
    };
  }

  // REFUSE
  const updatedFines = fines.map((f) =>
    f.id === fineId ? { ...f, status: 'REFUSED' as const } : f,
  );
  const nextPlayer: PlayerState = {
    ...player,
    activeFines: updatedFines,
    teamCohesion: Math.max(0, player.teamCohesion - 6),
    squadRespect: Math.max(0, (player.squadRespect ?? 50) - 8),
    rivalHeat: Math.min(100, player.rivalHeat + 8),
    heat: clampHeat((player.heat ?? 0) - 5),
  };
  return {
    player: nextPlayer,
    message: `Refused the £${target.amount} fine (${target.reason}). The skipper pinned your name in red biro — -8 Respect, -6 Cohesion.`,
    ok: true,
  };
}

export interface ScrapbookHonorsSummary {
  bestMatchRating: number;
  derbyWins: number;
  derbyLosses: number;
  completedMissions: number;
  unpaidFinesCount: number;
  totalFinesPaid: number;
  cuttingsCount: number;
  cultHeroPoints: number;
  trophiesCount: number;
  hasChant: boolean;
}

export function getScrapbookHonors(save: SaveData): ScrapbookHonorsSummary {
  const player = save.player;
  const fines = player.activeFines ?? [];
  return {
    bestMatchRating: player.bestMatchRating ?? 0,
    derbyWins: player.derbyWins ?? 0,
    derbyLosses: player.derbyLosses ?? 0,
    completedMissions: player.completedMissions ?? 0,
    unpaidFinesCount: fines.filter((f) => f.status === 'UNPAID').length,
    totalFinesPaid: fines
      .filter((f) => f.status === 'PAID')
      .reduce((acc, f) => acc + f.amount, 0),
    cuttingsCount: (player.scrapbookCuttings ?? []).length,
    cultHeroPoints: player.cultHeroPoints ?? 0,
    trophiesCount: player.trophies.length,
    hasChant: Boolean(player.terraceChant),
  };
}
