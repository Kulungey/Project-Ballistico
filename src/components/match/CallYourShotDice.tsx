import { useState } from 'react';
import {
  buildCallYourShotVariant,
  buildMatchRollContextWithStubs,
  formatSigned,
  getStubSummaryForRoll,
  type CallYourShotResolution,
} from '../../game/engine';
import type { DiceBreakdown, EventChoice, MatchTicketStub, PlayerState, RollContext } from '../../game/types';
import { ChoiceButtonWithOdds, DiceResultPanel } from '../DiceRollWidget';

interface CallYourShotDiceProps {
  choices: EventChoice[];
  player: PlayerState;
  baseCtx: RollContext;
  stubs: MatchTicketStub[];
  rolling: boolean;
  sfxEnabled: boolean;
  resolved: {
    dice: DiceBreakdown;
    text: string;
    traitNote?: string;
    impact?: CallYourShotResolution;
  } | null;
  onSelectChoice: (choice: EventChoice, isBallistico: boolean, ctx: RollContext) => void;
  onContinue: () => void;
}

export function CallYourShotDice({
  choices,
  player,
  baseCtx,
  stubs,
  rolling,
  sfxEnabled,
  resolved,
  onSelectChoice,
  onContinue,
}: CallYourShotDiceProps) {
  const [ballisticoArmed, setBallisticoArmed] = useState(false);

  if (resolved) {
    const impact = resolved.impact;
    const tone =
      impact?.stampTone ??
      (resolved.dice.tier === 'critical_success'
        ? 'gold'
        : resolved.dice.tier === 'critical_fail' || resolved.dice.tier === 'fail'
          ? 'red'
          : 'ink');

    return (
      <DiceResultPanel
        dice={resolved.dice}
        text={resolved.text}
        rolling={rolling}
        sfxEnabled={sfxEnabled}
        stampLabel={impact?.stamp ?? resolved.dice.stampLabel ?? 'CLEAN'}
        tone={tone}
        traitNote={resolved.traitNote}
        continueLabel="▸ RESUME MATCH [ENTER]"
        onContinue={() => {
          setBallisticoArmed(false);
          onContinue();
        }}
        extra={
          impact && (
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] font-bold">
              <span className={`px-1.5 py-0.5 border ${impact.heatDelta >= 0 ? 'border-[#161513] bg-[#161513] text-[#f6f2e8]' : 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'}`}>
                HEAT {formatSigned(impact.heatDelta)}
              </span>
              {impact.fameDelta !== 0 && (
                <span className="px-1.5 py-0.5 border border-[#161513] bg-[#e3dac6] text-[#161513]">
                  FAME {formatSigned(impact.fameDelta)}
                </span>
              )}
              {impact.energyBurned > 0 && (
                <span className="px-1.5 py-0.5 border border-[#161513] bg-[#f6f2e8] text-[#57534a]">
                  STAMINA -{impact.energyBurned}
                </span>
              )}
              {impact.extraHeadline && <span className="text-[#161513] italic">{impact.extraHeadline}</span>}
            </div>
          )
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="sketch-box bg-[#e3dac6] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[9.5px] font-bold">LOADED TICKET STUBS:</span>
          {stubs.length === 0 ? (
            <span className="font-mono text-[9.5px] text-[#57534a]">None</span>
          ) : (
            stubs.map((stub) => (
              <span
                key={stub.id}
                className={`px-1.5 py-0.5 font-mono text-[9px] font-bold border animate-stub-fly ${
                  stub.tone === 'red'
                    ? 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8]'
                    : stub.tone === 'gold'
                      ? 'border-[#161513] bg-[#161513] text-[#f6f2e8]'
                      : 'border-[#161513] bg-[#f6f2e8] text-[#161513]'
                }`}
              >
                {formatSigned(stub.bonus)} {stub.label}
              </span>
            ))
          )}
        </div>

        <button
          type="button"
          disabled={player.stats.stamina < 12}
          onClick={() => setBallisticoArmed((b) => !b)}
          className={`px-3 py-1 font-mono text-[10px] font-bold transition-colors ${ballisticoArmed ? 'sketch-btn-primary crt-surface' : 'sketch-btn'}`}
        >
          {ballisticoArmed ? '[✓] GO BALLISTICO ARMED (DC 15-17)' : '★ CALL YOUR SHOT: GO BALLISTICO'}
        </button>
      </div>

      {ballisticoArmed && (
        <div className="persona-slash font-mono text-[10px] font-bold px-2.5 py-0.5 w-fit">
          <span>PRESS YOUR LUCK · BURNS 3 STAMINA · SCREAMER GLORY OR VIRAL MEME FLOP</span>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {choices.map((baseChoice, idx) => {
          const activeChoice = ballisticoArmed ? buildCallYourShotVariant(baseChoice, player).ballisticoChoice : baseChoice;
          const ctx = buildMatchRollContextWithStubs(baseCtx, ballisticoArmed);
          return (
            <ChoiceButtonWithOdds
              key={activeChoice.id}
              choice={activeChoice}
              player={player}
              ctx={ctx}
              index={idx}
              inverted={ballisticoArmed}
              badgeLabel={ballisticoArmed ? 'BALLISTICO' : undefined}
              matchingStubs={getStubSummaryForRoll(stubs, activeChoice.stat)}
              onSelect={() => onSelectChoice(activeChoice, ballisticoArmed, ctx)}
            />
          );
        })}
      </div>
    </div>
  );
}
