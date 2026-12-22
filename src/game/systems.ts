import type {
  Club,
  Competition,
  GameEvent,
  OutcomeTier,
  PlayerState,
  PlayerTrait,
  Relationship,
  RollContext,
  SaveData,
  SeasonAwardSummary,
  StatKey,
  TransferOffer,
  TrophyRecord,
} from './types';

export const MAX_PLAYER_TRAITS = 5;

export const TRAIT_CATALOG: Record<string, PlayerTrait> = {
  cold_blooded: {
    id: 'cold_blooded',
    label: 'Cold-Blooded',
    effectText: '+2 Shooting in 75’+',
  },
  gutter_hook_runner: {
    id: 'gutter_hook_runner',
    label: 'Gutter-Hook Runner',
    effectText: '+2 Pace on counters',
  },
  menacing_aura: {
    id: 'menacing_aura',
    label: 'Menacing Aura',
    effectText: '+1 Duel & morale rolls',
  },
  glass_hamstring: {
    id: 'glass_hamstring',
    label: 'Glass Hamstring',
    effectText: '-1 Rest recovery, +1 Drama',
    negative: true,
  },
  karaoke_captain: {
    id: 'karaoke_captain',
    label: 'Karaoke Captain',
    effectText: '+2 Morale/App on team events',
  },
  bottle_job: {
    id: 'bottle_job',
    label: 'Bottle Job',
    effectText: '-2 Shooting in UCL/title games',
    negative: true,
  },
  fusion_virtuoso: {
    id: 'fusion_virtuoso',
    label: 'Fusion Virtuoso',
    effectText: '+1 Passing always',
  },
  garage_rock_cool: {
    id: 'garage_rock_cool',
    label: 'Garage-Rock Cool',
    effectText: '+1 Form & post-match checks',
  },
};

const BUDDY_POOL: Array<{ name: string; role: string; quirk: string }> = [
  { name: 'Baz "Two-Left-Feet" Miller', role: 'Backup Keeper', quirk: 'Hoards spare socks & memes' },
  { name: 'Kenji "Slap-Bass" Sato', role: 'Deep-Lying Mid', quirk: 'Casiopea vinyl before every away tie' },
  { name: 'Danny "Darts" Gallagher', role: 'Right Back', quirk: 'Takes post-match darts way too seriously' },
  { name: 'Julian "Leather Boots" Vance', role: 'Winger', quirk: 'Sighs "Is this it?" during wind drills' },
  { name: 'Goro "Shirtless" Tanaka', role: 'Club Captain', quirk: 'Settles tactics rows via karaoke duels' },
];

const RIVAL_POOL: Array<{ name: string; role: string; quirk: string }> = [
  { name: 'Diego "Dio" Morales', role: 'Arrogant #9', quirk: 'Poses dramatically after simple tap-ins' },
  { name: 'Kieran "Napkin VAR" Holt', role: 'Center-Back', quirk: 'Draws TV rectangles at every ref' },
  { name: 'Takumi "Tofu Drift" Mori', role: 'Inverted Winger', quirk: 'Hits impossible touchline gutter overlaps' },
  { name: 'Alfie "Row Z" Jenkins', role: 'Pantomime Striker', quirk: 'Celebrates winning throw-ins like finals' },
  { name: 'Soren "Sun-Blamer" Lind', role: 'Box-to-Box #8', quirk: 'Blames grass length for every turnover' },
];

export function clampAffinity(val: number): number {
  return Math.max(-5, Math.min(5, val));
}

function getLastName(fullName: string): string {
  const cleaned = fullName.replace(/"[^"]*"/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return (parts[parts.length - 1] ?? '').toLowerCase();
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
      quirk: bPick.quirk,
    },
    rival: {
      id: 'rival_1',
      kind: 'rival',
      name: rPick.name,
      role: rPick.role,
      clubId: rivalClub.id,
      affinity: -2,
      quirk: rPick.quirk,
    },
  };
}

export function hasTrait(player: PlayerState, traitId: string): boolean {
  return (player.traits ?? []).some((t) => t.id === traitId);
}

export function addTraitToPlayer(player: PlayerState, traitId: string): { player: PlayerState; unlocked: PlayerTrait | null } {
  const def = TRAIT_CATALOG[traitId];
  if (!def) return { player, unlocked: null };
  const current = player.traits ?? [];
  if (current.some((t) => t.id === traitId)) return { player, unlocked: null };

  // Keep negative traits replaceable when hitting the 5-slot cap, else reject silently
  let nextTraits = [...current];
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

/**
 * Context-aware bonus from earnable Traits & Quirks.
 */
export function getActiveTraitModifier(
  player: PlayerState,
  statKey: StatKey,
  ctx?: RollContext,
): number {
  let bonus = 0;
  if (hasTrait(player, 'cold_blooded') && statKey === 'shooting' && (ctx?.minute ?? 0) >= 75) {
    bonus += 2;
  }
  if (
    hasTrait(player, 'gutter_hook_runner') &&
    statKey === 'pace' &&
    ctx?.eventId === 'match_counter_attack'
  ) {
    bonus += 2;
  }
  if (
    hasTrait(player, 'menacing_aura') &&
    (statKey === 'morale' || ctx?.eventId === 'match_defensive_duel' || ctx?.eventId === 'goofy_laundry_ambush')
  ) {
    bonus += 1;
  }
  if (hasTrait(player, 'fusion_virtuoso') && statKey === 'passing') {
    bonus += 1;
  }
  if (
    hasTrait(player, 'garage_rock_cool') &&
    (statKey === 'form' || ctx?.eventSubtype === 'post_match')
  ) {
    bonus += 1;
  }
  if (
    hasTrait(player, 'karaoke_captain') &&
    (ctx?.eventSubtype === 'party' || ctx?.eventSubtype === 'pre_match')
  ) {
    bonus += 2;
  }
  if (
    hasTrait(player, 'bottle_job') &&
    statKey === 'shooting' &&
    (ctx?.competition === 'UCL' || ctx?.isTitleDecider)
  ) {
    bonus -= 2;
  }
  return bonus;
}

/**
 * Grudge-match modifier when facing your Rival's club!
 */
export function getRivalMatchBonus(player: PlayerState, ctx?: RollContext): number {
  if (!ctx?.isRivalMatch || !player.rival) return 0;
  // Bitter rival (affinity <= -2) fuels high-voltage grit (+1), respected rival (+1)
  return player.rival.affinity <= -3 ? 2 : player.rival.affinity >= 3 ? 1 : 0;
}

/**
 * Decide if a roll/event unlocks a permanent trait or clears Bottle Job.
 */
export function evaluateTraitUnlock(
  player: PlayerState,
  event: GameEvent,
  tier: OutcomeTier,
  rawRoll: number,
  minute?: number,
): { unlocked: PlayerTrait | null; clearedId: string | null } {
  // Nat 20 clears Bottle Job immediately!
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
    if (event.id === 'match_defensive_duel' || event.id === 'goofy_laundry_ambush') {
      return { unlocked: hasTrait(player, 'menacing_aura') ? null : TRAIT_CATALOG.menacing_aura, clearedId: null };
    }
    if (event.id === 'off_party_birthday') {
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
    if (event.id === 'off_party_birthday' || event.id === 'goofy_karaoke_encore') {
      return { unlocked: hasTrait(player, 'karaoke_captain') ? null : TRAIT_CATALOG.karaoke_captain, clearedId: null };
    }
    if (event.id === 'goofy_indie_boots' || event.id === 'goofy_strokes_tunnel') {
      return { unlocked: hasTrait(player, 'garage_rock_cool') ? null : TRAIT_CATALOG.garage_rock_cool, clearedId: null };
    }
    if (event.id === 'goofy_boxy_hatchback') {
      return { unlocked: hasTrait(player, 'gutter_hook_runner') ? null : TRAIT_CATALOG.gutter_hook_runner, clearedId: null };
    }
    if (event.id === 'goofy_laundry_ambush') {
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
  rng?: () => number;
}): string {
  const rng = params.rng ?? Math.random;
  const last = params.playerName.split(' ').pop()?.toUpperCase() || 'KID';

  if (params.wasSuspended) return `RED MIST: ${last} WATCHES FROM ROW Z WITH A PINT`;
  if (params.wasInjured) return `PHYSIO CALL: ${last} SIDELINED AFTER KNOCK SCARE`;
  if (params.gotRed) return `SENT OFF: ${last} SEES RED IN ${params.competition} CHAOS`;
  if (params.hasUnderwearTag) return `BENCHED? NO, ${last} STARS IN UNDERWEAR SAGA`;
  if (params.playerGoals >= 2) return `STARBOY RUNS RIOT: ${last} BAGS BRACE VS ${params.opponentName.toUpperCase()}`;
  if (params.playerGoals >= 1 && params.playerAssists >= 1) return `UNSTOPPABLE ${last} WRECKS ${params.opponentName.toUpperCase()}`;
  if (params.playerGoals >= 1 && params.won) return `ICEMAN ${last} STUNS ${params.opponentName.toUpperCase()}`;
  if (params.playerRating >= 8.0) return `BACK-PAGE HERO: ${last} BOSSES ${params.competition} NIGHT`;
  if (params.gotYellow) return `BOOKED! ${last} WALKS DISCIPLINARY TIGHTROPE`;
  if (!params.playerPlayed) return `FORGOTTEN PROSPECT: ${last} UNUSED IN ${params.competition}`;
  if (params.playerRating <= 5.5) return `SUNDAY LEAGUE FINISH AS ${last} STRUGGLES`;

  const pool = [
    `${last} KEEPS IT SIMPLE ON WET ${params.competition} NIGHT`,
    `SOLID SHIFT: ${last} EARNS POLITE APPLAUSE`,
    `NO DRAMA, JUST VIBES FOR ${last} VS ${params.opponentName.toUpperCase()}`,
  ];
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function generateLegacyHeadline(player: PlayerState): string {
  if (player.titles >= 3) return 'DYNASTY ARCHITECT: FROM ROOKIE TO IMMORTAL';
  if (player.titles >= 1 && player.goals >= 20) return 'BOY WONDER TO TITLE-WINNING ICON';
  if (player.goals >= 15) return 'NET-RIPPING CULT STRIKER CALLS TIME';
  if (player.trophies.length >= 2) return 'SILVERWARE & KARAOKE: A CULT HERO RETIRES';
  if (hasTrait(player, 'glass_hamstring')) return 'PHYSIO ROOM LEGEND FINALLY HANGS UP ICE PACK';
  if (player.appearances <= 3) return 'BLINK AND YOU MISSED IT: BRIEF PRO ODYSSEY';
  return 'BOY WONDER TO BENCH LEGEND';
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
      title: 'Premier League Champion',
      detail: `Lifted the trophy with ${clubName}`,
    });
  }

  // Golden Boot benchmark scales realistically to our 18-matchweek season
  if (player.seasonGoals >= 6) {
    awards.push({
      season: s,
      id: `s${s}_boot`,
      title: 'Golden Boot',
      detail: `${player.seasonGoals} goals in Season ${s}`,
    });
  }

  // Best Young Player (age <= 22 and strong season contribution)
  if (player.age <= 22 && (player.seasonGoals + player.seasonAssists >= 5 || player.approval >= 75)) {
    awards.push({
      season: s,
      id: `s${s}_byp`,
      title: 'Best Young Player',
      detail: `Breakout age-${player.age} campaign`,
    });
  }

  // Cult Hero Trophy (always reachable if you survive chaos with high morale/traits)
  if (awards.length === 0 && (player.moodTags.length > 0 || player.traits.length >= 2 || player.stats.morale >= 72)) {
    awards.push({
      season: s,
      id: `s${s}_cult`,
      title: 'Cult Hero Trophy',
      detail: 'Voted fan favourite for sheer vibes',
    });
  }

  const row = league.find((r) => r.clubId === player.clubId);
  const headline =
    finalRank === 1
      ? `${clubName.toUpperCase()} CHAMPIONS — ${player.name.toUpperCase()} PARADES TROPHY`
      : awards.some((a) => a.title === 'Golden Boot')
        ? `GOLDEN BOOT! ${player.name.toUpperCase()} OUTSCORES ENTIRE LEAGUE`
        : `${player.name.toUpperCase()} WRAPS S${s} AT #${finalRank} — SUMMER OFFERS INBOUND`;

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
      pitch: 'Keep your locker, chase club legend status, and bank a +10 Approval loyalty bump.',
      approvalDelta: 10,
      moraleDelta: 4,
      tag: 'LOYALTY +10 APP',
    },
    {
      id: `up_${stepUpClub.id}`,
      kind: 'step_up',
      clubId: stepUpClub.id,
      title: `Move to ${stepUpClub.name}`,
      pitch: `Big-money step up (Rep ${stepUpClub.reputation}). Harder Starting XI threshold, brighter European lights.`,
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
      pitch: `Mid-table rebuild (Rep ${midClub.reputation}). Guaranteed starter trust (+14 Approval) and less press heat.`,
      approvalDelta: 14,
      moraleDelta: 3,
      tag: 'GUARANTEED XI',
    });
  }

  return offers;
}
