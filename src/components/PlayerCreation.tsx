import { useMemo, useState } from 'react';
import {
  AGENTS,
  AGENT_MAP,
  ARCHETYPES,
  ARCHETYPE_MAP,
  CLUB_OPTIONS,
  CLUB_OPTION_MAP,
  NAME_POOLS,
  ORIGINS,
  ORIGIN_MAP,
  SKILLS,
  SKILL_MAP,
  TRAITS,
  TRAIT_MAP,
  computeCreationPreview,
  formatDisplayLabel,
  getRoleTrainingCurriculum,
  type ClubExpectation,
  type CreationPayload,
  type MinutesOutlook,
} from '../game/engine';
import type { Position, StatKey } from '../game/types';

interface PlayerCreationProps {
  onBack: () => void;
  onCreate: (payload: CreationPayload) => void;
}

type StepIndex = 0 | 1 | 2 | 3;
type ClubFilter = 'ALL' | 'TITLE_RACE' | 'TOP_4' | 'MID_TABLE' | 'SURVIVAL';

const STEPS: { idx: StepIndex; code: string; title: string }[] = [
  { idx: 0, code: '01', title: 'IDENTITY & BODY' },
  { idx: 1, code: '02', title: 'ROLE, TRAITS & AGENT' },
  { idx: 2, code: '03', title: 'PICK CLUB' },
  { idx: 3, code: '04', title: 'CONFIRM & SIGN' },
];

const POSITIONS: { id: Position; label: string; short: string; blurb: string }[] = [
  { id: 'ST', label: 'Forward', short: 'ST', blurb: 'Goals, movement & ruthless box instincts' },
  { id: 'MID', label: 'Midfielder', short: 'MID', blurb: 'Tempo, vision, pressing & engine' },
  { id: 'DEF', label: 'Defender', short: 'DEF', blurb: 'Duels, aerial headers & back-line steel' },
  { id: 'GK', label: 'Goalkeeper', short: 'GK', blurb: 'Reflexes, nerve & commanding the box' },
];

const EXPECTATION_LABELS: Record<ClubExpectation, string> = {
  TITLE_RACE: 'Title Race',
  TOP_4: 'Top-4 Push',
  MID_TABLE: 'Mid-Table',
  SURVIVAL: 'Relegation Scrap',
};

const MINUTES_LABELS: Record<MinutesOutlook, string> = {
  INSTANT_STARTER: 'Starter',
  ROTATION: 'Rotation',
  PROSPECT: 'Bench Climb',
};

const STAT_KEYS: StatKey[] = ['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'];

function fmtDelta(v: number): string {
  return v >= 0 ? `+${v}` : `${v}`;
}

function formatOriginMods(mods: Partial<Record<StatKey, number>>): string {
  return Object.entries(mods)
    .filter(([, v]) => typeof v === 'number' && v !== 0)
    .map(([k, v]) => `${fmtDelta(v as number)} ${formatDisplayLabel(k)}`)
    .join(' · ');
}

export function PlayerCreation({ onBack, onCreate }: PlayerCreationProps) {
  const [step, setStep] = useState<StepIndex>(0);
  const [name, setName] = useState('Jamie Gremlin');
  const [seedText, setSeedText] = useState('202627');
  const [seedOpen, setSeedOpen] = useState(false);

  const [originId, setOriginId] = useState(ORIGINS[0].id);
  const [position, setPosition] = useState<Position>('ST');
  const [archetypeId, setArchetypeId] = useState(ARCHETYPES.find((a) => a.pos === 'ST')?.id ?? ARCHETYPES[0].id);
  const [heightCm, setHeightCm] = useState(181);
  const [weightKg, setWeightKg] = useState(76);

  const [roleSkills, setRoleSkills] = useState<string[]>([
    ARCHETYPES.find((a) => a.pos === 'ST')?.default_skills[0] ?? SKILLS[0].id,
  ]);
  const [traits, setTraits] = useState<string[]>([TRAITS[0].id]);
  const [agentId, setAgentId] = useState(AGENTS[0].id);

  // Always default to canonical clubs.json first entry so default highlight matches cleanly
  const [clubId, setClubId] = useState<string>(CLUB_OPTIONS[0]?.id ?? 'manchest_unite');
  const [clubFilter, setClubFilter] = useState<ClubFilter>('ALL');

  const posArchetypes = useMemo(() => ARCHETYPES.filter((a) => a.pos === position), [position]);
  const posSkills = useMemo(() => SKILLS.filter((s) => s.pos === position), [position]);
  const arch = ARCHETYPE_MAP[archetypeId] ?? posArchetypes[0] ?? ARCHETYPES[0];
  const origin = ORIGIN_MAP[originId] ?? ORIGINS[0];
  const agent = AGENT_MAP[agentId] ?? AGENTS[0];
  const selectedClub = CLUB_OPTION_MAP[clubId] ?? CLUB_OPTIONS[0];
  const curriculum = useMemo(
    () => getRoleTrainingCurriculum({ position: arch.pos, archetypeId: arch.id }),
    [arch.pos, arch.id],
  );

  const preview = useMemo(
    () =>
      computeCreationPreview({
        origin_id: originId,
        archetype_id: arch.id,
        height_cm: heightCm,
        weight_kg: weightKg,
      }),
    [originId, arch.id, heightCm, weightKg],
  );

  const filteredClubs = useMemo(() => {
    if (clubFilter === 'ALL') return CLUB_OPTIONS;
    return CLUB_OPTIONS.filter((c) => c.expectation === clubFilter);
  }, [clubFilter]);

  const startingCash = Math.max(0, 120 + (origin.startCashDelta ?? 0));
  const startingFame = Math.max(0, 10 + (origin.startFameDelta ?? 0));

  const canSubmit =
    name.trim().length > 0 &&
    Boolean(CLUB_OPTION_MAP[clubId]) &&
    roleSkills.length > 0 &&
    traits.length > 0;

  const handleRollName = () => {
    if (NAME_POOLS.meme_names.length > 0 && Math.random() < 0.25) {
      setName(NAME_POOLS.meme_names[Math.floor(Math.random() * NAME_POOLS.meme_names.length)]);
      return;
    }
    const first = NAME_POOLS.first[Math.floor(Math.random() * NAME_POOLS.first.length)] ?? 'Callum';
    const last = NAME_POOLS.last[Math.floor(Math.random() * NAME_POOLS.last.length)] ?? 'Graves';
    setName(`${first} ${last}`);
  };

  const handleSelectPosition = (pos: Position) => {
    setPosition(pos);
    const firstArch = ARCHETYPES.find((a) => a.pos === pos);
    if (firstArch) {
      setArchetypeId(firstArch.id);
      const firstSkill = firstArch.default_skills[0] ?? SKILLS.find((s) => s.pos === pos)?.id;
      setRoleSkills(firstSkill ? [firstSkill] : []);
    }
  };

  const handleSelectArchetype = (id: string) => {
    const next = ARCHETYPE_MAP[id];
    setArchetypeId(id);
    if (next) {
      setPosition(next.pos);
      const validExisting = roleSkills.filter((sid) => SKILL_MAP[sid]?.pos === next.pos);
      if (validExisting.length === 0 && next.default_skills[0]) {
        setRoleSkills([next.default_skills[0]]);
      } else if (validExisting.length !== roleSkills.length) {
        setRoleSkills(validExisting);
      }
    }
  };

  const toggleSkill = (id: string) => {
    setRoleSkills((cur) => {
      if (cur.includes(id)) return cur.length > 1 ? cur.filter((x) => x !== id) : cur;
      return cur.length < 2 ? [...cur, id] : [cur[1], id];
    });
  };

  const toggleTrait = (id: string) => {
    setTraits((cur) => {
      if (cur.includes(id)) return cur.length > 1 ? cur.filter((x) => x !== id) : cur;
      return cur.length < 2 ? [...cur, id] : [cur[1], id];
    });
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    const parsedSeed = Number.parseInt(seedText.trim(), 10);
    onCreate({
      name: name.trim(),
      seed: Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : 202627,
      clubId: selectedClub.id,
      originId: origin.id,
      archetypeId: arch.id,
      agentId: agent.id,
      heightCm,
      weightKg,
      roleSkills,
      traits,
      stats: preview.stats,
      biometricTag: preview.bio.tag,
    });
  };

  const isConfirmationPage = step === 3;

  return (
    <div className="min-h-screen w-full pitch-backdrop px-3 py-2.5 flex items-center justify-center">
      <div className="sketch-card w-full max-w-[1220px] text-[#161513] flex flex-col overflow-hidden">
        {/* Top Masthead + Stapled Step Bar */}
        <header className="px-4 py-2.5 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-3 border-b-2 border-[#161513]">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[10px] tracking-[0.18em] uppercase border border-[#f6f2e8] px-1.5 py-0.5">
              FA ACADEMY DOSSIER
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-none tracking-wide">
              SCHOLAR REGISTRATION · SEASON 1
            </h1>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="border border-[#f6f2e8] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-[#f6f2e8] hover:text-[#161513] transition-colors"
          >
            ← Menu
          </button>
        </header>

        {/* Stapled 4-Page Step Tabs */}
        <nav
          aria-label="Registration Steps"
          className="grid grid-cols-4 border-b-2 border-[#161513] bg-[#e3dac6] font-mono text-[10px] font-bold"
        >
          {STEPS.map((s) => {
            const active = step === s.idx;
            const visited = s.idx < step;
            return (
              <button
                key={s.code}
                type="button"
                onClick={() => setStep(s.idx)}
                className={`px-3 py-2 text-left border-r-2 border-[#161513] last:border-r-0 flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-[#161513] text-[#f6f2e8]'
                    : 'bg-[#e3dac6] text-[#161513] hover:bg-[#f6f2e8]'
                }`}
              >
                <span className="truncate">
                  <span className="opacity-70 mr-1.5">{s.code}</span>
                  {s.title}
                </span>
                <span className="text-[10px] ml-1 shrink-0">
                  {active ? '●' : visited ? '✓' : '○'}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Main Workspace Body */}
        <div
          className={`grid grid-cols-1 ${
            isConfirmationPage ? '' : 'lg:grid-cols-12'
          } bg-[#f6f2e8] min-h-[545px]`}
        >
          {/* Left Primary Page Content */}
          <div
            className={`${
              isConfirmationPage ? '' : 'lg:col-span-9 lg:border-r-2 border-[#161513]'
            } p-4 flex flex-col justify-between gap-3`}
          >
            {/* PAGE 1: IDENTITY & BODY */}
            {step === 0 && (
              <div className="flex flex-col gap-3">
                {/* Row 1: Name + Roll Name & 4 Positions */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 flex flex-col gap-1">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#57534a]">
                      Player Name
                    </span>
                    <div className="flex gap-1.5">
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={28}
                        placeholder="Enter player name"
                        className="flex-1 min-w-0 border-2 border-[#161513] bg-[#f6f2e8] px-2.5 py-1.5 font-typewriter text-sm font-bold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleRollName}
                        className="sketch-btn px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase shrink-0"
                      >
                        Roll Name
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-7 flex flex-col gap-1">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#57534a]">
                      Position (Selects Role Archetypes &amp; Skills on Page 2)
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {POSITIONS.map((p) => {
                        const active = position === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPosition(p.id)}
                            className={`border-2 border-[#161513] px-2 py-1.5 text-left transition-colors ${
                              active
                                ? 'bg-[#161513] text-[#f6f2e8]'
                                : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                              <span>{p.short}</span>
                              {active && <span>✓</span>}
                            </div>
                            <div className="font-bold text-xs leading-tight">{p.label}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row 2: All 5 Origins */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-[#57534a]">
                    <span>Background Origin (All 5)</span>
                    <span>Modifies Starting Stats, Cash &amp; Spotlight</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                    {ORIGINS.map((o) => {
                      const active = originId === o.id;
                      const cashDelta = o.startCashDelta ?? 0;
                      const fameDelta = o.startFameDelta ?? 0;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setOriginId(o.id)}
                          className={`border-2 border-[#161513] p-2 text-left flex flex-col justify-between gap-1 transition-colors ${
                            active
                              ? 'bg-[#161513] text-[#f6f2e8]'
                              : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-[11px] leading-tight">{o.name}</span>
                              {active && <span className="font-mono text-[10px]">✓</span>}
                            </div>
                            <p className="text-[10px] leading-snug opacity-80 mt-1">{o.desc}</p>
                          </div>
                          <div className="pt-1 border-t border-current/25 font-mono text-[9px] space-y-0.5">
                            <div className="font-bold">{formatOriginMods(o.mods)}</div>
                            <div className="opacity-80">
                              {cashDelta !== 0 ? `${cashDelta > 0 ? `+£${cashDelta}` : `-£${Math.abs(cashDelta)}`}` : '£0'}
                              {' · '}
                              {fameDelta !== 0 ? `${fmtDelta(fameDelta)} Fame` : '0 Fame'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Height & Weight Biometrics Box */}
                <div className="border-2 border-[#161513] bg-[#e3dac6] p-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-7 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                      <span>Physical Frame &amp; Biometrics</span>
                      <span className="bg-[#161513] text-[#f6f2e8] px-2 py-0.5 tracking-wider">
                        {preview.bio.buildLabel.toUpperCase()} · BMI {preview.bio.bmi}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                      <label className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#57534a]">HEIGHT</span>
                          <strong>{heightCm} cm</strong>
                        </div>
                        <input
                          type="range"
                          min={162}
                          max={203}
                          value={heightCm}
                          onChange={(e) => setHeightCm(Number(e.target.value))}
                          className="accent-[#161513] cursor-pointer"
                        />
                        <div className="flex justify-between text-[9px] text-[#57534a]">
                          <span>162 cm</span>
                          <span>182 cm</span>
                          <span>203 cm</span>
                        </div>
                      </label>
                      <label className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#57534a]">WEIGHT</span>
                          <strong>{weightKg} kg</strong>
                        </div>
                        <input
                          type="range"
                          min={56}
                          max={102}
                          value={weightKg}
                          onChange={(e) => setWeightKg(Number(e.target.value))}
                          className="accent-[#161513] cursor-pointer"
                        />
                        <div className="flex justify-between text-[9px] text-[#57534a]">
                          <span>56 kg</span>
                          <span>79 kg</span>
                          <span>102 kg</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="md:col-span-5 border-t-2 md:border-t-0 md:border-l-2 border-[#161513] pt-2 md:pt-0 md:pl-3 flex flex-col gap-1.5">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#57534a]">
                      Live Pitch &amp; Roll Effects
                    </div>
                    <p className="text-[11px] leading-snug font-medium">{preview.bio.summary}</p>
                    <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px] pt-0.5">
                      <span className="border border-[#161513] bg-[#f6f2e8] px-1.5 py-0.5">
                        Aerial: <strong>{fmtDelta(preview.bio.aerialMod)}</strong>
                      </span>
                      <span className="border border-[#161513] bg-[#f6f2e8] px-1.5 py-0.5">
                        Tight Control: <strong>{fmtDelta(preview.bio.controlMod)}</strong>
                      </span>
                      <span className="border border-[#161513] bg-[#f6f2e8] px-1.5 py-0.5">
                        Physical Duels: <strong>{fmtDelta(preview.bio.duelMod)}</strong>
                      </span>
                      <span className="border border-[#161513] bg-[#f6f2e8] px-1.5 py-0.5">
                        Counter Stride: <strong>{fmtDelta(preview.bio.strideCounterMod)}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PAGE 2: ROLE, TRAITS & AGENT */}
            {step === 1 && (
              <div className="flex flex-col gap-2.5">
                {/* Role Archetypes for chosen position */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#57534a]">
                    <span>Role Archetype ({position}) — Locks Midweek Training Lane</span>
                    <span>
                      Lane: {formatDisplayLabel(curriculum.primaryStat)} &amp; {formatDisplayLabel(curriculum.secondaryStat)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {posArchetypes.map((a) => {
                      const active = arch.id === a.id;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => handleSelectArchetype(a.id)}
                          className={`border-2 border-[#161513] p-2 text-left transition-colors ${
                            active
                              ? 'bg-[#161513] text-[#f6f2e8]'
                              : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-xs">{a.name}</span>
                            {active && <span className="font-mono text-[10px]">✓</span>}
                          </div>
                          <div className="font-mono text-[9px] opacity-85 mt-0.5">
                            {formatOriginMods(a.mods)}
                          </div>
                          {a.training && (
                            <div className="font-mono text-[8.5px] opacity-75 mt-1 truncate">
                              Drill: {a.training.drillTitle}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Signature Skills + Double-Edged Traits */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  {/* Starting Signature Skills */}
                  <div className="md:col-span-5 flex flex-col gap-1">
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#57534a]">
                      <span>Signature Skills ({roleSkills.length}/2)</span>
                      <span>{position} Pool</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 max-h-[195px] overflow-y-auto pr-1">
                      {posSkills.map((s) => {
                        const active = roleSkills.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => toggleSkill(s.id)}
                            className={`border-2 border-[#161513] px-2.5 py-1.5 text-left transition-colors ${
                              active
                                ? 'bg-[#161513] text-[#f6f2e8]'
                                : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[11px]">{s.name}</span>
                              {active && <span className="font-mono text-[10px]">✓</span>}
                            </div>
                            <div className="font-mono text-[9px] opacity-85 leading-snug mt-0.5">
                              {s.pitch_effect}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* All 10 Double-Edged Traits */}
                  <div className="md:col-span-7 flex flex-col gap-1">
                    <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#57534a]">
                      <span>Double-Edged Traits ({traits.length}/2)</span>
                      <span>Every Trait Has +Buff &amp; -Risk</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[195px] overflow-y-auto pr-1">
                      {TRAITS.map((t) => {
                        const active = traits.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTrait(t.id)}
                            className={`border-2 border-[#161513] px-2 py-1.5 text-left transition-colors ${
                              active
                                ? 'bg-[#161513] text-[#f6f2e8]'
                                : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[11px] leading-tight">{t.name}</span>
                              {active && <span className="font-mono text-[10px]">✓</span>}
                            </div>
                            <div className="font-mono text-[8.5px] leading-tight mt-0.5">
                              <span className="font-bold">+ </span>
                              <span className="opacity-90">{t.buff}</span>
                            </div>
                            <div
                              className={`font-mono text-[8.5px] leading-tight mt-0.5 ${
                                active ? 'text-[#e3dac6]' : 'text-[#57534a]'
                              }`}
                            >
                              <span className="font-bold">− </span>
                              <span>{t.risk}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* All 4 Agents as Sketched Business Cards */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-[#57534a]">
                    <span>Representation — Pick Your Agent (All 4)</span>
                    <span>Commission · Wages · Sponsors · Media Heat</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                    {AGENTS.map((ag) => {
                      const active = agent.id === ag.id;
                      return (
                        <button
                          key={ag.id}
                          type="button"
                          onClick={() => setAgentId(ag.id)}
                          className={`border-2 border-[#161513] p-2 text-left flex flex-col justify-between gap-1 transition-colors ${
                            active
                              ? 'bg-[#161513] text-[#f6f2e8]'
                              : 'bg-[#e3dac6] text-[#161513] hover:bg-[#f6f2e8]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-[11px] leading-tight">{ag.name}</span>
                              <span className="font-mono text-[9.5px] font-bold shrink-0">
                                {ag.fee_pct <= 1 ? Math.round(ag.fee_pct * 100) : Math.round(ag.fee_pct)}% fee
                              </span>
                            </div>
                            <div className="font-mono text-[8.5px] uppercase tracking-wider opacity-75">
                              {ag.roleTag ?? 'Licensed Agent'}
                            </div>
                          </div>
                          <div className="font-mono text-[8.5px] leading-snug opacity-90">
                            <div>{ag.buff_summary ?? ag.perk}</div>
                            {ag.tax_summary && <div className="opacity-75 mt-0.5">{ag.tax_summary}</div>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* PAGE 3: PICK CLUB (ALL 20 CLUBS + TIER FILTERS) */}
            {step === 2 && (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold">
                    {([
                      { id: 'ALL', label: `All ${CLUB_OPTIONS.length}` },
                      { id: 'TITLE_RACE', label: 'Title Race' },
                      { id: 'TOP_4', label: 'Top-4' },
                      { id: 'MID_TABLE', label: 'Mid-Table' },
                      { id: 'SURVIVAL', label: 'Relegation Scrap' },
                    ] as const).map((f) => {
                      const active = clubFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setClubFilter(f.id)}
                          className={`border-2 border-[#161513] px-2.5 py-1 uppercase transition-colors ${
                            active
                              ? 'bg-[#161513] text-[#f6f2e8]'
                              : 'bg-[#e3dac6] text-[#161513] hover:bg-[#f6f2e8]'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-mono text-[10px] text-[#57534a]">
                    Selected: <strong className="text-[#161513]">{selectedClub.name}</strong> (£{selectedClub.weeklyWage}/wk)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 max-h-[415px] overflow-y-auto pr-1">
                  {filteredClubs.map((c) => {
                    const active = selectedClub.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        data-club-id={c.id}
                        data-selected={active ? 'true' : 'false'}
                        onClick={() => setClubId(c.id)}
                        className={`border-2 border-[#161513] p-2 text-left flex flex-col justify-between gap-1 transition-colors ${
                          active
                            ? 'bg-[#161513] text-[#f6f2e8] shadow-[3px_3px_0_#57534a]'
                            : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 font-mono text-[10px] font-bold">
                            <span className="truncate">
                              {active ? '✓ ' : ''}
                              {c.name}
                            </span>
                            <span
                              className={`px-1 text-[9px] border shrink-0 ${
                                active ? 'border-[#f6f2e8]' : 'border-[#161513]'
                              }`}
                            >
                              {c.ovr}
                            </span>
                          </div>
                          <div className="font-mono text-[8.5px] opacity-80 mt-0.5 flex items-center justify-between">
                            <span>{EXPECTATION_LABELS[c.expectation]}</span>
                            <span>£{c.weeklyWage}/wk</span>
                          </div>
                        </div>
                        <div className="pt-1 border-t border-current/20 font-mono text-[8.5px] space-y-0.5">
                          <div className="flex justify-between">
                            <span className="opacity-75">Path:</span>
                            <span className="font-bold">{MINUTES_LABELS[c.minutesOutlook]}</span>
                          </div>
                          <div className="flex justify-between gap-1">
                            <span className="opacity-75 shrink-0">Derby:</span>
                            <span className="truncate">{c.derbyRivalName}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PAGE 4: PHOTOCOPIED OFFICIAL CONTRACT CONFIRMATION */}
            {step === 3 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-8 border-2 border-[#161513] bg-[#f6f2e8] p-4 flex flex-col justify-between gap-3 relative">
                  <div className="flex items-start justify-between border-b-2 border-[#161513] pb-2 gap-3">
                    <div>
                      <div className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#57534a]">
                        OFFICIAL FIRST-YEAR SCHOLARSHIP AGREEMENT · FORM FA-26
                      </div>
                      <h2 className="font-display text-3xl font-bold leading-none mt-0.5">
                        {selectedClub.name.toUpperCase()} FOOTBALL CLUB
                      </h2>
                      <div className="font-mono text-[10px] text-[#57534a] mt-0.5">
                        {selectedClub.stadium} · Manager: {selectedClub.manager} · Derby Rival: {selectedClub.derbyRivalName}
                      </div>
                    </div>
                    <div className="sketch-stamp text-[10px] shrink-0">
                      SEASON 1 DRAFT
                    </div>
                  </div>

                  {/* Three Editable Dossier Columns */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-[10.5px]">
                    <div className="border border-[#161513] bg-[#e3dac6] p-2.5 flex flex-col justify-between gap-1.5">
                      <div>
                        <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1.5">
                          <strong className="text-[9.5px] uppercase">01 Identity &amp; Body</strong>
                          <button
                            type="button"
                            onClick={() => setStep(0)}
                            className="underline text-[9px] hover:opacity-70"
                          >
                            Edit
                          </button>
                        </div>
                        <div className="space-y-1">
                          <div><span className="text-[#57534a]">Name:</span> <strong>{name || 'Unnamed'}</strong></div>
                          <div><span className="text-[#57534a]">Origin:</span> <strong>{origin.name}</strong></div>
                          <div><span className="text-[#57534a]">Position:</span> <strong>{arch.pos}</strong></div>
                          <div><span className="text-[#57534a]">Build:</span> <strong>{preview.bio.buildLabel}</strong></div>
                          <div className="text-[9.5px] text-[#57534a]">
                            {heightCm} cm · {weightKg} kg (BMI {preview.bio.bmi})
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border border-[#161513] bg-[#e3dac6] p-2.5 flex flex-col justify-between gap-1.5">
                      <div>
                        <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1.5">
                          <strong className="text-[9.5px] uppercase">02 Role &amp; Terms</strong>
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="underline text-[9px] hover:opacity-70"
                          >
                            Edit
                          </button>
                        </div>
                        <div className="space-y-1">
                          <div><span className="text-[#57534a]">Role:</span> <strong>{arch.name}</strong></div>
                          <div>
                            <span className="text-[#57534a]">Training:</span>{' '}
                            <strong>{formatDisplayLabel(curriculum.primaryStat)} / {formatDisplayLabel(curriculum.secondaryStat)}</strong>
                          </div>
                          <div>
                            <span className="text-[#57534a]">Skills:</span>{' '}
                            <strong>{roleSkills.map((id) => SKILL_MAP[id]?.name ?? formatDisplayLabel(id)).join(', ')}</strong>
                          </div>
                          <div>
                            <span className="text-[#57534a]">Traits:</span>{' '}
                            <strong>{traits.map((id) => TRAIT_MAP[id]?.name ?? formatDisplayLabel(id)).join(', ')}</strong>
                          </div>
                          <div><span className="text-[#57534a]">Agent:</span> <strong>{agent.name}</strong></div>
                        </div>
                      </div>
                    </div>

                    <div className="border border-[#161513] bg-[#e3dac6] p-2.5 flex flex-col justify-between gap-1.5">
                      <div>
                        <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1.5">
                          <strong className="text-[9.5px] uppercase">03 Club Contract</strong>
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="underline text-[9px] hover:opacity-70"
                          >
                            Edit
                          </button>
                        </div>
                        <div className="space-y-1">
                          <div><span className="text-[#57534a]">Club:</span> <strong>{selectedClub.name} ({selectedClub.ovr} OVR)</strong></div>
                          <div><span className="text-[#57534a]">Goal:</span> <strong>{EXPECTATION_LABELS[selectedClub.expectation]}</strong></div>
                          <div><span className="text-[#57534a]">Minutes:</span> <strong>{MINUTES_LABELS[selectedClub.minutesOutlook]}</strong></div>
                          <div><span className="text-[#57534a]">Wage:</span> <strong>£{selectedClub.weeklyWage}/week</strong></div>
                          <div><span className="text-[#57534a]">Start Cash:</span> <strong>£{startingCash} · {startingFame} Fame</strong></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Handwritten Signature Strip & Collapsible Seed */}
                  <div className="border-t-2 border-dashed border-[#161513] pt-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="font-mono text-[9.5px] uppercase text-[#57534a]">Player Signature</div>
                      <div className="font-hand text-3xl leading-none border-b-2 border-[#161513] pr-8 pb-0.5 mt-0.5">
                        {name.trim() || 'Unsigned Scholar'}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => setSeedOpen((v) => !v)}
                        className="underline text-[#57534a] hover:text-[#161513]"
                      >
                        {seedOpen ? 'Hide Career Seed ▲' : `Career Seed (#${seedText || '202627'}) ▼`}
                      </button>
                      {seedOpen && (
                        <input
                          value={seedText}
                          onChange={(e) => setSeedText(e.target.value.replace(/[^0-9]/g, ''))}
                          maxLength={10}
                          aria-label="Career Seed"
                          className="border-2 border-[#161513] bg-[#f6f2e8] px-2 py-1 w-32 text-right font-mono text-xs"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Attributes & Sign Stamp Box */}
                <div className="lg:col-span-4 border-2 border-[#161513] bg-[#e3dac6] p-4 flex flex-col justify-between gap-3">
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between border-b-2 border-[#161513] pb-1.5 font-mono text-[10.5px] font-bold">
                      <span>STARTING ATTRIBUTES</span>
                      <span>OVR {Math.round(STAT_KEYS.reduce((s, k) => s + preview.stats[k], 0) / STAT_KEYS.length)}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                      {STAT_KEYS.map((k) => (
                        <div
                          key={k}
                          className="border border-[#161513] bg-[#f6f2e8] px-2.5 py-1.5 flex items-center justify-between tabular-nums"
                        >
                          <span className="text-[10px] text-[#57534a] uppercase">{formatDisplayLabel(k)}</span>
                          <strong className="text-xs">
                            {preview.stats[k]}
                            <span className="text-[9.5px] text-[#57534a] ml-1">({fmtDelta(preview.mods[k])})</span>
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-[#161513] pt-2 font-mono text-[10px] space-y-1 text-[#57534a]">
                      <div className="flex justify-between">
                        <span>Agent Commission</span>
                        <strong className="text-[#161513]">
                          {agent.fee_pct <= 1 ? Math.round(agent.fee_pct * 100) : Math.round(agent.fee_pct)}%
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Frame Modifiers</span>
                        <strong className="text-[#161513]">{preview.bio.buildLabel}</strong>
                      </div>
                      <div className="pt-1 border-t border-[#161513]/25">
                        <div className="text-[9px] uppercase">Scouting Note</div>
                        <div className="text-[#161513] font-bold leading-snug mt-0.5">{selectedClub.scoutingNote}</div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmit}
                    className="sketch-btn-primary w-full py-3.5 px-3 font-display text-xl tracking-wider uppercase disabled:opacity-40"
                  >
                    SIGN CONTRACT &amp; START SEASON 1
                  </button>
                </div>
              </div>
            )}

            {/* Shared Bottom Navigation Bar */}
            <div className="flex items-center justify-between pt-2.5 border-t-2 border-[#161513]">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1) as StepIndex)}
                className="sketch-btn px-4 py-1.5 font-mono text-xs font-bold uppercase disabled:opacity-35"
              >
                ← Back
              </button>

              <span className="font-mono text-[10px] text-[#57534a] uppercase tracking-wider">
                Page {step + 1} of 4 · {STEPS[step].title}
              </span>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(3, s + 1) as StepIndex)}
                  className="sketch-btn-primary px-5 py-1.5 font-mono text-xs font-bold uppercase"
                >
                  Next Step: {STEPS[step + 1].title} →
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={handleSubmit}
                  className="sketch-btn-primary px-5 py-1.5 font-mono text-xs font-bold uppercase disabled:opacity-35"
                >
                  Sign Contract →
                </button>
              )}
            </div>
          </div>

          {/* Persistent Compact Live Dossier Slip (Pages 1–3) */}
          {!isConfirmationPage && (
            <aside className="lg:col-span-3 p-3.5 bg-[#e3dac6] flex flex-col justify-between gap-2.5 font-mono text-[10.5px]">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between border-b-2 border-[#161513] pb-1.5">
                  <span className="font-bold tracking-wider">LIVE DOSSIER SLIP</span>
                  <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[9px] font-bold">
                    {arch.pos}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">NAME</span>
                    <strong className="truncate">{name.trim() || 'Unnamed'}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">BUILD</span>
                    <strong className="truncate">{preview.bio.buildLabel}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">ORIGIN</span>
                    <strong className="truncate">{origin.name}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">ROLE</span>
                    <strong className="truncate">{arch.name}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">AGENT</span>
                    <strong className="truncate">{agent.name}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">CLUB</span>
                    <strong className="truncate">{selectedClub.name}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534a]">WAGE</span>
                    <strong>£{selectedClub.weeklyWage}/wk</strong>
                  </div>
                </div>

                <div className="border-t-2 border-[#161513] pt-2">
                  <div className="text-[9.5px] font-bold text-[#57534a] mb-1 uppercase">
                    Starting Attributes
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {STAT_KEYS.map((k) => (
                      <div
                        key={k}
                        className="border border-[#161513] bg-[#f6f2e8] px-1.5 py-1 flex items-center justify-between text-[10px] tabular-nums"
                      >
                        <span className="text-[#57534a]">{formatDisplayLabel(k).slice(0, 4).toUpperCase()}</span>
                        <strong>{preview.stats[k]}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#161513] pt-2 space-y-1 text-[9.5px]">
                  <div>
                    <span className="text-[#57534a] font-bold">SKILLS: </span>
                    <span>{roleSkills.map((id) => SKILL_MAP[id]?.name ?? formatDisplayLabel(id)).join(', ') || 'Pick 1'}</span>
                  </div>
                  <div>
                    <span className="text-[#57534a] font-bold">TRAITS: </span>
                    <span>{traits.map((id) => TRAIT_MAP[id]?.name ?? formatDisplayLabel(id)).join(', ') || 'Pick 1'}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-dashed border-[#161513] pt-2 text-[9px] text-[#57534a] leading-snug">
                Complete all 3 pages and stamp your FA Scholar Contract on Page 04.
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
