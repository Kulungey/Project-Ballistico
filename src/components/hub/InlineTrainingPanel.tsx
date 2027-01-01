import { useState } from 'react';
import {
  TRAINING_SKIP_FINE,
  buildTrainingStanceChoice,
  formatDisplayLabel,
  formatPipBar,
  formatSigned,
  getRoleTrainingCurriculum,
  getTotalModifier,
  type EnhancedTrainingResult,
  type TrainingStance,
} from '../../game/engine';
import type { PlayerState } from '../../game/types';

interface InlineTrainingPanelProps {
  player: PlayerState;
  isDerby: boolean;
  isInjured: boolean;
  injuryLabel: string;
  coverUpReady: boolean;
  onAttendRehab: () => void;
  onRunTrainingStance: (stance: TrainingStance) => EnhancedTrainingResult | null;
  onSkipMorning: () => void;
}

/**
 * Beat 1 Training Ground inline panel with live D20 odds, pip bar,
 * and instant crooked rubber-stamp feedback in B&W aged paper ink.
 */
export function InlineTrainingPanel({
  player,
  isDerby,
  isInjured,
  injuryLabel,
  coverUpReady,
  onAttendRehab,
  onRunTrainingStance,
  onSkipMorning,
}: InlineTrainingPanelProps) {
  const [lastResult, setLastResult] = useState<EnhancedTrainingResult | null>(null);
  const curriculum = getRoleTrainingCurriculum(player);
  const focus = buildTrainingStanceChoice(player, 'focus_drill', isDerby);
  const edge = buildTrainingStanceChoice(player, 'edge_duel', isDerby);
  const focusMod = getTotalModifier(player, focus.choice.stat, focus.ctx).totalMod;

  const handleTrigger = (stance: TrainingStance) => {
    const res = onRunTrainingStance(stance);
    if (res) setLastResult(res);
  };

  if (player.morningDone) {
    const stampCls =
      lastResult?.stamp === 'STRAINED' || lastResult?.stamp === 'BOTCHED'
        ? 'sketch-stamp sketch-stamp-red'
        : 'sketch-stamp';

    return (
      <div className="border-2 border-[#161513] bg-[#e3dac6] px-3 py-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono text-[9.5px] font-bold flex items-center gap-2">
            <span>BEAT 1 · TRAINING GROUND</span>
            <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[8.5px]">LOGGED</span>
          </div>
          <div className="font-mono text-[10.5px] text-[#161513] truncate mt-0.5">
            {lastResult
              ? `${lastResult.headline}${lastResult.details[0] ? ` — ${lastResult.details[0]}` : ''}`
              : 'Pitch Three session banked. Pick a Beat 2 Evening action below to progress the week.'}
          </div>
        </div>
        {lastResult && (
          <span className={`${stampCls} shrink-0 text-[10px] animate-stamp-slam`}>
            {lastResult.stamp}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="border-2 border-[#161513] bg-[#f6f2e8] p-2.5 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
        <div className="flex items-center gap-2">
          <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 font-bold">BEAT 1</span>
          <span className="font-bold">
            {curriculum.archetypeName.toUpperCase()} · {formatDisplayLabel(curriculum.primaryStat).toUpperCase()}{' '}
            {formatPipBar(player.pipProgress?.[curriculum.primaryStat] ?? 0)} ({player.stats[curriculum.primaryStat]})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {(player.hotStreak ?? 0) >= 2 && (
            <span className="bg-[#161513] text-[#f6f2e8] border border-[#161513] px-1.5 py-0.5 text-[9px] font-bold">
              HOT STREAK +1
            </span>
          )}
          <span className="text-[9px] font-bold text-[#57534a]">09:30 / PITCH 3</span>
        </div>
      </div>

      {isInjured ? (
        <div className="flex items-center justify-between gap-3 border-2 border-[#9e1b1b] bg-[#9e1b1b]/10 px-2.5 py-2">
          <span className="font-mono text-[10.5px] font-bold text-[#161513]">
            {injuryLabel} — Morning shifts to Physio Rehab (zero fine, heals knock).
          </span>
          <button
            type="button"
            onClick={onAttendRehab}
            className="border-2 border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8] px-3 py-1.5 font-mono text-[10px] font-bold shrink-0 hover:opacity-90"
          >
            ▸ PHYSIO REHAB
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTrigger('safe_rep')}
              className="sketch-btn px-2.5 py-2 text-left flex flex-col gap-0.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                <span>▸ SAFE REP</span>
                <span className="text-[8.5px] text-[#57534a]">NO ROLL</span>
              </div>
              <span className="font-mono text-[9px] text-[#57534a]">
                +1 Pip · No injury risk · Cools Heat
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTrigger('focus_drill')}
              className="sketch-btn-primary px-2.5 py-2 text-left flex flex-col gap-0.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                <span>▸ FOCUS DRILL</span>
                <span className="bg-[#f6f2e8] text-[#161513] px-1 text-[8.5px] tabular-nums">
                  {focus.probabilities.totalSuccessPct}%
                </span>
              </div>
              <span className="font-mono text-[9px] opacity-85">
                DC {focus.dc} ({formatSigned(focusMod)}) · Snaps Saturday Stub
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTrigger('edge_duel')}
              className="sketch-btn sketch-hatch px-2.5 py-2 text-left flex flex-col gap-0.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                <span>▸ RIVAL DUEL</span>
                <span className="bg-[#161513] text-[#f6f2e8] px-1 text-[8.5px] tabular-nums">
                  {edge.probabilities.totalSuccessPct}%
                </span>
              </div>
              <span className="font-mono text-[9px] text-[#161513]">
                DC {edge.dc} · Big Heat + Stub · Knock risk on 1
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between font-mono text-[9px]">
            <span className="text-[#57534a]">
              Gear &amp; Ballistico Mode add live bonuses to Focus Drill &amp; Rival Duel.
            </span>
            <button
              type="button"
              onClick={onSkipMorning}
              className="text-[#57534a] hover:text-[#9e1b1b] underline underline-offset-2 font-bold"
            >
              {coverUpReady
                ? 'Skip (Buddy cover-up waives £30 fine)'
                : `Skip (-Trust / -£${TRAINING_SKIP_FINE})`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
