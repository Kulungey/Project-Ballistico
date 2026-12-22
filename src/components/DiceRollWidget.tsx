import { useEffect, useState } from 'react';
import { Dices } from 'lucide-react';
import {
  STAT_LABELS,
  formatSigned,
  getRollProbabilities,
  getTotalModifier,
} from '../game/engine';
import type { DiceBreakdown, EventChoice, PlayerState, RollContext } from '../game/types';

interface ChoiceButtonWithOddsProps {
  choice: EventChoice;
  player: PlayerState;
  ctx?: RollContext;
  disabled?: boolean;
  onSelect: (choice: EventChoice) => void;
}

/**
 * Monochrome zine choice button showing exact Success %, Crit %, risk tag, and thin B&W fill bar.
 */
export function ChoiceButtonWithOdds({
  choice,
  player,
  ctx,
  disabled,
  onSelect,
}: ChoiceButtonWithOddsProps) {
  const mod = getTotalModifier(player, choice.stat, ctx);
  const probs = getRollProbabilities(player, choice, ctx);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(choice)}
      className="zine-btn w-full px-4 py-3 text-left flex flex-col gap-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
        <div className="flex items-center gap-2 min-w-0">
          {choice.riskTag && (
            <span
              className={`shrink-0 border border-[#111111] px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                choice.riskTag === 'WILDCARD'
                  ? 'bg-[#111111] text-[#F4F3EE]'
                  : 'bg-[#F4F3EE] text-[#111111]'
              }`}
            >
              {choice.riskTag}
            </span>
          )}
          <span className="text-sm font-semibold leading-snug">{choice.label}</span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums shrink-0">
          <Dices className="h-3.5 w-3.5" aria-hidden="true" />
          [{STAT_LABELS[choice.stat]} {formatSigned(mod.totalMod)} vs DC {choice.dc}]
        </span>
      </div>

      {/* Exact probability odds + thin monochrome fill bar */}
      <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-[#666666]">
        <div className="flex-1 h-1.5 border border-[#111111] bg-[#F4F3EE] overflow-hidden flex">
          <div
            className="h-full bg-[#111111]"
            style={{ width: `${probs.critSuccessPct}%` }}
            title={`Crit ${probs.critSuccessPct}%`}
          />
          <div
            className="h-full bg-[#666666]"
            style={{ width: `${probs.successPct}%` }}
            title={`Success ${probs.successPct}%`}
          />
        </div>
        <span className="shrink-0 text-[#111111] font-bold">
          {probs.totalSuccessPct}% PASS
        </span>
        <span className="shrink-0">
          {probs.critSuccessPct}% CRIT
        </span>
      </div>
    </button>
  );
}

interface AnimatedDieBoxProps {
  finalRoll: number;
  rolling: boolean;
  stampLabel?: string;
}

/**
 * Bold bordered d20 box that cycles faces (~550ms) with subtle shake and slams an impact stamp.
 */
export function AnimatedDieBox({ finalRoll, rolling, stampLabel }: AnimatedDieBoxProps) {
  const [displayNum, setDisplayNum] = useState(finalRoll);

  useEffect(() => {
    if (!rolling) {
      setDisplayNum(finalRoll);
      return;
    }
    const id = window.setInterval(() => {
      setDisplayNum(Math.floor(Math.random() * 20) + 1);
    }, 60);
    return () => window.clearInterval(id);
  }, [rolling, finalRoll]);

  return (
    <div className="flex items-center gap-4">
      <div
        className={`w-16 h-16 border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111] flex flex-col items-center justify-center shrink-0 ${
          rolling ? 'animate-zine-shake' : ''
        }`}
        aria-live="polite"
      >
        <span className="font-mono text-[9px] text-[#666666] leading-none">D20</span>
        <span className="font-display text-4xl font-bold leading-none tabular-nums text-[#111111]">
          {displayNum}
        </span>
      </div>

      {!rolling && stampLabel && (
        <span className="animate-zine-stamp border-2 border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-1 font-display text-xl font-bold tracking-wider">
          {stampLabel}
        </span>
      )}
      {rolling && (
        <span className="font-mono text-xs font-bold text-[#666666]">
          ROLLING...
        </span>
      )}
    </div>
  );
}

export function formatDiceFormula(dice: DiceBreakdown): string {
  const parts = [`d20(${dice.roll})`, `${STAT_LABELS[dice.statKey]}(${formatSigned(dice.attributeMod)})`];
  if (dice.traitBonus !== 0) parts.push(`Pos(${formatSigned(dice.traitBonus)})`);
  if (dice.formBonus !== 0) parts.push(`Form(${formatSigned(dice.formBonus)})`);
  if (dice.moodBonus && dice.moodBonus !== 0) parts.push(`Mood(${formatSigned(dice.moodBonus)})`);
  if (dice.activeTraitBonus && dice.activeTraitBonus !== 0) parts.push(`Trait(${formatSigned(dice.activeTraitBonus)})`);
  if (dice.rivalBonus && dice.rivalBonus !== 0) parts.push(`Rival(${formatSigned(dice.rivalBonus)})`);
  return `${parts.join(' + ')} = ${dice.total} vs DC ${dice.dc}`;
}

export function useAnimatedRollDelay(): number {
  if (typeof window === 'undefined') return 0;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 550;
}
