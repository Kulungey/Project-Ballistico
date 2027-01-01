import { useEffect } from 'react';
import type { CrtMode, GameOptions } from '../game/types';
import { playPaperTick } from '../game/sound';

interface OptionsModalProps {
  options: GameOptions;
  onChange: (next: GameOptions) => void;
  onClose: () => void;
}

const CRT_MODES: Array<{ id: CrtMode; label: string; hint: string }> = [
  { id: 'off', label: 'OFF', hint: 'Flat crisp broadsheet' },
  { id: 'light', label: 'LIGHT', hint: 'Subtle scanlines + edge vignette' },
  { id: 'late-night', label: 'LATE-NIGHT', hint: 'Teletext scanlines, roll bar & glow' },
];

export function OptionsModal({ options, onChange, onClose }: OptionsModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const crtIsOff = options.crtMode === 'off';

  const update = (patch: Partial<GameOptions>) => {
    playPaperTick(patch.sfxEnabled ?? options.sfxEnabled);
    onChange({ ...options, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-title"
      onClick={onClose}
    >
      <div className="w-full max-w-lg zine-card" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-4 crt-surface">
          <h2 id="options-title" className="font-zine text-2xl font-bold tracking-wider crt-bloom-ink">
            OPTIONS // BROADCAST DESK
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#f6f2e8] px-2.5 py-0.5 font-mono text-xs hover:bg-[#f6f2e8] hover:text-[#161513] transition-colors cursor-pointer"
          >
            CLOSE [ESC]
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* CRT & DISPLAY GROUP */}
          <section className="border-2 border-[#161513] bg-[#ede6d6] p-3.5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#161513] pb-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513]">
                CRT &amp; DISPLAY
              </span>
              <span className="font-mono text-[9px] uppercase text-[#57534a]">
                LIVE PREVIEW
              </span>
            </div>

            {/* CRT Scanlines */}
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#161513] mb-2">
                CRT Scanlines
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CRT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => update({ crtMode: m.id })}
                    className={`border-2 border-[#161513] py-2 px-1 font-mono text-xs font-bold transition-colors cursor-pointer ${
                      options.crtMode === m.id
                        ? 'bg-[#161513] text-[#f6f2e8] crt-surface'
                        : 'bg-[#fbf8f1] text-[#161513] hover:bg-[#e3dac6]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] font-mono text-[#57534a]">
                {CRT_MODES.find((m) => m.id === options.crtMode)?.hint}
              </p>
            </div>

            {/* CRT Bloom & Glow */}
            <div className={`border-t border-[#161513]/30 pt-3 ${crtIsOff ? 'opacity-60' : ''}`}>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#161513]">
                  CRT Bloom &amp; Glow
                </span>
                {crtIsOff && (
                  <span className="font-mono text-[9px] uppercase text-[#57534a]">
                    Requires CRT Light or Late-Night
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { val: true, label: 'ON — PHOSPHOR HALATION' },
                  { val: false, label: 'OFF — RAZOR FLAT INK' },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => update({ crtBloom: opt.val })}
                    aria-pressed={options.crtBloom === opt.val}
                    className={`border-2 border-[#161513] py-2 px-2 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                      options.crtBloom === opt.val
                        ? 'bg-[#161513] text-[#f6f2e8] crt-surface'
                        : 'bg-[#fbf8f1] text-[#161513] hover:bg-[#e3dac6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] font-mono text-[#57534a]">
                {crtIsOff
                  ? 'Requires CRT Light or Late-Night — preference saved for when scanlines are enabled.'
                  : options.crtBloom
                    ? 'Warm tube screen-light bloom, glowing chalkboard SVG, and broadcast phosphor halation.'
                    : 'Zero text-shadow, drop-shadow, or screen bloom — keeps crisp scanlines over flat ink.'}
              </p>
            </div>
          </section>

          {/* Match Speed */}
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#161513] mb-2">
              Match Commentary Speed
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 4] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => update({ matchSpeed: spd })}
                  className={`border-2 border-[#161513] py-2 font-mono text-xs font-bold transition-colors cursor-pointer ${
                    options.matchSpeed === spd
                      ? 'bg-[#161513] text-[#f6f2e8] crt-surface'
                      : 'bg-[#fbf8f1] text-[#161513] hover:bg-[#ede6d6]'
                  }`}
                >
                  {spd}x SPEED
                </button>
              ))}
            </div>
          </div>

          {/* Off-Pitch Chance */}
          <div>
            <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider text-[#161513] mb-1.5">
              <span>Off-Pitch Event Frequency</span>
              <span>{options.offPitchChancePct}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={80}
              step={10}
              value={options.offPitchChancePct}
              onChange={(e) => update({ offPitchChancePct: Number(e.target.value) })}
              className="w-full accent-[#161513] cursor-pointer"
            />
          </div>

          {/* Toggles Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-start gap-2.5 border-2 border-[#161513] bg-[#fbf8f1] p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.showScheduleRules}
                onChange={(e) => update({ showScheduleRules: e.target.checked })}
                className="mt-0.5 accent-[#161513] h-4 w-4"
              />
              <span className="font-mono text-[11px] leading-snug">
                <strong className="block uppercase">Schedule Badges</strong>
                <span className="text-[#57534a] text-[10px]">Show 48h rest &amp; blackout tags</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 border-2 border-[#161513] bg-[#fbf8f1] p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.sfxEnabled}
                onChange={(e) => update({ sfxEnabled: e.target.checked })}
                className="mt-0.5 accent-[#161513] h-4 w-4"
              />
              <span className="font-mono text-[11px] leading-snug">
                <strong className="block uppercase">Retro WebAudio SFX</strong>
                <span className="text-[#57534a] text-[10px]">Dice, whistle, pager &amp; stamps</span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
