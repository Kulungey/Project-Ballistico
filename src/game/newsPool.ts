import newsPoolJson from '../data/news_pool.json';
import type { Club, DailyNewsEntry, LeagueRow, NewsCategory, NewsHistoryItem, SaveData } from './types';
import { formatCompactName } from './systems';

export const NEWS_HISTORY_DAYS = 14;
export const NEWS_FEED_SIZE = 3;

export interface NewsTemplate {
  id: string;
  category: NewsCategory;
  template: string;
}

export interface NewsTokens {
  LEADER: string;
  SECOND_CLUB: string;
  BOTTOM_CLUB: string;
  NEXT_OPP: string;
  RIVAL_CLUB: string;
  RIVAL_NAME: string;
  LAST_RESULT: string;
  WEATHER: string;
  PLAYER_SHORT: string;
}

export const NEWS_POOL: NewsTemplate[] = (newsPoolJson.entries as NewsTemplate[]);

function sortRows(rows: LeagueRow[]): LeagueRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });
}

function clubNameById(clubs: Club[], id: string | undefined): string {
  const found = clubs.find((c) => c.id === id);
  return found?.name ?? clubs[0]?.name ?? 'County FC';
}

export function buildNewsTokens(save: SaveData, clubs: Club[]): NewsTokens {
  const sorted = sortRows(save.league ?? []);
  const leader = clubNameById(clubs, sorted[0]?.clubId);
  const second = clubNameById(clubs, sorted[1]?.clubId ?? sorted[0]?.clubId);
  const bottom = clubNameById(clubs, sorted[sorted.length - 1]?.clubId);

  const nextFix = save.fixtures.find(
    (f) => !f.played && f.dayIndex >= save.player.dayIndex,
  );
  const nextOppId = nextFix
    ? nextFix.homeClubId === save.player.clubId
      ? nextFix.awayClubId
      : nextFix.homeClubId
    : undefined;
  const nextOpp = nextOppId ? clubNameById(clubs, nextOppId) : second;
  const weather = (nextFix?.weather ?? 'DRIZZLE').toLowerCase();

  const rivalClub = clubNameById(clubs, save.player.rival?.clubId);
  const rivalName = save.player.rival?.name ?? 'The league rival';

  const latestStub = save.ticketStubs?.[0];
  const lastResult = latestStub
    ? `${latestStub.score} vs ${latestStub.opponentName}`
    : `${leader}'s quiet pre-season draw`;

  return {
    LEADER: leader,
    SECOND_CLUB: second,
    BOTTOM_CLUB: bottom,
    NEXT_OPP: nextOpp,
    RIVAL_CLUB: rivalClub,
    RIVAL_NAME: rivalName,
    LAST_RESULT: lastResult,
    WEATHER: weather,
    PLAYER_SHORT: formatCompactName(save.player.name),
  };
}

export function resolveNewsTokens(template: string, tokens: NewsTokens): string {
  const replaced = template.replace(/\{([A-Z_]+)\}/g, (_match, key: string) => {
    if (key in tokens) {
      return tokens[key as keyof NewsTokens];
    }
    return '';
  });
  return replaced.replace(/\{[^}]*\}/g, '').replace(/\s{2,}/g, ' ').trim();
}

export function generateDailyNewsFeed(
  save: SaveData,
  clubs: Club[],
  count = NEWS_FEED_SIZE,
  options?: {
    rng?: () => number;
    excludeIds?: string[];
  },
): { entries: DailyNewsEntry[]; recentNews: NewsHistoryItem[]; newsCooldowns: Record<string, number> } {
  const rng = options?.rng ?? Math.random;
  const dayIndex = save.player.dayIndex;
  const targetCount = Math.max(1, Math.min(count, NEWS_POOL.length));
  const existingHistory = Array.isArray(save.recentNews) ? save.recentNews : [];
  const nextCooldowns: Record<string, number> = { ...(save.newsCooldowns ?? {}) };

  // Keep only headlines recorded within the last 14 days
  const activeHistory = existingHistory.filter(
    (item) => dayIndex - item.dayIndex < NEWS_HISTORY_DAYS && dayIndex >= item.dayIndex,
  );
  const blockedIds = new Set(activeHistory.map((item) => item.id));
  for (const [id, expiryDay] of Object.entries(nextCooldowns)) {
    if (expiryDay > dayIndex) blockedIds.add(id);
    else delete nextCooldowns[id];
  }
  for (const id of options?.excludeIds ?? []) {
    blockedIds.add(id);
  }

  const tokens = buildNewsTokens(save, clubs);
  const entries: DailyNewsEntry[] = [];
  const usedCategories = new Set<NewsCategory>();
  const pickedIds = new Set<string>();

  // Inject player's latest press quote as top QUOTE wire item if present
  if (save.lastNewsQuote && save.lastNewsQuote.dayIndex >= dayIndex - 2) {
    entries.push({
      id: save.lastNewsQuote.id,
      dayIndex: save.lastNewsQuote.dayIndex,
      category: save.lastNewsQuote.category,
      text: save.lastNewsQuote.text,
    });
    usedCategories.add(save.lastNewsQuote.category);
    pickedIds.add(save.lastNewsQuote.id);
  }

  // Inject reactive Overhaul spotlight wire (Ballistico Mode / On Tilt / Scandal / National Circus)
  const heat = save.player.heat ?? 0;
  const fame = save.player.fame ?? 8;
  const shortName = tokens.PLAYER_SHORT;
  if (entries.length < targetCount) {
    if (save.player.scandalPending) {
      entries.push({
        id: `reactive_scandal_${dayIndex}`,
        dayIndex,
        category: 'RUMOUR',
        text: `TABLOID WATCH: Fleet Street circling ${shortName} — sources whisper about a £500 fixer scramble.`,
      });
      usedCategories.add('RUMOUR');
    } else if (heat >= 70) {
      entries.push({
        id: `reactive_ballistico_${dayIndex}`,
        dayIndex,
        category: 'RECORD',
        text: `BALLISTICO WATCH: ${shortName} unplayable on the grass — scouts packing the main stand for ${tokens.NEXT_OPP}.`,
      });
      usedCategories.add('RECORD');
    } else if (heat <= -40) {
      entries.push({
        id: `reactive_tilt_${dayIndex}`,
        dayIndex,
        category: 'LOCAL',
        text: `PRESSURE RISING: ${shortName} visibly on tilt in training as ${tokens.NEXT_OPP} loom on Saturday.`,
      });
      usedCategories.add('LOCAL');
    } else if (fame >= 70) {
      entries.push({
        id: `reactive_circus_${dayIndex}`,
        dayIndex,
        category: 'ODDITY',
        text: `NATIONAL CIRCUS: Paparazzi camped outside ${shortName}'s flat — even buying milk makes the back page.`,
      });
      usedCategories.add('ODDITY');
    }
  }

  const remaining = Math.max(0, targetCount - entries.length);
  for (let i = 0; i < remaining; i++) {
    let candidates = NEWS_POOL.filter(
      (item) => !blockedIds.has(item.id) && !pickedIds.has(item.id),
    );
    if (candidates.length === 0) {
      candidates = NEWS_POOL.filter(
        (item) => !pickedIds.has(item.id) && !(options?.excludeIds ?? []).includes(item.id),
      );
    }
    if (candidates.length === 0) {
      candidates = NEWS_POOL.filter((item) => !pickedIds.has(item.id));
    }

    // Prefer variety across categories within a single 3-item card
    const diverse = candidates.filter((item) => !usedCategories.has(item.category));
    const pool = diverse.length > 0 ? diverse : candidates;
    const picked = pool[Math.floor(rng() * pool.length) % pool.length] ?? NEWS_POOL[0];

    pickedIds.add(picked.id);
    blockedIds.add(picked.id);
    usedCategories.add(picked.category);
    nextCooldowns[picked.id] = dayIndex + NEWS_HISTORY_DAYS;

    entries.push({
      id: picked.id,
      dayIndex,
      category: picked.category,
      text: resolveNewsTokens(picked.template, tokens),
    });
  }

  const maxHistoryEntries = Math.max(NEWS_HISTORY_DAYS * NEWS_FEED_SIZE, NEWS_POOL.length);
  const recentNews: NewsHistoryItem[] = [
    ...entries.filter((e) => !e.id.startsWith('quote_')).map((entry) => ({ id: entry.id, dayIndex })),
    ...activeHistory.filter((item) => !pickedIds.has(item.id)),
  ].slice(0, maxHistoryEntries);

  return { entries, recentNews, newsCooldowns: nextCooldowns };
}

export function generateDailyNews(
  save: SaveData,
  clubs: Club[],
  options?: {
    rng?: () => number;
    excludeIds?: string[];
  },
): { entry: DailyNewsEntry; recentNews: NewsHistoryItem[] } {
  const { entries, recentNews } = generateDailyNewsFeed(save, clubs, 1, options);
  return { entry: entries[0], recentNews };
}
