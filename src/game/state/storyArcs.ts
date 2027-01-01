import type {
  GameEvent,
  MatchTicketStub,
  PlayerState,
  RunningGrudge,
  SaveData,
  SundayBackPageData,
} from '../types';
import { getHeatZone } from './heat';
import { getFameTier, getFameValue } from './fame';
import { hasStatus } from '../statuses';

/**
 * Trigger-Only Bangers: fire ONLY when On Tilt, Ballistico, National Circus, broke, or injured.
 */
export const TRIGGER_ONLY_BANGERS: Record<
  'on_tilt' | 'ballistico' | 'national_circus' | 'broke' | 'injured',
  GameEvent
> = {
  on_tilt: {
    id: 'banger_on_tilt_tunnel',
    category: 'off_pitch',
    subtype: 'explore',
    title: 'Red Mist in the Car Park',
    illustration_placeholder: 'FIG. 14 / CAR PARK',
    placeholder_color: '#9e1b1b',
    description:
      'You are On Tilt and every horn sounds personal. A rival pundit leans out of a tinted saloon holding a dictaphone: "Bottling it already, lad?"',
    choices: [
      {
        id: 'tilt_bite',
        label: 'Lean into the window and promise a derby hat-trick',
        stat: 'morale',
        dc: 15,
        riskTag: 'WILDCARD',
        pressToneShift: 'VILLAIN',
        quoteTemplate: 'Save that tape for Sunday morning.',
        outcomes: {
          critical_success: { text: 'Dead-eyed menace. Even the driver swallows hard.', deltas: { morale: 5, form: 3, rivalHeat: 14 }, log: 'Turned On Tilt rage into cold derby fuel.' },
          success: { text: 'Sharp comeback kills the smirk instantly.', deltas: { morale: 3, form: 2, rivalHeat: 8 }, log: 'Refused to flinch under On Tilt bait.' },
          fail: { text: 'Your voice cracks on camera. Signal-red clip hits socials in ten minutes.', deltas: { morale: -4, approval: -4 }, log: 'Bit at car-park bait while On Tilt.' },
          critical_fail: { text: 'You kick a plastic bollard across the puddle. Instant viral meme.', deltas: { morale: -7, approval: -6, cash: -40 }, log: 'Car-park bollard meltdown went viral.' },
        },
      },
      {
        id: 'tilt_breathe',
        label: 'Keep walking, headphones on, reset the pulse',
        stat: 'stamina',
        dc: 10,
        riskTag: 'SAFE',
        outcomes: {
          critical_success: { text: 'Pulse drops straight back into monochrome calm.', deltas: { morale: 4, approval: 3 }, log: 'Walked away clean and cooled Tilt.' },
          success: { text: 'No quote, no scandal, steady breathing.', deltas: { morale: 2, approval: 1 }, log: 'Ignored the pundit car-park ambush.' },
          fail: { text: 'Mutters picked up faintly, minor buzz.', deltas: { morale: -1 }, log: 'Muttered past the car-park mic.' },
          critical_fail: { text: 'You trip on the curb right in front of the bumper.', deltas: { morale: -3, form: -1 }, log: 'Stumbled leaving the car park.' },
        },
      },
    ],
  },
  ballistico: {
    id: 'banger_ballistico_spotlight',
    category: 'off_pitch',
    subtype: 'party',
    title: 'Ballistico Fever on the High Street',
    illustration_placeholder: 'FIG. 15 / HIGH STREET',
    placeholder_color: '#161513',
    description:
      'You are in Ballistico Mode. Kids mimic your celebration outside the barber shop and a sportswear scout waves a matte-black shoebox.',
    choices: [
      {
        id: 'ballistico_show',
        label: 'Keepy-uppy a soggy tennis ball across the pavement',
        stat: 'passing',
        dc: 13,
        riskTag: 'WILDCARD',
        statusOnSuccess: { id: 'fired_up', days: 2 },
        outcomes: {
          critical_success: { text: 'Thirty touches, heel-flick into a bin. Crowd erupts.', deltas: { form: 4, morale: 4, cash: 60 }, log: 'Put on a Ballistico street clinic.' },
          success: { text: 'Smooth touch, big cheers, pocketed an appearance tip.', deltas: { form: 2, morale: 2, cash: 30 }, log: 'Entertained fans in Ballistico Mode.' },
          fail: { text: 'Ball bounces off a lamppost into traffic. Mild chuckle.', deltas: { morale: -1 }, log: 'Scuffed a street trick in front of fans.' },
          critical_fail: { text: 'Clipped a flower pot. Barber yells out the window.', deltas: { morale: -3, cash: -20 }, log: 'Smashed a barber-shop planter.' },
        },
      },
      {
        id: 'ballistico_humble',
        label: 'Nod coolly and sign one shirt before heading to recovery',
        stat: 'morale',
        dc: 10,
        riskTag: 'SAFE',
        outcomes: {
          critical_success: { text: 'Effortless superstar aura. Scout scribbles furiously.', deltas: { approval: 4, morale: 3 }, log: 'Handled Ballistico buzz like a veteran.' },
          success: { text: 'Warm smile, zero wasted legs.', deltas: { approval: 2, stamina: 1 }, log: 'Kept feet on the ground during hot streak.' },
          fail: { text: 'Brief awkward pen smudge.', deltas: { morale: 0 }, log: 'Smudged a marker autograph.' },
          critical_fail: { text: 'Dropped the pen down a storm drain.', deltas: { morale: -2 }, log: 'Lost a fan marker down a drain.' },
        },
      },
    ],
  },
  national_circus: {
    id: 'banger_circus_burner_phone',
    category: 'off_pitch',
    subtype: 'explore',
    title: 'Burner-Phone Whisper Outside the Gym',
    illustration_placeholder: 'FIG. 16 / PAPARAZZI',
    placeholder_color: '#9e1b1b',
    description:
      'National Circus life: a tabloid stringer waves a blurry 2 AM photo from across the road. "Give us a quote on your Rival or we print the grainiest crop."',
    choices: [
      {
        id: 'circus_bluff',
        label: 'Call their bluff with deadpan eye contact',
        stat: 'morale',
        dc: 14,
        riskTag: 'WILDCARD',
        outcomes: {
          critical_success: { text: 'They realize the photo is just your cousin in a tracksuit. Walk away red-faced.', deltas: { morale: 5, approval: 3 }, log: 'Bluffed down a National Circus tabloid stringer.' },
          success: { text: 'No reaction, no headline. They fold.', deltas: { morale: 2, approval: 1 }, log: 'Froze out a paparazzi threat.' },
          fail: { text: 'Blurry shot runs on page three anyway.', deltas: { morale: -3, approval: -3 }, log: 'Tabloid printed a blurry late-night snap.' },
          critical_fail: { text: 'Front-page circus erupts by dawn.', deltas: { morale: -6, approval: -5, cash: -50 }, log: 'National Circus scandal hit every kiosk.' },
        },
      },
      {
        id: 'circus_pivot',
        label: 'Feed them a harmless training-ground line about Saturday',
        stat: 'passing',
        dc: 11,
        riskTag: 'BALANCED',
        outcomes: {
          critical_success: { text: 'They print a glowing tactical feature instead.', deltas: { approval: 4, form: 2 }, log: 'Spun a paparazzi ambush into positive press.' },
          success: { text: 'Boring headline keeps the club secretary smiling.', deltas: { approval: 2 }, log: 'Deflected paparazzi with match talk.' },
          fail: { text: 'Quote gets twisted slightly out of context.', deltas: { morale: -2 }, log: 'Saw a harmless quote spun by tabloids.' },
          critical_fail: { text: 'Headline screams "TEEN STAR SLAMS TACTICS".', deltas: { approval: -5, morale: -3 }, log: 'Backfired quote triggered dressing-room glare.' },
        },
      },
    ],
  },
  broke: {
    id: 'banger_broke_boot_hustle',
    category: 'off_pitch',
    subtype: 'home',
    title: 'Zero Pounds & Worn Studs',
    illustration_placeholder: 'FIG. 17 / EMPTY WALLET',
    placeholder_color: '#161513',
    description:
      'Your card just clicked empty at the bus turnstile. The kit man spots your frayed laces and offers a quiet Saturday boot-cleaning shift for cash.',
    choices: [
      {
        id: 'broke_graft',
        label: 'Scrub ten pairs of senior boots until they shine',
        stat: 'stamina',
        dc: 10,
        riskTag: 'SAFE',
        outcomes: {
          critical_success: { text: 'Captain drops a crisp £45 note in your pocket. Real respect.', deltas: { cash: 45, cohesion: 5, approval: 3 }, log: 'Grafted boot-room shift to fix empty pockets.' },
          success: { text: 'Sore thumbs, clean cash, zero ego.', deltas: { cash: 28, cohesion: 2 }, log: 'Earned £28 scrubbing senior boots.' },
          fail: { text: 'Missed one muddy heel; still pocketed £15.', deltas: { cash: 15, stamina: -2 }, log: 'Scraped £15 in the boot room.' },
          critical_fail: { text: 'Mixed black polish onto white away leather.', deltas: { cash: 5, cohesion: -3 }, log: 'Smudged a senior player’s away boots.' },
        },
      },
    ],
  },
  injured: {
    id: 'banger_injured_physio_gamble',
    category: 'off_pitch',
    subtype: 'home',
    title: 'Cold Table & The Rush-Back Whisper',
    illustration_placeholder: 'FIG. 18 / PHYSIO ROOM',
    placeholder_color: '#9e1b1b',
    description:
      'Ice packs hiss on your calf while the reserve striker scores twice outside the window. The physio taps your knee: "Rest properly, or strap it tight and gamble Saturday."',
    choices: [
      {
        id: 'inj_rehab',
        label: 'Commit to full cryo & mobility rehab',
        stat: 'stamina',
        dc: 10,
        riskTag: 'SAFE',
        outcomes: {
          critical_success: { text: 'Swelling vanishes overnight. Recovery shaved cleanly.', deltas: { injuryDays: -2, stamina: 3, approval: 2 }, log: 'Committed to proper rehab and shaved recovery.' },
          success: { text: 'Steady progress on the physio table.', deltas: { injuryDays: -1, stamina: 2 }, log: 'Followed physio rehab protocol.' },
          fail: { text: 'Still stiff, but zero aggravation.', deltas: { morale: 1 }, log: 'Slow day on the treatment table.' },
          critical_fail: { text: 'Cramped stepping off the ice bath.', deltas: { morale: -2 }, log: 'Awkward cramp during rehab.' },
        },
      },
      {
        id: 'inj_rush',
        label: 'Demand heavy tape and rush back for Saturday',
        stat: 'morale',
        dc: 14,
        riskTag: 'WILDCARD',
        outcomes: {
          critical_success: { text: 'Iron will. Gaffer respects the grit and pencils you in.', deltas: { injuryDays: -1, approval: 6, morale: 4 }, log: 'Impressed staff with fierce rush-back attitude.' },
          success: { text: 'Strapped tight and cleared for bench duty.', deltas: { approval: 3, morale: 2 }, log: 'Got taped up for early return.' },
          fail: { text: 'Physio shakes head; calf tightens immediately.', deltas: { injuryDays: 1, morale: -2 }, log: 'Rushed rehab and flared the knock.' },
          critical_fail: { text: 'Tweaked it testing a sprint — longer spell out.', deltas: { injuryDays: 2, morale: -4, approval: -2 }, log: 'Aggravated injury rushing back early.' },
        },
      },
    ],
  },
};

/**
 * Ensures every player always has an active 2-3 week Running Grudge storyline simmering.
 */
export function ensureRunningGrudge(player: PlayerState): RunningGrudge[] {
  const existing = (player.activeGrudges ?? []).filter((g) => !g.resolved);
  if (existing.length > 0) return existing;

  const rivalName = player.rival?.name ?? 'Jamie Vance';
  const starter: RunningGrudge = {
    id: `grudge_rival_bet_w${player.week}`,
    kind: 'rival_bet',
    title: `The £200 Boots Bet vs ${rivalName}`,
    stage: 1,
    maxStages: 3,
    targetName: rivalName,
    summary: `${rivalName} bet the dressing room you will fold before your first derby start.`,
    nextTriggerDay: player.dayIndex + 3,
    resolved: false,
  };
  return [starter];
}

export function buildRunningGrudgeEvent(grudge: RunningGrudge, player: PlayerState): GameEvent {
  const isFinal = grudge.stage >= grudge.maxStages;
  return {
    id: `grudge_evt_${grudge.id}_s${grudge.stage}`,
    category: 'off_pitch',
    subtype: 'explore',
    title: `${grudge.title} (Part ${grudge.stage}/${grudge.maxStages})`,
    illustration_placeholder: `FIG. 19 / RUNNING GRUDGE ${grudge.stage}/${grudge.maxStages}`,
    placeholder_color: isFinal ? '#9e1b1b' : '#161513',
    description: isFinal
      ? `Payoff week: ${grudge.targetName} corners you near the tunnel board in front of the squad. Time to settle this grudge once and for all.`
      : `${grudge.summary} ${grudge.targetName} smirks across the canteen table — the whole locker room is watching your response.`,
    choices: [
      {
        id: 'grudge_escalate',
        label: isFinal ? 'Double the stakes and call them out publicly' : 'Raise the temperature and stare them down',
        stat: 'morale',
        dc: isFinal ? 14 : 12,
        riskTag: 'WILDCARD',
        outcomes: {
          critical_success: {
            text: `${grudge.targetName} blinks first. The entire squad erupts — you own the room.`,
            deltas: { approval: 5, morale: 5, cash: isFinal ? 120 : 0, rivalHeat: 14, form: 2 },
            log: `Won Part ${grudge.stage} of ${grudge.title}.`,
          },
          success: {
            text: `Clean edge won. ${grudge.targetName} mutters and backs off.`,
            deltas: { approval: 3, morale: 3, cash: isFinal ? 60 : 0, rivalHeat: 8 },
            log: `Held the upper hand in ${grudge.title}.`,
          },
          fail: {
            text: `${grudge.targetName} lands the sharper jab. Locker-room laughs sting.`,
            deltas: { morale: -3, approval: -2, rivalHeat: 10 },
            log: `Lost ground in ${grudge.title}.`,
          },
          critical_fail: {
            text: `Gaffer walks in mid-rant and fines you on the spot.`,
            deltas: { morale: -5, approval: -5, cash: -40, rivalHeat: 12 },
            log: `Blew up during ${grudge.title} in front of the manager.`,
          },
        },
      },
      {
        id: 'grudge_pitch_talk',
        label: 'Point at Saturday’s fixture sheet and let the grass decide',
        stat: 'passing',
        dc: 11,
        riskTag: 'SAFE',
        outcomes: {
          critical_success: {
            text: `Ice-cold restraint. Even the captain taps your shoulder.`,
            deltas: { approval: 4, cohesion: 4, form: 2 },
            log: `Turned ${grudge.title} into pure matchday focus.`,
          },
          success: {
            text: `Steady composure keeps the gaffer onside.`,
            deltas: { approval: 2, cohesion: 2 },
            log: `Kept cool during ${grudge.title}.`,
          },
          fail: {
            text: `Comes off slightly quiet; ${grudge.targetName} claims the point.`,
            deltas: { morale: -1 },
            log: `Let ${grudge.targetName} have the last word.`,
          },
          critical_fail: {
            text: `You accidentally knock over a tray turning away.`,
            deltas: { morale: -3, cohesion: -2 },
            log: `Awkward exit during ${grudge.title}.`,
          },
        },
      },
    ],
  };
}

/**
 * Stratified Event Selector:
 * 1) Checks Trigger-Only Bangers (On Tilt, Ballistico, National Circus, Broke, Injured)
 * 2) Checks Due Running Grudge Beats (2-3 week arcs)
 * 3) Falls back to Quick Beat Cards from the unified event pool.
 */
export function pickStratifiedEvent(
  save: SaveData,
  quickPool: GameEvent[],
  rng: () => number = Math.random,
): { event: GameEvent; stratum: 'TRIGGER_BANGER' | 'RUNNING_GRUDGE' | 'QUICK_BEAT'; grudgeId?: string } {
  const p = save.player;
  const lastIds = new Set(save.lastEventIds ?? []);
  const heatZone = getHeatZone(p.heat ?? 0);
  const fameTier = getFameTier(getFameValue(p));

  // Stratum 1: Trigger-Only Bangers
  const triggerCandidates: GameEvent[] = [];
  if (heatZone === 'ON_TILT' && !lastIds.has(TRIGGER_ONLY_BANGERS.on_tilt.id)) {
    triggerCandidates.push(TRIGGER_ONLY_BANGERS.on_tilt);
  }
  if (heatZone === 'BALLISTICO' && !lastIds.has(TRIGGER_ONLY_BANGERS.ballistico.id)) {
    triggerCandidates.push(TRIGGER_ONLY_BANGERS.ballistico);
  }
  if (fameTier === 'NATIONAL_CIRCUS' && !lastIds.has(TRIGGER_ONLY_BANGERS.national_circus.id)) {
    triggerCandidates.push(TRIGGER_ONLY_BANGERS.national_circus);
  }
  if ((p.cash <= 5 || p.financialDistress) && !lastIds.has(TRIGGER_ONLY_BANGERS.broke.id)) {
    triggerCandidates.push(TRIGGER_ONLY_BANGERS.broke);
  }
  if ((p.injuryDays ?? 0) > 0 && !lastIds.has(TRIGGER_ONLY_BANGERS.injured.id)) {
    triggerCandidates.push(TRIGGER_ONLY_BANGERS.injured);
  }

  if (triggerCandidates.length > 0 && rng() < 0.65) {
    return {
      event: triggerCandidates[Math.floor(rng() * triggerCandidates.length)],
      stratum: 'TRIGGER_BANGER',
    };
  }

  // Stratum 2: Running Grudges (2-3 week arcs)
  const dueGrudge = (p.activeGrudges ?? []).find(
    (g) => !g.resolved && p.dayIndex >= g.nextTriggerDay,
  );
  if (dueGrudge) {
    return {
      event: buildRunningGrudgeEvent(dueGrudge, p),
      stratum: 'RUNNING_GRUDGE',
      grudgeId: dueGrudge.id,
    };
  }

  // Stratum 3: Quick Beat Cards (Fame/Heat/Career-Tag gated so mundane popups stay quiet in high drama)
  const unseen = quickPool.filter((e) => !lastIds.has(e.id));
  const basePool = unseen.length > 0 ? unseen : quickPool;
  const highDrama =
    heatZone !== 'STEADY' ||
    fameTier === 'BACK_PAGE' ||
    fameTier === 'NATIONAL_CIRCUS' ||
    (p.careerTags ?? []).some((t) => t === 'casino_rat' || t === 'derby_villain' || t === 'tabloid_darling');
  const gatedPool = highDrama
    ? basePool.filter((e) => e.subtype !== 'home' || e.id.startsWith('exp_'))
    : basePool;
  const pool = gatedPool.length > 0 ? gatedPool : basePool;
  return {
    event: pool[Math.floor(rng() * pool.length) % pool.length] ?? quickPool[0],
    stratum: 'QUICK_BEAT',
  };
}

/**
 * Generates the printed Sunday Back Page tabloid front reacting to midweek stubs,
 * Fame/Casino scandals, Call Your Shot heroics, and Manager/Rival quotes.
 */
export function generateSundayBackPage(params: {
  player: PlayerState;
  homeCode: string;
  awayCode: string;
  homeGoals: number;
  awayGoals: number;
  won: boolean;
  drew: boolean;
  isDerby: boolean;
  playerGoals: number;
  playerAssists: number;
  playerRating: number;
  playerPlayed: boolean;
  gotRed: boolean;
  ballisticoCallsLanded: number;
  ballisticoCallsBottled: number;
  stubsUsed: MatchTicketStub[];
  fameDelta: number;
  heatDelta: number;
  opponentName: string;
}): SundayBackPageData {
  const {
    player,
    homeCode,
    awayCode,
    homeGoals,
    awayGoals,
    won,
    drew,
    isDerby,
    playerGoals,
    playerAssists,
    playerRating,
    playerPlayed,
    gotRed,
    ballisticoCallsLanded,
    ballisticoCallsBottled,
    stubsUsed,
    fameDelta,
    heatDelta,
    opponentName,
  } = params;

  const shortName = player.name.split(' ').slice(-1)[0]?.toUpperCase() || 'KID';
  const hadCasinoScandal =
    Boolean(player.scandalPending) ||
    hasStatus(player, 'casino_hangover') ||
    hasStatus(player, 'paparazzi_circus') ||
    stubsUsed.some((s) => s.label.includes('CIRCUS') || s.label.includes('HEAVY LEGS'));
  const hadPositivePrep = stubsUsed.some((s) => s.bonus > 0);
  const hadCrowdStub = stubsUsed.some((s) => s.label.includes('HOME CROWD') || s.label.includes('VILLAIN'));
  const scoreline = `${homeCode} ${homeGoals} — ${awayGoals} ${awayCode}`;

  let headline = `${shortName} CLOCKS IN AS ${opponentName.toUpperCase()} TEST ENDS ${homeGoals}-${awayGoals}`;
  let subhead = 'Sunday sport desk grades the midweek build-up against ninety loud minutes.';
  let tone: SundayBackPageData['tone'] = 'ink';
  let kicker = isDerby ? 'SUNDAY SPORT · DERBY SPECIAL' : 'SUNDAY SPORT · BACK PAGE EXCLUSIVE';

  if (gotRed || ballisticoCallsBottled > 0 || (hadCasinoScandal && !won)) {
    tone = 'red';
    if (hadCasinoScandal && !won) {
      headline = `CASINO KID ${shortName} BOTTLES ${isDerby ? 'DERBY' : 'BIG'} TEST!`;
      subhead = '2 AM Velvet tables and tabloid glare caught up with heavy legs before the hour mark.';
    } else if (gotRed) {
      headline = `RED MIST! ${shortName} SEES RED AS GAFFER EXPLODES!`;
      subhead = 'Early shower, disciplinary fine looming, and rivals loving every replay.';
    } else {
      headline = `${shortName} GOES BALLISTICO — AND FACE-PLANTS LIVE ON TELLY!`;
      subhead = 'Audacious call backfired spectacularly; meme accounts already printing shirts.';
    }
  } else if (ballisticoCallsLanded > 0 || playerGoals >= 2 || (isDerby && won && playerGoals > 0)) {
    tone = 'gold';
    if (hadCrowdStub) {
      headline = `MOBBED ON HIGH STREET, UNSTOPPABLE ON THE PITCH!`;
      subhead = `${shortName} turned midweek street buzz into pure clinical ruthlessness against ${opponentName}.`;
    } else if (isDerby) {
      headline = `DERBY KING ${shortName} TORCHES ${opponentName.toUpperCase()}!`;
      subhead = `Called the shot under floodlights and delivered (${playerGoals}G ${playerAssists}A · ${playerRating.toFixed(1)} rating).`;
    } else {
      headline = `BALLISTICO! ${shortName} RUNS RIOT IN ${scoreline} THRILLER!`;
      subhead = `Midweek graft paid dividends — scouts frantically underlining the surname.`;
    }
  } else if (won && playerGoals > 0) {
    tone = 'gold';
    headline = `${shortName} STRIKES AS ${opponentName.toUpperCase()} FOLD!`;
    subhead = `Clinical finish and crisp match rating (${playerRating.toFixed(1)}) keep momentum rolling.`;
  } else if (!playerPlayed) {
    tone = 'ink';
    headline = `${shortName} LEFT ON ICE AS ${opponentName.toUpperCase()} CLASH FINISHES ${homeGoals}-${awayGoals}`;
    subhead = 'Watched from the touchline trench coat. Next week’s training ground matters double.';
  } else if (drew) {
    tone = 'ink';
    headline = `HONOURS EVEN (${homeGoals}-${awayGoals}) — ${shortName} KEEPS ENGINE HUMMING`;
    subhead = 'Gritty point earned in awkward grass; nobody blinked twice.';
  }

  const prepVerdict =
    stubsUsed.length === 0
      ? 'MIDWEEK VERDICT: Quiet week with zero Match Ticket stubs loaded — pure raw attributes on the grass.'
      : hadCasinoScandal && tone === 'red'
        ? `MIDWEEK VERDICT: Off-pitch chaos (${stubsUsed.map((s) => s.label).join(', ')}) sabotaged Saturday’s legs.`
        : hadPositivePrep && tone !== 'red'
          ? `MIDWEEK VERDICT: Prep paid off — ${stubsUsed.filter((s) => s.bonus > 0).map((s) => `[+${s.bonus} ${s.label}]`).join(' ')} swung key duels.`
          : `MIDWEEK VERDICT: Mixed ticket (${stubsUsed.map((s) => s.label).join(', ')}) — margins stayed razor thin.`;

  const managerQuote =
    tone === 'red'
      ? `"We talked about discipline all week. Monday 7 AM, bring running shoes." — The Gaffer`
      : tone === 'gold'
        ? `"Kid called his own number and buried it. That’s why we put up with the haircut." — The Gaffer`
        : `"Honest shift. Keep the noise outside the gates and we build." — The Gaffer`;

  const rivalName = player.rival?.name ?? 'Opposition Rival';
  const rivalQuote =
    tone === 'gold'
      ? `"Lucky bounce. Try that at our place next month." — ${rivalName}`
      : tone === 'red'
        ? `"All those headlines and still couldn’t lace my boots." — ${rivalName}`
        : `"Didn’t even notice him on the sheet." — ${rivalName}`;

  return {
    headline,
    subhead,
    kicker,
    scoreline,
    rating: playerPlayed ? Number(playerRating.toFixed(1)) : null,
    prepVerdict,
    managerQuote,
    rivalQuote,
    tone,
    stubsUsed,
    fameDelta,
    heatDelta,
  };
}
