/**
 * Canonical Display Label Mapper — bans raw internal variable names
 * (stats_ro, stat_pace, match_sharpness, staff_favor, snake_case, camelCase, etc.)
 * from ever appearing in player-facing UI strings, tooltips, toasts, popups,
 * dice roll receipts, news headlines, or buttons.
 */

const EXACT_LABEL_MAP: Record<string, string> = {
  // Core stats & attributes
  stats_ro: 'Player Attributes',
  stat_pace: 'Pace',
  stat_shooting: 'Finishing',
  stat_passing: 'Passing',
  stat_stamina: 'Stamina',
  stat_morale: 'Composure',
  stat_form: 'Form',
  pace: 'Pace',
  shooting: 'Finishing',
  passing: 'Passing',
  stamina: 'Stamina',
  morale: 'Composure',
  form: 'Form',

  // Staff, squad, relationships
  staff_favor: 'Manager Trust',
  coach_favor: 'Head Coach Trust',
  assistant_favor: 'Assistant Coach Trust',
  coach_patience: 'Coach Patience',
  gafferTrust: 'Manager Trust',
  gaffer_trust: 'Manager Trust',
  approval: 'Manager Trust',
  locker_room_morale: 'Squad Morale',
  team_cohesion: 'Squad Cohesion',
  teamCohesion: 'Squad Cohesion',
  dressingRoomMood: 'Dressing Room Mood',
  dressing_room_mood: 'Dressing Room Mood',
  squadRespect: 'Squad Respect',
  squad_respect: 'Squad Respect',
  npc_rival_id: 'Rival',
  rivalHeat: 'Rivalry Heat',
  rival_heat: 'Rivalry Heat',
  heat_delta: 'Rivalry Heat',
  buddyTrust: 'Buddy Trust',
  buddy_trust: 'Buddy Trust',

  // Fitness, status & match state
  match_sharpness: 'Match Sharpness',
  matchSharpness: 'Match Sharpness',
  injury_severity: 'Injury Status',
  injurySeverity: 'Injury Status',
  injury_days: 'Recovery Days',
  injuryDays: 'Recovery Days',
  yellow_cards: 'Bookings',
  yellowCards: 'Bookings',
  suspended_matches: 'Suspension',
  suspendedMatches: 'Suspension',
  train_streak: 'Training Streak',
  trainStreak: 'Training Streak',
  active_statuses: 'Active Statuses',
  activeStatuses: 'Active Statuses',
  boot_condition: 'Boot Condition',
  bootCondition: 'Boot Condition',
  morning_done: 'Morning Session',
  morningDone: 'Morning Session',
  press_tone: 'Press Tone',
  pressTone: 'Press Tone',

  // Economy & agent
  financial_distress: 'Financial Distress',
  financialDistress: 'Financial Distress',
  pending_fines: 'Pending Fines',
  pendingFines: 'Pending Fines',
  pending_goal_bonus: 'Goal Bonus',
  pendingGoalBonus: 'Goal Bonus',
  wage_mult: 'Wage Leverage',
  sponsor_mult: 'Sponsor Leverage',
  fee_pct: 'Agent Fee',

  // Biometrics & v1 identity
  biometric_tag: 'Body Frame',
  biometricTag: 'Body Frame',
  height_cm: 'Height',
  heightCm: 'Height',
  weight_kg: 'Weight',
  weightKg: 'Weight',
  archetype_id: 'Role Archetype',
  archetypeId: 'Role Archetype',
  origin_trait_id: 'Origin Background',
  originTraitId: 'Origin Background',
  v1_agent_id: 'Agent',
  v1AgentId: 'Agent',
  v1_role_skills: 'Signature Skills',
  v1RoleSkills: 'Signature Skills',
  v1_trait_ids: 'Traits & Quirks',
  v1TraitIds: 'Traits & Quirks',
  tag_on_fail: 'Risk Tag',
  coach_delta: 'Head Coach Impact',
  assistant_delta: 'Assistant Impact',

  // Status IDs
  fired_up: 'Fired Up',
  in_the_zone: 'In the Zone',
  well_rested: 'Well Rested',
  media_darling: 'Media Darling',
  lucky_boots: 'Lucky Boots',
  hot_streak: 'Hot Streak',
  sleep_deprived: 'Sleep-Deprived',
  heavy_legs: 'Heavy Legs',
  tabloid_heat: 'Tabloid Heat',
  debt_stress: 'Debt Stress',
  tight_pockets: 'Tight Pockets',
  locker_room_pariah: 'Locker-Room Pariah',
  restless: 'Restless',
  sugar_crash: 'Sugar Crash',
  rallied: 'Rallied',
  giant_killer: 'Giant Killer',
  flat_speech: 'Flat Speech',
  casino_hangover: 'Casino Hangover',
  locked_in: 'Locked In',

  // Biometric frames
  POCKET: 'Pocket Rocket',
  CUBE: 'Stocky Pitbull',
  BEANPOLE: 'Lean Runner',
  TOWER: 'Towering Target',
  UNIT: 'Heavyweight Unit',
  MODERN: 'Balanced Athlete',

  // Expectations / Playstyles / Minutes
  TITLE_RACE: 'Title Race',
  TOP_4: 'Top 4 Push',
  MID_TABLE: 'Mid-Table',
  SURVIVAL: 'Survival Fight',
  POSSESSION: 'Possession',
  HIGH_PRESS: 'High Press',
  COUNTER_ATTACK: 'Counter-Attack',
  LOW_BLOCK: 'Low Block',
  INSTANT_STARTER: 'Instant Starter',
  ROTATION: 'Rotation Option',
  PROSPECT: 'Academy Prospect',

  // Overhaul: Heat/Tilt, Fame, Beats, Career Tags, New Statuses
  ON_TILT: 'On Tilt',
  STEADY: 'Steady',
  BALLISTICO: 'Ballistico Mode',
  UNKNOWN: 'Nobody',
  LOCAL_BUZZ: 'Local Buzz',
  BACK_PAGE: 'Back-Page Name',
  NATIONAL_CIRCUS: 'National Circus',
  TRAINING_GROUND: 'Beat 1 · Training Ground',
  CITY_NIGHT: 'Beat 2 · City Night',
  MATCH_EVE: 'Beat 3 · Match Eve',
  MATCH_DAY: 'Match Day',
  paparazzi_circus: 'Paparazzi Circus',
  tweaked_calf: 'Tweaked Calf',
  glass_ankles: 'Glass Ankles',
  tabloid_darling: 'Tabloid Darling',
  casino_rat: 'Casino Rat',
  gaffers_favourite: "Gaffer's Favourite",
  derby_villain: 'Derby Villain',
  training_beast: 'Training Beast',
  peoples_champ: "People's Champ",
  week_beat: 'Weekly Beat',
  weekBeat: 'Weekly Beat',
  match_ticket_stubs: 'Match Ticket Stubs',
  matchTicketStubs: 'Match Ticket Stubs',
  career_tags: 'Career Tags',
  careerTags: 'Career Tags',
  heat_zone: 'Heat Zone',
  fame_tier: 'Spotlight Tier',
  scandal_pending: 'Pending Scandal',
};

const KNOWN_INTERNAL_TOKEN_RE =
  /\b(stats_ro|stat_pace|stat_shooting|stat_passing|stat_stamina|stat_morale|stat_form|match_sharpness|staff_favor|coach_favor|assistant_favor|locker_room_morale|npc_rival_id|injury_severity|train_streak|active_statuses|financial_distress|tag_on_fail|coach_delta|assistant_delta|heat_delta|week_beat|match_ticket_stubs|career_tags|heat_zone|fame_tier|scandal_pending)\b/g;

/**
 * Formats any internal key, snake_case identifier, or UPPER_SNAKE code into
 * clean human-readable display copy.
 */
export function formatDisplayLabel(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return '';
  if (EXACT_LABEL_MAP[trimmed]) return EXACT_LABEL_MAP[trimmed];

  const lower = trimmed.toLowerCase();
  if (EXACT_LABEL_MAP[lower]) return EXACT_LABEL_MAP[lower];

  // Fallback: turn snake_case or UPPER_SNAKE into Title Case
  const cleaned = trimmed
    .replace(/^(TR|SK|ORIGIN|AGENT|FRAME|ST|MID|DEF|GK)_/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleaned) return '';
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Replaces known raw developer variable names inside prose/UI text with
 * their canonical human-readable labels.
 */
export function sanitizeUiText(text: string): string {
  if (!text) return '';
  return text.replace(KNOWN_INTERNAL_TOKEN_RE, (token) => formatDisplayLabel(token));
}

/**
 * Detects leaked raw internal variable names (stats_ro or snake_case tokens)
 * in player-facing text. Used by automated tests.
 */
export function findRawVariableLeaks(text: string): string[] {
  if (!text) return [];
  const matches = new Set<string>();
  const rawRe = /\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g;
  let m: RegExpExecArray | null;
  while ((m = rawRe.exec(text)) !== null) {
    matches.add(m[0]);
  }
  return Array.from(matches);
}
