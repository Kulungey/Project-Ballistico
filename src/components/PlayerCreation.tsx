import { useEffect, useState, type FormEvent } from 'react';
import {
  ALL_CLUBS,
  ORIGIN_TRAITS,
  ORIGIN_TRAIT_LIST,
  POSITION_TRAITS,
  STAT_LABELS,
  createStartingStats,
  generateRandomPlayerName,
} from '../game/engine';
import { playClick, playHover, playStamp } from '../game/sound';
import type { OriginTraitId, Position } from '../game/types';

interface PlayerCreationProps {
  onBack: () => void;
  onCreate: (name: string, position: Position, clubId: string, originTraitId: OriginTraitId) => void;
  sfxEnabled?: boolean;
}

const POSITION_INFO: Array<{ code: Position; title: string; bonus: string }> = [
  { code: 'ST', title: 'Striker', bonus: '+2 FIN / PAC' },
  { code: 'MID', title: 'Midfielder', bonus: '+2 TEC / FIT' },
  { code: 'DEF', title: 'Defender', bonus: '+2 FIT / TEC' },
];

export function PlayerCreation({ onBack, onCreate, sfxEnabled = false }: PlayerCreationProps) {
  const [name, setName] = useState(() => generateRandomPlayerName());
  const [position, setPosition] = useState<Position>('ST');
  const [clubId, setClubId] = useState(ALL_CLUBS[0].id);
  const [originTraitId, setOriginTraitId] = useState<OriginTraitId>('academy_golden_boy');
  const [error, setError] = useState('');

  const basePreview = createStartingStats(position);
  const activeOrigin = ORIGIN_TRAITS[originTraitId];
  const selectedClub = ALL_CLUBS.find((c) => c.id === clubId) ?? ALL_CLUBS[0];

  const previewStats = {
    pace: Math.max(1, Math.min(99, basePreview.pace + (activeOrigin.statMods.pace ?? 0))),
    shooting: Math.max(1, Math.min(99, basePreview.shooting + (activeOrigin.statMods.shooting ?? 0))),
    passing: Math.max(1, Math.min(99, basePreview.passing + (activeOrigin.statMods.passing ?? 0))),
    stamina: Math.max(1, Math.min(99, basePreview.stamina + (activeOrigin.statMods.stamina ?? 0))),
    morale: Math.max(1, Math.min(99, basePreview.morale + (activeOrigin.statMods.morale ?? 0))),
    form: Math.max(1, Math.min(99, basePreview.form + (activeOrigin.statMods.form ?? 0))),
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a prospect name before signing.');
      return;
    }
    setError('');
    playStamp(sfxEnabled);
    onCreate(trimmed, position, clubId, originTraitId);
  };

  return (
    <div className="h-screen max-h-screen overflow-hidden w-full pitch-backdrop flex flex-col items-center justify-center p-2.5">
      <form
        onSubmit={handleSubmit}
        className="zine-modal w-full max-w-[1240px] h-full max-h-[696px] flex flex-col text-[#111111] overflow-hidden animate-reveal-up"
      >
        {/* Compact Header (~56px) */}
        <header className="h-14 shrink-0 px-5 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-4 border-b-2 border-[#111111]">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="font-display text-3xl font-bold tracking-tight leading-none whitespace-nowrap">
              CREATE YOUR PROSPECT
            </h1>
            <span className="font-mono text-[10px] text-[#E6E4DC] hidden sm:inline whitespace-nowrap">
              AGE 18 / SCHOLAR INTAKE / 2026-27 EPL (20 CLUBS)
            </span>
          </div>
          <button
            type="button"
            onMouseEnter={() => playHover(sfxEnabled)}
            onClick={() => {
              playClick(sfxEnabled);
              onBack();
            }}
            className="border border-[#F4F3EE] px-3 py-1 font-mono text-[10px] font-bold hover:bg-[#F4F3EE] hover:text-[#111111]"
          >
            [ESC] BACK
          </button>
        </header>

        {/* 2-Column Body — Zero Scroll at 1280x720 */}
        <div className="flex-1 min-h-0 px-5 py-3 grid grid-cols-12 gap-4 bg-[#F4F3EE] overflow-hidden">
          {/* Left Column (col-span-5): Name + 3-col Pos + 5 tight Origin Traits + Stats */}
          <div className="col-span-12 lg:col-span-5 flex flex-col gap-2.5 min-h-0 justify-between">
            {/* Name */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="player-name" className="text-[10px] font-mono font-bold">
                  PLAYER NAME
                </label>
                <button
                  type="button"
                  onMouseEnter={() => playHover(sfxEnabled)}
                  onClick={() => {
                    playClick(sfxEnabled);
                    setName(generateRandomPlayerName(Math.random, [name.trim().split(/\s+/).pop() ?? '']));
                    if (error) setError('');
                  }}
                  className="zine-btn px-2 py-0.5 font-mono text-[9px] font-bold"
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
                className="w-full border border-[#111111] bg-[#F4F3EE] px-3 py-1.5 text-sm font-semibold"
              />
              {error && (
                <p role="alert" className="mt-0.5 text-[10px] font-mono font-bold">
                  [!] {error}
                </p>
              )}
            </div>

            {/* Compact 3-col ST / MID / DEF */}
            <div>
              <span className="block text-[10px] font-mono font-bold mb-1">POSITION</span>
              <div className="grid grid-cols-3 gap-1.5">
                {POSITION_INFO.map((pos) => {
                  const active = position === pos.code;
                  return (
                    <button
                      key={pos.code}
                      type="button"
                      onMouseEnter={() => playHover(sfxEnabled)}
                      onClick={() => {
                        playClick(sfxEnabled);
                        setPosition(pos.code);
                      }}
                      aria-pressed={active}
                      className={`border border-[#111111] px-2 py-1.5 text-left transition-colors ${
                        active
                          ? 'bg-[#111111] text-[#F4F3EE]'
                          : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE]'
                      }`}
                    >
                      <div className="font-mono text-xs font-bold leading-none">
                        {pos.code} {active ? '[x]' : ''}
                      </div>
                      <div className="font-mono text-[9px] opacity-80 mt-0.5">{pos.bonus}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5 tight 2-line Origin Traits */}
            <div className="flex-1 min-h-0 flex flex-col">
              <span className="block text-[10px] font-mono font-bold mb-1">
                ORIGIN TRAIT (PICK 1 OF 5)
              </span>
              <div className="flex flex-col gap-1">
                {ORIGIN_TRAIT_LIST.map((trait) => {
                  const active = originTraitId === trait.id;
                  return (
                    <button
                      key={trait.id}
                      type="button"
                      onMouseEnter={() => playHover(sfxEnabled)}
                      onClick={() => {
                        playClick(sfxEnabled);
                        setOriginTraitId(trait.id);
                      }}
                      aria-pressed={active}
                      className={`w-full text-left border border-[#111111] px-2.5 py-1.5 transition-colors ${
                        active
                          ? 'bg-[#111111] text-[#F4F3EE]'
                          : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 leading-none">
                        <span className="text-[11px] font-bold truncate">
                          {active ? '[x] ' : ''}{trait.name}
                        </span>
                        <span className="font-mono text-[9px] font-bold shrink-0">
                          {trait.statStamp}
                        </span>
                      </div>
                      <div
                        className={`font-mono text-[8.5px] leading-tight mt-0.5 truncate ${
                          active ? 'text-[#E6E4DC]' : 'text-[#111111]/75'
                        }`}
                      >
                        + {trait.perkStamp} / - {trait.tradeoffStamp}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Starting Attributes Strip */}
            <div className="border border-[#111111] bg-[#E6E4DC] px-2.5 py-1.5">
              <div className="grid grid-cols-6 gap-1 text-center font-mono tabular-nums">
                {(['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'] as const).map((key) => {
                  const isTrait = POSITION_TRAITS[position].includes(key);
                  return (
                    <div key={key} className={isTrait ? 'font-bold text-[#111111]' : 'text-[#111111]/70'}>
                      <div className="text-[8px] leading-none">
                        {STAT_LABELS[key].slice(0, 3).toUpperCase()}{isTrait ? '*' : ''}
                      </div>
                      <div className="text-sm font-bold leading-tight mt-0.5">{previewStats[key]}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column (col-span-7): ALL 20 CLUBS simultaneously */}
          <div className="col-span-12 lg:col-span-7 flex flex-col min-h-0">
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-[10px] font-mono font-bold">
                SELECT CLUB ({ALL_CLUBS.length} — ALL VISIBLE)
              </span>
              <span className="text-[9px] font-mono text-[#9A9890]">
                CODE / ATT-DEF-REP / RIVALS
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 flex-1 min-h-0 content-start">
              {ALL_CLUBS.map((club) => {
                const selected = club.id === clubId;
                const bitterCount = club.rivalries?.bitter.length ?? 0;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onMouseEnter={() => playHover(sfxEnabled)}
                    onClick={() => {
                      playClick(sfxEnabled);
                      setClubId(club.id);
                    }}
                    aria-pressed={selected}
                    className={`border border-[#111111] px-2 py-2 text-left flex flex-col justify-between gap-1 transition-colors ${
                      selected
                        ? 'bg-[#111111] text-[#F4F3EE]'
                        : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[9.5px] font-bold px-1 border ${
                          selected ? 'border-[#F4F3EE]' : 'border-[#111111]'
                        }`}
                      >
                        {club.code}
                      </span>
                      <span className="font-mono text-[9px] font-bold">
                        {selected ? '[SELECTED]' : bitterCount > 0 ? '[DERBY]' : ''}
                      </span>
                    </div>
                    <div className="font-display text-[17px] font-bold leading-tight truncate">
                      {club.name}
                    </div>
                    <div className="font-mono text-[9px] tabular-nums opacity-80 leading-none">
                      {club.attack} / {club.defense} / {club.reputation}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Club Brief Strip */}
            <div className="mt-2 border border-[#111111] bg-[#E6E4DC] px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <span>
                <strong>{selectedClub.name.toUpperCase()}</strong> ({selectedClub.code}) — {selectedClub.stadium ?? 'Municipal Ground'}
              </span>
              <span>
                BITTER:{' '}
                <strong>
                  {(selectedClub.rivalries?.bitter ?? []).length > 0
                    ? selectedClub.rivalries!.bitter.join(', ')
                    : 'NONE'}
                </strong>{' '}
                / GRUDGE:{' '}
                <strong>
                  {(selectedClub.rivalries?.moderate ?? []).length > 0
                    ? selectedClub.rivalries!.moderate.join(', ')
                    : 'NONE'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Pinned Bottom Footer (~52px) */}
        <footer className="h-[52px] shrink-0 px-5 bg-[#E6E4DC] border-t-2 border-[#111111] flex items-center justify-between gap-4">
          <div className="font-mono text-[10px] font-bold truncate">
            {name.trim() || 'PROSPECT'} / {position} / {selectedClub.code} / {activeOrigin.name.toUpperCase()}
          </div>
          <button
            type="submit"
            onMouseEnter={() => playHover(sfxEnabled)}
            className="zine-btn-ink px-5 py-2 font-mono text-[11px] font-bold whitespace-nowrap"
          >
            [ SIGN CONTRACT &amp; BEGIN ]
          </button>
        </footer>
      </form>
    </div>
  );
}
