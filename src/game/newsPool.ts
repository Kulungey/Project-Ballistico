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

export const NEWS_POOL: NewsTemplate[] = [
  // --- Table-synced Football Wire (14 TABLE + 4 EUROPE) ---
  {
    id: 'wire_title_gap',
    category: 'TABLE',
    template: '{LEADER} sit top while {SECOND_CLUB} hold a quiet video session before training.',
  },
  {
    id: 'wire_title_rain',
    category: 'TABLE',
    template: '{LEADER} refuse to talk about the table. {SECOND_CLUB} insist the season starts in March.',
  },
  {
    id: 'wire_leader_bus',
    category: 'TABLE',
    template: 'The {LEADER} coach arrived twelve minutes early. Nobody on board looked pleased about it.',
  },
  {
    id: 'wire_second_cones',
    category: 'TABLE',
    template: '{SECOND_CLUB} spent forty minutes rehearsing long throw-ins into a brisk headwind.',
  },
  {
    id: 'wire_bottom_mud',
    category: 'TABLE',
    template: '{BOTTOM_CLUB} deny crisis rumours after cancelling a planned team bowling afternoon.',
  },
  {
    id: 'wire_bottom_grass',
    category: 'TABLE',
    template: 'The {BOTTOM_CLUB} manager spent his presser measuring the width of a damp touchline.',
  },
  {
    id: 'wire_bottom_tea',
    category: 'TABLE',
    template: 'Away supporters say {BOTTOM_CLUB} are still offering lukewarm Bovril at half-time.',
  },
  {
    id: 'wire_next_opp_wx',
    category: 'TABLE',
    template: 'Scouts note {NEXT_OPP} struggle with bouncing crosses in {WEATHER} conditions.',
  },
  {
    id: 'wire_next_opp_sheet',
    category: 'TABLE',
    template: '{NEXT_OPP} left two midfielders off yesterday\'s open session sheet without explanation.',
  },
  {
    id: 'wire_next_opp_form',
    category: 'TABLE',
    template: 'Analysts expect a tight midfield scrap when {NEXT_OPP} arrive under {WEATHER} skies.',
  },
  {
    id: 'wire_rival_stat',
    category: 'TABLE',
    template: '{RIVAL_NAME} ({RIVAL_CLUB}) kept their shirt tucked in for ninety straight minutes again.',
  },
  {
    id: 'wire_rival_scout',
    category: 'TABLE',
    template: 'Regional scouts logged {RIVAL_NAME} arriving at {RIVAL_CLUB} with polished metal studs.',
  },
  {
    id: 'wire_last_result',
    category: 'TABLE',
    template: 'Back-page desk still filing quiet notes following {LAST_RESULT}.',
  },
  {
    id: 'wire_player_watch',
    category: 'TABLE',
    template: 'Academy notebook mentions {PLAYER_SHORT} twice under "tidy first touch, minimal fuss."',
  },
  {
    id: 'wire_euro_lisbon',
    category: 'EUROPE',
    template: 'Midweek European desk: away fans in Lisbon waited politely under damp station awnings.',
  },
  {
    id: 'wire_euro_turin',
    category: 'EUROPE',
    template: 'Scouts returning from Turin report fog thick enough to hide both penalty spots.',
  },
  {
    id: 'wire_euro_munich',
    category: 'EUROPE',
    template: 'Travel wire: Munich away allocation sold out before the clubhouse kettle boiled.',
  },
  {
    id: 'wire_euro_milan_madrid',
    category: 'EUROPE',
    template: 'Continental column compares damp Tuesday scraps in Milan with late kickoffs in Madrid.',
  },

  // --- Japanese Jazz Fusion & Record Shop Easter Eggs (8) ---
  {
    id: 'rec_mint_jams',
    category: 'RECORD',
    template: 'The canal record shop has Mint Jams spinning all afternoon. Do not ask the owner for a discount.',
  },
  {
    id: 'rec_seychelles',
    category: 'RECORD',
    template: 'Someone left a turquoise guitar pedal humming beside the clubhouse radiator.',
  },
  {
    id: 'rec_t_square',
    category: 'RECORD',
    template: 'A scuffed T-Square cassette sat on the kit-van dashboard all week without anyone ejecting it.',
  },
  {
    id: 'rec_kadomatsu',
    category: 'RECORD',
    template: 'Late-night Toshiki Kadomatsu basslines drifted out of a parked hatchback near Pitch Three.',
  },
  {
    id: 'rec_may_1982',
    category: 'RECORD',
    template: 'Hand-lettered card in the record shop window simply reads: "LIVE, MAY 21, 1982. ASK QUIETLY."',
  },
  {
    id: 'rec_july_1976',
    category: 'RECORD',
    template: 'Physio room radio picked up a clean 1976 guitar record from nowhere before returning to static.',
  },
  {
    id: 'rec_obi_strip',
    category: 'RECORD',
    template: 'Winger spent twenty minutes explaining why the paper strip on the sleeve adds £18 to the price.',
  },
  {
    id: 'rec_walkman',
    category: 'RECORD',
    template: 'Reserve fullback brought two AA batteries and a silver Walkman instead of a phone to away travel.',
  },

  // --- Yakuza / RGG & Initial D Easter Eggs (8) ---
  {
    id: 'alley_claw_machine',
    category: 'ODDITY',
    template: 'A quiet man in a grey suit with a sharp temper was seen politely clearing out the claw machine on the High Street.',
  },
  {
    id: 'alley_eyepatch_bowling',
    category: 'ODDITY',
    template: 'Local paper reports a man with an eyepatch and a dragon tattoo disputing a bowling tiebreaker at the arcade strip.',
  },
  {
    id: 'alley_hatchback_hairpin',
    category: 'ODDITY',
    template: 'Residents complain a white boxy hatchback took the backstreet hairpin at 2am with the radio loud enough to rattle milk bottles.',
  },
  {
    id: 'alley_pocket_circuit',
    category: 'ODDITY',
    template: 'A bald ex-striker in a burgundy jacket was spotted intensely focused on a charity pocket-circuit race outside the chippy.',
  },
  {
    id: 'alley_traffic_cone',
    category: 'ODDITY',
    template: 'Unconfirmed reports of a massive traffic cone wobbling silently across the arcade car park after closing time.',
  },
  {
    id: 'alley_tofu_van',
    category: 'ODDITY',
    template: 'Corner shop baker insists the early delivery hatch arrived with cold headlights and zero wasted braking.',
  },
  {
    id: 'alley_karaoke_booth',
    category: 'ODDITY',
    template: 'Booth Four at the karaoke strip remained booked from 9pm to midnight for a single mournful ballad on repeat.',
  },
  {
    id: 'alley_vending_glow',
    category: 'ODDITY',
    template: 'Blue vending machine behind the car park dispensed two lukewarm cans for the price of one and dimmed slightly.',
  },

  // --- Mundane Local Oddities (12) ---
  {
    id: 'local_44_bus_swan',
    category: 'LOCAL',
    template: 'The 44 bus is running four minutes late because a swan refused to leave the canal bridge.',
  },
  {
    id: 'local_tea_kitty',
    category: 'LOCAL',
    template: 'Club tea kitty is officially £4 short. Nobody is speaking, but everyone is looking at the assistant coach.',
  },
  {
    id: 'local_keeper_radiator',
    category: 'LOCAL',
    template: 'Reserve keeper claims his gloves only grip properly after drying over the left radiator.',
  },
  {
    id: 'local_physio_lift',
    category: 'LOCAL',
    template: 'Lift to the physio room is out of order again — use the back stairs.',
  },
  {
    id: 'local_left_floodlight',
    category: 'LOCAL',
    template: 'Floodlight tower three flickers every nineteen seconds. Groundsman calls it character.',
  },
  {
    id: 'local_chippy_vinegar',
    category: 'LOCAL',
    template: 'Chippy opposite the north gate ran out of thick-cut salt before 5pm. Mood remains calm.',
  },
  {
    id: 'local_bib_count',
    category: 'LOCAL',
    template: 'Kit man counted eleven yellow bibs and one inexplicably damp green sock on the peg.',
  },
  {
    id: 'local_cat_dugout',
    category: 'LOCAL',
    template: 'A ginger cat slept directly beneath the away dugout heater through two full training blocks.',
  },
  {
    id: 'local_programme_typo',
    category: 'LOCAL',
    template: 'Match programme printed the goalkeeper\'s height in centimetres and his age in stone.',
  },
  {
    id: 'local_corner_flag',
    category: 'LOCAL',
    template: 'Southwest corner flag leans six degrees inland after last week\'s drizzle.',
  },
  {
    id: 'local_laundry_dryer',
    category: 'LOCAL',
    template: 'Training ground dryer still thumps once per spin. Nobody remembers where the wrench went.',
  },
  {
    id: 'local_baker_nod',
    category: 'LOCAL',
    template: 'The corner-shop clerk nodded once at {PLAYER_SHORT} and charged full price for the milk anyway.',
  },
];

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
): { entries: DailyNewsEntry[]; recentNews: NewsHistoryItem[] } {
  const rng = options?.rng ?? Math.random;
  const dayIndex = save.player.dayIndex;
  const targetCount = Math.max(1, Math.min(count, NEWS_POOL.length));
  const existingHistory = Array.isArray(save.recentNews) ? save.recentNews : [];

  // Keep only headlines recorded within the last 14 days
  const activeHistory = existingHistory.filter(
    (item) => dayIndex - item.dayIndex < NEWS_HISTORY_DAYS && dayIndex >= item.dayIndex,
  );
  const blockedIds = new Set(activeHistory.map((item) => item.id));
  for (const id of options?.excludeIds ?? []) {
    blockedIds.add(id);
  }

  const tokens = buildNewsTokens(save, clubs);
  const entries: DailyNewsEntry[] = [];
  const usedCategories = new Set<NewsCategory>();
  const pickedIds = new Set<string>();

  for (let i = 0; i < targetCount; i++) {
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

    entries.push({
      id: picked.id,
      dayIndex,
      category: picked.category,
      text: resolveNewsTokens(picked.template, tokens),
    });
  }

  const maxHistoryEntries = Math.max(NEWS_HISTORY_DAYS * NEWS_FEED_SIZE, NEWS_POOL.length);
  const recentNews: NewsHistoryItem[] = [
    ...entries.map((entry) => ({ id: entry.id, dayIndex })),
    ...activeHistory.filter((item) => !pickedIds.has(item.id)),
  ].slice(0, maxHistoryEntries);

  return { entries, recentNews };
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
