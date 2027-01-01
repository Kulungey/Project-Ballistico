import type {
  Club,
  Competition,
  ContractVerdictResult,
  GameEvent,
  OutcomeTier,
  PayslipRecord,
  PlayerState,
  PlayerTrait,
  Relationship,
  RollContext,
  SaveData,
  SeasonAwardSummary,
  SquadTier,
  StatKey,
  TransferOffer,
  TrophyRecord,
} from './types';

export const MAX_PLAYER_TRAITS = 5;

export const SCHOLAR_BASE_WAGE = 160;
export const SCHOLAR_DIGS_RENT = 95;
export const SCHOLAR_BUS_KIT = 25;
export const GOAL_BONUS_AMOUNT = 20;
export const OVERDRAFT_FLOOR = -25;
export const TRAINING_SKIP_FINE = 30;
export const GROCERIES_COST = 15;
export const NIGHT_TRAINER_COST = 25;

export const TRAIT_CATALOG: Record<string, PlayerTrait> = {
  cold_blooded: {
    id: 'cold_blooded',
    label: 'Cold-Blooded',
    effectText: '+2 Shooting 75\'+ | -1 Passing 0–30\' & 75\'+ (hero-ball)',
  },
  gutter_hook_runner: {
    id: 'gutter_hook_runner',
    label: 'Gutter-Hook Runner',
    effectText: '+2 Pace counters | -1 Passing at speed & -1 vs low block',
  },
  menacing_aura: {
    id: 'menacing_aura',
    label: 'Menacing Aura',
    effectText: '+1 Duel & morale | -1 Ref/Yellow & neutral media checks',
  },
  glass_hamstring: {
    id: 'glass_hamstring',
    label: 'Glass Hamstring',
    effectText: '-1 Rest recovery | +2 Comeback/Sub burst, +1 Film-Room Passing',
    negative: true,
  },
  karaoke_captain: {
    id: 'karaoke_captain',
    label: 'Karaoke Captain',
    effectText: '+2 Team/Party events | -1 Early-KO Stamina & discipline checks',
  },
  bottle_job: {
    id: 'bottle_job',
    label: 'Bottle Job',
    effectText: '-2 Shooting deciders | +2 Shooting/+1 Form non-deciders, +1 Passing deciders',
    negative: true,
  },
  fusion_virtuoso: {
    id: 'fusion_virtuoso',
    label: 'Fusion Virtuoso',
    effectText: '+1 Passing always | -1 Direct Shooting & aerial/physical duels',
  },
  garage_rock_cool: {
    id: 'garage_rock_cool',
    label: 'Garage-Rock Cool',
    effectText: '+1 Form & post-match | -1 Coach-instruction when trailing',
  },
};

export function isTitleDeciderMatch(
  competition: Competition,
  matchweek: number,
  tableRank: number,
): boolean {
  return competition === 'EPL' && matchweek >= 16 && tableRank >= 1 && tableRank <= 4;
}

export const RECOVERY_LOG_LINE = 'Hamstring feels quiet again. Boots are by the door.';

function isInjuredMoodTag(tag: { id?: string; label?: string }): boolean {
  const id = (tag.id ?? '').toLowerCase();
  const label = (tag.label ?? '').toLowerCase();
  return id === 'injured' || label.includes('injured');
}

function safeInjuryDays(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.floor(num);
}

/**
 * Single source of truth for injuryDays + injured flag synchronization.
 * Handles negative/NaN/undefined legacy values and strips any INJURED mood tag on recovery.
 */
export function normalizeInjuryState(
  player: PlayerState,
  daysDelta = 0,
): { player: PlayerState; cleared: boolean } {
  const baseDays = safeInjuryDays(player.injuryDays);
  const wasInjured = baseDays > 0 || Boolean(player.injured);
  const delta = Number.isFinite(daysDelta) ? Math.trunc(daysDelta) : 0;
  const nextDays = Math.max(0, baseDays + delta);
  const isNowInjured = nextDays > 0;
  const nextMoodTags = isNowInjured
    ? (player.moodTags ?? [])
    : (player.moodTags ?? []).filter((t) => !isInjuredMoodTag(t));
  const cleared = wasInjured && !isNowInjured;

  return {
    player: {
      ...player,
      injuryDays: nextDays,
      injured: isNowInjured,
      moodTags: nextMoodTags,
    },
    cleared,
  };
}

export const PLAYER_FIRST_NAMES: string[] = [
  'Thomas', 'Callum', 'Owen', 'Tariq', 'Declan', 'Liam', 'Mateo', 'Haruto',
  'Kieran', 'Rory', 'Lewis', 'Darius', 'Joel', 'Finn', 'Tomas', 'Nikhil',
  'Charlie', 'Archie', 'Emil', 'George', 'Sander', 'Luca', 'Ellis', 'Noah',
  'Daniel', 'Mason', 'Toby', 'Samir', 'Jonas', 'Ben', 'Alfie', 'Hugo',
];

export const PLAYER_LAST_NAMES: string[] = [
  'Bennett', 'Barton', 'Osei', 'Callaghan', 'Mercer', 'Harrow', 'Lindholm', 'Kowalski',
  'Bellamy', 'Takahashi', 'Solberg', 'Nassar', 'Pritchard', 'Gavin', 'Donnelly', 'Shaw',
  'Bates', 'Keegan', 'Vickers', 'Sutton', 'Fletcher', 'Alder', 'Cromwell', 'Davies',
  'Ward', 'Bramwell', 'Hughes', 'Morrow', 'Kemp', 'Halstead', 'Navarro', 'Benson',
];

const BUDDY_POOL: Array<{ name: string; role: string; quirk: string }> = [
  { name: 'Baz Miller', role: 'Backup Keeper', quirk: 'Hoards spare socks and yellow tape.' },
  { name: 'Kenji Sato', role: 'Deep-Lying Mid', quirk: 'Listens to Japanese fusion on away coaches.' },
  { name: 'Danny Gallagher', role: 'Right Back', quirk: 'Takes post-match darts entirely seriously.' },
  { name: 'Julian Mercer', role: 'Winger', quirk: 'Sighs through wind drills in leather boots.' },
  { name: 'Goro Tanaka', role: 'Club Captain', quirk: 'Settles tactics rows via mournful karaoke.' },
];

const RIVAL_POOL: Array<{ name: string; role: string; quirk: string }> = [
  { name: 'Diego Morales', role: 'Composed #9', quirk: 'Shirt always tucked in; firm handshake.' },
  { name: 'Kieran Holt', role: 'Center-Back', quirk: 'Measures grass height before kickoff.' },
  { name: 'Takumi Mori', role: 'Inverted Winger', quirk: 'Glides cleanly down wet touchlines.' },
  { name: 'Alfie Jenkins', role: 'Target Striker', quirk: 'Claps politely after every throw-in.' },
  { name: 'Soren Lind', role: 'Box-to-Box #8', quirk: 'Zero sweat after seventy-five minutes.' },
];

export function clampAffinity(val: number): number {
  return Math.max(-5, Math.min(5, val));
}

export function clampAffinityScore(val: number): number {
  return Math.max(0, Math.min(100, val));
}

export function affinityToScore(affinity: number): number {
  return clampAffinityScore(Math.round(((affinity + 5) / 10) * 100));
}

export function getBuddyAffinityScore(buddy: Relationship | null | undefined): number {
  if (!buddy) return 0;
  return buddy.affinityScore !== undefined ? buddy.affinityScore : affinityToScore(buddy.affinity);
}

export function getLastName(fullName: string): string {
  const cleaned = fullName.replace(/"[^"]*"/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return (parts[parts.length - 1] ?? '').toLowerCase();
}

export function formatCompactName(fullName: string): string {
  const cleaned = fullName.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Trialist';
  const parts = cleaned.split(' ');
  if (parts.length === 1) return parts[0];
  const initial = parts[0].charAt(0).toUpperCase();
  const surname = parts[parts.length - 1];
  return `${initial}. ${surname}`;
}

export function generateRandomPlayerName(
  rng: () => number = Math.random,
  excludeLastNames: string[] = [],
): string {
  const excluded = new Set(excludeLastNames.map((n) => n.trim().toLowerCase()).filter(Boolean));
  const lastPool = PLAYER_LAST_NAMES.filter((ln) => !excluded.has(ln.toLowerCase()));
  const validLasts = lastPool.length > 0 ? lastPool : PLAYER_LAST_NAMES;
  const first = PLAYER_FIRST_NAMES[Math.floor(rng() * PLAYER_FIRST_NAMES.length) % PLAYER_FIRST_NAMES.length];
  const last = validLasts[Math.floor(rng() * validLasts.length) % validLasts.length];
  return `${first} ${last}`;
}

export function generateBuddyAndRival(
  clubId: string,
  clubs: Club[],
  rng: () => number = Math.random,
  playerName?: string,
): { buddy: Relationship; rival: Relationship } {
  const playerLast = playerName ? getLastName(playerName) : '';
  const validBuddies = BUDDY_POOL.filter((b) => !playerLast || getLastName(b.name) !== playerLast);
  const buddyPool = validBuddies.length > 0 ? validBuddies : BUDDY_POOL;
  const bPick = buddyPool[Math.floor(rng() * buddyPool.length) % buddyPool.length];
  const buddyLast = getLastName(bPick.name);

  const otherClubs = clubs.filter((c) => c.id !== clubId);
  const rivalClub = otherClubs[Math.floor(rng() * otherClubs.length) % otherClubs.length] ?? clubs[0];
  const validRivals = RIVAL_POOL.filter((r) => {
    const last = getLastName(r.name);
    return (!playerLast || last !== playerLast) && last !== buddyLast;
  });
  const rivalPool = validRivals.length > 0 ? validRivals : RIVAL_POOL;
  const rPick = rivalPool[Math.floor(rng() * rivalPool.length) % rivalPool.length];

  return {
    buddy: {
      id: 'buddy_1',
      kind: 'buddy',
      name: bPick.name,
      role: bPick.role,
      clubId,
      affinity: 1,
      affinityScore: 55,
      quirk: bPick.quirk,
      squadStatus: 'BENCH',
      form: 56,
    },
    rival: {
      id: 'rival_1',
      kind: 'rival',
      name: rPick.name,
      role: rPick.role,
      clubId: rivalClub.id,
      affinity: -2,
      affinityScore: 30,
      quirk: rPick.quirk,
      squadStatus: 'STARTING',
      form: 66,
      goals: 1,
      assists: 0,
      appearances: 1,
      ratingSum: 7.2,
    },
  };
}

export function getSquadTier(player: PlayerState): SquadTier {
  const trust = player.approval ?? 48;
  const cohesion = player.teamCohesion ?? 45;
  const form = player.stats.form ?? 52;
  const score = Math.round(trust * 0.48 + cohesion * 0.32 + form * 0.2);
  if (score >= 66) return 'FIRST XI';
  if (score >= 47) return 'ROTATION';
  return 'FRINGE';
}

export function getWeeklyGrossWage(player: PlayerState): number {
  const tier = getSquadTier(player);
  if (tier === 'FIRST XI') return 320;
  if (tier === 'ROTATION') return 220;
  return SCHOLAR_BASE_WAGE;
}

export function buildScholarPayslip(
  player: PlayerState,
  goalBonus: number,
  fines: number,
  interestCharged = 0,
): PayslipRecord {
  const gross = getWeeklyGrossWage(player);
  const net = gross - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT + goalBonus - fines - interestCharged;
  const balanceAfter = Math.max(OVERDRAFT_FLOOR, (player.cash ?? 0) + net);
  return {
    week: player.week,
    gross,
    digs: SCHOLAR_DIGS_RENT,
    busKit: SCHOLAR_BUS_KIT,
    goalBonus,
    fines,
    interestCharged,
    net,
    balanceAfter,
  };
}

export function evaluateContractVerdict(save: SaveData): ContractVerdictResult {
  const { player } = save;
  const avgRating =
    player.ratedApps > 0 ? +(player.ratingSum / player.ratedApps).toFixed(2) : 6.2;
  const score =
    player.approval * 0.42 +
    (player.teamCohesion ?? 45) * 0.22 +
    (avgRating - 5.5) * 14 +
    (player.derbyPoints ?? 0) * 3 +
    player.seasonGoals * 2.5;

  const metrics = {
    managerTrust: player.approval,
    teamCohesion: player.teamCohesion ?? 45,
    avgRating,
    derbyPoints: player.derbyPoints ?? 0,
    goals: player.seasonGoals ?? player.goals,
    assists: player.seasonAssists ?? player.assists,
  };

  if (score >= 58 || (player.approval >= 68 && avgRating >= 6.8)) {
    return {
      verdict: 'PRO_CONTRACT',
      title: 'PRO CONTRACT OFFERED',
      stamp: 'PROMOTED',
      wageOffer: 320,
      summary: 'The gaffer slides a crisp white folder across the scarred desk. First-team squad number and a proper weekly wage.',
      epilogue: 'Outside the reception glass, rain sits quietly on the windscreen. Your Buddy leans against the brick wall holding two paper cups of tea.',
      metrics,
    };
  }

  if (score >= 38 || player.approval >= 42) {
    return {
      verdict: 'LOAN_EXTENSION',
      title: 'LOAN SPELL / EXTENSION',
      stamp: 'EXTENDED',
      wageOffer: 200,
      summary: 'Another twelve months to harden your legs and quiet the doubters. Half a chance beats a bus ticket home.',
      epilogue: 'You sign beside the pencil line, fold the carbon copy into your coat, and walk back past Pitch Three where the linesman is still stacking cones.',
      metrics,
    };
  }

  return {
    verdict: 'RELEASED',
    title: 'RELEASED',
    stamp: 'NOT RENEWED',
    wageOffer: 0,
    summary: 'Three short sentences in a brown envelope and a firm handshake from the academy head. No anger, just the narrow math of youth football.',
    epilogue: 'You take the top deck of the 44 back toward the canal with your boots knotted around your bag strap. Wet streetlamps tick quietly past the glass.',
    metrics,
  };
}

export function hasTrait(player: PlayerState, traitId: string): boolean {
  return (player.traits ?? []).some((t) => t.id === traitId);
}

export function addTraitToPlayer(
  player: PlayerState,
  traitId: string,
): { player: PlayerState; unlocked: PlayerTrait | null } {
  const def = TRAIT_CATALOG[traitId];
  if (!def) return { player, unlocked: null };
  const current = player.traits ?? [];
  if (current.some((t) => t.id === traitId)) return { player, unlocked: null };

  const nextTraits = [...current];
  if (nextTraits.length >= MAX_PLAYER_TRAITS) {
    const negIdx = nextTraits.findIndex((t) => t.negative);
    if (negIdx >= 0 && !def.negative) {
      nextTraits.splice(negIdx, 1);
    } else {
      return { player, unlocked: null };
    }
  }
  nextTraits.push(def);
  return {
    player: { ...player, traits: nextTraits },
    unlocked: def,
  };
}

export function removeTraitFromPlayer(player: PlayerState, traitId: string): PlayerState {
  return {
    ...player,
    traits: (player.traits ?? []).filter((t) => t.id !== traitId),
  };
}

export function getActiveTraitModifier(
  player: PlayerState,
  statKey: StatKey,
  ctx?: RollContext,
): number {
  let bonus = 0;
  const isDecider = ctx?.competition === 'UCL' || Boolean(ctx?.isTitleDecider);
  const isCounter = ctx?.eventId === 'match_counter_attack' || Boolean(ctx?.isCounter);

  // Cold-Blooded: +2 Shooting 75'+ | -1 Tempo/Passing 0–30' & -1 Assist/Passing 75'+
  if (hasTrait(player, 'cold_blooded')) {
    if (statKey === 'shooting' && (ctx?.minute ?? 0) >= 75) bonus += 2;
    if (statKey === 'passing' && ctx?.minute !== undefined && (ctx.minute <= 30 || ctx.minute >= 75)) {
      bonus -= 1;
    }
  }

  // Gutter-Hook Runner: +2 Pace counters | -1 Passing at speed & -1 Shooting vs deep low block
  if (hasTrait(player, 'gutter_hook_runner')) {
    if (statKey === 'pace' && isCounter) bonus += 2;
    if (statKey === 'passing' && isCounter) bonus -= 1;
    if (statKey === 'shooting' && ctx?.isLowBlock) bonus -= 1;
  }

  // Menacing Aura: +1 Duel & morale | -1 Ref/Yellow & neutral media checks
  if (hasTrait(player, 'menacing_aura')) {
    if (
      statKey === 'morale' ||
      ctx?.eventId === 'match_defensive_duel' ||
      ctx?.eventId === 'goofy_laundry_ambush' ||
      ctx?.eventId === 'yakuza_laundry_bin_ambush' ||
      ctx?.isPhysicalDuel
    ) {
      bonus += 1;
    }
    if (ctx?.isRefCheck || ctx?.isYellowCheck) bonus -= 1;
    if (ctx?.isPresser && statKey === 'morale') bonus -= 1;
  }

  // Glass Hamstring: -1 Rest recovery (in engine.ts) | +2 Sub/Comeback burst, +1 Film-Room Passing & Comeback Interview
  if (hasTrait(player, 'glass_hamstring')) {
    if ((statKey === 'pace' || statKey === 'shooting') && (ctx?.isSubAppearance || ctx?.isComebackMatch)) {
      bonus += 2;
    }
    if (statKey === 'passing') bonus += 1;
    if (ctx?.isComebackInterview && statKey === 'morale') bonus += 1;
  }

  // Fusion Virtuoso: +1 Passing always | -1 Direct Shooting & aerial/physical duels
  if (hasTrait(player, 'fusion_virtuoso')) {
    if (statKey === 'passing') bonus += 1;
    if (statKey === 'shooting' && (ctx?.isDirectShot || ctx?.eventId === 'match_one_on_one')) bonus -= 1;
    if (ctx?.isAerial || ctx?.isPhysicalDuel) bonus -= 1;
  }

  // Garage-Rock Cool: +1 Form & post-match | -1 Coach-instruction when trailing
  if (hasTrait(player, 'garage_rock_cool')) {
    if (statKey === 'form' || ctx?.eventSubtype === 'post_match') bonus += 1;
    if (ctx?.isTrailing && ctx?.isCoachInstruction) bonus -= 1;
  }

  // Karaoke Captain: +2 party/pre-match/social | -1 Early-KO Stamina & discipline checks
  if (hasTrait(player, 'karaoke_captain')) {
    if (ctx?.eventSubtype === 'party' || ctx?.eventSubtype === 'pre_match' || ctx?.isSocial) bonus += 2;
    if (statKey === 'stamina' && ctx?.isEarlyKickoff) bonus -= 1;
    if (ctx?.isAuthorityCheck) bonus -= 1;
  }

  // Bottle Job: -2 Shooting in deciders | +2 Shooting & +1 Form non-deciders, +1 Passing in deciders
  if (hasTrait(player, 'bottle_job')) {
    if (isDecider) {
      if (statKey === 'shooting') bonus -= 2;
      if (statKey === 'passing') bonus += 1;
    } else if (ctx?.competition === 'EPL' || ctx?.competition === 'UEL') {
      if (statKey === 'shooting') bonus += 2;
      if (statKey === 'form') bonus += 1;
    }
  }

  return bonus;
}

export function getRivalMatchBonus(player: PlayerState, ctx?: RollContext): number {
  if (!ctx?.isRivalMatch || !player.rival) return 0;
  return player.rival.affinity <= -3 ? 2 : player.rival.affinity >= 3 ? 1 : 0;
}

export function evaluateTraitUnlock(
  player: PlayerState,
  event: GameEvent,
  tier: OutcomeTier,
  rawRoll: number,
  minute?: number,
): { unlocked: PlayerTrait | null; clearedId: string | null } {
  if (rawRoll === 20 && hasTrait(player, 'bottle_job')) {
    return { unlocked: TRAIT_CATALOG.cold_blooded, clearedId: 'bottle_job' };
  }

  if (rawRoll === 20) {
    if (event.id === 'match_one_on_one' || (minute ?? 0) >= 75) {
      return { unlocked: hasTrait(player, 'cold_blooded') ? null : TRAIT_CATALOG.cold_blooded, clearedId: null };
    }
    if (event.id === 'match_counter_attack' || event.id === 'goofy_boxy_hatchback') {
      return { unlocked: hasTrait(player, 'gutter_hook_runner') ? null : TRAIT_CATALOG.gutter_hook_runner, clearedId: null };
    }
    if (
      event.id === 'match_defensive_duel' ||
      event.id === 'goofy_laundry_ambush' ||
      event.id === 'yakuza_laundry_bin_ambush'
    ) {
      return { unlocked: hasTrait(player, 'menacing_aura') ? null : TRAIT_CATALOG.menacing_aura, clearedId: null };
    }
    if (event.id === 'off_party_birthday' || event.id === 'yakuza_empty_bar_ballad') {
      return { unlocked: hasTrait(player, 'karaoke_captain') ? null : TRAIT_CATALOG.karaoke_captain, clearedId: null };
    }
    if (event.id === 'goofy_fusion_physio' || event.id === 'goofy_casiopea_bus') {
      return { unlocked: hasTrait(player, 'fusion_virtuoso') ? null : TRAIT_CATALOG.fusion_virtuoso, clearedId: null };
    }
    return { unlocked: hasTrait(player, 'garage_rock_cool') ? null : TRAIT_CATALOG.garage_rock_cool, clearedId: null };
  }

  if (rawRoll === 1) {
    if (event.subtype === 'match' && !hasTrait(player, 'bottle_job')) {
      return { unlocked: TRAIT_CATALOG.bottle_job, clearedId: null };
    }
    if (event.id === 'goofy_physio_hamstring' || event.subtype === 'home' || event.subtype === 'match') {
      return { unlocked: hasTrait(player, 'glass_hamstring') ? null : TRAIT_CATALOG.glass_hamstring, clearedId: null };
    }
  }

  if (tier === 'success' || tier === 'critical_success') {
    if (event.id === 'goofy_fusion_physio' || event.id === 'goofy_casiopea_bus') {
      return { unlocked: hasTrait(player, 'fusion_virtuoso') ? null : TRAIT_CATALOG.fusion_virtuoso, clearedId: null };
    }
    if (event.id === 'off_party_birthday' || event.id === 'goofy_karaoke_encore' || event.id === 'yakuza_empty_bar_ballad') {
      return { unlocked: hasTrait(player, 'karaoke_captain') ? null : TRAIT_CATALOG.karaoke_captain, clearedId: null };
    }
    if (event.id === 'goofy_indie_boots' || event.id === 'goofy_strokes_tunnel') {
      return { unlocked: hasTrait(player, 'garage_rock_cool') ? null : TRAIT_CATALOG.garage_rock_cool, clearedId: null };
    }
    if (event.id === 'goofy_boxy_hatchback') {
      return { unlocked: hasTrait(player, 'gutter_hook_runner') ? null : TRAIT_CATALOG.gutter_hook_runner, clearedId: null };
    }
    if (event.id === 'goofy_laundry_ambush' || event.id === 'yakuza_laundry_bin_ambush') {
      return { unlocked: hasTrait(player, 'menacing_aura') ? null : TRAIT_CATALOG.menacing_aura, clearedId: null };
    }
  }

  return { unlocked: null, clearedId: null };
}

export function generateTabloidHeadline(params: {
  playerName: string;
  competition: Competition;
  playerGoals: number;
  playerAssists: number;
  playerRating: number;
  playerPlayed: boolean;
  won: boolean;
  gotRed: boolean;
  gotYellow: boolean;
  wasSuspended: boolean;
  wasInjured: boolean;
  hasUnderwearTag: boolean;
  opponentName: string;
  isDerby?: boolean;
  rng?: () => number;
}): string {
  const last = params.playerName.split(' ').pop()?.toUpperCase() || 'KID';

  if (params.wasSuspended) return `${last} WATCHES FROM STANDS`;
  if (params.wasInjured) return `${last} ICES IT OUT`;
  if (params.gotRed) return `RED CARD FOR ${last}`;
  if (params.isDerby && params.playerGoals >= 1 && params.won) return `${last} DECIDES THE DERBY`;
  if (params.playerGoals >= 2) return `${last} BAGS A BRACE`;
  if (params.playerGoals >= 1 && params.won) return `${last} SEALS THE POINTS`;
  if (params.playerGoals >= 1) return `${last} ON THE SCORESHEET`;
  if (params.playerAssists >= 1) return `${last} UNLOCKS THE LINE`;
  if (params.playerRating >= 8.0) return `${last} RUNS THE SHOW`;
  if (params.gotYellow) return `${last} TAKES A BOOKING`;
  if (!params.playerPlayed) return `${last} LEFT ON BENCH`;
  if (params.playerRating <= 5.5) return `TOUGH SHIFT FOR ${last}`;
  if (params.hasUnderwearTag) return `${last} KEEPS HIS COOL`;

  const pool = [
    `${last} KEEPS IT SIMPLE`,
    `QUIET SHIFT FOR ${last}`,
    `STEADY NIGHT FOR ${last}`,
  ];
  const rng = params.rng ?? Math.random;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function generateLegacyHeadline(player: PlayerState): string {
  if (player.titles >= 3) return 'FROM SCHOLAR TO IMMORTAL';
  if (player.titles >= 1 && player.goals >= 20) return 'TITLE-WINNING LOCAL ICON';
  if (player.goals >= 15) return 'DEADPAN CULT STRIKER RETIRES';
  if (player.trophies.length >= 2) return 'SILVERWARE AND KARAOKE LEGACY';
  if (hasTrait(player, 'glass_hamstring')) return 'ICE PACK FINALLY RETIRED';
  if (player.appearances <= 3) return 'BRIEF PRO ODYSSEY COMPLETE';
  return 'HONEST SHIFT, FULL TIME';
}

export function evaluateSeasonAwards(
  save: SaveData,
  finalRank: number,
  clubName: string,
): SeasonAwardSummary {
  const { player, league } = save;
  const awards: TrophyRecord[] = [];
  const s = player.season;

  if (finalRank === 1) {
    awards.push({
      season: s,
      id: `s${s}_title`,
      title: 'League Champion',
      detail: `Finished top with ${clubName}`,
    });
  }

  if (player.seasonGoals >= 6) {
    awards.push({
      season: s,
      id: `s${s}_boot`,
      title: 'Golden Boot',
      detail: `${player.seasonGoals} goals in Season ${s}`,
    });
  }

  if (player.age <= 22 && (player.seasonGoals + player.seasonAssists >= 5 || player.approval >= 75)) {
    awards.push({
      season: s,
      id: `s${s}_byp`,
      title: 'Best Young Player',
      detail: `Breakout age-${player.age} campaign`,
    });
  }

  if (awards.length === 0 && (player.moodTags.length > 0 || player.traits.length >= 2 || player.stats.morale >= 72)) {
    awards.push({
      season: s,
      id: `s${s}_cult`,
      title: 'Terrace Favourite',
      detail: 'Quietly backed by the home end',
    });
  }

  const row = league.find((r) => r.clubId === player.clubId);
  const headline =
    finalRank === 1
      ? `${clubName.toUpperCase()} LIFT THE TITLE`
      : awards.some((a) => a.title === 'Golden Boot')
        ? `${player.name.toUpperCase()} TAKES GOLDEN BOOT`
        : `SEASON ${s} ENDS AT #${finalRank}`;

  return {
    season: s,
    clubName,
    finishPosition: finalRank,
    points: row?.points ?? 0,
    awards,
    headline,
  };
}

export function generateTransferOffers(
  player: PlayerState,
  clubs: Club[],
): TransferOffer[] {
  const currentClub = clubs.find((c) => c.id === player.clubId) ?? clubs[0];
  const higher = [...clubs]
    .filter((c) => c.id !== currentClub.id && c.reputation >= currentClub.reputation + 2)
    .sort((a, b) => b.reputation - a.reputation)[0];
  const fallbackHigh = [...clubs]
    .filter((c) => c.id !== currentClub.id)
    .sort((a, b) => b.reputation - a.reputation)[0];
  const stepUpClub = higher ?? fallbackHigh;

  const midClub = [...clubs]
    .filter((c) => c.id !== currentClub.id && c.id !== stepUpClub.id)
    .sort((a, b) => a.reputation - b.reputation)[0];

  const offers: TransferOffer[] = [
    {
      id: `stay_${currentClub.id}`,
      kind: 'stay',
      clubId: currentClub.id,
      title: `Stay at ${currentClub.name}`,
      pitch: 'Keep your locker and bank a +10 Manager Trust loyalty bump.',
      approvalDelta: 10,
      moraleDelta: 4,
      tag: 'LOYALTY +10',
    },
    {
      id: `up_${stepUpClub.id}`,
      kind: 'step_up',
      clubId: stepUpClub.id,
      title: `Move to ${stepUpClub.name}`,
      pitch: `Step up (Rep ${stepUpClub.reputation}). Harder Starting XI threshold, European nights.`,
      approvalDelta: -6,
      moraleDelta: 6,
      tag: stepUpClub.reputation >= 90 ? 'UCL STEP UP' : 'BIGGER CLUB',
    },
  ];

  if (midClub) {
    offers.push({
      id: `mid_${midClub.id}`,
      kind: 'starter',
      clubId: midClub.id,
      title: `Sign for ${midClub.name}`,
      pitch: `Fresh start (Rep ${midClub.reputation}). Guaranteed trust (+14) and calmer press.`,
      approvalDelta: 14,
      moraleDelta: 3,
      tag: 'GUARANTEED XI',
    });
  }

  return offers;
}
