/**
 * Project Ballistico v0.2.2 — Anti-Repetition & Mega Option Pools
 * - 18-option Tunnel Headspace pool (draws 3 dynamically, never repeating previous match's 3)
 * - 20-option After the Whistle pool (draws 4 contextually, never repeating previous match's 4)
 * - 6-matchweek shuffle-bag + lastSeenWeek[eventId] cooldown picker across all event buckets
 * Plain ASCII stamps only — zero emojis or Unicode suits.
 */

import type {
  EventSubtype,
  GameEvent,
  OriginTraitId,
  PostMatchDestination,
  RivalryTier,
  StatDeltas,
  StatusId,
  WeatherTag,
} from './types';

export const EVENT_COOLDOWN_WEEKS = 6;
export const PRE_MATCH_HEADSPACE_DRAW_COUNT = 3;
export const POST_MATCH_OPTIONS_DRAW_COUNT = 4;

export interface HeadspaceOption {
  id: string;
  tag: string;
  label: string;
  note: string;
  deltas: StatDeltas;
  bonusLabel: string;
  bonusValue: number;
  statusGrant?: StatusId;
  clearStatus?: StatusId;
  trimTabloidDays?: number;
  hardLeaderDelta?: number;
  rivalHeatDelta?: number;
  buddyTrustDelta?: number;
  squadRespectDelta?: number;
  // Context filters / weighting flags
  onlyRivalry?: boolean;
  onlyWeather?: WeatherTag[];
  preferAway?: boolean;
  preferOppMeltdown?: boolean;
  preferUnderdog?: boolean;
}

export const PRE_MATCH_HEADSPACE_POOL: HeadspaceOption[] = [
  {
    id: 'hs_breathing_slow',
    tag: '[CALM]',
    label: 'Keep breathing slow',
    note: 'Steady hands on the first whistle (+1 roll bonus today).',
    deltas: { morale: 1 },
    bonusLabel: 'HEADSPACE CALM',
    bonusValue: 1,
  },
  {
    id: 'hs_tunnel_floor',
    tag: '[GRIT]',
    label: 'Stare at the tunnel floor',
    note: 'Tighter focus for duels and challenges (+1 duels, -1 Stamina).',
    deltas: { form: 2, stamina: -1 },
    bonusLabel: 'HEADSPACE GRIT',
    bonusValue: 1,
  },
  {
    id: 'hs_nod_marker',
    tag: '[EDGE]',
    label: 'Nod once at the marker',
    note: 'Calm confidence before kickoff (+1 gafferTrust vs rival).',
    deltas: { approval: 1 },
    bonusLabel: 'HEADSPACE EDGE',
    bonusValue: 1,
  },
  {
    id: 'hs_lofi_basslines',
    tag: '[LO-FI]',
    label: 'Listen to lo-fi basslines on full blast',
    note: 'Ignores away crowd boos (+1 Composure).',
    deltas: { morale: 1 },
    bonusLabel: 'HEADSPACE LO-FI',
    bonusValue: 1,
    preferAway: true,
  },
  {
    id: 'hs_deadpan_insults',
    tag: '[GRUDGE]',
    label: 'Trade deadpan insults with the opposition CB',
    note: 'Grudge/Bitter Rivals only (+1 Finishing, +rivalHeat).',
    deltas: { shooting: 1, rivalHeat: 8 },
    bonusLabel: 'HEADSPACE GRUDGE',
    bonusValue: 1,
    rivalHeatDelta: 8,
    onlyRivalry: true,
  },
  {
    id: 'hs_retie_boots',
    tag: '[RITUAL]',
    label: 'Re-tie both boots twice, painfully slow',
    note: 'Measured rhythm through the laces (+1 Technique).',
    deltas: { passing: 1 },
    bonusLabel: 'HEADSPACE RITUAL',
    bonusValue: 1,
  },
  {
    id: 'hs_shadow_sprint_rain',
    tag: '[WET]',
    label: 'Shadow-sprint in the rain until lungs burn',
    note: 'Wet-turf edge (+1 Pace, -2 Stamina).',
    deltas: { pace: 1, stamina: -2 },
    bonusLabel: 'HEADSPACE WET',
    bonusValue: 1,
    onlyWeather: ['DRIZZLE', 'HEAVY'],
  },
  {
    id: 'hs_scout_clipboard',
    tag: '[SCOUTS]',
    label: 'Check the crowd for the scout\'s clipboard',
    note: '+1 Pressure check (slight Tabloid Heat risk).',
    deltas: { form: 1 },
    bonusLabel: 'HEADSPACE SCOUTS',
    bonusValue: 1,
  },
  {
    id: 'hs_joke_u18_keeper',
    tag: '[BUDDY]',
    label: 'Crack a terrible joke to the nervous U18 keeper',
    note: '+1 squadRespect, +buddyTrust.',
    deltas: { buddy: 2, cohesion: 1 },
    bonusLabel: 'HEADSPACE BUDDY',
    bonusValue: 1,
    squadRespectDelta: 1,
    buddyTrustDelta: 3,
  },
  {
    id: 'hs_stare_away_dugout',
    tag: '[MELTDOWN]',
    label: 'Stare dead-eyed at the away dugout',
    note: '+2 roll bonus vs low-morale meltdown clubs.',
    deltas: { form: 1 },
    bonusLabel: 'HEADSPACE MELTDOWN',
    bonusValue: 2,
    preferOppMeltdown: true,
  },
  {
    id: 'hs_visualize_far_post',
    tag: '[FOCUS]',
    label: 'Visualize the far post in silence',
    note: 'Quiet sightline before the storm (+1 Shooting check).',
    deltas: { shooting: 1 },
    bonusLabel: 'HEADSPACE FOCUS',
    bonusValue: 1,
  },
  {
    id: 'hs_ask_captain',
    tag: '[RESPECT]',
    label: 'Ask the captain what he wants from the first 10',
    note: 'Earns real respect from HARD_LEADER.',
    deltas: { cohesion: 2, approval: 1 },
    bonusLabel: 'HEADSPACE RESPECT',
    bonusValue: 1,
    hardLeaderDelta: 4,
    squadRespectDelta: 2,
  },
  {
    id: 'hs_count_floodlights',
    tag: '[WEIRD]',
    label: 'Count the stadium floodlight bulbs',
    note: 'Breathe through the static (clears Tilted).',
    deltas: { morale: 1 },
    bonusLabel: 'HEADSPACE WEIRD',
    bonusValue: 1,
    clearStatus: 'tilted',
  },
  {
    id: 'hs_bounce_zinc_tape',
    tag: '[FLAIR]',
    label: 'Bounce a roll of zinc tape off your knee',
    note: '+1 Technique (-1 HARD_LEADER if Grafter absent).',
    deltas: { passing: 1 },
    bonusLabel: 'HEADSPACE FLAIR',
    bonusValue: 1,
    hardLeaderDelta: -1,
  },
  {
    id: 'hs_half_espresso',
    tag: '[WIRED]',
    label: 'Chug half an espresso in the kit room',
    note: '+2 Pace early (Sleep-Deprived risk later).',
    deltas: { pace: 2, stamina: -1 },
    bonusLabel: 'HEADSPACE WIRED',
    bonusValue: 1,
  },
  {
    id: 'hs_lucky_shin_pads',
    tag: '[SUPERSTITION]',
    label: 'Put on the spare lucky shin pads',
    note: 'Lucky Boots synergy if owned, else +1 Morale.',
    deltas: { morale: 1 },
    bonusLabel: 'HEADSPACE LUCK',
    bonusValue: 1,
    statusGrant: 'lucky_boots',
  },
  {
    id: 'hs_ignore_camera',
    tag: '[LOW-KEY]',
    label: 'Ignore the tunnel camera completely',
    note: 'Zero soundbites — trims Tabloid Heat by 1 day.',
    deltas: { approval: 1 },
    bonusLabel: 'HEADSPACE LOW-KEY',
    bonusValue: 1,
    trimTabloidDays: 1,
  },
  {
    id: 'hs_quiet_promise',
    tag: '[UNDERDOG]',
    label: 'Whisper a quiet promise to yourself',
    note: '+2 STEP UP / underdog roll bonus.',
    deltas: { morale: 2 },
    bonusLabel: 'HEADSPACE UNDERDOG',
    bonusValue: 2,
    preferUnderdog: true,
  },
];

export interface HeadspaceDrawContext {
  rivalryTier: RivalryTier;
  weather: WeatherTag;
  isAway: boolean;
  originTraitId?: OriginTraitId;
  activeStatusIds: StatusId[];
  oppIsMeltdown?: boolean;
  isUnderdog?: boolean;
}

export function drawHeadspaceOptions(
  ctx: HeadspaceDrawContext,
  lastHeadspaceIds: string[] = [],
  rng: () => number = Math.random,
): HeadspaceOption[] {
  const excluded = new Set(lastHeadspaceIds);

  const eligible = PRE_MATCH_HEADSPACE_POOL.filter((opt) => {
    if (opt.onlyRivalry && ctx.rivalryTier === 'NEUTRAL') return false;
    if (opt.onlyWeather && !opt.onlyWeather.includes(ctx.weather)) return false;
    return true;
  });

  const nonRepeating = eligible.filter((opt) => !excluded.has(opt.id));
  const pool = nonRepeating.length >= PRE_MATCH_HEADSPACE_DRAW_COUNT ? nonRepeating : eligible;

  // Context-weighted score + small random jitter so draws stay varied yet grounded
  const scored = pool.map((opt) => {
    let weight = 1 + rng() * 1.6;
    if (opt.onlyRivalry && ctx.rivalryTier === 'BITTER') weight += 1.4;
    else if (opt.onlyRivalry && ctx.rivalryTier === 'MODERATE') weight += 0.9;
    if (opt.onlyWeather && opt.onlyWeather.includes(ctx.weather)) weight += 1.0;
    if (opt.preferAway && ctx.isAway) weight += 1.0;
    if (opt.preferOppMeltdown && ctx.oppIsMeltdown) weight += 1.4;
    if (opt.preferUnderdog && ctx.isUnderdog) weight += 1.3;
    if (opt.clearStatus && ctx.activeStatusIds.includes(opt.clearStatus)) weight += 1.8;
    if (opt.trimTabloidDays && ctx.activeStatusIds.includes('tabloid_heat')) weight += 1.8;
    if (ctx.originTraitId === 'grafter' && opt.id === 'hs_ask_captain') weight += 0.8;
    if (ctx.originTraitId === 'street_cage_baller' && opt.id === 'hs_quiet_promise') weight += 0.8;
    if (ctx.originTraitId === 'academy_golden_boy' && opt.id === 'hs_scout_clipboard') weight += 0.7;
    if (ctx.originTraitId === 'old_head' && opt.id === 'hs_breathing_slow') weight += 0.7;
    if (ctx.originTraitId === 'silver_tongued_maverick' && opt.id === 'hs_bounce_zinc_tape') weight += 0.7;
    return { opt, weight };
  });

  scored.sort((a, b) => b.weight - a.weight);
  return scored.slice(0, PRE_MATCH_HEADSPACE_DRAW_COUNT).map((s) => s.opt);
}

// ---------------------------------------------------------------------------
// 20-Option After the Whistle Pool (draws 4 dynamically)
// ---------------------------------------------------------------------------

export interface PostMatchPoolOption extends PostMatchDestination {
  bucket: 'WIN' | 'LOSS_DRAW' | 'GENERAL';
  requiresRivalry?: boolean;
  requiresCash?: number;
  shortcutCasino?: boolean;
}

export const POST_MATCH_OPTIONS_POOL: PostMatchPoolOption[] = [
  // WIN / GOOD FORM (6)
  {
    id: 'pm_win_karaoke',
    bucket: 'WIN',
    tag: '[WIN]',
    label: 'Team Lounge & Late-Night Karaoke',
    subtitle: '+squadRespect, +teamMorale after three points',
    deltas: { morale: 4, cohesion: 4, approval: 2, buddy: 1 },
    statusGrant: 'fired_up',
    outcomeText: 'Pasta, bad power ballads, and genuine unity. The captain nods once.',
    log: 'Celebrated the win in the players lounge with dead-serious karaoke.',
  },
  {
    id: 'pm_win_ice_bath',
    bucket: 'WIN',
    tag: '[WIN]',
    label: 'Ice Bath & Early Sleep',
    subtitle: 'Grants Well Rested and clears Heavy Legs',
    deltas: { stamina: 4, form: 1 },
    statusGrant: 'well_rested',
    outcomeText: 'Cold silence down to the knees, curtains drawn before eleven.',
    log: 'Took an ice bath and turned in early to recover.',
  },
  {
    id: 'pm_win_sign_shirts',
    bucket: 'WIN',
    tag: '[WIN]',
    label: 'Sign Shirts for the Away End',
    subtitle: 'Grants Media Darling & +gafferTrust',
    deltas: { approval: 4, morale: 3 },
    statusGrant: 'media_darling',
    pressToneShift: 'HUMILITY',
    quoteTemplate: 'Long train home for them. Least I could do.',
    outcomeText: 'Forty sharpie signatures in the rain. Clip goes everywhere by breakfast.',
    log: 'Stayed after full time to sign shirts for travelling supporters.',
  },
  {
    id: 'pm_win_cocky_tunnel',
    bucket: 'WIN',
    tag: '[WIN]',
    label: 'Cocky Tunnel Interview',
    subtitle: '+rivalHeat & front-page NEWS / WIRE quote',
    deltas: { rivalHeat: 14, form: 2, approval: 1 },
    pressToneShift: 'VILLAIN',
    quoteTemplate: 'Looked easy once they stopped breathing around sixty.',
    outcomeText: 'Two reporters drop their coffee lids scrambling for record.',
    log: 'Dropped a brazen tunnel quote after a winning display.',
  },
  {
    id: 'pm_win_kebab_buddy',
    bucket: 'WIN',
    tag: '[WIN]',
    label: 'Split a Late-Night Kebab with Buddy',
    subtitle: '+buddyTrust (-£10 if affordable)',
    deltas: { buddy: 4, morale: 3, cash: -10 },
    requiresCash: 10,
    outcomeText: 'Chilli sauce on the curb, zero talk about tactics.',
    log: 'Split a late-night kebab with your teammate after the match.',
  },
  {
    id: 'pm_win_tip_kitman',
    bucket: 'WIN',
    tag: '[WIN]',
    label: 'Quietly Tip the Kit Man',
    subtitle: '+QUIET_GRINDER approval (-£10)',
    deltas: { cohesion: 3, approval: 2, cash: -10 },
    requiresCash: 10,
    outcomeText: 'He tucks the note inside the spare shin-pad box and gives one crisp nod.',
    log: 'Slipped the kit man a quiet tenner after the win.',
  },

  // LOSS / DRAW / POOR FORM (6)
  {
    id: 'pm_loss_extra_sprints',
    bucket: 'LOSS_DRAW',
    tag: '[LOSS]',
    label: 'Extra Sprints in the Empty Ground',
    subtitle: '+matchSharpness (risks Heavy Legs)',
    deltas: { pace: 1, form: 3, stamina: -3, approval: 3 },
    statusGrant: 'heavy_legs',
    outcomeText: 'Floodlights buzz above empty rows. Legs scream, eyes sharpen.',
    log: 'Ran extra punishment sprints after full time.',
  },
  {
    id: 'pm_loss_apologise_mic',
    bucket: 'LOSS_DRAW',
    tag: '[LOSS]',
    label: 'Apologise Straight on the Mic',
    subtitle: '+gafferTrust, neutralizes Tabloid Heat',
    deltas: { approval: 5, morale: 1 },
    pressToneShift: 'HUMILITY',
    quoteTemplate: 'Not sharp enough today. Own it, fix it Tuesday.',
    outcomeText: 'Short answer, zero spin. The press room has nothing left to chew.',
    log: 'Took responsibility straight into the mixed-zone mic.',
  },
  {
    id: 'pm_loss_slam_boots',
    bucket: 'LOSS_DRAW',
    tag: '[LOSS]',
    label: 'Slam Your Boots & Vent to Buddy',
    subtitle: '+buddyTrust, -1 gafferTrust',
    deltas: { buddy: 4, approval: -1, morale: 2 },
    outcomeText: 'Studs rattle off the bench. Buddy slides over a cold towel and listens.',
    log: 'Vented furiously in the changing room with your Buddy.',
  },
  {
    id: 'pm_loss_rewatch_miss',
    bucket: 'LOSS_DRAW',
    tag: '[LOSS]',
    label: 'Rewatch the Missed Chance Twice',
    subtitle: '+1 Finishing, -2 Morale',
    deltas: { shooting: 1, morale: -2, form: 2 },
    outcomeText: 'You freeze-frame the plant foot until it burns into memory.',
    log: 'Rewatched the missed chance frame by frame after the whistle.',
  },
  {
    id: 'pm_draw_shower_steam',
    bucket: 'LOSS_DRAW',
    tag: '[DRAW]',
    label: 'Sit in Silence by the Shower Steam',
    subtitle: 'Clears Tilted, +1 Composure',
    deltas: { morale: 2, stamina: 1 },
    outcomeText: 'Warm mist, echoing tiles, zero noise in your ears.',
    log: 'Sat quietly in the shower steam to clear the static.',
  },
  {
    id: 'pm_draw_text_gaffer',
    bucket: 'LOSS_DRAW',
    tag: '[DRAW]',
    label: 'Text the Gaffer Asking for Extra Film',
    subtitle: '+2 COMPANY_MAN & gafferTrust',
    deltas: { approval: 4, form: 1 },
    outcomeText: 'One blue tick, then a thumbs-up emoji — wait, no, just "08:30 sharp."',
    log: 'Texted the manager asking for extra video clips tomorrow morning.',
  },

  // DRAMA / RIVALRY / GENERAL / LIFESTYLE (8)
  {
    id: 'pm_gen_grudge_dig',
    bucket: 'GENERAL',
    tag: '[GRUDGE]',
    label: 'Deliver a Deadpan Tunnel Dig',
    subtitle: '+rivalHeat, huge NEWS / WIRE headline',
    deltas: { rivalHeat: 16, form: 2, approval: 1 },
    pressToneShift: 'VILLAIN',
    quoteTemplate: 'Nice kit. Shame about the second half.',
    outcomeText: 'Every microphone swings your way at once. Rival glares down the hall.',
    log: 'Delivered a deadpan tunnel dig at full time.',
    requiresRivalry: true,
  },
  {
    id: 'pm_gen_fusion_vinyl',
    bucket: 'GENERAL',
    tag: '[COMPOSURE]',
    label: 'Quiet Flat & Fusion Guitar Vinyl',
    subtitle: '+1 Composure, protects Sharpness',
    deltas: { morale: 3, passing: 1, stamina: 2 },
    statusGrant: 'well_rested',
    outcomeText: '1982 slap-bass lines replace stadium static. Shoulders drop an inch.',
    log: 'Decompressed at home with tea and fusion guitar vinyl.',
  },
  {
    id: 'pm_gen_buddy_darts',
    bucket: 'GENERAL',
    tag: '[BUDDY]',
    label: 'Dead-Serious Darts With Your Mate',
    subtitle: '+buddyTrust, boosts dressing-room mood',
    deltas: { buddy: 3, cohesion: 3, morale: 2 },
    outcomeText: 'Three silent legs of 501. Nobody mentions the referee once.',
    log: 'Played dead-serious darts with your mate after full time.',
  },
  {
    id: 'pm_gen_dodge_snappers',
    bucket: 'GENERAL',
    tag: '[MEDIA]',
    label: 'Dodge the Tabloid Snappers',
    subtitle: 'Quiet side-gate exit protects against Tabloid Heat',
    deltas: { morale: 2, approval: 2 },
    pressToneShift: 'HUMILITY',
    quoteTemplate: 'Out the laundry door before the flashbulbs warmed up.',
    outcomeText: 'You slip out past the laundry van while the snappers watch the wrong gate.',
    log: 'Dodged the tabloid photographers through the side exit.',
  },
  {
    id: 'pm_gen_physio_strap',
    bucket: 'GENERAL',
    tag: '[RECOVERY]',
    label: 'Visit the Physio for Strapping',
    subtitle: 'Trims injuryDays & calms minor knocks',
    deltas: { injuryDays: -1, stamina: 3, approval: 1 },
    outcomeText: 'Cold gel, neat figure-eight tape, steady warnings for Monday.',
    log: 'Stopped by the physio bench for extra strapping.',
  },
  {
    id: 'pm_gen_card_room',
    bucket: 'GENERAL',
    tag: '[HUSTLE]',
    label: 'Backseat Card Room Unwind',
    subtitle: 'Quick jump to Canal Card Room (Blackjack)',
    deltas: { morale: 2 },
    shortcutCasino: true,
    outcomeText: 'Green felt, plain ASCII cards, zero journalists allowed.',
    log: 'Headed toward the back-room card table after the whistle.',
  },
  {
    id: 'pm_gen_ramen_lore',
    bucket: 'GENERAL',
    tag: '[LORE]',
    label: 'Late-Night Convenience Store Ramen',
    subtitle: '-£5, +2 Morale, oddball jazz/anime wire flavor',
    deltas: { cash: -5, morale: 4, stamina: 1 },
    requiresCash: 5,
    outcomeText: 'Fluorescent aisle hum, spicy broth, city-pop crackling from the counter radio.',
    log: 'Ate late-night convenience store ramen under humming lights.',
  },
  {
    id: 'pm_gen_coffee_skipper',
    bucket: 'GENERAL',
    tag: '[LEADER]',
    label: 'Grab a Coffee With the Skipper',
    subtitle: '+HARD_LEADER approval, +1 squadRespect',
    deltas: { approval: 2, cohesion: 3, morale: 1 },
    outcomeText: 'Two black coffees, three sharp notes about tracking back. Quiet respect earned.',
    log: 'Grabbed a quiet post-match coffee with the club captain.',
  },
];

export interface PostMatchDrawContext {
  won: boolean;
  drew: boolean;
  rating: number;
  rivalryTier: RivalryTier;
  cash: number;
  isInjured: boolean;
  hasTabloidHeat: boolean;
  hasTilted: boolean;
  financialDistress: boolean;
}

export function drawPostMatchOptions(
  ctx: PostMatchDrawContext,
  lastPostMatchOptionIds: string[] = [],
  rng: () => number = Math.random,
): PostMatchPoolOption[] {
  const excluded = new Set(lastPostMatchOptionIds);
  const isWin = ctx.won;
  const isLossOrDraw = !ctx.won;
  const goodForm = ctx.rating >= 7.0;

  const eligible = POST_MATCH_OPTIONS_POOL.filter((opt) => {
    if (opt.requiresRivalry && ctx.rivalryTier === 'NEUTRAL') return false;
    if (opt.requiresCash && ctx.cash < opt.requiresCash) return false;
    if (opt.shortcutCasino && ctx.financialDistress) return false;
    return true;
  });

  const nonRepeating = eligible.filter((opt) => !excluded.has(opt.id));
  const pool = nonRepeating.length >= POST_MATCH_OPTIONS_DRAW_COUNT ? nonRepeating : eligible;

  const scored = pool.map((opt) => {
    let weight = 1 + rng() * 2.0;
    if (opt.bucket === 'WIN' && (isWin || goodForm)) weight += 2.1;
    if (opt.bucket === 'LOSS_DRAW' && (isLossOrDraw || ctx.rating <= 6.2)) weight += 2.1;
    if (opt.bucket === 'GENERAL') weight += 0.9;
    if (opt.requiresRivalry && ctx.rivalryTier !== 'NEUTRAL') weight += 1.8;
    if (opt.id === 'pm_gen_physio_strap' && ctx.isInjured) weight += 2.5;
    if (opt.id === 'pm_loss_apologise_mic' && ctx.hasTabloidHeat) weight += 2.2;
    if (opt.id === 'pm_gen_dodge_snappers' && ctx.hasTabloidHeat) weight += 1.6;
    if (opt.id === 'pm_draw_shower_steam' && ctx.hasTilted) weight += 2.0;
    return { opt, weight };
  });

  scored.sort((a, b) => b.weight - a.weight);
  return scored.slice(0, POST_MATCH_OPTIONS_DRAW_COUNT).map((s) => s.opt);
}

// ---------------------------------------------------------------------------
// 6-Matchweek Shuffle-Bag + lastSeenWeek[eventId] Anti-Repetition Picker
// ---------------------------------------------------------------------------

/**
 * Picks an event from `allEvents` matching `subtypes` (or optional predicate) while
 * enforcing a strict 6-matchweek cooldown (`currentWeek - lastSeenWeek[id] < 6`).
 * Only relaxes cooldown if the ENTIRE eligible pool is exhausted.
 */
export function pickEventWithWeekCooldown(params: {
  allEvents: GameEvent[];
  subtypes?: EventSubtype[];
  predicate?: (ev: GameEvent) => boolean;
  lastSeenWeek: Record<string, number>;
  currentWeek: number;
  cooldownWeeks?: number;
  rng?: () => number;
}): { event: GameEvent; nextLastSeenWeek: Record<string, number> } {
  const {
    allEvents,
    subtypes,
    predicate,
    lastSeenWeek,
    currentWeek,
    cooldownWeeks = EVENT_COOLDOWN_WEEKS,
    rng = Math.random,
  } = params;

  const eligible = allEvents.filter((ev) => {
    if (subtypes && !subtypes.includes(ev.subtype)) return false;
    if (predicate && !predicate(ev)) return false;
    return true;
  });

  const pool = eligible.length > 0 ? eligible : allEvents;

  const fresh = pool.filter((ev) => {
    const seen = lastSeenWeek[ev.id];
    if (seen === undefined) return true;
    return currentWeek - seen >= cooldownWeeks;
  });

  // If entire eligible pool is exhausted within 6 weeks, pick least-recently-seen first
  let candidates: GameEvent[];
  if (fresh.length > 0) {
    candidates = fresh;
  } else {
    const sorted = [...pool].sort((a, b) => (lastSeenWeek[a.id] ?? -999) - (lastSeenWeek[b.id] ?? -999));
    const oldestSeen = lastSeenWeek[sorted[0].id] ?? -999;
    candidates = sorted.filter((ev) => (lastSeenWeek[ev.id] ?? -999) === oldestSeen);
  }

  const chosen = candidates[Math.floor(rng() * candidates.length) % candidates.length] ?? pool[0];
  return {
    event: chosen,
    nextLastSeenWeek: {
      ...lastSeenWeek,
      [chosen.id]: currentWeek,
    },
  };
}
