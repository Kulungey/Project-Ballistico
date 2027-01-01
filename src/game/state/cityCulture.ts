import type { Club, MatchTicketStub, PlayerState, StudSetup } from '../types';
import { clampFame } from './fame';
import { clampHeat } from './heat';
import { issueDressingRoomFine } from './scrapbook';

export interface CultureVisitResult {
  ok: boolean;
  player: PlayerState;
  title: string;
  headline: string;
  body: string;
  stamp: string;
  isBad?: boolean;
  isCursedTrim?: boolean;
  soundCue: 'clippers' | 'stamp' | 'buzz' | 'camera' | 'paper';
}

function addStub(player: PlayerState, stub: MatchTicketStub): PlayerState {
  const current = player.matchTicketStubs ?? [];
  return {
    ...player,
    matchTicketStubs: [stub, ...current.filter((s) => s.label !== stub.label)].slice(0, 4),
  };
}

/**
 * Sweeney's Back-Street Barber (£40 Safe Trim or £80 Flash Fade).
 * Clean roll => [+1 CAMERA APPEAL] Match Tag + Fame/Morale.
 * Nat 1 (or hard fail on flash fade) => Viral Cursed Trim + dressing-room fine!
 */
export function visitBackStreetBarber(
  player: PlayerState,
  style: 'SAFE_TRIM' | 'FLASH_FADE',
  rng: () => number = Math.random,
): CultureVisitResult {
  const cost = style === 'FLASH_FADE' ? 80 : 40;
  if (player.age < 18 && player.cash < cost) {
    return {
      ok: false,
      player,
      title: "Sweeney's Back-Street Barber",
      headline: 'SHORT AT THE TILL',
      body: `Sweeney taps the cash-only sign. Need £${cost} (U18 accounts cannot dip below £0).`,
      stamp: 'NO CASH',
      isBad: true,
      soundCue: 'buzz',
    };
  }
  if (player.lastBarberWeek === player.week) {
    return {
      ok: false,
      player,
      title: "Sweeney's Back-Street Barber",
      headline: 'ALREADY TRIMMED THIS WEEK',
      body: 'There is nothing left to fade until next matchweek, son.',
      stamp: 'DONE',
      soundCue: 'paper',
    };
  }

  const roll = Math.floor(rng() * 20) + 1;
  const cursed = roll === 1 || (style === 'FLASH_FADE' && roll <= 4);
  let next: PlayerState = {
    ...player,
    cash: player.cash - cost,
    lastBarberWeek: player.week,
  };

  if (cursed) {
    next = issueDressingRoomFine(next, 'Viral bad fade (Sweeney special)', 100, player.week);
    next = {
      ...next,
      cursedTrimDays: 7,
      rivalHeat: Math.min(100, next.rivalHeat + 10),
      heat: clampHeat((next.heat ?? 0) - 8),
      fame: clampFame((next.fame ?? 8) + 6),
      stats: { ...next.stats, morale: Math.max(10, next.stats.morale - 6) },
      scandalPending: {
        headline: `HAIR-RAISING HORROR: ${player.name.toUpperCase()} STEPS OUT WITH CURSED BACK-STREET TRIM`,
        dayIndex: player.dayIndex,
        fineRisk: 100,
      },
    };
    return {
      ok: true,
      player: next,
      title: "Sweeney's Back-Street Barber",
      headline: `VIRAL CURSED TRIM (d20: ${roll})`,
      body: 'Sweeney sneezed mid-fade and left a crooked tramline across your temple. The squad WhatsApp exploded, the skipper slapped a £100 fine on the board, and a tabloid lens caught you leaving.',
      stamp: 'CURSED TRIM',
      isBad: true,
      isCursedTrim: true,
      soundCue: 'clippers',
    };
  }

  const fameGain = style === 'FLASH_FADE' ? 7 : 3;
  const moraleGain = style === 'FLASH_FADE' ? 6 : 4;
  next = addStub(
    {
      ...next,
      fame: clampFame((next.fame ?? 8) + fameGain),
      heat: clampHeat((next.heat ?? 0) + 5),
      cursedTrimDays: 0,
      stats: { ...next.stats, morale: Math.min(99, next.stats.morale + moraleGain) },
    },
    {
      id: `stub_barber_w${player.week}`,
      label: 'CAMERA APPEAL',
      stat: 'all',
      bonus: 1,
      source: "Sweeney's Back-Street Barber",
      tone: 'gold',
    },
  );

  return {
    ok: true,
    player: next,
    title: "Sweeney's Back-Street Barber",
    headline: `RAZOR-SHARP FADE (d20: ${roll})`,
    body: `Hot towel, crisp parting, zero stray hairs. Earned Match Ticket Stub [+1 CAMERA APPEAL], +${fameGain} Fame, and +${moraleGain} Morale.`,
    stamp: 'FRESH TRIM',
    soundCue: 'clippers',
  };
}

/**
 * The Iron Anchor (Terrace Local Pub, £25 round).
 * Low Fame (<45): locals share gossip => [+1 SCOUTED WEAKNESS] + Cult Hero points.
 * High Fame (>=45): mobbed for selfies + 2 AM kebab/pint press leak risk.
 */
export function visitTerracePub(
  player: PlayerState,
  club: Club | undefined,
  rng: () => number = Math.random,
): CultureVisitResult {
  const cost = 25;
  if (player.age < 18 && player.cash < cost) {
    return {
      ok: false,
      player,
      title: 'The Iron Anchor (Terrace Pub)',
      headline: 'EMPTY POCKETS',
      body: 'Need £25 for a round of lime-and-sodas and a basket of chips.',
      stamp: 'SHORT',
      isBad: true,
      soundCue: 'buzz',
    };
  }
  if (player.lastPubWeek === player.week) {
    return {
      ok: false,
      player,
      title: 'The Iron Anchor (Terrace Pub)',
      headline: 'LANDLORD CALLED TIME',
      body: 'You already showed your face at the Iron Anchor this week. Keep it sensible.',
      stamp: 'CLOSED',
      soundCue: 'paper',
    };
  }

  const fame = player.fame ?? 8;
  let next: PlayerState = {
    ...player,
    cash: player.cash - cost,
    lastPubWeek: player.week,
  };

  if (fame < 45) {
    next = addStub(
      {
        ...next,
        cultHeroPoints: (next.cultHeroPoints ?? 0) + 12,
        stats: { ...next.stats, morale: Math.min(99, next.stats.morale + 5) },
      },
      {
        id: `stub_pub_w${player.week}`,
        label: 'SCOUTED WEAKNESS',
        stat: 'passing',
        bonus: 1,
        source: 'The Iron Anchor Locals',
        tone: 'neutral',
      },
    );
    return {
      ok: true,
      player: next,
      title: 'The Iron Anchor (Terrace Pub)',
      headline: 'TERRACE INTEL & FOLK HERO STATUS',
      body: `Quiet booth with ${club?.name ?? 'club'} regulars who tipped you off on the opposing full-back's weak foot. Loaded Match Stub [+1 SCOUTED WEAKNESS], +12 Cult Hero pts, +5 Morale.`,
      stamp: 'LOCAL HERO',
      soundCue: 'stamp',
    };
  }

  // High fame (>= 45): selfie mob + press leak check
  const leaked = rng() < 0.55;
  if (leaked) {
    next = {
      ...next,
      fame: clampFame(fame + 8),
      cultHeroPoints: (next.cultHeroPoints ?? 0) + 6,
      gafferTrust: Math.max(0, next.gafferTrust - 5),
      approval: Math.max(0, next.gafferTrust - 5),
      scandalPending: {
        headline: `2 AM KEBAB & PINT SNAP OUTSIDE THE IRON ANCHOR`,
        dayIndex: player.dayIndex,
        fineRisk: 150,
      },
    };
    return {
      ok: true,
      player: next,
      title: 'The Iron Anchor (Terrace Pub)',
      headline: 'MOBBED FOR SELFIES — PAPARAZZI LEAK!',
      body: 'Too famous to slip in unnoticed. Fifty fans jammed the bar and a blurry 2 AM kebab-van shot hit Fleet Street. +8 Fame, +6 Cult Hero, -5 Gaffer Trust.',
      stamp: 'EXPOSED',
      isBad: true,
      soundCue: 'camera',
    };
  }

  next = {
    ...next,
    fame: clampFame(fame + 5),
    cultHeroPoints: (next.cultHeroPoints ?? 0) + 10,
    heat: clampHeat((next.heat ?? 0) + 6),
  };
  return {
    ok: true,
    player: next,
    title: 'The Iron Anchor (Terrace Pub)',
    headline: 'ROOF LIFTED OFF THE BOOZER',
    body: 'Signed beer mats for the whole terrace, slipped out the back alley before the paps arrived. +10 Cult Hero pts, +6 Heat, +5 Fame.',
    stamp: 'MAN OF PEOPLE',
    soundCue: 'stamp',
  };
}

/**
 * The Boot Room (Kit Man Ernie).
 * Pick Stud Setup: LONG_STUDS (cancels wet-pitch passing penalty) or BLADES (+1 Pace on dry pitches).
 */
export function visitKitManBootRoom(
  player: PlayerState,
  club: Club | undefined,
  studSetup: StudSetup,
): CultureVisitResult {
  const alreadyVisited = player.lastBootRoomWeek === player.week;
  const next: PlayerState = {
    ...player,
    studSetup,
    lastBootRoomWeek: player.week,
    bootCondition: 'CLEAN',
    teamCohesion: alreadyVisited ? player.teamCohesion : Math.min(100, player.teamCohesion + 3),
    gafferTrust: alreadyVisited ? player.gafferTrust : Math.min(100, player.gafferTrust + 2),
    approval: alreadyVisited ? player.gafferTrust : Math.min(100, player.gafferTrust + 2),
  };

  const studCopy: Record<StudSetup, { label: string; effect: string }> = {
    LONG_STUDS: {
      label: 'LONG METAL STUDS',
      effect: 'Cancels the wet/drizzle passing slip penalty in Match Day rolls.',
    },
    BLADES: {
      label: 'MOULDED SPEED BLADES',
      effect: 'Grants +1 Pace bonus on DRY pitches in Match Day rolls.',
    },
    STANDARD: {
      label: 'STANDARD CLUB ISSUE',
      effect: 'Balanced grip for mixed turf with zero trade-offs.',
    },
  };

  const loreLine =
    club?.stadium
      ? `Ernie wipes down your boots and mutters about the old mud-bath days at ${club.stadium}.`
      : 'Ernie polishes your toes with dubbin and shares a dressing-room tip.';

  return {
    ok: true,
    player: next,
    title: 'The Boot Room (Kit Man Ernie)',
    headline: `FITTED: ${studCopy[studSetup].label}`,
    body: `${studCopy[studSetup].effect} ${loreLine}${alreadyVisited ? '' : ' (+3 Cohesion, +2 Trust)'}`,
    stamp: studSetup === 'LONG_STUDS' ? 'WET GRIP' : studSetup === 'BLADES' ? 'DRY SPEED' : 'BOOTS CLEAN',
    soundCue: 'stamp',
  };
}

/**
 * Fan Podcast / Fanzine Mic (Free).
 * Hype the club or roast a target: Fame, Sponsor cash, Rival heat — risk of Gaffer Hairdryer on fail.
 */
export function recordFanPodcast(
  player: PlayerState,
  angle: 'HYPE_CLUB' | 'ROAST_RIVAL',
  rng: () => number = Math.random,
): CultureVisitResult {
  if (player.lastPodcastWeek === player.week) {
    return {
      ok: false,
      player,
      title: 'Fan Podcast / Fanzine Mic',
      headline: 'EPISODE ALREADY IN THE CAN',
      body: 'The fanzine host is still editing this week’s tape. Come back next week.',
      stamp: 'RECORDED',
      soundCue: 'paper',
    };
  }

  const roll = Math.floor(rng() * 20) + 1;
  let next: PlayerState = {
    ...player,
    lastPodcastWeek: player.week,
  };

  if (angle === 'ROAST_RIVAL') {
    if (roll <= 6) {
      const nextTrust = Math.max(0, next.gafferTrust - 8);
      next = {
        ...next,
        gafferTrust: nextTrust,
        approval: nextTrust,
        fame: clampFame((next.fame ?? 8) + 8),
        rivalHeat: Math.min(100, next.rivalHeat + 14),
        heat: clampHeat((next.heat ?? 0) - 4),
      };
      return {
        ok: true,
        player: next,
        title: 'Fan Podcast / Fanzine Mic',
        headline: `GAFFER HAIRDRYER ALERT (d20: ${roll})`,
        body: 'Your rival impression went nuclear online — and landed straight on the Gaffer’s desk before breakfast. -8 Trust, +14 Rival Heat, +8 Fame.',
        stamp: 'HAIRDRYER',
        isBad: true,
        soundCue: 'buzz',
      };
    }

    next = {
      ...next,
      fame: clampFame((next.fame ?? 8) + 9),
      rivalHeat: Math.min(100, next.rivalHeat + 10),
      heat: clampHeat((next.heat ?? 0) + 8),
      cash: next.cash + 150,
    };
    return {
      ok: true,
      player: next,
      title: 'Fan Podcast / Fanzine Mic',
      headline: `BOX-OFFICE SOUND BITE (d20: ${roll})`,
      body: 'Clip hit 400k shares by tea-time. Local sponsor slipped £150 for the hoodie logo. +9 Fame, +8 Heat, +10 Rival Heat.',
      stamp: 'VIRAL CLIP',
      soundCue: 'stamp',
    };
  }

  // HYPE_CLUB
  next = {
    ...next,
    fame: clampFame((next.fame ?? 8) + 4),
    cultHeroPoints: (next.cultHeroPoints ?? 0) + 8,
    gafferTrust: Math.min(100, next.gafferTrust + 3),
    approval: Math.min(100, next.gafferTrust + 3),
    cash: next.cash + 75,
  };
  return {
    ok: true,
    player: next,
    title: 'Fan Podcast / Fanzine Mic',
    headline: `TERRACE DARLING INTERVIEW (d20: ${roll})`,
    body: 'Praised the away support and backed the lads. £75 appearance fee, +8 Cult Hero pts, +4 Fame, +3 Trust.',
    stamp: 'FAN FAVOURITE',
    soundCue: 'stamp',
  };
}

/**
 * 3-Round Push-Your-Luck High-Low / Dice Pit Casino
 * Double Down vs Cash Out each round with ramping Paparazzi/Hangover risk meter!
 */
export interface PushYourLuckState {
  stake: number;
  round: number; // 1..3
  pot: number;
  riskPct: number; // 15 -> 40 -> 70
  status: 'ACTIVE' | 'WON_MAX' | 'BUSTED' | 'CASHED_OUT';
  lastRoll: number | null;
  lastCall: 'HIGH' | 'LOW' | null;
  log: string[];
}

export function startPushYourLuckGame(
  player: PlayerState,
  stake: number,
): { ok: boolean; player: PlayerState; game: PushYourLuckState | null; error?: string } {
  const cleanStake = Math.max(20, Math.round(stake));
  if (player.age < 18) {
    return {
      ok: false,
      player,
      game: null,
      error: 'UK law blocks U18 players from the Velvet Pitch dice pit. Wait until you turn 18.',
    };
  }
  if (player.cash < cleanStake) {
    return {
      ok: false,
      player,
      game: null,
      error: `Not enough cash for a £${cleanStake} table buy-in.`,
    };
  }

  return {
    ok: true,
    player: {
      ...player,
      cash: player.cash - cleanStake,
      casinoTrips: (player.casinoTrips ?? 0) + 1,
    },
    game: {
      stake: cleanStake,
      round: 1,
      pot: cleanStake,
      riskPct: 18,
      status: 'ACTIVE',
      lastRoll: null,
      lastCall: null,
      log: [`Bought into the Velvet Pitch dice pit for £${cleanStake}. Call HIGH (7-12) or LOW (2-6).`],
    },
  };
}

export function playPushYourLuckStep(
  state: PushYourLuckState,
  call: 'HIGH' | 'LOW',
  rng: () => number = Math.random,
): { game: PushYourLuckState; wonRound: boolean } {
  if (state.status !== 'ACTIVE') return { game: state, wonRound: false };

  const d1 = Math.floor(rng() * 6) + 1;
  const d2 = Math.floor(rng() * 6) + 1;
  const total = d1 + d2;
  const wonRound = call === 'HIGH' ? total >= 7 : total <= 6;

  if (!wonRound) {
    return {
      wonRound: false,
      game: {
        ...state,
        pot: 0,
        status: 'BUSTED',
        lastRoll: total,
        lastCall: call,
        log: [
          `Round ${state.round}: Rolled ${total} (${d1}+${d2}) vs ${call} — HOUSE SWEEPS THE TABLE.`,
          ...state.log,
        ],
      },
    };
  }

  const nextPot = state.pot * 2;
  const nextRisk = Math.min(85, state.riskPct + 24);
  const completedAll = state.round >= 3;

  return {
    wonRound: true,
    game: {
      ...state,
      round: completedAll ? 3 : state.round + 1,
      pot: nextPot,
      riskPct: nextRisk,
      status: completedAll ? 'WON_MAX' : 'ACTIVE',
      lastRoll: total,
      lastCall: call,
      log: [
        `Round ${state.round}: Rolled ${total} (${d1}+${d2}) — ${call} LANDED! Pot now £${nextPot} (Pap Risk ${nextRisk}%).`,
        ...state.log,
      ],
    },
  };
}

export function settlePushYourLuck(
  player: PlayerState,
  state: PushYourLuckState,
  rng: () => number = Math.random,
): { player: PlayerState; summary: string; caughtByPaps: boolean } {
  const caughtByPaps = rng() * 100 < state.riskPct;
  let next: PlayerState = {
    ...player,
    cash: player.cash + state.pot,
    heat: clampHeat((player.heat ?? 0) + (state.pot > 0 ? 8 : -10)),
  };

  if (caughtByPaps) {
    next = issueDressingRoomFine(next, 'Late after casino dice pit', 250, player.week);
    next = {
      ...next,
      fame: clampFame((next.fame ?? 8) + 7),
      gafferTrust: Math.max(0, next.gafferTrust - 6),
      approval: Math.max(0, next.gafferTrust - 6),
      scandalPending: {
        headline: `VELVET PITCH SHAME: ${player.name.toUpperCase()} SPOTTED AT 3 AM DICE TABLE`,
        dayIndex: player.dayIndex,
        fineRisk: 250,
      },
    };
  }

  const summary =
    state.pot > 0
      ? caughtByPaps
        ? `Cashed out £${state.pot}, but a flashbulb popped outside — £250 club fine pinned to the board!`
        : `Pocketed £${state.pot} and slipped out the fire exit unseen. +8 Heat.`
      : caughtByPaps
        ? `Busted £${state.stake} AND caught leaving at 3 AM — £250 fine added to the ledger.`
        : `Busted £${state.stake} at the dice pit. Hood up, straight home to sleep it off.`;

  return { player: next, summary, caughtByPaps };
}
