import { ArrowLeft, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ALL_CLUBS, POSITION_TRAITS, STAT_LABELS, createStartingStats } from '../game/engine';
import type { Position } from '../game/types';

interface PlayerCreationProps {
  onBack: () => void;
  onCreate: (name: string, position: Position, clubId: string) => void;
}

const POSITION_INFO: Array<{ code: Position; title: string; summary: string }> = [
  { code: 'ST', title: 'Striker', summary: '+2 trait bonus on Shooting & Pace rolls' },
  { code: 'MID', title: 'Midfielder', summary: '+2 trait bonus on Passing & Stamina rolls' },
  { code: 'DEF', title: 'Defender', summary: '+2 trait bonus on Stamina & Passing rolls' },
];

export function PlayerCreation({ onBack, onCreate }: PlayerCreationProps) {
  const [name, setName] = useState('Jamie Vance');
  const [position, setPosition] = useState<Position>('ST');
  const [clubId, setClubId] = useState(ALL_CLUBS[0].id);
  const [error, setError] = useState('');

  const previewStats = createStartingStats(position);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a player name before signing your contract.');
      return;
    }
    setError('');
    onCreate(trimmed, position, clubId);
  };

  return (
    <div className="min-h-screen w-full pitch-backdrop flex flex-col items-center justify-center px-6 py-8">
      <form
        onSubmit={handleSubmit}
        className="zine-card w-full max-w-[1040px] p-6 sm:p-8 text-[#111111]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-2 border-[#111111]">
          <div>
            <p className="text-xs font-mono text-[#666666]">AGE 18 · SEASON 1 · CONTRACT SHEET</p>
            <h1 className="font-display text-4xl font-bold tracking-tight">
              CREATE YOUR PROSPECT
            </h1>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="zine-btn inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div>
              <label htmlFor="player-name" className="block text-xs font-mono font-bold mb-1.5">
                PLAYER NAME
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Jamie Vance"
                className="w-full border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm font-medium text-[#111111] placeholder:text-[#666666]"
              />
              {error && (
                <p role="alert" className="mt-1.5 text-xs font-mono font-bold text-[#111111]">
                  [!] {error}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-mono font-bold mb-2">POSITION</span>
              <div className="flex flex-col gap-2">
                {POSITION_INFO.map((pos) => {
                  const active = position === pos.code;
                  return (
                    <button
                      key={pos.code}
                      type="button"
                      onClick={() => setPosition(pos.code)}
                      aria-pressed={active}
                      className={`w-full text-left border-2 border-[#111111] px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                        active ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-white text-[#111111] hover:bg-[#E5E5E0]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          {pos.code} · {pos.title}
                        </div>
                        <div className={`text-xs ${active ? 'text-[#E5E5E0]' : 'text-[#666666]'}`}>
                          {pos.summary}
                        </div>
                      </div>
                      {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t-2 border-dashed border-[#111111]">
              <h2 className="text-xs font-mono font-bold text-[#666666] mb-3">
                STARTING ATTRIBUTES
              </h2>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2.5">
                {(['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'] as const).map((key) => {
                  const isTrait = POSITION_TRAITS[position].includes(key);
                  return (
                    <div key={key} className="flex items-baseline justify-between gap-1 text-xs">
                      <span className={isTrait ? 'font-bold text-[#111111]' : 'text-[#666666]'}>
                        {STAT_LABELS[key]}{isTrait ? '*' : ''}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#111111]">
                        {previewStats[key]}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] font-mono text-[#666666]">* +2 trait bonus on dice checks</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between gap-4 mb-2">
              <span className="text-xs font-mono font-bold">
                STARTING CLUB ({ALL_CLUBS.length})
              </span>
              <span className="text-xs font-mono text-[#666666]">ATT · DEF · REP</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_CLUBS.map((club) => {
                const selected = club.id === clubId;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setClubId(club.id)}
                    aria-pressed={selected}
                    className={`border-2 border-[#111111] px-3.5 py-2.5 text-left flex items-center gap-3 transition-colors ${
                      selected
                        ? 'bg-[#111111] text-[#F4F3EE]'
                        : 'bg-white text-[#111111] hover:bg-[#E5E5E0]'
                    }`}
                  >
                    <span
                      className={`h-9 w-9 shrink-0 border-2 flex items-center justify-center font-mono text-xs font-bold ${
                        selected
                          ? 'border-[#F4F3EE] bg-[#F4F3EE] text-[#111111]'
                          : 'border-[#111111] bg-[#E5E5E0] text-[#111111]'
                      }`}
                    >
                      {club.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{club.name}</div>
                      <div className={`text-xs font-mono tabular-nums ${selected ? 'text-[#E5E5E0]' : 'text-[#666666]'}`}>
                        {club.attack} · {club.defense} · {club.reputation}
                      </div>
                    </div>
                    {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t-2 border-[#111111] flex justify-end">
          <button
            type="submit"
            className="zine-btn-ink px-7 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Sign Contract &amp; Start Career
          </button>
        </div>
      </form>
    </div>
  );
}
