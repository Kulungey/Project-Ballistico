import { useState, type FormEvent } from 'react';
import {
  ALL_CLUBS,
  ORIGIN_TRAITS,
  ORIGIN_TRAIT_LIST,
  POSITION_TRAITS,
  STAT_LABELS,
  createStartingStats,
  generateRandomPlayerName,
} from '../game/engine';
import type { OriginTraitId, Position } from '../game/types';

interface PlayerCreationProps {
  onBack: () => void;
  onCreate: (name: string, position: Position, clubId: string, originTraitId: OriginTraitId) => void;
}

const POSITION_INFO: Array<{ code: Position; title: string; summary: string; tooltip: string }> = [
  {
    code: 'ST',
    title: 'Striker',
    summary: '+2 role bonus on Finishing & Pace',
    tooltip: 'Dominates 1v1 Finishing & Counter-Attack Pace checks.',
  },
  {
    code: 'MID',
    title: 'Midfielder',
    summary: '+2 role bonus on Technique & Fitness',
    tooltip: 'Dominates wet-weather Passing & 90-minute Fitness checks.',
  },
  {
    code: 'DEF',
    title: 'Defender',
    summary: '+2 role bonus on Fitness & Technique',
    tooltip: 'Dominates defensive duels, aerial grit, and late-game composure.',
  },
];

export function PlayerCreation({ onBack, onCreate }: PlayerCreationProps) {
  const [name, setName] = useState(() => generateRandomPlayerName());
  const [position, setPosition] = useState<Position>('ST');
  const [clubId, setClubId] = useState(ALL_CLUBS[0].id);
  const [originTraitId, setOriginTraitId] = useState<OriginTraitId>('academy_golden_boy');
  const [error, setError] = useState('');

  const basePreview = createStartingStats(position);
  const activeOrigin = ORIGIN_TRAITS[originTraitId];
  const previewStats = {
    pace: Math.max(1, Math.min(99, basePreview.pace + (activeOrigin.statMods.pace ?? 0))),
    shooting: Math.max(1, Math.min(99, basePreview.shooting + (activeOrigin.statMods.shooting ?? 0))),
    passing: Math.max(1, Math.min(99, basePreview.passing + (activeOrigin.statMods.passing ?? 0))),
    stamina: Math.max(1, Math.min(99, basePreview.stamina + (activeOrigin.statMods.stamina ?? 0))),
    morale: Math.max(1, Math.min(99, basePreview.morale + (activeOrigin.statMods.morale ?? 0))),
    form: Math.max(1, Math.min(99, basePreview.form + (activeOrigin.statMods.form ?? 0))),
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a player name before walking onto the trial pitch.');
      return;
    }
    setError('');
    onCreate(trimmed, position, clubId, originTraitId);
  };

  return (
    <div className="min-h-screen w-full pitch-backdrop flex flex-col items-center justify-center px-6 py-6">
      <form
        onSubmit={handleSubmit}
        className="zine-modal w-full max-w-[1000px] p-6 text-[#111111] animate-reveal-up"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#111111]">
          <div>
            <p className="text-[11px] font-mono text-[#9A9890]">AGE 18 / SCHOLAR INTAKE SHEET</p>
            <h1 className="font-display text-4xl font-bold tracking-tight">
              CREATE YOUR PROSPECT
            </h1>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="zine-btn px-4 py-1.5 font-mono text-xs font-bold"
          >
            [ESC] BACK
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="player-name" className="block text-[11px] font-mono font-bold">
                  PLAYER NAME
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setName(generateRandomPlayerName(Math.random, [name.trim().split(/\s+/).pop() ?? '']));
                    if (error) setError('');
                  }}
                  className="zine-btn px-2 py-0.5 font-mono text-[10px] font-bold"
                >
                  [ RANDOM ]
                </button>
              </div>
              <input
                id="player-name"
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                className="w-full border border-[#111111] bg-[#F4F3EE] px-3 py-2 text-sm font-medium"
              />
              {error && (
                <p role="alert" className="mt-1.5 text-xs font-mono font-bold">
                  [!] {error}
                </p>
              )}
            </div>

            <div>
              <span className="block text-[11px] font-mono font-bold mb-1.5">POSITION ARCHETYPE</span>
              <div className="flex flex-col gap-1.5">
                {POSITION_INFO.map((pos) => {
                  const active = position === pos.code;
                  return (
                    <button
                      key={pos.code}
                      type="button"
                      onClick={() => setPosition(pos.code)}
                      aria-pressed={active}
                      className={`w-full text-left border border-[#111111] px-3.5 py-2.5 flex items-center justify-between transition-colors ${
                        active ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold">{pos.code} / {pos.title}</div>
                        <div className={`text-[11px] font-mono ${active ? 'text-[#E6E4DC]' : 'text-[#9A9890]'}`}>
                          {pos.summary}
                        </div>
                        <div className={`text-[10px] font-mono mt-0.5 ${active ? 'text-[#F4F3EE]/85' : 'text-[#111111]/75'}`}>
                          {pos.tooltip}
                        </div>
                      </div>
                      {active && <span className="font-mono text-xs">[x]</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-mono font-bold mb-1.5">ORIGIN TRAIT (PICK 1 OF 5)</span>
              <div className="flex flex-col gap-1.5">
                {ORIGIN_TRAIT_LIST.map((trait) => {
                  const active = originTraitId === trait.id;
                  return (
                    <button
                      key={trait.id}
                      type="button"
                      onClick={() => setOriginTraitId(trait.id)}
                      aria-pressed={active}
                      className={`w-full text-left border border-[#111111] px-3 py-1.5 transition-colors ${
                        active ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{trait.name}</span>
                        <span className="font-mono text-[9px] font-bold">{trait.statStamp}</span>
                      </div>
                      <div className={`font-mono text-[9px] leading-tight mt-0.5 ${active ? 'text-[#E6E4DC]' : 'text-[#111111]/80'}`}>
                        + {trait.perkStamp} / - {trait.tradeoffStamp}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[#111111]">
              <h2 className="text-[10px] font-mono font-bold text-[#9A9890] mb-2">
                STARTING ATTRIBUTES
              </h2>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-xs tabular-nums">
                {(['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'] as const).map((key) => {
                  const isTrait = POSITION_TRAITS[position].includes(key);
                  return (
                    <div key={key} className="flex justify-between">
                      <span className={isTrait ? 'font-bold' : 'text-[#9A9890]'}>
                        {STAT_LABELS[key]}{isTrait ? '*' : ''}
                      </span>
                      <span className="font-bold">{previewStats[key]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-[11px] font-mono font-bold">CLUB ({ALL_CLUBS.length} — 2026-27 EPL)</span>
              <span className="text-[10px] font-mono text-[#9A9890]">ATT / DEF / REP</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[440px] overflow-y-auto pr-1">
              {ALL_CLUBS.map((club) => {
                const selected = club.id === clubId;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setClubId(club.id)}
                    aria-pressed={selected}
                    className={`border border-[#111111] px-3 py-2 text-left flex items-center gap-2.5 transition-colors ${
                      selected
                        ? 'bg-[#111111] text-[#F4F3EE]'
                        : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC]'
                    }`}
                  >
                    <span className="h-8 w-8 shrink-0 border border-current flex items-center justify-center font-mono text-[10px] font-bold">
                      {club.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{club.name}</div>
                      <div className="text-[10px] font-mono opacity-75">
                        {club.attack} / {club.defense} / {club.reputation}
                      </div>
                    </div>
                    {selected && <span className="font-mono text-xs">[x]</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#111111] flex justify-end">
          <button
            type="submit"
            className="zine-btn-ink px-6 py-2.5 font-mono text-xs font-bold"
          >
            ▸ HEAD TO TRIAL PITCH
          </button>
        </div>
      </form>
    </div>
  );
}
