export type Position = 'ST' | 'MID' | 'DEF' | 'GK';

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

export type StatusId =
  | 'fired_up'
  | 'in_the_zone'
  | 'well_rested'
  | 'media_darling'
  | 'lucky_boots'
  | 'hot_streak'
  | 'sleep_deprived'
  | 'heavy_legs'
  | 'tabloid_heat'
  | 'debt_stress'
  | 'tight_pockets'
  | 'locker_room_pariah'
  | 'financial_distress'
  | 'restless'
  | 'sugar_crash'
  | 'rallied'
  | 'giant_killer'
  | 'flat_speech'
  | 'casino_hangover'
  | 'locked_in'
  | 'paparazzi_circus'
  | 'tweaked_calf'
  | 'glass_ankles';

export type HeatZone = 'ON_TILT' | 'STEADY' | 'BALLISTICO';

export type CareerTagId =
  | 'tabloid_darling'
  | 'casino_rat'
  | 'gaffers_favourite'
  | 'glass_ankles'
  | 'derby_villain'
  | 'training_beast'
  | 'peoples_champ';

export type FameTier = 'UNKNOWN' | 'LOCAL_BUZZ' | 'BACK_PAGE' | 'NATIONAL_CIRCUS';

export type WeekBeat = 'TRAINING_GROUND' | 'CITY_NIGHT' | 'MATCH_EVE' | 'MATCH_DAY';

export interface MatchTicketStub {
  id: string;
  label: string;
  stat: StatKey | 'all';
  bonus: number;
  source: string;
  tone: 'neutral' | 'gold' | 'red';
  detail?: string;
}

export interface SponsorDeal {
  id: string;
  name: string;
  tagline: string;
  weeklyCash: number;
  minFame: number;
  dirty: boolean;
  dropOnTilt: boolean;
  dropOnScandal: boolean;
  fineOnBreach: number;
}

export interface RunningGrudge {
  id: string;
  kind: 'rival_bet' | 'agent_deal' | 'manager_test' | 'tabloid_hunt';
  title: string;
  stage: number;
  maxStages: number;
  targetName: string;
  summary: string;
  nextTriggerDay: number;
  resolved: boolean;
}

export interface SundayBackPageData {
  headline: string;
  subhead: string;
  kicker: string;
  scoreline: string;
  rating: number | null;
  prepVerdict: string;
  managerQuote: string;
  rivalQuote: string;
  tone: 'gold' | 'red' | 'ink';
  stubsUsed: MatchTicketStub[];
  fameDelta: number;
  heatDelta: number;
  tunnelMicQuote?: string;
  tunnelMicTone?: TunnelMicTone;
  leaguePosBefore?: number;
  leaguePosAfter?: number;
  missionUpdate?: string;
}

export type CrtMode = 'off' | 'light' | 'late-night';

export type StudSetup = 'STANDARD' | 'LONG_STUDS' | 'BLADES';

export type NoticeboardMetric =
  | 'GOALS'
  | 'ASSISTS'
  | 'RATING_7_5'
  | 'SHARP_SESSIONS'
  | 'CLEAN_WEEKS'
  | 'DERBY_POINTS';

export interface NoticeboardMission {
  id: string;
  issuer: 'GAFFER' | 'AGENT' | 'RIVAL';
  issuerName: string;
  title: string;
  description: string;
  metric: NoticeboardMetric;
  target: number;
  progress: number;
  startWeek: number;
  deadlineWeek: number;
  rewardText: string;
  consequenceText: string;
  status: 'ACTIVE' | 'COMPLETED' | 'FAILED';
}

export interface CareerLadderStatus {
  rung: 1 | 2 | 3 | 4 | 5;
  title: string;
  nextTitle: string | null;
  nextRequirements: string[];
  unlockedChant: boolean;
}

export type PagerSender =
  | 'GAFFER'
  | 'BUDDY'
  | 'RIVAL'
  | 'AGENT'
  | 'KIT_MAN'
  | 'TABLOID'
  | 'SUNDAY_MATE';

export type PagerReplyId = 'HUMBLE' | 'CHEEKY' | 'ICE_COLD' | 'PAY_OR_IGNORE';

export interface PagerReplyOption {
  id: PagerReplyId;
  label: string;
  hint: string;
}

export interface PagerMessage {
  id: string;
  sender: PagerSender;
  senderName: string;
  subject: string;
  body: string;
  week: number;
  dayIndex: number;
  read: boolean;
  urgent?: boolean;
  replied?: PagerReplyId;
  replyOutcome?: string;
  replies: PagerReplyOption[];
}

export interface ScrapbookCutting {
  id: string;
  season: number;
  week: number;
  kicker: string;
  headline: string;
  subhead: string;
  scoreline: string;
  rating: number | null;
  tone: 'gold' | 'red' | 'ink';
}

export interface TerraceChant {
  title: string;
  lines: string[];
  unlockedReason: string;
  seasonUnlocked: number;
  weekUnlocked: number;
}

export interface DressingRoomFine {
  id: string;
  reason: string;
  amount: number;
  week: number;
  status: 'UNPAID' | 'PAID' | 'REFUSED';
}

export type TunnelMicTone = 'MEDIA_TRAINED' | 'CHEEKY' | 'HOODIE';

export interface TunnelMicResult {
  tone: TunnelMicTone;
  quote: string;
  verdictNote: string;
  trustDelta: number;
  fameDelta: number;
  heatDelta: number;
  rivalHeatDelta: number;
  pressTone: PressTone;
}

export interface ActiveStatus {
  id: StatusId;
  label: string;
  kind: 'buff' | 'debuff';
  effectText: string;
  daysLeft: number;
  rollBonus?: number;
  statKey?: StatKey;
  statDelta?: number;
  matchOnly?: boolean;
  dailyMorale?: number;
  dailyTrust?: number;
  higherFineRisk?: boolean;
}

export interface LoanRecord {
  id: string;
  source: 'buddy' | 'lender';
  label: string;
  principal: number;
  balance: number;
  weeklyInterestPct: number; // 0 for buddy, 0.15..0.25 for lender
  dueDayIndex: number;
  createdDayIndex: number;
  defaulted?: boolean;
}

export interface FollowUpEntry {
  eventId: string;
  triggerDayIndex: number;
  reason: string;
  sourceEventId?: string;
}

export type InjurySeverity = 'NONE' | 'KNOCK' | 'STRAIN' | 'SERIOUS';

export type DressingRoomMood = 'ELECTRIC' | 'TENSE' | 'MUTINY';

export type PressTone = 'HUMILITY' | 'MAVERICK' | 'VILLAIN';

export type BuddyTier = 'COLD' | 'COOL' | 'RIDE_OR_DIE';

export type RivalTier = 'DISMISSIVE' | 'PETULANT' | 'OBSESSED';

export type RivalryTier = 'NEUTRAL' | 'MODERATE' | 'BITTER';

export type SquadRespectTier = 'OUTCAST' | 'TOLERATED' | 'BACKED' | 'TALISMAN';

export type TeammatePersonality =
  | 'HARD_LEADER'
  | 'CHILL_VET'
  | 'MAVERICK'
  | 'COMPANY_MAN'
  | 'QUIET_GRINDER';

export type OriginTraitId =
  | 'academy_golden_boy'
  | 'street_cage_baller'
  | 'old_head'
  | 'grafter'
  | 'silver_tongued_maverick';

export interface OriginTraitDef {
  id: OriginTraitId;
  name: string;
  statMods: Partial<Record<StatKey, number>>;
  statStamp: string;
  perkStamp: string;
  tradeoffStamp: string;
  gafferTrustDelta: number;
  ignoreU19Penalty?: boolean;
  hardLeaderDelta: number;
  quietGrinderDelta: number;
  chillVetDelta?: number;
  mediaDarlingAura?: boolean;
}

export interface TeammateRecord {
  id: string;
  name: string;
  pos: string;
  age: number;
  personality: TeammatePersonality;
  approval: number; // 0..100
  isCaptain?: boolean;
  isBuddy?: boolean;
}

export interface ClubRivalries {
  bitter: string[]; // 3-letter club codes
  moderate: string[]; // 3-letter club codes
}

export interface Club {
  id: string;
  name: string;
  code: string;
  ovr?: number;
  tier?: string;
  expectation?: 'TITLE_RACE' | 'TOP_4' | 'MID_TABLE' | 'SURVIVAL';
  playstyle?: 'POSSESSION' | 'HIGH_PRESS' | 'COUNTER_ATTACK' | 'LOW_BLOCK';
  minutesOutlook?: 'INSTANT_STARTER' | 'ROTATION' | 'PROSPECT';
  weeklyWage?: number;
  boardPressure?: 'LOW' | 'STEADY' | 'MODERATE' | 'HIGH' | 'EXTREME';
  coachPatienceMod?: number;
  scoutingNote?: string;
  attack: number;
  defense: number;
  reputation: number;
  morale?: number; // 0..100 default 55
  momentum?: number; // -3..+3 default 0
  placeholder_color: string;
  stadium?: string;
  manager?: string;
  assistantCoach?: string;
  topScorer?: string;
  derbyRivalId?: string;
  rivalries?: ClubRivalries;
}

export interface ClubDynamicState {
  clubId: string;
  morale: number; // 0..100
  momentum: number; // -3..+3
}

export interface ShopItem {
  id: string;
  name: string;
  kind: 'gear' | 'consumable';
  price: number;
  effectText: string;
  tradeoffText?: string;
  description: string;
  statKey?: StatKey;
  rollBonus?: number;
  statusGrant?: StatusId;
  statusDuration?: number;
  crashStatus?: StatusId;
  countersTag?: string;
  sellPrice?: number;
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
  sharpness?: number;
  rivalHeat?: number;
}

export interface EventOutcome {
  text: string;
  deltas: StatDeltas;
  log: string;
}

export interface EventMinStat {
  stat: StatKey;
  value: number;
  label?: string;
}

export interface EventChoice {
  id: string;
  label: string;
  stat: StatKey;
  dc: number;
  reckless?: boolean;
  riskTag?: 'SAFE' | 'BALANCED' | 'WILDCARD';
  minStat?: EventMinStat;
  followUpEventId?: string;
  followUpDelayDays?: number;
  followUpReason?: string;
  statusOnSuccess?: StatusId | { id: StatusId; days?: number };
  statusOnFail?: StatusId | { id: StatusId; days?: number };
  pressToneShift?: PressTone;
  quoteTemplate?: string;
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
  awayOnly?: boolean;
  followUpOnly?: boolean;
  counteredByItemId?: string;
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
  rivalryTier?: RivalryTier;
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
  affinityScore?: number; // 0 to 100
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
  interestCharged?: number;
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

export type NewsCategory = 'TABLE' | 'EUROPE' | 'RECORD' | 'LOCAL' | 'ODDITY' | 'QUOTE' | 'RUMOUR';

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
  wageOffer?: number;
  scoutingReason?: string;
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
  isSocial?: boolean;
  isDecision?: boolean;
  isMatch?: boolean;
  pressureDCBonus?: number;
  pressureLabel?: string;
  playingThroughPain?: boolean;
  rivalryTier?: RivalryTier;
  teamMorale?: number;
  isUnderdog?: boolean;
  isChaosEvent?: boolean;
  isAuthorityCheck?: boolean;
  isFlairCheck?: boolean;
  isLoanCheck?: boolean;
  isRallySpeech?: boolean;
  isSubAppearance?: boolean;
  isComebackMatch?: boolean;
  isEarlyKickoff?: boolean;
  isLowBlock?: boolean;
  isTrailing?: boolean;
  isYellowCheck?: boolean;
  isRefCheck?: boolean;
  isComebackInterview?: boolean;
  isCoachInstruction?: boolean;
  isCounter?: boolean;
  isAerial?: boolean;
  isPhysicalDuel?: boolean;
  isDirectShot?: boolean;
  isTraining?: boolean;
  isBallisticoShot?: boolean;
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
  approval: number; // Manager Trust 0..100 (mirrored as gafferTrust)
  gafferTrust: number; // 0..100
  trainStreak: number;
  moodTags: MoodTag[];
  activeStatuses: ActiveStatus[];
  traits: PlayerTrait[];
  yellowCards: number;
  suspendedMatches: number;
  injuryDays: number;
  injurySeverity: InjurySeverity;
  injured?: boolean;
  playedThroughPain?: boolean;
  buddy: Relationship | null;
  rival: Relationship | null;
  buddyTrust: number; // 0..100
  rivalHeat: number; // 0..100
  dressingRoomMood: DressingRoomMood;
  pressTone: PressTone;
  lastQuote?: string;
  trophies: TrophyRecord[];
  seasonGoals: number;
  seasonAssists: number;
  stats: PlayerStats;
  matchSharpness: number; // 0..100 rolling 3-match momentum
  recentRatings: number[];
  goals: number;
  assists: number;
  appearances: number;
  titles: number;
  // Economy, UK U18 rules & debt
  cash: number;
  weeklyWage?: number;
  debt: number; // positive amount owed across active loans + emergency overdraft
  loans: LoanRecord[];
  financialDistress: boolean;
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
  // v0.2.1 Origin traits, respect & locker room personalities
  originTraitId?: OriginTraitId;
  squadRespect?: number; // 0..100
  heavyLegsImmuneUsedWeek?: number;
  teammates?: TeammateRecord[];
  // Unified v1 + v2 bridge fields (all optional for backward compatibility)
  archetypeId?: string;
  v1OriginId?: string;
  v1AgentId?: string;
  v1RoleSkills?: string[];
  v1TraitIds?: string[];
  heightCm?: number;
  weightKg?: number;
  biometricTag?: string;
  statXp?: Partial<Record<StatKey, number>>;
  pipProgress?: Partial<Record<StatKey, number>>; // 0..4 pips; 5 pips => +1 integer stat
  hotStreak?: number; // consecutive sharp sessions (2+ grants +1 live bonus)
  safeRepStreak?: number; // consecutive safe reps (2+ cools sharpness)
  matchPrepTag?: { label: string; stat: StatKey | 'all'; bonus: number; createdDay: number } | null;
  // Master Overhaul fields (optional for seamless legacy save migration)
  heat?: number; // -100 (ON TILT) to +100 (BALLISTICO)
  fame?: number; // 0 (UNKNOWN) to 100 (NATIONAL CIRCUS)
  careerTags?: CareerTagId[];
  weekBeat?: WeekBeat;
  matchTicketStubs?: MatchTicketStub[];
  activeSponsor?: SponsorDeal | null;
  activeGrudges?: RunningGrudge[];
  scandalPending?: { headline: string; dayIndex: number; fineRisk: number } | null;
  casinoTrips?: number;
  sharpSessionsTotal?: number;
  // Immersion, Pacing, Culture & Scrapbook fields
  studSetup?: StudSetup;
  noticeboardMission?: NoticeboardMission | null;
  completedMissions?: number;
  careerLadderRung?: 1 | 2 | 3 | 4 | 5;
  pagerInbox?: PagerMessage[];
  scrapbookCuttings?: ScrapbookCutting[];
  terraceChant?: TerraceChant | null;
  activeFines?: DressingRoomFine[];
  cultHeroPoints?: number;
  bestMatchRating?: number;
  derbyWins?: number;
  derbyLosses?: number;
  cursedTrimDays?: number;
  lastBarberWeek?: number;
  lastPubWeek?: number;
  lastBootRoomWeek?: number;
  lastPodcastWeek?: number;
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
  schemaVersion: number;
  version: number;
  player: PlayerState;
  league: LeagueRow[];
  fixtures: Fixture[];
  log: CareerLogEntry[];
  seasonHistory: SeasonRecord[];
  lastEventIds: string[];
  eventCooldowns: Record<string, number>;
  newsCooldowns: Record<string, number>;
  followUpQueue: FollowUpEntry[];
  euroCompetition: Competition | null;
  lastHeadline?: string;
  lastNewsQuote?: DailyNewsEntry;
  pendingTransferOffers?: TransferOffer[];
  pendingSeasonSummary?: SeasonAwardSummary | null;
  leagueWire: LeagueWireItem[];
  ticketStubs: TicketStub[];
  pinboardIndex: number;
  dailyNews?: DailyNewsEntry | null;
  dailyNewsFeed?: DailyNewsEntry[];
  recentNews?: NewsHistoryItem[];
  pendingVerdict?: ContractVerdictResult | null;
  clubStates?: Record<string, ClubDynamicState>;
  fullSeasonFixtures?: Fixture[];
  lastSundayBackPage?: SundayBackPageData | null;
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
  statusBonus?: number;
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
  crtMode: CrtMode;
  crtBloom: boolean;
}

export interface PostMatchDestination {
  id: string;
  label: string;
  subtitle: string;
  tag?: string;
  deltas: StatDeltas;
  statusGrant?: StatusId;
  pressToneShift?: PressTone;
  quoteTemplate?: string;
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
