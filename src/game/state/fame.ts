import type {
  CityLocationId,
  FameTier,
  MatchTicketStub,
  PlayerState,
  SponsorDeal,
} from '../types';
import { grantStatus, removeStatus } from '../statuses';
import { addCareerTag, applyHeatDelta, getHeatZone } from './heat';
import { addMatchTicketStub, removeMatchTicketStubById } from './weekPrep';

export const TABLOID_FIXER_COST = 500;

export interface FameTierInfo {
  tier: FameTier;
  label: string;
  min: number;
  max: number;
  cityNote: string;
  tone: 'ink' | 'gold' | 'red';
}

export const FAME_TIERS: FameTierInfo[] = [
  {
    tier: 'UNKNOWN',
    label: 'Nobody',
    min: 0,
    max: 24,
    cityNote: 'Walk the High Street or Velvet Casino totally unnoticed. Zero paparazzi.',
    tone: 'ink',
  },
  {
    tier: 'LOCAL_BUZZ',
    label: 'Local Buzz',
    min: 25,
    max: 44,
    cityNote: 'Kids ask for autographs; local reporters fish for Rival quotes.',
    tone: 'ink',
  },
  {
    tier: 'BACK_PAGE',
    label: 'Back-Page Name',
    min: 45,
    max: 59,
    cityNote: 'Rival fans heckle outside shops. Casino leaks bite harder.',
    tone: 'gold',
  },
  {
    tier: 'NATIONAL_CIRCUS',
    label: 'National Circus',
    min: 60,
    max: 100,
    cityNote: 'Casino is a paparazzi minefield without VIP Pass or Disguise Hoodie.',
    tone: 'red',
  },
];

export const FAME_SPONSORS: SponsorDeal[] = [
  {
    id: 'sp_local_boots',
    name: 'Middlesborough Boot Wax Co.',
    tagline: 'Clean local deal. Modest cash, zero drama.',
    weeklyCash: 45,
    minFame: 20,
    dirty: false,
    dropOnTilt: false,
    dropOnScandal: true,
    fineOnBreach: 40,
  },
  {
    id: 'sp_energy_spark',
    name: 'SPARK-99 Energy Drink',
    tagline: 'Bold monochrome billboards. Drops you if caught On Tilt.',
    weeklyCash: 110,
    minFame: 45,
    dirty: false,
    dropOnTilt: true,
    dropOnScandal: true,
    fineOnBreach: 90,
  },
  {
    id: 'sp_crypto_bookie',
    name: 'Sovereign Offshore Sportsbook',
    tagline: 'Dirty money. Huge weekly payout, brutal breach fine on scandal.',
    weeklyCash: 210,
    minFame: 60,
    dirty: true,
    dropOnTilt: true,
    dropOnScandal: true,
    fineOnBreach: 180,
  },
];

export function clampFame(fame: number): number {
  return Math.max(0, Math.min(100, Math.round(fame)));
}

export function getFameValue(player: Pick<PlayerState, 'fame'>): number {
  return clampFame(player.fame ?? 8);
}

export function getFameTier(fame: number): FameTier {
  const f = clampFame(fame);
  if (f >= 60) return 'NATIONAL_CIRCUS';
  if (f >= 45) return 'BACK_PAGE';
  if (f >= 25) return 'LOCAL_BUZZ';
  return 'UNKNOWN';
}

export function getFameTierInfo(fame: number): FameTierInfo {
  const tier = getFameTier(fame);
  return FAME_TIERS.find((t) => t.tier === tier) ?? FAME_TIERS[0];
}

export function applyFameDelta(player: PlayerState, delta: number): PlayerState {
  return {
    ...player,
    fame: clampFame(getFameValue(player) + delta),
  };
}

export function hasDisguiseProtection(player: PlayerState): boolean {
  return (
    player.equippedItemId === 'stealth_hoodie' ||
    (player.inventory ?? []).includes('stealth_hoodie')
  );
}

export function hasVipCasinoPass(player: PlayerState): boolean {
  return (
    player.equippedItemId === 'vip_backroom_pass' ||
    (player.inventory ?? []).includes('vip_backroom_pass')
  );
}

export interface StreetEncounter {
  id: string;
  location: CityLocationId;
  tier: FameTier;
  kicker: string;
  title: string;
  description: string;
  isAmbush: boolean;
}

export type StreetEncounterApproach = 'play_hero' | 'snap_back' | 'slip_out';

export interface StreetEncounterOutcome {
  player: PlayerState;
  passed: boolean;
  roll?: number;
  dc?: number;
  stamp: 'PEOPLES CHAMP' | 'VILLAIN FUEL' | 'GHOSTED' | 'EXPOSED';
  summary: string;
  headline?: string;
  stubAdded?: MatchTicketStub;
}

/**
 * Generates a reactive Fame-driven encounter on normal City Map trips.
 * Unknown (0-24) walks totally unnoticed. 25-59 triggers Street Encounters. 60-100 triggers National Circus ambushes.
 */
export function rollCityStreetEncounter(
  player: PlayerState,
  location: CityLocationId,
  rng: () => number = Math.random,
): StreetEncounter | null {
  const fame = getFameValue(player);
  const tier = getFameTier(fame);
  if (tier === 'UNKNOWN') return null;

  const disguised = hasDisguiseProtection(player);
  const triggerChance =
    tier === 'NATIONAL_CIRCUS'
      ? disguised
        ? 0.3
        : 0.85
      : tier === 'BACK_PAGE'
        ? disguised
          ? 0.2
          : 0.55
        : disguised
          ? 0.12
          : 0.4;

  if (rng() > triggerChance) return null;

  const locLabel: Record<CityLocationId, string> = {
    high_street: 'High Street Coffee Queue',
    club_lounge: 'Training Ground Car Park Gate',
    canal_records: 'Canal Street Record Counter',
    karaoke_arcade: 'Neon Arcade Alleyway',
    car_park: 'Press-Row Perimeter Fence',
  };

  if (tier === 'NATIONAL_CIRCUS') {
    return {
      id: `circus_${location}_${player.dayIndex}`,
      location,
      tier,
      kicker: 'NATIONAL CIRCUS · STREET AMBUSH',
      title: `Mobbed Outside ${locLabel[location]}`,
      description:
        'Three phones go horizontal at once. A rival ultra shouts your name across the zebra crossing while a tabloid stringer clicks the shutter.',
      isAmbush: true,
    };
  }

  return {
    id: `street_${location}_${player.dayIndex}`,
    location,
    tier,
    kicker: tier === 'BACK_PAGE' ? 'BACK-PAGE NAME · STREET STOP' : 'LOCAL BUZZ · FAN STOP',
    title: `Spotted Near ${locLabel[location]}`,
    description:
      'Kids wave wet matchday programmes for a signature while a local radio producer leans in asking if your Rival is rattle-prone.',
    isAmbush: false,
  };
}

export function resolveStreetEncounterChoice(
  player: PlayerState,
  encounter: StreetEncounter,
  approach: StreetEncounterApproach,
  rng: () => number = Math.random,
  forcedRoll?: number,
): StreetEncounterOutcome {
  const shortName = player.name.split(' ').slice(-1)[0] || player.name;

  if (approach === 'play_hero') {
    const stub: MatchTicketStub = {
      id: `stub_home_crowd_${player.dayIndex}`,
      label: 'HOME CROWD',
      stat: 'all',
      bonus: 1,
      source: 'Signed Autographs in the Rain',
      tone: 'gold',
      detail: '+1 Match Day checks (-2 Stamina from standing in rain)',
    };
    let next = applyFameDelta(player, 6);
    next = applyHeatDelta(next, 6).player;
    next = addMatchTicketStub(next, stub);
    next = {
      ...next,
      stats: {
        ...next.stats,
        stamina: Math.max(15, next.stats.stamina - 2),
        morale: Math.min(99, next.stats.morale + 3),
      },
    };
    if (getFameValue(next) >= 40) {
      next = addCareerTag(next, 'peoples_champ');
    }
    return {
      player: next,
      passed: true,
      stamp: 'PEOPLES CHAMP',
      summary:
        'You sign every soggy programme and pose with a grinning kid. [+1 HOME CROWD] snapped onto Saturday’s Match Ticket (-2 Stamina, +6 Fame).',
      headline: `LOCAL: ${shortName} stays twenty minutes in the drizzle signing programmes. Supporters love it.`,
      stubAdded: stub,
    };
  }

  if (approach === 'snap_back') {
    const scandalHit = encounter.isAmbush || rng() < 0.45;
    let next = applyFameDelta(player, 8);
    next = applyHeatDelta(next, 16).player;
    next = {
      ...next,
      rivalHeat: Math.min(100, (next.rivalHeat ?? 40) + 12),
    };
    if (scandalHit) {
      const badStub: MatchTicketStub = {
        id: `stub_paparazzi_${player.dayIndex}`,
        label: 'PAPARAZZI CIRCUS',
        stat: 'morale',
        bonus: -2,
        source: 'Viral Street Clip',
        tone: 'red',
        detail: '-2 Composure checks on Saturday unless fixed before Sunday',
      };
      next = addMatchTicketStub(next, badStub);
      next = grantStatus(next, 'paparazzi_circus', 2);
      const headline = `BACK PAGE: ${shortName.toUpperCase()} SNAPS AT ULTRAS ON HIGH STREET — VIRAL CLIP EXPLODES!`;
      next = {
        ...next,
        scandalPending: { headline, dayIndex: player.dayIndex, fineRisk: 80 },
      };
      return {
        player: next,
        passed: false,
        stamp: 'EXPOSED',
        summary:
          'Burner phones catch every syllable. Heat surges +16, Rival Ultras furious, and [-2 PAPARAZZI CIRCUS] slams onto your Saturday Match Ticket!',
        headline,
        stubAdded: badStub,
      };
    }

    const villainStub: MatchTicketStub = {
      id: `stub_villain_fuel_${player.dayIndex}`,
      label: 'VILLAIN FUEL',
      stat: 'shooting',
      bonus: 2,
      source: 'Ice-Cold Street Comeback',
      tone: 'gold',
      detail: '+2 Finishing on Saturday from pure villain adrenaline',
    };
    next = addMatchTicketStub(next, villainStub);
    return {
      player: next,
      passed: true,
      stamp: 'VILLAIN FUEL',
      summary:
        'Ice-cold one-liner silences the hecklers. [+2 VILLAIN FUEL] snapped onto Saturday’s Match Ticket (+16 Heat, +8 Fame).',
      headline: `WIRE: ${shortName} shuts down rival hecklers with a five-word smirk.`,
      stubAdded: villainStub,
    };
  }

  // approach === 'slip_out' (D20 stealth/composure check)
  const dc = encounter.isAmbush ? 14 : 11;
  const roll = forcedRoll !== undefined ? forcedRoll : Math.floor(rng() * 20) + 1;
  const composureMod = Math.floor((player.stats.morale - 50) / 8);
  const disguiseMod = hasDisguiseProtection(player) ? 2 : 0;
  const total = roll + composureMod + disguiseMod;
  const passed = roll === 20 || (roll !== 1 && total >= dc);

  if (passed) {
    return {
      player,
      passed: true,
      roll,
      dc,
      stamp: 'GHOSTED',
      summary: `Rolled ${roll} (${total} vs DC ${dc}${disguiseMod > 0 ? ', Hoodie +2' : ''}): Slipped out the service alley unseen. Quiet night preserved.`,
    };
  }

  const badStub: MatchTicketStub = {
    id: `stub_paparazzi_${player.dayIndex}`,
    label: 'PAPARAZZI CIRCUS',
    stat: 'morale',
    bonus: -2,
    source: 'Caught Vaulting Back Alley Gate',
    tone: 'red',
    detail: '-2 Match Day Composure checks',
  };
  let next = addMatchTicketStub(player, badStub);
  next = grantStatus(next, 'paparazzi_circus', 2);
  next = applyHeatDelta(next, -12).player;
  const headline = `TABLOID: ${shortName.toUpperCase()} CAUGHT CLIMBING ALLEY BINS TO DODGE FANS!`;
  next = {
    ...next,
    scandalPending: { headline, dayIndex: player.dayIndex, fineRisk: 60 },
  };
  return {
    player: next,
    passed: false,
    roll,
    dc,
    stamp: 'EXPOSED',
    summary: `Rolled ${roll} (${total} vs DC ${dc}): Trip over a milk crate right in front of the lens. [-2 PAPARAZZI CIRCUS] snapped onto Saturday’s Match Ticket!`,
    headline,
    stubAdded: badStub,
  };
}

/**
 * Checks whether visiting/wagering at the Velvet Casino triggers a High-Fame Paparazzi Ambush.
 * Protected by VIP Backroom Pass or Blackout Disguise Hoodie.
 */
export function checkCasinoPaparazziAmbush(
  player: PlayerState,
  rng: () => number = Math.random,
): {
  ambushed: boolean;
  protectedBy?: string;
  player: PlayerState;
  headline?: string;
  stub?: MatchTicketStub;
} {
  const fame = getFameValue(player);
  const tier = getFameTier(fame);
  if (tier === 'UNKNOWN') {
    return { ambushed: false, player };
  }
  if (hasVipCasinoPass(player)) {
    return { ambushed: false, protectedBy: 'VIP Backroom Pass', player };
  }
  if (hasDisguiseProtection(player) && rng() > 0.25) {
    return { ambushed: false, protectedBy: 'Blackout Disguise Hoodie', player };
  }

  const chance = tier === 'NATIONAL_CIRCUS' ? 0.78 : tier === 'BACK_PAGE' ? 0.42 : 0.18;
  if (rng() > chance) {
    return { ambushed: false, player };
  }

  const shortName = player.name.split(' ').slice(-1)[0] || player.name;
  const headline = `EXPOSED: ${shortName.toUpperCase()} SNAPPED AT 2 AM VELVET CASINO TABLE BEFORE SATURDAY KICKOFF!`;
  const stub: MatchTicketStub = {
    id: `stub_tabloid_circus_${player.dayIndex}`,
    label: 'TABLOID CIRCUS',
    stat: 'all',
    bonus: -2,
    source: '2 AM Casino Paparazzi Ambush',
    tone: 'red',
    detail: '-2 all Match Day checks unless killed by Tabloid Fixer (£500)',
  };

  let next = addMatchTicketStub(player, stub);
  next = grantStatus(next, 'paparazzi_circus', 3);
  next = grantStatus(next, 'tabloid_heat', 3);
  next = applyHeatDelta(next, -18).player;
  next = addCareerTag(next, 'casino_rat');
  const nextTrust = Math.max(0, (next.gafferTrust ?? next.approval) - 6);
  next = {
    ...next,
    approval: nextTrust,
    gafferTrust: nextTrust,
    pendingFines: (next.pendingFines ?? 0) + 50,
    scandalPending: { headline, dayIndex: player.dayIndex, fineRisk: 100 },
  };

  return { ambushed: true, player: next, headline, stub };
}

/**
 * Pays £500 to the Tabloid Fixer to kill pending scandals, wipe Paparazzi Circus status,
 * and rip negative scandal stubs off Saturday's Match Ticket before kickoff.
 */
export function hireTabloidFixer(player: PlayerState): {
  ok: boolean;
  player: PlayerState;
  message: string;
} {
  const hasScandal =
    Boolean(player.scandalPending) ||
    (player.activeStatuses ?? []).some((s) => s.id === 'paparazzi_circus' || s.id === 'tabloid_heat') ||
    (player.matchTicketStubs ?? []).some((st) => st.tone === 'red' && st.label.includes('CIRCUS'));

  if (!hasScandal) {
    return {
      ok: false,
      player,
      message: 'No active tabloid scandal to bury right now. Save your £500.',
    };
  }
  if (player.cash < TABLOID_FIXER_COST) {
    return {
      ok: false,
      player,
      message: `Tabloid Fixer demands £${TABLOID_FIXER_COST} upfront (you have £${player.cash}).`,
    };
  }

  let next = removeStatus(player, 'paparazzi_circus');
  next = removeStatus(next, 'tabloid_heat');
  next = removeMatchTicketStubById(next, 'paparazzi');
  next = removeMatchTicketStubById(next, 'tabloid_circus');
  next = {
    ...next,
    cash: next.cash - TABLOID_FIXER_COST,
    scandalPending: null,
  };

  return {
    ok: true,
    player: next,
    message: `Paid £${TABLOID_FIXER_COST} to the Tabloid Fixer. Negatives wiped, scandal killed before Sunday print!`,
  };
}

/**
 * Signs or audits active sponsor deals (Dirty Sponsors drop/fine you if caught On Tilt or in a Casino scandal).
 */
export function signSponsorDeal(
  player: PlayerState,
  dealId: string,
): { ok: boolean; player: PlayerState; message: string } {
  const deal = FAME_SPONSORS.find((d) => d.id === dealId);
  if (!deal) return { ok: false, player, message: 'Sponsor offer not found.' };
  const fame = getFameValue(player);
  if (fame < deal.minFame) {
    return {
      ok: false,
      player,
      message: `Requires Fame ${deal.minFame}+ (currently ${fame}).`,
    };
  }
  let next: PlayerState = {
    ...player,
    activeSponsor: deal,
    cash: player.cash + Math.round(deal.weeklyCash * 0.5),
  };
  if (deal.dirty) {
    next = applyFameDelta(next, 5);
  }
  return {
    ok: true,
    player: next,
    message: `Signed ${deal.name} (+£${deal.weeklyCash}/wk, £${Math.round(deal.weeklyCash * 0.5)} signing advance).`,
  };
}

export function auditActiveSponsor(player: PlayerState): {
  player: PlayerState;
  breached: boolean;
  note?: string;
} {
  const deal = player.activeSponsor;
  if (!deal) return { player, breached: false };

  const onTilt = getHeatZone(player.heat ?? 0) === 'ON_TILT';
  const hasScandal = Boolean(player.scandalPending);
  const violated = (deal.dropOnTilt && onTilt) || (deal.dropOnScandal && hasScandal);

  if (!violated) return { player, breached: false };

  const next: PlayerState = {
    ...player,
    activeSponsor: null,
    cash: Math.max(-25, player.cash - deal.fineOnBreach),
    pendingFines: (player.pendingFines ?? 0) + Math.round(deal.fineOnBreach * 0.5),
  };
  return {
    player: next,
    breached: true,
    note: `${deal.name} tore up your contract over ${hasScandal ? 'the tabloid scandal' : 'being On Tilt'} (-£${deal.fineOnBreach} clawback)!`,
  };
}
