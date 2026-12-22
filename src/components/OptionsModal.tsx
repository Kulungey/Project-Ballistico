import { useEffect } from 'react';
import type { GameOptions } from '../game/types';

interface OptionsModalProps {
  open: boolean;
  options: GameOptions;
  onChange: (next: GameOptions) => void;
  onClose: () => void;
}

export function OptionsModal({ open, options, onChange, onClose }: OptionsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const speedLabels: Record<1 | 2 | 4, string> = {
    1: '1x',
    2: '2x',
    4: 'INSTANT',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-title"
    >
      <div className="zine-modal w-full max-w-[440px] text-[#111111] overflow-hidden animate-reveal-up">
        <div className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-4">
          <h2 id="options-title" className="font-display text-2xl font-bold tracking-tight">
            OPTIONS
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#F4F3EE] px-2 py-0.5 font-mono text-[10px] font-bold hover:bg-[#2b2b2b]"
          >
            [ESC]
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5 bg-[#F4F3EE]">
          <div>
            <span className="block text-[11px] font-mono font-bold mb-2">
              MATCH DAY CLOCK SPEED
            </span>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 4] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  aria-pressed={options.matchSpeed === speed}
                  onClick={() => onChange({ ...options, matchSpeed: speed })}
                  className={
                    options.matchSpeed === speed
                      ? 'zine-btn-ink px-3 py-2 font-mono text-xs font-bold'
                      : 'zine-btn px-3 py-2 font-mono text-xs font-semibold'
                  }
                >
                  {speedLabels[speed]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="popup-chance"
              className="flex items-baseline justify-between text-[11px] font-mono font-bold mb-2"
            >
              <span>OFF-PITCH EVENT CHANCE</span>
              <span className="tabular-nums">{options.offPitchChancePct}%</span>
            </label>
            <input
              id="popup-chance"
              type="range"
              min={10}
              max={90}
              step={5}
              value={options.offPitchChancePct}
              onChange={(e) =>
                onChange({ ...options, offPitchChancePct: Number(e.target.value) })
              }
              className="w-full accent-[#111111]"
            />
          </div>

          <label className="flex items-center justify-between gap-4 text-xs font-mono cursor-pointer">
            <span>SOUND EFFECTS (WEB AUDIO)</span>
            <button
              type="button"
              onClick={() => onChange({ ...options, sfxEnabled: !options.sfxEnabled })}
              className={
                options.sfxEnabled
                  ? 'zine-btn-ink px-3 py-1 font-mono text-[10px] font-bold'
                  : 'zine-btn px-3 py-1 font-mono text-[10px] font-bold'
              }
            >
              {options.sfxEnabled ? 'SFX: ON' : 'SFX: OFF'}
            </button>
          </label>

          <label className="flex items-center justify-between gap-4 text-xs font-mono cursor-pointer">
            <span>SHOW REST-RULE NOTES</span>
            <input
              type="checkbox"
              checked={options.showScheduleRules}
              onChange={(e) =>
                onChange({ ...options, showScheduleRules: e.target.checked })
              }
              className="h-4 w-4 accent-[#111111]"
            />
          </label>

          <div className="border-t border-[#111111] pt-3 font-mono text-[10px] text-[#9A9890]">
            KEYS: 1 / 2 / 3 PICK CHOICE  /  ENTER / SPACE ADVANCE  /  ESC CLOSE
          </div>
        </div>

        <div className="px-5 py-3 bg-[#E6E4DC] border-t border-[#111111] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="zine-btn-ink px-5 py-1.5 font-mono text-xs font-bold"
          >
            ▸ DONE
          </button>
        </div>
      </div>
    </div>
  );
}
