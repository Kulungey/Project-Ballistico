import { X } from 'lucide-react';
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-title"
    >
      <div className="zine-card w-full max-w-[460px] text-[#111111] overflow-hidden">
        <div className="px-6 py-4 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-4">
          <h2 id="options-title" className="font-display text-2xl font-bold tracking-tight">
            OPTIONS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="p-1 text-[#F4F3EE] hover:opacity-70"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-6 bg-white">
          <div>
            <span className="block text-xs font-mono font-bold mb-2">
              LIVE MATCH CLOCK SPEED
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
                      ? 'zine-btn-ink px-3 py-2 font-mono text-sm font-bold'
                      : 'zine-btn px-3 py-2 font-mono text-sm font-semibold'
                  }
                >
                  {speed}×
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="popup-chance"
              className="flex items-baseline justify-between text-xs font-mono font-bold mb-2"
            >
              <span>OFF-PITCH CHAOS CHANCE</span>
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
            <p className="mt-1 text-xs text-[#666666]">
              How often bizarre popups trigger during quiet non-match days.
            </p>
          </div>

          <label className="flex items-center justify-between gap-4 text-sm font-medium cursor-pointer">
            <span>Show rest-rule notes on fixtures</span>
            <input
              type="checkbox"
              checked={options.showScheduleRules}
              onChange={(e) =>
                onChange({ ...options, showScheduleRules: e.target.checked })
              }
              className="h-4 w-4 accent-[#111111]"
            />
          </label>
        </div>

        <div className="px-6 py-4 bg-[#F4F3EE] border-t-2 border-[#111111] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="zine-btn-ink px-5 py-2 text-sm font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
