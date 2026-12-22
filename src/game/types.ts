export type Position = 'ST' | 'MID' | 'DEF';

export type StatKey = 'pace' | 'shooting' | 'passing' | 'stamina' | 'morale' | 'form';

export type EventCategory = 'in_pitch' | 'off_pitch';

export type EventSubtype = 'pre_match' | 'match' | 'post_match' | 'home' | 'party' | 'explore' | 'goofy';

export type OutcomeTier = 'critical_fail' | 'fail' | 'success' | 'critical_success';

export type Competition = 'EPL' | 'UCL' | 'UEL';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type SelectionStatus = 'starter' | 'sub' | 'reserve';

export type SquadTier = 'FRINGE' | 'ROTATION' | 'FIRST XI';

export type BootCondition = 'CLEAN' | 'SCUFFED' | 'MUDDY';

export type WeatherTag = 'DRY' | 'DRIZZLE' | 'WINDY' | 'HEAVY';

export type MatchTempo = 'COOL' | 'TIGHT' | 'HEATED';

export type CityLocationId =
  | 'high_street'
  | 'club_lounge'
  | 'canal_records'
  | 'karaoke_arcade'
  | 'car_park';

export type ContractVerdictType = 'PRO_CONTRACT' | 'LOAN_EXTENSION' | 'RELEASED';

export type MatchPhase = 'PRE_MATCH' | 'MATCH' | 'POST_MATCH';

export interface Club {
  id: string;
  name: string;
  code: string;
  attack: number;
  defense: number;
  reputation: number;
  placeholder_color: string;
  stadium?: string;
  manager?: string;
  topScorer?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  kind: 'gear' | 'consumable';
  price: number;
  effectText: string;
  description: string;
  statKey?: StatKey;
  rollBonus?: number;
}

export interface StatDeltas {
  pace?: number;
  shooting?: number;
  passing?: number;
  stamina?: number;
  morale?: number;
  form?: number;
  approval?: number;
  goals?: number;
  assists?: number;
  appearances?: number;
  yellowCards?: number;
  injuryDays?: number;
  buddy?: number;
  rival?: number;
  cohesion?: number;
  cash?: number;
}

export interface EventOutcome {
  text: string;
  deltas: StatDeltas;
  log: string;
}

export interface EventChoice {
  id: string;
  label: string;
  stat: StatKey;
  dc: number;
  reckless?: boolean;
  riskTag?: 'SAFE' | 'BALANCED' | 'WILDCARD';
  outcomes: Record<OutcomeTier, EventOutcome>;
}

export interface GameEvent {
  id: string;
  category: EventCategory;
  subtype: EventSubtype;
  title: string;
  illustration_placeholder: string;
  placeholder_color: string;
  description: string;
  location?: CityLocationId;
  quiet?: boolean;
  quietDelta?: StatDeltas;
  choices: EventChoice[];
}

export interface Fixture {
  id: string;
  matchweek: number;
  dayIndex: number;
  dayOfWeek: DayOfWeek;
  dateLabel: string;
  kickoff: string;
  competition: Competition;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
  playerPlayed?: boolean;
  playerGoals?: number;
  playerAssists?: number;
  playerRating?: number;
  scheduleNote?: string;
  restRuleTag?: string;
  isDerby?: boolean;
  derbyLabel?: string;
  weather?: WeatherTag;
}

export interface MoodTag {
  id: string;
  label: string;
  effectText: string;
  statKey?: StatKey;
  statDelta?: number;
  rollBonus?: number;
  approvalBonus?: number;
  daysLeft: number;
  matchLine?: string;
}

export interface PlayerTrait {
  id: string;
  label: string;
  effectText: string;
  negative?: boolean;
}

export interface Relationship {
  id: string;
  kind: 'buddy' | 'rival';
  name: string;
  role: string;
  clubId: string;
  affinity: number; // -5 to +5
  affinityScore?: number; // 0 to 100 (70+ unlocks cover-up and link-up bonus)
  quirk: string;
  squadStatus?: 'STARTING' | 'BENCH' | 'DROPPED';
  form?: number;
  goals?: number;
  assists?: number;
  appearances?: number;
  ratingSum?: number;
}

export interface PayslipRecord {
  week: number;
  gross: number;
  digs: number;
  busKit: number;
  goalBonus: number;
  fines: number;
  net: number;
  balanceAfter: number;
}

export interface TicketStub {
  fixtureId: string;
  dateLabel: string;
  competition: Competition;
  opponentName: string;
  opponentCode: string;
  score: string;
  weather: WeatherTag;
  rating: number | null;
  headline: string;
  isDerby: boolean;
  derbyLabel?: string;
  won: boolean;
  drawn: boolean;
}

export interface LeagueWireItem {
  id: string;
  dayLabel: string;
  matchweek: number;
  tag: 'RESULT' | 'UPSET' | 'RIVAL' | 'PRESS';
  headline: string;
}

export type NewsCategory = 'TABLE' | 'EUROPE' | 'RECORD' | 'LOCAL' | 'ODDITY';

export interface NewsHistoryItem {
  id: string;
  dayIndex: number;
}

export interface DailyNewsEntry {
  id: string;
  dayIndex: number;
  category: NewsCategory;
  text: string;
}

export interface ContractVerdictResult {
  verdict: ContractVerdictType;
  title: string;
  stamp: string;
  wageOffer: number;
  summary: string;
  epilogue: string;
  metrics: {
    managerTrust: number;
    teamCohesion: number;
    avgRating: number;
    derbyPoints: number;
    goals: number;
    assists: number;
  };
}

export interface TrophyRecord {
  season: number;
  id: string;
  title: string;
  detail: string;
}

export interface TransferOffer {
  id: string;
  kind: 'stay' | 'step_up' | 'starter';
  clubId: string;
  title: string;
  pitch: string;
  approvalDelta: number;
  moraleDelta: number;
  tag: string;
}

export interface SeasonAwardSummary {
  season: number;
  clubName: string;
  finishPosition: number;
  points: number;
  awards: TrophyRecord[];
  headline: string;
}

export interface RollContext {
  minute?: number;
  eventSubtype?: EventSubtype;
  eventId?: string;
  competition?: Competition;
  isTitleDecider?: boolean;
  isRivalMatch?: boolean;
  isDerby?: boolean;
  weather?: WeatherTag;
  isAway?: boolean;
  isPresser?: boolean;
  isLinkUp?: boolean;
  extraBonus?: number;
  extraBonusLabel?: string;
}

export interface RollProbabilities {
  critFailPct: number;
  failPct: number;
  successPct: number;
  critSuccessPct: number;
  totalSuccessPct: number;
}

export interface RollBonusLine {
  label: string;
  value: number;
}

export interface PlayerStats {
  pace: number;
  shooting: number;
  passing: number;
  stamina: number;
  morale: number;
  form: number;
}

export interface PlayerState {
  name: string;
  position: Position;
  clubId: string;
  age: number;
  season: number;
  week: number;
  dayIndex: number;
  approval: number; // Manager Trust 0..100
  trainStreak: number;
  moodTags: MoodTag[];
  traits: PlayerTrait[];
  yellowCards: number;
  suspendedMatches: number;
  injuryDays: number;
  injured?: boolean;
  buddy: Relationship | null;
  rival: Relationship | null;
  trophies: TrophyRecord[];
  seasonGoals: number;
  seasonAssists: number;
  stats: PlayerStats;
  goals: number;
  assists: number;
  appearances: number;
  titles: number;
  // Final Demo economy, daily loop & squad fields
  cash: number;
  inventory: string[];
  equippedItemId: string | null;
  teamCohesion: number; // 0..100
  pantry: number; // 0..3
  bootCondition: BootCondition;
  morningDone: boolean;
  morningSkippedCount: number;
  buddyCoverUpUsed: boolean;
  coldOpenCompleted: boolean;
  lastPayslipWeek: number;
  lastPayslip: PayslipRecord | null;
  pendingGoalBonus: number;
  pendingFines: number;
  derbyPoints: number;
  ratingSum: number;
  ratedApps: number;
}

export interface LeagueRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface CareerLogEntry {
  season: number;
  week: number;
  dayLabel?: string;
  age: number;
  kind: 'event' | 'train' | 'match' | 'season' | 'system' | 'headline';
  summary: string;
}

export interface SeasonRecord {
  season: number;
  clubName: string;
  finishPosition: number;
  points: number;
  goals: number;
  assists: number;
}

export interface SaveData {
  version: number;
  player: PlayerState;
  league: LeagueRow[];
  fixtures: Fixture[];
  log: CareerLogEntry[];
  seasonHistory: SeasonRecord[];
  lastEventIds: string[];
  euroCompetition: Competition | null;
  lastHeadline?: string;
  pendingTransferOffers?: TransferOffer[];
  pendingSeasonSummary?: SeasonAwardSummary | null;
  leagueWire: LeagueWireItem[];
  ticketStubs: TicketStub[];
  pinboardIndex: number;
  dailyNews?: DailyNewsEntry | null;
  dailyNewsFeed?: DailyNewsEntry[];
  recentNews?: NewsHistoryItem[];
  pendingVerdict?: ContractVerdictResult | null;
  lastSavedAt?: number;
}

export interface DiceBreakdown {
  roll: number;
  statKey: StatKey;
  statValue: number;
  attributeMod: number;
  traitBonus: number;
  formBonus: number;
  moodBonus?: number;
  activeTraitBonus?: number;
  rivalBonus?: number;
  itemBonus?: number;
  buddyBonus?: number;
  extraBonus?: number;
  totalMod: number;
  total: number;
  dc: number;
  tier: OutcomeTier;
  tierLabel: string;
  stampLabel?: string;
  bonusLineItems: RollBonusLine[];
}

export interface GameOptions {
  matchSpeed: 1 | 2 | 4;
  offPitchChancePct: number;
  showScheduleRules: boolean;
  sfxEnabled: boolean;
}

export interface PostMatchDestination {
  id: string;
  label: string;
  subtitle: string;
  deltas: StatDeltas;
  outcomeText: string;
  log: string;
}

export type Screen =
  | 'MAIN_MENU'
  | 'CREATION'
  | 'COLD_OPEN'
  | 'HUB'
  | 'MATCHDAY'
  | 'FIXTURES'
  | 'LEAGUE_TABLE'
  | 'VERDICT'
  | 'RETIREMENT'
  | 'EXIT';
