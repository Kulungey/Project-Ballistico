import { useEffect, useState, type ReactNode } from 'react';
import {
  STAT_LABELS,
  formatSigned,
  getEffectiveDC,
  getRollProbabilities,
  getTotalModifier,
} from '../game/engine';
import { playDiceClick, playDiceRattle } from '../game/sound';
import type {
  DiceBreakdown,
  EventChoice,
  MatchTicketStub,
  PlayerState,
  RollContext,
} from '../game/types';

export function checkMinStatLocked(
  player: PlayerState,
  choice: EventChoice,
): { locked: boolean; label?: string; current?: number; required?: number } {
  if (!choice.minStat) return { locked: false };
  const current = player.stats[choice.minStat.stat];
  const required = choice.minStat.value;
  return {
    locked: current < required,
    label: choice.minStat.label ?? (current < required ? `${STAT_LABELS[choice.minStat.stat]} ${required}+` : undefined),
    current,
    required,
  };
}

interface ChoiceButtonWithOddsProps {
  choice: EventChoice;
  player: PlayerState;
  ctx?: RollContext;
  index?: number;
  disabled?: boolean;
  inverted?: boolean;
  badgeLabel?: string;
  matchingStubs?: MatchTicketStub[];
  onSelect: (choice: EventChoice) => void;
}

export function ChoiceButtonWithOdds({
  choice,
  player,
  ctx,
  index,
  disabled,
  inverted = false,
  badgeLabel,
  matchingStubs,
  onSelect,
}: ChoiceButtonWithOddsProps) {
  const dc = getEffectiveDC(choice, ctx);
  const mod = getTotalModifier(player, choice.stat, ctx);
  const probs = getRollProbabilities(player, choice, ctx);
  const gate = checkMinStatLocked(player, choice);

  return (
    <button
      type="button"
      disabled={Boolean(disabled || gate.locked)}
      onClick={() => onSelect(choice)}
      className={`w-full px-3.5 py-2.5 text-left flex flex-col gap-1.5 transition-all ${
        inverted ? 'sketch-btn-primary border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] crt-surface' : 'sketch-btn'
      } ${gate.locked ? 'opacity-65 cursor-not-allowed' : ''}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {index !== undefined && (
            <span className={`shrink-0 font-mono text-[10px] font-bold ${inverted ? 'text-[#e3dac6]' : 'text-[#57534a]'}`}>
              [{index + 1}]
            </span>
          )}
          {(badgeLabel || choice.riskTag) && (
            <span
              className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                badgeLabel
                  ? 'border-current bg-[#f6f2e8] text-[#161513]'
                  : choice.riskTag === 'WILDCARD'
                    ? 'border-[#161513] bg-[#161513] text-[#f6f2e8]'
                    : 'border-[#161513] bg-[#e3dac6] text-[#161513]'
              }`}
            >
              {badgeLabel ?? choice.riskTag}
            </span>
          )}
          {gate.label && (
            <span
              className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                gate.locked ? 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8]' : 'border-[#161513] bg-[#161513] text-[#f6f2e8]'
              }`}
            >
              {gate.locked ? `LOCKED: ${gate.label.toUpperCase()}` : `STAT OK: ${gate.label.toUpperCase()}`}
            </span>
          )}
          <span className="text-sm font-bold leading-snug">{choice.label}</span>
        </div>

        <span className={`font-mono text-[10.5px] font-bold tabular-nums shrink-0 ${inverted ? 'text-[#f6f2e8]' : 'text-[#161513]'}`}>
          {STAT_LABELS[choice.stat].toUpperCase()} {formatSigned(mod.attributeMod)} (NET {formatSigned(mod.totalMod)}) / DC {dc}
        </span>
      </div>

      <div className="flex items-center gap-2.5 text-[10px] font-mono tabular-nums">
        <div className={`flex-1 h-2 border overflow-hidden flex ${inverted ? 'border-[#f6f2e8] bg-[#2a2824]' : 'border-[#161513] bg-[#f6f2e8]'}`}>
          <div className={inverted ? 'h-full bg-[#f6f2e8]' : 'h-full bg-[#161513]'} style={{ width: `${probs.critSuccessPct}%` }} title={`CRIT ${probs.critSuccessPct}%`} />
          <div className={inverted ? 'h-full bg-[#9d9689]' : 'h-full bg-[#8f897d]'} style={{ width: `${probs.successPct}%` }} title={`CLEAN ${probs.successPct}%`} />
        </div>
        <span className="shrink-0 font-bold">
          {gate.locked ? `${gate.current}/${gate.required}` : `${probs.totalSuccessPct}% (${probs.critSuccessPct}% CRIT)`}
        </span>
      </div>

      {matchingStubs && matchingStubs.length > 0 && (
        <div className="flex flex-wrap gap-1 font-mono text-[8.5px]">
          {matchingStubs.map((st) => (
            <span
              key={st.id}
              className={`px-1.5 py-0 border font-bold ${
                st.tone === 'red'
                  ? 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8]'
                  : inverted
                    ? 'border-[#f6f2e8] bg-[#f6f2e8] text-[#161513]'
                    : 'border-[#161513] bg-[#e3dac6] text-[#161513]'
              }`}
            >
              APPLIES: {formatSigned(st.bonus)} {st.label}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

const INK_SOLID_STAMPS = new Set(['NAT 20!', 'CLEAN!', 'SCREAMER', 'SCREAMER!', 'UNTOUCHABLE', 'NAILED', 'GOAL!', 'SHARP']);
const RED_STAMPS = new Set(['DISASTER!', 'BOOKED!', 'BOOKED', 'BOTTLED', 'BOTTLED!', 'STRAINED', 'SCUFFED', 'EXPOSED', 'BUST']);

export function AnimatedDieBox({
  finalRoll,
  rolling,
  stampLabel,
  sfxEnabled = false,
}: {
  finalRoll: number;
  rolling: boolean;
  stampLabel?: string;
  sfxEnabled?: boolean;
}) {
  const [displayNum, setDisplayNum] = useState(finalRoll);

  useEffect(() => {
    if (!rolling) { setDisplayNum(finalRoll); return; }
    playDiceRattle(sfxEnabled);
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      setDisplayNum(Math.floor(Math.random() * 20) + 1);
      playDiceClick(sfxEnabled, tick % 4);
    }, 55);
    return () => window.clearInterval(id);
  }, [rolling, finalRoll, sfxEnabled]);

  const resolvedStamp = stampLabel === 'PASS' ? 'CLEAN' : stampLabel === 'FLOP' ? 'SCUFFED' : stampLabel;
  const upper = (resolvedStamp ?? '').toUpperCase();
  const stampClass = RED_STAMPS.has(upper)
    ? 'sketch-stamp sketch-stamp-red crt-bloom-red'
    : INK_SOLID_STAMPS.has(upper)
      ? 'sketch-stamp bg-[#161513] text-[#f6f2e8] crt-surface'
      : 'sketch-stamp';

  return (
    <div className="flex items-center gap-3">
      <div className={`sketch-box w-14 h-14 bg-[#f6f2e8] flex flex-col items-center justify-center shrink-0 ${rolling ? 'animate-zine-shake' : ''}`} aria-live="polite">
        <span className="font-mono text-[9px] font-bold text-[#57534a] leading-none">D20</span>
        <span className="font-display text-3xl font-bold leading-none tabular-nums text-[#161513]">{displayNum}</span>
      </div>
      {!rolling && resolvedStamp && (
        <span className={`${stampClass} animate-stamp-slam crt-bloom-stamp text-base tracking-wider`}>{resolvedStamp}</span>
      )}
      {rolling && <span className="font-mono text-xs font-bold text-[#57534a]">ROLLING...</span>}
    </div>
  );
}

/** Shared resolved-roll card (die, receipt strip, narrative, optional footer/continue). */
export function DiceResultPanel({
  dice,
  text,
  rolling,
  sfxEnabled = false,
  stampLabel,
  tone = 'ink',
  traitNote,
  extra,
  continueLabel = '▸ CONTINUE [ENTER]',
  onContinue,
}: {
  dice: DiceBreakdown;
  text: string;
  rolling: boolean;
  sfxEnabled?: boolean;
  stampLabel?: string;
  tone?: 'ink' | 'gold' | 'red';
  traitNote?: string;
  extra?: ReactNode;
  continueLabel?: string;
  onContinue?: () => void;
}) {
  const flashClass =
    tone === 'red'
      ? 'border-[#9e1b1b] bg-[#f6f2e8] animate-red-flash'
      : tone === 'gold'
        ? 'border-[#161513] bg-[#e3dac6] animate-ink-flash'
        : 'border-[#161513] bg-[#f6f2e8]';

  return (
    <div className={`sketch-card p-3.5 flex flex-col gap-2.5 ${flashClass}`}>
      <AnimatedDieBox finalRoll={dice.roll} rolling={rolling} stampLabel={stampLabel ?? dice.stampLabel ?? 'CLEAN'} sfxEnabled={sfxEnabled} />
      <div className="font-mono text-[10.5px] font-bold bg-[#161513] text-[#f6f2e8] px-2.5 py-1.5 crt-surface">
        {formatDiceReceipt(dice)}
      </div>
      <p className="text-sm font-medium leading-snug text-[#161513]">{text}</p>
      {extra}
      {traitNote && (
        <div className="border-2 border-[#161513] bg-[#e3dac6] text-[#161513] px-2.5 py-1 font-mono text-[10px] font-bold">
          {traitNote}
        </div>
      )}
      {onContinue && (
        <button type="button" disabled={rolling} onClick={onContinue} className="sketch-btn-primary py-2 font-mono text-xs font-bold self-end px-5">
          {continueLabel}
        </button>
      )}
    </div>
  );
}

export function formatDiceReceipt(dice: DiceBreakdown): string {
  const parts = [`D20 ${dice.roll}`, `${STAT_LABELS[dice.statKey].toUpperCase()} ${formatSigned(dice.attributeMod)}`];
  for (const item of dice.bonusLineItems ?? []) parts.push(`${item.label} ${formatSigned(item.value)}`);
  return `${parts.join('  /  ')}  =  ${dice.total} vs DC ${dice.dc}`;
}

export const formatDiceFormula = formatDiceReceipt;

export function useAnimatedRollDelay(): number {
  if (typeof window === 'undefined') return 0;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 520;
}
