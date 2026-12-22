export type Position = 'ST' | 'MID' | 'DEF';

export type StatKey = 'pace' | 'shooting' | 'passing' | 'stamina' | 'morale' | 'form';

export type EventCategory = 'in_pitch' | 'off_pitch';

export type EventSubtype = 'pre_match' | 'match' | 'post_match' | 'home' | 'party' | 'explore' | 'goofy';

export type OutcomeTier = 'critical_fail' | 'fail' | 'success' | 'critical_success';

export type Competition = 'EPL' | 'UCL' | 'UEL';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type SelectionStatus = 'starter' | 'sub' | 'reserve';

export type MatchPhase = 'PRE_MATCH' | 'MATCH' | 'POST_MATCH';

export interface Club {
  id: string;
  name: string;
  code: string;
  attack: number;
  defense: number;
  reputation: number;
  placeholder_color: string;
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
  choices: EventChoice[];
}

export interface Fixture {
  id: string;
  matchweek: number;
  dayIndex: number; // Days since season start (Day 0 = Mon Aug 10)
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
  quirk: string;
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
}

export interface RollProbabilities {
  critFailPct: number;
  failPct: number;
  successPct: number;
  critSuccessPct: number;
  totalSuccessPct: number; // successPct + critSuccessPct (always sums to 100 with failPct + critFailPct)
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
  approval: number; // 0..100
  trainStreak: number;
  moodTags: MoodTag[];
  traits: PlayerTrait[]; // Up to 5 earnable permanent traits/quirks
  yellowCards: number;
  suspendedMatches: number;
  injuryDays: number;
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
  totalMod: number;
  total: number;
  dc: number;
  tier: OutcomeTier;
  tierLabel: string;
  stampLabel?: string;
}

export interface GameOptions {
  matchSpeed: 1 | 2 | 4;
  offPitchChancePct: number;
  showScheduleRules: boolean;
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
  | 'HUB'
  | 'MATCHDAY'
  | 'FIXTURES'
  | 'LEAGUE_TABLE'
  | 'RETIREMENT'
  | 'EXIT';
