import type { PostMatchDestination } from './types';

export interface PostMatchActionContext {
  won: boolean;
  drew: boolean;
  goalDiff: number;
  rating: number;
  isDerby: boolean;
  gotRed: boolean;
  isInjured: boolean;
  playerGoals: number;
  hasDebtStress: boolean;
  hasTabloidHeat: boolean;
  rivalMatch: boolean;
}

/**
 * Generates 4 context-aware post-match actions tagged with why they appeared.
 */
export function getDynamicPostMatchActions(
  ctx: PostMatchActionContext,
): PostMatchDestination[] {
  const actions: PostMatchDestination[] = [];

  if (ctx.gotRed) {
    actions.push(
      {
        id: 'red_appeal',
        tag: '[RED]',
        label: 'Draft Formal Appeal With Club Secretary',
        subtitle: 'Calmly review the video clip before midnight',
        deltas: { approval: 4, morale: 2 },
        statusGrant: 'in_the_zone',
        outcomeText: 'Quiet room, paused frame, careful handwriting. Trust stops sliding.',
        log: 'Filed a measured disciplinary appeal after full time.',
      },
      {
        id: 'red_dodge_press',
        tag: '[MEDIA]',
        label: 'Dodge Paparazzi Via Back Laundry Exit',
        subtitle: 'Skip the microphones, protect your Composure',
        deltas: { morale: 3, form: 1 },
        pressToneShift: 'HUMILITY',
        quoteTemplate: 'No excuses tonight. Back on the grass Tuesday.',
        outcomeText: 'You slip past two lens flashes and catch the side gate bus unseen.',
        log: 'Avoided post-match press after the red card.',
      },
      {
        id: 'red_vent_buddy',
        tag: '[BUDDY]',
        label: 'Vent to Buddy Over Lukewarm Chips',
        subtitle: 'Steady the locker room before rumors spread',
        deltas: { buddy: 2, cohesion: 3, morale: 3 },
        outcomeText: 'Two forks, one shared box, zero theatrics. Your teammate nods you through it.',
        log: 'Talked through the sending-off quietly with your Buddy.',
      },
      {
        id: 'red_sprints_rain',
        tag: '[GRUDGE]',
        label: 'Hit Extra Sprints in the Rain',
        subtitle: 'Punish your legs to earn back the gaffer',
        deltas: { stamina: -2, pace: 1, approval: 5, form: 2 },
        statusGrant: 'heavy_legs',
        outcomeText: 'Floodlights hum above empty mud. The manager notices from the window.',
        log: 'Ran extra punishment sprints in the rain after the red card.',
      },
    );
    return actions;
  }

  if (ctx.isInjured) {
    actions.push({
      id: 'inj_ice_plunge',
      tag: '[INJURY]',
      label: 'Double Ice Bath & Silence With Physio',
      subtitle: 'Shave recovery time and protect next week',
      deltas: { injuryDays: -1, stamina: 2, approval: 2 },
      statusGrant: 'well_rested',
      outcomeText: 'Cold silence down to the marrow. Swelling sits calmer by evening.',
      log: 'Committed to a long physio ice session after full time.',
    });
  }

  if (ctx.won && ctx.goalDiff >= 3) {
    actions.push({
      id: 'blowout_camera',
      tag: '[BLOWOUT]',
      label: 'Play Up to the Touchline Camera',
      subtitle: 'Chase Media Darling & sponsor heat',
      deltas: { morale: 5, approval: 3, form: 2 },
      statusGrant: 'media_darling',
      pressToneShift: 'MAVERICK',
      quoteTemplate: 'Three goals feels polite. Wait until the away leg.',
      outcomeText: 'Two seconds of straight-faced winking turns into a front-page sidebar.',
      log: 'Dropped a cheeky quote into the tunnel camera after a blowout win.',
    });
  } else if (ctx.won) {
    actions.push({
      id: 'win_karaoke',
      tag: '[WIN]',
      label: 'Team Lounge & Late-Night Karaoke',
      subtitle: 'Turn three points into real squad chemistry',
      deltas: { morale: 4, approval: 3, buddy: 1, cohesion: 4 },
      statusGrant: 'fired_up',
      outcomeText: 'Pasta, bad power ballads, and genuine unity. The captain nods once.',
      log: 'Celebrated the win in the players lounge with dead-serious karaoke.',
    });
  }

  if (!ctx.won && !ctx.drew && ctx.rating <= 5.8) {
    actions.push({
      id: 'bottle_film',
      tag: '[BOTTLE]',
      label: 'Rewatch Every Lost Duel Alone',
      subtitle: 'Fix Sharpness before the gaffer calls you in',
      deltas: { passing: 1, form: 3, morale: -1, approval: 4 },
      statusGrant: 'in_the_zone',
      outcomeText: 'You pause the laptop twelve times on the same lazy touch. Lesson stuck.',
      log: 'Studied full-match tape alone after a tough rating.',
    });
  }

  if (ctx.isDerby || ctx.rivalMatch) {
    actions.push({
      id: 'grudge_stare',
      tag: '[GRUDGE]',
      label: 'Deliver a Deadpan Tunnel Dig',
      subtitle: 'Stoke Rival Heat & print a headline quote',
      deltas: { form: 2, rivalHeat: 14, approval: 1 },
      pressToneShift: 'VILLAIN',
      quoteTemplate: 'Keep the shirt tucked in. See you next month.',
      outcomeText: 'The reporter writes every syllable twice. Rival stares silently.',
      log: 'Traded a deadpan parting line with the rival in the tunnel.',
    });
  }

  if (ctx.hasTabloidHeat) {
    actions.push({
      id: 'media_humble',
      tag: '[MEDIA]',
      label: 'Five Straight Minutes of Boring Cliches',
      subtitle: 'Cool Tabloid Heat and calm the board',
      deltas: { approval: 4, morale: 2 },
      pressToneShift: 'HUMILITY',
      quoteTemplate: 'Taking it one damp Tuesday at a time.',
      outcomeText: 'Reporters yawn and put the notebook away. Pressure eases immediately.',
      log: 'Delivered a textbook humbling interview to cool press heat.',
    });
  }

  // Fill remaining slots up to 4 with smart tactical defaults
  const fallbacks: PostMatchDestination[] = [
    {
      id: 'composure_vinyl',
      tag: '[COMPOSURE]',
      label: 'Quiet Flat & Fusion Guitar Vinyl',
      subtitle: 'Calm Composure & protect Match Sharpness',
      deltas: { passing: 1, form: 2, stamina: 2 },
      statusGrant: 'well_rested',
      outcomeText: 'Crisp slap-bass lines replace crowd noise. Legs wake up ready.',
      log: 'Decompressed quietly at home with tea and 1982 fusion vinyl.',
    },
    {
      id: 'buddy_darts',
      tag: '[BUDDY]',
      label: 'Dead-Serious Darts With Your Mate',
      subtitle: 'Lift Buddy Trust and dressing-room mood',
      deltas: { morale: 5, stamina: -1, buddy: 1, cohesion: 3 },
      outcomeText: 'Three hours of silent darts. Spirits steady, calves mildly stiff.',
      log: 'Played a straight-faced darts leg with squad mates.',
    },
    {
      id: 'media_mixed_zone',
      tag: '[MEDIA]',
      label: 'Stop by the Mixed Zone Mic',
      subtitle: 'Chase headlines (higher press stakes)',
      deltas: { approval: 2, morale: 2, form: 1 },
      statusGrant: ctx.won ? 'media_darling' : 'tabloid_heat',
      pressToneShift: ctx.won ? 'HUMILITY' : 'MAVERICK',
      quoteTemplate: ctx.won
        ? 'Credit to the lads and the groundsman.'
        : 'Ask the referee why the grass stopped rolling.',
      outcomeText: 'A tiny Dictaphone catches one memorable line for tomorrow morning.',
      log: 'Paused in the mixed zone for a post-match quote.',
    },
    {
      id: 'vending_physio',
      tag: '[WIN]',
      label: 'Alley Vending Drink & Cold Plunge',
      subtitle: 'Quick energy flush after ninety minutes',
      deltas: { stamina: 3, form: 2, approval: 2 },
      outcomeText: 'Neon mystery can behind the stand. Legs feel suspiciously fresh.',
      log: 'Did an ice plunge and grabbed a glowing alley tonic.',
    },
  ];

  for (const fb of fallbacks) {
    if (actions.length >= 4) break;
    if (!actions.some((a) => a.id === fb.id)) {
      actions.push(fb);
    }
  }

  return actions.slice(0, 4);
}

/**
 * Calculates live clutch momentum/pressure DC modifier and concise newsprint label.
 */
export function calculateMatchPressureDCAdjustment(params: {
  minute: number;
  scoreDiff: number; // playerGoals - oppGoals
  isAway: boolean;
  isDerby: boolean;
  rivalHeat: number;
}): { dcBonus: number; label: string } {
  const { minute, scoreDiff, isAway, isDerby, rivalHeat } = params;
  let dcBonus = 0;
  const tags: string[] = [];

  if (minute >= 75 && Math.abs(scoreDiff) <= 1) {
    dcBonus += 1;
    tags.push(scoreDiff === 0 ? 'DEADLOCK' : scoreDiff < 0 ? 'CHASING' : 'PROTECTING');
  }
  if (isAway && minute >= 65) {
    dcBonus += 1;
    tags.push('HOSTILE AWAY END');
  } else if (isDerby) {
    tags.push('DERBY HEAT');
  }
  if (rivalHeat >= 70) {
    tags.push('RIVAL HUNTING');
  }

  const scoreWord = scoreDiff > 0 ? `+${scoreDiff}` : scoreDiff < 0 ? `${scoreDiff}` : 'LEVEL';
  return {
    dcBonus: Math.min(2, dcBonus),
    label: `${minute}' — ${scoreWord}${tags.length > 0 ? ` — ${tags.join(' / ')}` : ''}`,
  };
}
