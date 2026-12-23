import { useEffect, useState } from 'react';
import {
  STAT_LABELS,
  formatSigned,
  getEffectiveDC,
  getRollProbabilities,
  getTotalModifier,
} from '../game/engine';
import { playDiceCrit, playDiceFail, playDiceTick } from '../game/sound';
import type { DiceBreakdown, EventChoice, PlayerState, RollContext } from '../game/types';

export function checkMinStatLocked(
  player: PlayerState,
  choice: EventChoice,
): { locked: boolean; label?: string; current?: number; required?: number } {
  if (!choice.minStat) return { locked: false };
  const current = player.stats[choice.minStat.stat];
  const required = choice.minStat.value;
  if (current < required) {
    return {
      locked: true,
      label: choice.minStat.label ?? `${STAT_LABELS[choice.minStat.stat]} ${required}+`,
      current,
      required,
    };
  }
  return { locked: false, label: choice.minStat.label, current, required };
}

interface ChoiceButtonWithOddsProps {
  choice: EventChoice;
  player: PlayerState;
  ctx?: RollContext;
  index?: number;
  disabled?: boolean;
  onSelect: (choice: EventChoice) => void;
}

/**
 * Newsprint receipt-style choice button showing exact +X modifier, minStat gate lock,
 * exact % ({crit}% CRIT), thin segmented bar, and key hint.
 */
export function ChoiceButtonWithOdds({
  choice,
  player,
  ctx,
  index,
  disabled,
  onSelect,
}: ChoiceButtonWithOddsProps) {
  const dc = getEffectiveDC(choice, ctx);
  const mod = getTotalModifier(player, choice.stat, ctx);
  const probs = getRollProbabilities(player, choice, ctx);
  const failTotalPct = probs.critFailPct + probs.failPct;
  const gate = checkMinStatLocked(player, choice);
  const isDisabled = Boolean(disabled || gate.locked);

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => onSelect(choice)}
      className={`zine-btn w-full px-3.5 py-2.5 text-left flex flex-col gap-1.5 ${
        gate.locked ? 'opacity-65 cursor-not-allowed' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {index !== undefined && (
            <span className="shrink-0 font-mono text-[10px] font-bold text-[#9A9890]">
              [{index + 1}]
            </span>
          )}
          {choice.riskTag && (
            <span
              className={`shrink-0 border border-[#111111] px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                choice.riskTag === 'WILDCARD'
                  ? 'bg-[#111111] text-[#F4F3EE]'
                  : 'bg-[#E6E4DC] text-[#111111]'
              }`}
            >
              {choice.riskTag}
            </span>
          )}
          {gate.label && (
            <span
              className={`shrink-0 border border-[#111111] px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                gate.locked
                  ? 'bg-[#E6E4DC] text-[#111111]'
                  : 'bg-[#111111] text-[#F4F3EE]'
              }`}
            >
              {gate.locked ? `LOCKED: ${gate.label.toUpperCase()}` : `STAT OK: ${gate.label.toUpperCase()}`}
            </span>
          )}
          <span className="text-sm font-medium leading-snug">{choice.label}</span>
        </div>

        <span className="font-mono text-[11px] font-bold tabular-nums shrink-0 text-[#111111]">
          {STAT_LABELS[choice.stat].toUpperCase()} {formatSigned(mod.attributeMod)} (NET {formatSigned(mod.totalMod)}) / DC {dc}
        </span>
      </div>

      {/* Receipt-style odds bar: fail=#F4F3EE, clean=#9A9890, crit=#111111 */}
      <div className="flex items-center gap-2.5 text-[10px] font-mono tabular-nums">
        <div className="flex-1 h-2 border border-[#111111] bg-[#F4F3EE] overflow-hidden flex">
          <div
            className="h-full bg-[#111111]"
            style={{ width: `${probs.critSuccessPct}%` }}
            title={`CRIT ${probs.critSuccessPct}%`}
          />
          <div
            className="h-full bg-[#9A9890]"
            style={{ width: `${probs.successPct}%` }}
            title={`CLEAN ${probs.successPct}%`}
          />
          <div
            className="h-full bg-[#F4F3EE]"
            style={{ width: `${failTotalPct}%` }}
            title={`FAIL ${failTotalPct}%`}
          />
        </div>
        <span className="shrink-0 font-bold text-[#111111]">
          {gate.locked
            ? `${gate.current}/${gate.required}`
            : `${probs.totalSuccessPct}% (${probs.critSuccessPct}% CRIT)`}
        </span>
      </div>
    </button>
  );
}

interface AnimatedDieBoxProps {
  finalRoll: number;
  rolling: boolean;
  stampLabel?: string;
  sfxEnabled?: boolean;
}

export function AnimatedDieBox({
  finalRoll,
  rolling,
  stampLabel,
  sfxEnabled = false,
}: AnimatedDieBoxProps) {
  const [displayNum, setDisplayNum] = useState(finalRoll);

  useEffect(() => {
    if (!rolling) {
      setDisplayNum(finalRoll);
      if (finalRoll === 20) playDiceCrit(sfxEnabled);
      else if (finalRoll === 1) playDiceFail(sfxEnabled);
      return;
    }
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      setDisplayNum(Math.floor(Math.random() * 20) + 1);
      playDiceTick(sfxEnabled, tick % 4);
    }, 50);
    return () => window.clearInterval(id);
  }, [rolling, finalRoll, sfxEnabled]);

  const resolvedStamp =
    stampLabel === 'PASS'
      ? 'CLEAN'
      : stampLabel === 'FLOP'
        ? 'SCUFFED'
        : stampLabel;

  const isCrit = !rolling && finalRoll === 20;
  const isFail = !rolling && finalRoll === 1;

  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-14 h-14 border-2 border-[#111111] bg-[#F4F3EE] flex flex-col items-center justify-center shrink-0 ${
          rolling
            ? 'animate-zine-shake'
            : isCrit
              ? 'animate-dice-flash'
              : isFail
                ? 'animate-micro-shake animate-dice-flash'
                : ''
        }`}
        aria-live="polite"
      >
        <span className="font-mono text-[9px] text-[#9A9890] leading-none">D20</span>
        <span className="font-display text-3xl font-bold leading-none tabular-nums text-[#111111]">
          {displayNum}
        </span>
      </div>

      {!rolling && resolvedStamp && (
        <span className="animate-stamp-slam border border-[#111111] bg-[#111111] text-[#F4F3EE] px-2.5 py-1 font-display text-lg font-bold tracking-wider">
          {resolvedStamp}
        </span>
      )}
      {rolling && (
        <span className="font-mono text-xs font-bold text-[#9A9890]">ROLLING...</span>
      )}
    </div>
  );
}

/**
 * Monospace receipt breakdown line naming active Stat / Status / Trait / Mood / Item bonuses.
 */
export function formatDiceReceipt(dice: DiceBreakdown): string {
  const parts: string[] = [
    `D20 ${dice.roll}`,
    `${STAT_LABELS[dice.statKey].toUpperCase()} ${formatSigned(dice.attributeMod)}`,
  ];
  for (const item of dice.bonusLineItems ?? []) {
    parts.push(`${item.label} ${formatSigned(item.value)}`);
  }
  return `${parts.join('  /  ')}  =  ${dice.total} vs DC ${dice.dc}`;
}

export function formatDiceFormula(dice: DiceBreakdown): string {
  return formatDiceReceipt(dice);
}

export function useAnimatedRollDelay(): number {
  if (typeof window === 'undefined') return 0;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 350;
}
