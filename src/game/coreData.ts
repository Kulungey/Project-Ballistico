import balanceJson from '../data/balance.json';
import clubsJson from '../data/clubs.json';
import namePoolsJson from '../data/name_pools.json';
import traitsJson from '../data/traits.json';
import archetypesJson from '../data/archetypes.json';
import skillsJson from '../data/skills.json';
import agentsJson from '../data/agents.json';
import eventsExpandedJson from '../data/events_expanded.json';
import { formatDisplayLabel, sanitizeUiText } from './displayLabels';
import type {
  Club,
  EventChoice,
  GameEvent,
  OutcomeTier,
  PlayerState,
  Position,
  RollBonusLine,
  RollContext,
  StatDeltas,
  StatKey,
} from './types';

export interface BalanceConfig {
  dc_offsets: Record<string, number>;
  dice: { ctx_min: number; ctx_max: number; creation_mod_cap: number; base_dc: number; opp_base: number; opp_divisor: number; attr_base: number; attr_divisor: number };
  dixon_coles: Record<string, number>;
  staff_favor: Record<string, number>;
  rivalry: Record<string, number>;
  progression: Record<string, number>;
  squad: Record<string, unknown>;
}

export type ClubExpectation = 'TITLE_RACE' | 'TOP_4' | 'MID_TABLE' | 'SURVIVAL';
export type ClubPlaystyle = 'POSSESSION' | 'HIGH_PRESS' | 'COUNTER_ATTACK' | 'LOW_BLOCK';
export type MinutesOutlook = 'INSTANT_STARTER' | 'ROTATION' | 'PROSPECT';

export interface ClubOption {
  id: string; name: string; code: string; ovr: number; tier: string;
  expectation: ClubExpectation; playstyle: ClubPlaystyle; minutesOutlook: MinutesOutlook;
  weeklyWage: number; boardPressure: string; wageTier: '£' | '££' | '£££';
  coachPatienceMod: number; scoutingNote: string; derbyRivalId: string; derbyRivalName: string;
  stadium: string; manager: string;
}

export interface OriginDef {
  id: string; name: string; desc: string; mods: Partial<Record<StatKey, number>>;
  startCashDelta?: number; startFameDelta?: number; coach_favor_delta?: number; assistant_favor_delta?: number;
}

export interface ArchetypeTrainingMeta {
  primaryStat: StatKey; secondaryStat: StatKey; checkStat: StatKey;
  drillTitle: string; drillSummary: string; checkLabel: string; matchTagLabel: string;
}

export interface ArchetypeDef {
  id: string; name: string; pos: Position; mods: Partial<Record<StatKey, number>>;
  default_skills: string[]; training?: ArchetypeTrainingMeta;
}

export interface SkillDef { id: string; name: string; pos: Position; pitch_effect: string; world_effect: string }
export interface TraitDef { id: string; name: string; kind: 'buff' | 'debuff' | 'mixed'; buff: string; risk: string; desc: string; counterbalance?: string }

export interface AgentDef {
  id: string; name: string; roleTag?: string; fee_pct: number; wage_mult: number; sponsor_mult: number;
  coach_patience_delta: number; personality?: string; perk: string; buff_summary?: string; tax_summary?: string;
  escape_roll_mod?: number; shady_roll_mod?: number; legal_shield_mod?: number; deadline_roll_mod?: number; media_roll_mod?: number;
}

export interface NamePoolsDef {
  first: string[]; last: string[]; meme_names: string[]; coach_first: string[]; coach_last: string[]; rival_quirks: string[]; cup_names?: string[];
}

export interface BiometricProfile {
  height_cm: number; weight_kg: number; bmi: number;
  tag: 'POCKET' | 'CUBE' | 'BEANPOLE' | 'TOWER' | 'UNIT' | 'MODERN';
  buildLabel: string; summary: string; statDeltas: Partial<Record<StatKey, number>>;
  aerialMod: number; controlMod: number; lateStaminaMod: number; strideCounterMod: number;
  duelMod: number; foulDrawMod: number; extraInjuryRisk: boolean;
}

export interface CreationPayload {
  name: string; seed: number; clubId: string; originId: string; archetypeId: string; agentId: string;
  heightCm: number; weightKg: number; roleSkills: string[]; traits: string[];
  stats: Record<StatKey, number>; biometricTag: string;
}

export interface RoleTrainingCurriculum extends ArchetypeTrainingMeta {
  archetypeId: string; archetypeName: string; baseDc: number;
}

export interface LegacyCardSummary {
  grade: 'LEGEND' | 'CULT HERO' | 'SOLID PRO' | 'JOURNEYMAN' | 'MEME';
  archetypeLabel: string; frameLabel: string; agentLabel: string;
  trophiesCount: number; derbyPoints: number; goalsPerApp: string; epitaph: string;
}

export const BALANCE = balanceJson as unknown as BalanceConfig;
export const NAME_POOLS = namePoolsJson as unknown as NamePoolsDef;
export const TRAITS = (traitsJson as unknown as { traits: TraitDef[] }).traits;
export const ORIGINS = (archetypesJson as unknown as { origins: OriginDef[] }).origins;
export const ARCHETYPES = (archetypesJson as unknown as { archetypes: ArchetypeDef[] }).archetypes;
export const SKILLS = (skillsJson as unknown as { skills: SkillDef[] }).skills;
export const AGENTS = (agentsJson as unknown as { agents: AgentDef[] }).agents;

const CANONICAL_CLUBS = (clubsJson as unknown as { clubs: Club[] }).clubs;
const CLUB_BY_ID = Object.fromEntries(CANONICAL_CLUBS.map((c) => [c.id, c]));

export const CLUB_OPTIONS: ClubOption[] = CANONICAL_CLUBS.map((c) => {
  const weeklyWage = c.weeklyWage ?? 160;
  return {
    id: c.id, name: c.name, code: c.code,
    ovr: c.ovr ?? Math.round((c.attack + c.defense) / 2),
    tier: c.tier ?? 'B', expectation: c.expectation ?? 'MID_TABLE',
    playstyle: c.playstyle ?? 'COUNTER_ATTACK', minutesOutlook: c.minutesOutlook ?? 'ROTATION',
    weeklyWage, boardPressure: c.boardPressure ?? 'MODERATE',
    wageTier: weeklyWage >= 195 ? '£££' : weeklyWage >= 160 ? '££' : '£',
    coachPatienceMod: c.coachPatienceMod ?? 0,
    scoutingNote: c.scoutingNote ?? 'Reliable starting berth with honest football.',
    derbyRivalId: c.derbyRivalId ?? '',
    derbyRivalName: (c.derbyRivalId && CLUB_BY_ID[c.derbyRivalId]?.name) || 'Local Rivals',
    stadium: c.stadium ?? 'Club Ground', manager: c.manager ?? 'First-Team Boss',
  };
});

export const CLUB_OPTION_MAP: Record<string, ClubOption> = Object.fromEntries(CLUB_OPTIONS.map((c) => [c.id, c]));
export const ORIGIN_MAP: Record<string, OriginDef> = Object.fromEntries(ORIGINS.map((o) => [o.id, o]));
export const ARCHETYPE_MAP: Record<string, ArchetypeDef> = Object.fromEntries(ARCHETYPES.map((a) => [a.id, a]));
export const SKILL_MAP: Record<string, SkillDef> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const TRAIT_MAP: Record<string, TraitDef> = Object.fromEntries(TRAITS.map((t) => [t.id, t]));
export const AGENT_MAP: Record<string, AgentDef> = Object.fromEntries(AGENTS.map((a) => [a.id, a]));

const LEGACY_CLUB_ALIAS: Record<string, string> = {
  arsenaal: 'arsnal', asten_villians: 'astn_villa', bournemuffin: 'boredmouth', bredford: 'breadford',
  blighton: 'brighon', chelski: 'chelsee', coventree: 'covernery', palace_shambles: 'crybaby_palace',
  evorton: 'evertone', ipswich_tractors: 'ipswitch', leads_unite: 'leedz_unite', man_shity: 'manchest_shity',
  man_unite: 'manchest_unite', newcastled: 'newcastl', nottm_forager: 'notts_jungle', sunderbland: 'slumberland', tottenspurs: 'totnum',
};

export const mapClubV1IdToLegacy = (id: string): string => (CLUB_BY_ID[id] ? id : LEGACY_CLUB_ALIAS[id] ?? 'manchest_unite');
export const mapArchetypePositionToLegacy = (id?: string): Position =>
  !id ? 'ST' : id.startsWith('GK') ? 'GK' : id.startsWith('DEF') ? 'DEF' : id.startsWith('MID') ? 'MID' : 'ST';
export const getSkillDisplayName = (id: string): string => SKILL_MAP[id]?.name ?? formatDisplayLabel(id);
export const getTraitDisplayName = (id: string): string => TRAIT_MAP[id]?.name ?? formatDisplayLabel(id);
export const getAgentDisplayInfo = (id?: string): AgentDef | undefined => (id ? AGENT_MAP[id] : undefined);
export const getArchetypeDisplayInfo = (id?: string): ArchetypeDef | undefined => (id ? ARCHETYPE_MAP[id] : undefined);

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const STAT_KEYS: StatKey[] = ['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'];
const OUTCOME_KEYS: OutcomeTier[] = ['critical_fail', 'fail', 'success', 'critical_success'];

type BioSpec = Omit<BiometricProfile, 'height_cm' | 'weight_kg' | 'bmi'>;
const BIO_SPECS: Record<BiometricProfile['tag'], BioSpec> = {
  POCKET: { tag: 'POCKET', buildLabel: 'Pocket Rocket', summary: '+2 Pace, +2 Tight Control, +1 Foul-Draw / -2 Aerial, -1 Physical Duels, fragile knocks', statDeltas: { pace: 2, stamina: -1 }, aerialMod: -2, controlMod: 2, lateStaminaMod: 0, strideCounterMod: 0, duelMod: -1, foulDrawMod: 1, extraInjuryRisk: true },
  CUBE: { tag: 'CUBE', buildLabel: 'Stocky Pitbull', summary: '+2 Physical Duels, +1 Pace, +1 Low-Center Control / -2 Stamina, -1 Aerial & Counter Stride', statDeltas: { pace: 1, stamina: -2 }, aerialMod: -1, controlMod: 1, lateStaminaMod: -1, strideCounterMod: -1, duelMod: 2, foulDrawMod: 0, extraInjuryRisk: false },
  BEANPOLE: { tag: 'BEANPOLE', buildLabel: 'Lean Runner', summary: '+2 Aerial Reach, +1 Open Counter Stride / -2 Acceleration, -2 Tight Control, fragile knocks', statDeltas: { pace: -2, passing: -1 }, aerialMod: 2, controlMod: -2, lateStaminaMod: 0, strideCounterMod: 1, duelMod: -1, foulDrawMod: 0, extraInjuryRisk: true },
  TOWER: { tag: 'TOWER', buildLabel: 'Towering Target', summary: '+2 Aerial Dominance, +1 Physical Duels, +1 Counter Stride / -1 Acceleration, -2 Tight Control', statDeltas: { pace: -1 }, aerialMod: 2, controlMod: -2, lateStaminaMod: 0, strideCounterMod: 1, duelMod: 1, foulDrawMod: 0, extraInjuryRisk: false },
  UNIT: { tag: 'UNIT', buildLabel: 'Heavyweight Unit', summary: '+2 Physical Duels, +1 Aerial / -2 Acceleration, -1 Stamina, -1 Tight Control & Late Legs', statDeltas: { pace: -2, stamina: -1 }, aerialMod: 1, controlMod: -1, lateStaminaMod: -1, strideCounterMod: 0, duelMod: 2, foulDrawMod: 0, extraInjuryRisk: false },
  MODERN: { tag: 'MODERN', buildLabel: 'Balanced Athlete', summary: 'Clean all-round frame — zero biometric penalties, reliable across tight spaces & duels', statDeltas: {}, aerialMod: 0, controlMod: 0, lateStaminaMod: 0, strideCounterMod: 0, duelMod: 0, foulDrawMod: 0, extraInjuryRisk: false },
};

export function getBiometricProfile(heightCm: number, weightKg: number): BiometricProfile {
  const h = clamp(Math.round(heightCm), 162, 203);
  const w = clamp(Math.round(weightKg), 56, 102);
  const bmi = Math.round((w / ((h / 100) ** 2)) * 10) / 10;
  const tag: BiometricProfile['tag'] =
    h <= 173 && bmi < 24.5 ? 'POCKET'
      : h <= 175 && bmi >= 24.5 ? 'CUBE'
        : h >= 188 && bmi < 22.0 ? 'BEANPOLE'
          : h >= 188 && bmi < 24.8 ? 'TOWER'
            : h >= 188 || bmi >= 25.2 ? 'UNIT'
              : 'MODERN';
  return { height_cm: h, weight_kg: w, bmi, ...BIO_SPECS[tag] };
}

export const getPlayerBiometrics = (p: Pick<PlayerState, 'heightCm' | 'weightKg'>): BiometricProfile | null =>
  p.heightCm && p.weightKg ? getBiometricProfile(p.heightCm, p.weightKg) : null;

export function computeCreationPreview(input: { origin_id: string; archetype_id: string; height_cm: number; weight_kg: number }) {
  const origin = ORIGIN_MAP[input.origin_id] ?? ORIGINS[0];
  const arch = ARCHETYPE_MAP[input.archetype_id] ?? ARCHETYPES[0];
  const bio = getBiometricProfile(input.height_cm, input.weight_kg);
  const cap = BALANCE.dice.creation_mod_cap;
  const mods: Record<StatKey, number> = { pace: 0, shooting: 0, passing: 0, stamina: 0, morale: 0, form: 0 };
  const stats: Record<StatKey, number> = { pace: 50, shooting: 50, passing: 50, stamina: 50, morale: 50, form: 50 };
  let capped = false;
  for (const k of STAT_KEYS) {
    const raw = (origin.mods[k] ?? 0) + (arch.mods[k] ?? 0) + (bio.statDeltas[k] ?? 0);
    if (Math.abs(raw) > cap) capped = true;
    mods[k] = clamp(raw, -cap, cap);
    stats[k] = clamp(50 + mods[k] * 3, 25, 85);
  }
  return { stats, mods, bio, capped };
}

const DEFAULT_TRAINING_BY_POS: Record<Position, ArchetypeTrainingMeta> = {
  ST: { primaryStat: 'shooting', secondaryStat: 'pace', checkStat: 'shooting', drillTitle: 'Box Movement & One-Touch Finishing', drillSummary: 'Dart near-post, bury half-chances, stay lethal.', checkLabel: 'Snap Finish Circuit', matchTagLabel: 'Sharp Finisher' },
  MID: { primaryStat: 'passing', secondaryStat: 'stamina', checkStat: 'passing', drillTitle: 'Rondo Tempo & Line-Splitting Passes', drillSummary: 'Scan early and thread first-time diagonals.', checkLabel: 'Pressed Pivot Drill', matchTagLabel: 'Tempo Set' },
  DEF: { primaryStat: 'stamina', secondaryStat: 'morale', checkStat: 'stamina', drillTitle: 'Defensive Line Duels & Clearances', drillSummary: 'Dominate crosses and win the first contact.', checkLabel: 'Heavy Cross Clearing', matchTagLabel: 'Iron Stopper' },
  GK: { primaryStat: 'form', secondaryStat: 'morale', checkStat: 'form', drillTitle: 'Point-Blank Reflexes & Tip-Overs', drillSummary: 'Spring off your line and claw top-corner strikes wide.', checkLabel: 'Rapid-Fire Shot Drill', matchTagLabel: 'Brick Wall' },
};

const POS_NAMES: Record<Position, string> = { GK: 'Goalkeeper', ST: 'Forward', MID: 'Midfielder', DEF: 'Defender' };

export function getRoleTrainingCurriculum(player: Pick<PlayerState, 'position' | 'archetypeId'>): RoleTrainingCurriculum {
  const arch = player.archetypeId ? ARCHETYPE_MAP[player.archetypeId] : undefined;
  return {
    archetypeId: arch?.id ?? `${player.position}_CORE`,
    archetypeName: arch?.name ?? POS_NAMES[player.position],
    baseDc: 12,
    ...(arch?.training ?? DEFAULT_TRAINING_BY_POS[player.position] ?? DEFAULT_TRAINING_BY_POS.ST),
  };
}

const SKILL_KEYWORDS: Record<StatKey, string[]> = {
  shooting: ['finish', 'shot', 'header', 'tap-in', 'penalty'],
  passing: ['pass', 'vision', 'cross', 'distribution', 'diagonal'],
  pace: ['sprint', 'pace', 'flank', 'dribble', 'rush-out'],
  stamina: ['press', 'stamina', 'duel', 'tackle', 'clear'],
  form: ['save', 'reflex', 'claim', 'stare-down'],
  morale: ['save', 'reflex', 'claim', 'stare-down'],
};
const SOCIAL_KEYWORDS = ['media', 'clout', 'mind-games', 'bluff', 'composure'];

export function getExpandedRollModifiers(player: PlayerState, statKey: StatKey, ctx?: RollContext): { bonus: number; items: RollBonusLine[] } {
  let bonus = 0;
  const items: RollBonusLine[] = [];
  const add = (label: string, value: number) => {
    if (value !== 0) { bonus += value; items.push({ label: label.toUpperCase(), value }); }
  };

  if (ctx?.isMatch && player.matchPrepTag && player.matchPrepTag.bonus > 0 && (player.matchPrepTag.stat === statKey || player.matchPrepTag.stat === 'all')) {
    add(`MIDWEEK DRILL: ${player.matchPrepTag.label}`, player.matchPrepTag.bonus);
  }

  const bio = getPlayerBiometrics(player);
  if (bio) {
    if (statKey === 'pace' && !ctx?.isCounter) add(`${bio.buildLabel} ACCEL`, bio.statDeltas.pace ?? 0);
    if (ctx?.isCounter && (statKey === 'pace' || statKey === 'passing')) add(`${bio.buildLabel} STRIDE`, bio.strideCounterMod);
    if (ctx?.isAerial || ctx?.isPhysicalDuel) add(`${bio.buildLabel} AERIAL`, bio.aerialMod);
    if (ctx?.isPhysicalDuel) add(`${bio.buildLabel} DUEL`, bio.duelMod);
    if ((statKey === 'passing' || ctx?.isFlairCheck) && (ctx?.isMatch || ctx?.isLowBlock)) add(`${bio.buildLabel} TOUCH`, bio.controlMod);
    if ((ctx?.minute ?? 0) >= 70 && statKey === 'stamina') add(`${bio.buildLabel} LATE LEGS`, bio.lateStaminaMod);
  }

  for (const tid of player.v1TraitIds ?? []) {
    const n = getTraitDisplayName(tid);
    const bigGame = Boolean(ctx?.isTitleDecider || ctx?.rivalryTier === 'BITTER');
    switch (tid) {
      case 'TR_CLINICAL':
        if ((ctx?.isDirectShot || ctx?.isMatch) && statKey === 'shooting') add(n, 1);
        else if (ctx?.isDerby && statKey === 'morale') add(`${n} COLD`, -1);
        break;
      case 'TR_CLUTCH':
        if (bigGame || ctx?.isDerby) add(n, 2);
        else if (ctx?.isMatch && (ctx?.minute ?? 45) <= 30 && statKey === 'passing') add(`${n} SLOW`, -1);
        break;
      case 'TR_SHITHOUSE':
      case 'TR_TUNNEL_MONSTER':
        if (ctx?.isRivalMatch || ctx?.isPhysicalDuel) add(n, 2);
        else if (ctx?.isRefCheck || (tid === 'TR_SHITHOUSE' && ctx?.isYellowCheck)) add(`${n} REP`, -1);
        break;
      case 'TR_WORKHORSE':
        if (statKey === 'stamina' && ((ctx?.minute ?? 0) >= 70 || ctx?.isCoachInstruction || ctx?.isTraining)) add(n, 1);
        else if ((ctx?.isFlairCheck || ctx?.isBallisticoShot) && player.stats.stamina < 45) add(`${n} HEAVY`, -1);
        break;
      case 'TR_MEDIA_DARLING':
        if (ctx?.isPresser) add(n, 1);
        else if (ctx?.isTraining) add(`${n} DISTRACTED`, -1);
        break;
      case 'TR_GLASS_HAMSTRING':
        if (statKey === 'pace' && (ctx?.isMatch || ctx?.isCounter)) add(`${n} BURST`, 2);
        else if (ctx?.isComebackMatch || ctx?.isSubAppearance) add(`${n} SPARK`, 2);
        break;
      case 'TR_BOTTLE_JOB':
        if (bigGame) add(statKey === 'passing' ? `${n} SAFE` : n, statKey === 'passing' ? 1 : -2);
        else if (ctx?.isMatch && statKey === 'shooting') add(`${n} FREE`, 2);
        break;
      case 'TR_GRAVY_TRAIN':
        if (ctx?.isPresser) add(n, 1);
        else if (ctx?.isCoachInstruction) add(`${n} EGO`, -1);
        break;
      case 'TR_GREMLIN':
        if (ctx?.isChaosEvent || ctx?.isFlairCheck) add(n, 2);
        else if (ctx?.isAuthorityCheck) add(`${n} SUSP`, -2);
        break;
    }
  }

  for (const sid of player.v1RoleSkills ?? []) {
    const sk = SKILL_MAP[sid];
    if (!sk) continue;
    const desc = `${sk.name} ${sk.pitch_effect ?? ''} ${sk.world_effect ?? ''}`.toLowerCase();
    const matchHit = (ctx?.isMatch || ctx?.isTraining) && SKILL_KEYWORDS[statKey].some((kw) => desc.includes(kw));
    const worldHit = !ctx?.isMatch && (ctx?.isSocial || ctx?.isPresser || ctx?.isAuthorityCheck) && SOCIAL_KEYWORDS.some((kw) => desc.includes(kw));
    if (matchHit || worldHit) { add(sk.name, 1); break; }
  }

  const agent = player.v1AgentId ? AGENT_MAP[player.v1AgentId] : undefined;
  if (agent) {
    if (ctx?.isPresser && agent.media_roll_mod) add(agent.name, agent.media_roll_mod);
    if (ctx?.isLoanCheck && agent.escape_roll_mod) add(agent.name, agent.escape_roll_mod);
    if (ctx?.isRefCheck && agent.legal_shield_mod) add(agent.name, agent.legal_shield_mod);
    if (ctx?.isChaosEvent && agent.shady_roll_mod) add(agent.name, agent.shady_roll_mod);
  }
  return { bonus, items };
}

const toStat = (raw: unknown): StatKey => {
  const s = String(raw ?? 'morale').toLowerCase() as StatKey;
  return STAT_KEYS.includes(s) ? s : 'morale';
};

const DELTA_KEY_MAP: Record<string, keyof StatDeltas> = {
  pace: 'pace', shooting: 'shooting', passing: 'passing', stamina: 'stamina', morale: 'morale', form: 'form',
  approval: 'approval', coach_favor: 'approval', staff_favor: 'approval',
  cohesion: 'cohesion', locker_room_morale: 'cohesion', cash: 'cash', money: 'cash',
  buddy: 'buddy', injuryDays: 'injuryDays', injury_days: 'injuryDays', sharpness: 'sharpness', match_sharpness: 'sharpness',
};

function normalizeExpandedDeltas(raw?: Record<string, unknown>): StatDeltas {
  if (!raw) return {};
  const out: StatDeltas = {};
  for (const [k, rv] of Object.entries(raw)) {
    const v = Number(rv);
    if (!Number.isFinite(v)) continue;
    if (k === 'rival' || k === 'heat_delta') { out.rivalHeat = (out.rivalHeat ?? 0) + Math.abs(Math.round(v)); continue; }
    const mapped = DELTA_KEY_MAP[k];
    if (mapped) out[mapped] = (out[mapped] ?? 0) + Math.round(v);
  }
  return out;
}

function buildOutcome(tier: OutcomeTier, stat: StatKey, title: string, tagOnFail: string, coachDelta: number, heatDelta: number) {
  const safe = sanitizeUiText(title);
  if (tier === 'critical_success') return { text: `Pulled off brilliantly — ${safe} swings completely your way. The squad is buzzing.`, deltas: { morale: 4, form: 2, approval: Math.max(2, coachDelta + 3), cohesion: 3, [stat]: 1 } as StatDeltas, log: `Nailed ${safe} (CRIT).` };
  if (tier === 'success') return { text: `Handled cleanly. ${safe} lands well with the dressing room and staff.`, deltas: { morale: 2, form: 1, approval: Math.max(1, coachDelta + 1), cohesion: 1 } as StatDeltas, log: `Handled ${safe}.` };
  if (tier === 'fail') return { text: `Awkward fumble during ${safe}.${tagOnFail ? ` (${formatDisplayLabel(tagOnFail)})` : ''} The assistant coach scribbled something ominous.`, deltas: { morale: -2, approval: Math.min(-1, coachDelta ? -Math.abs(coachDelta) : -2), rivalHeat: Math.max(0, heatDelta) } as StatDeltas, log: `Stumbled in ${safe}.` };
  return { text: `Disaster during ${safe}. Screenshots hit the group chat before the kettle boiled.`, deltas: { morale: -5, form: -2, approval: Math.min(-4, -Math.abs(coachDelta) - 2), cohesion: -2, rivalHeat: Math.max(2, heatDelta) } as StatDeltas, log: `Botched ${safe} (NAT 1).` };
}

const buildOutcomesMap = (stat: StatKey, title: string, tagOnFail: string, coachDelta: number, heatDelta: number) =>
  Object.fromEntries(OUTCOME_KEYS.map((t) => [t, buildOutcome(t, stat, title, tagOnFail, coachDelta, heatDelta)])) as Record<OutcomeTier, { text: string; deltas: StatDeltas; log: string }>;

const seenExpIds = new Set<string>();
export const EXPANDED_GAME_EVENTS: GameEvent[] = ((eventsExpandedJson as unknown as { events: Record<string, unknown>[] }).events || [])
  .filter((raw) => {
    const id = String(raw.id ?? '');
    if (!id || seenExpIds.has(id)) return false;
    seenExpIds.add(id);
    return true;
  })
  .map((raw) => {
    const id = String(raw.id);
    const title = sanitizeUiText(String(raw.title ?? 'Touchline Incident'));
    const description = sanitizeUiText(String(raw.description ?? 'Something questionable unfolded near the cones.'));
    const baseStat = toStat(raw.stat);
    const baseDc = Number.isFinite(Number(raw.dc)) ? Math.round(Number(raw.dc)) : 12;
    const tagOnFail = String(raw.tag_on_fail ?? '');
    const coachDelta = Number.isFinite(Number(raw.coach_delta)) ? Math.round(Number(raw.coach_delta)) : 0;
    const heatDelta = Number.isFinite(Number(raw.heat_delta)) ? Math.round(Number(raw.heat_delta)) : 0;
    const choicesRaw = Array.isArray(raw.choices) ? (raw.choices as Record<string, unknown>[]) : [];
    const rawCat = String(raw.category ?? 'CLUB');

    const choices: EventChoice[] = choicesRaw.length > 0
      ? choicesRaw.map((c, idx) => {
          const st = toStat(c.stat ?? baseStat);
          const rawOuts = (c.outcomes && typeof c.outcomes === 'object' ? c.outcomes : {}) as Record<string, Record<string, unknown>>;
          const outcomes = Object.fromEntries(
            OUTCOME_KEYS.map((tier) => [
              tier,
              rawOuts[tier]
                ? { text: sanitizeUiText(String(rawOuts[tier].text ?? '')), deltas: normalizeExpandedDeltas(rawOuts[tier].deltas as Record<string, unknown>), log: sanitizeUiText(String(rawOuts[tier].log ?? '')) }
                : buildOutcome(tier, st, title, tagOnFail, coachDelta, heatDelta),
            ]),
          ) as Record<OutcomeTier, { text: string; deltas: StatDeltas; log: string }>;
          return { id: String(c.id ?? `${id}_c${idx}`), label: sanitizeUiText(String(c.label ?? `Option ${idx + 1}`)), stat: st, dc: Number.isFinite(Number(c.dc)) ? Math.round(Number(c.dc)) : baseDc, riskTag: idx === 0 ? 'BALANCED' : 'WILDCARD', outcomes };
        })
      : [
          { id: `${id}_bold`, label: `Commit (${formatDisplayLabel(baseStat)} Check)`, stat: baseStat, dc: baseDc, riskTag: 'WILDCARD', outcomes: buildOutcomesMap(baseStat, title, tagOnFail, coachDelta, heatDelta) },
          { id: `${id}_safe`, label: 'Play It Safe & Keep Quiet', stat: 'morale', dc: Math.max(8, baseDc - 2), riskTag: 'SAFE', outcomes: buildOutcomesMap('morale', title, tagOnFail, coachDelta, heatDelta) },
        ];

    return {
      id: `exp_${id}`,
      category: rawCat === 'matchday_chaos' ? 'in_pitch' : 'off_pitch',
      subtype: rawCat === 'matchday_chaos' ? 'match' : rawCat === 'media_sponsor' ? 'explore' : 'goofy',
      title, illustration_placeholder: `ARCHIVE / ${formatDisplayLabel(rawCat).toUpperCase()}`,
      placeholder_color: '#e3dac6', description, choices,
    };
  });

const EPITAPHS: Record<LegacyCardSummary['grade'], string> = {
  LEGEND: 'Bronze statue commissioned beside the burger van.',
  'CULT HERO': 'Sung about in every rainy away end for thirty years.',
  'SOLID PRO': 'Trusted squad fixture with pristine shinpads.',
  JOURNEYMAN: 'Collected seven club tracksuits and a loyal cult following.',
  MEME: 'Immortalized forever on late-night compilation clips.',
};

export function buildLegacyCardSummary(player: PlayerState): LegacyCardSummary {
  const trophiesCount = (player.trophies ?? []).length;
  const g = player.goals ?? 0;
  const score = g * 2 + (player.assists ?? 0) + trophiesCount * 18 + (player.derbyPoints ?? 0) * 3 + Math.round((player.approval ?? 50) * 0.25);
  const grade: LegacyCardSummary['grade'] =
    score >= 120 ? 'LEGEND' : score >= 75 ? 'CULT HERO' : score >= 45 ? 'SOLID PRO' : score >= 20 ? 'JOURNEYMAN' : 'MEME';
  return {
    grade,
    archetypeLabel: getArchetypeDisplayInfo(player.archetypeId)?.name ?? player.position,
    frameLabel: player.biometricTag ? formatDisplayLabel(player.biometricTag) : 'Balanced Athlete',
    agentLabel: getAgentDisplayInfo(player.v1AgentId)?.name ?? 'Independent',
    trophiesCount, derbyPoints: player.derbyPoints ?? 0,
    goalsPerApp: (g / Math.max(1, player.appearances ?? 0)).toFixed(2),
    epitaph: EPITAPHS[grade],
  };
}
