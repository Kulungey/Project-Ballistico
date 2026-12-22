import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { formatDeltasList, resolveDiceRoll } from '../game/engine';
import type { DiceBreakdown, EventChoice, EventOutcome, GameEvent, PlayerState } from '../game/types';
import {
  AnimatedDieBox,
  ChoiceButtonWithOdds,
  formatDiceFormula,
  useAnimatedRollDelay,
} from './DiceRollWidget';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface OffPitchPopupProps {
  event: GameEvent;
  player: PlayerState;
  dateLabel: string;
  onComplete: (choice: EventChoice, dice: DiceBreakdown, outcome: EventOutcome) => void;
}

const SUBTYPE_LABEL: Record<string, string> = {
  goofy: 'OFF-PITCH CHAOS',
  home: 'RECOVERY & PHYSIO',
  party: 'SQUAD NIGHT OUT',
  explore: 'CITY WANDERING',
  pre_match: 'PRE-MATCH',
  match: 'MATCH EVENT',
  post_match: 'POST-MATCH',
};

export function OffPitchPopup({ event, player, dateLabel, onComplete }: OffPitchPopupProps) {
  const [resolved, setResolved] = useState<{
    choice: EventChoice;
    dice: DiceBreakdown;
    outcome: EventOutcome;
  } | null>(null);
  const [rolling, setRolling] = useState(false);
  const timerRef = useRef<number | null>(null);
  const rollDelay = useAnimatedRollDelay();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePick = (choice: EventChoice) => {
    const dice = resolveDiceRoll(player, choice, undefined, {
      eventSubtype: event.subtype,
      eventId: event.id,
    });
    const outcome = choice.outcomes[dice.tier];
    setResolved({ choice, dice, outcome });
    if (rollDelay > 0) {
      setRolling(true);
      timerRef.current = window.setTimeout(() => setRolling(false), rollDelay);
    } else {
      setRolling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-event-title"
    >
      <div className="zine-card w-full max-w-[680px] max-h-[92vh] overflow-y-auto text-[#111111]">
        <div className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3 text-xs font-mono">
          <span>{SUBTYPE_LABEL[event.subtype] ?? 'EVENT'}</span>
          <span>{dateLabel}</span>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-4 bg-white">
          <PlaceholderArtBox label={event.illustration_placeholder} className="h-40 sm:h-44" />

          <h2
            id="popup-event-title"
            className="font-display text-3xl font-bold tracking-tight text-[#111111] text-balance"
          >
            {event.title}
          </h2>

          {!resolved ? (
            <>
              <p className="text-sm sm:text-base leading-relaxed text-[#111111]">
                {event.description}
              </p>

              <div className="flex flex-col gap-2 pt-1">
                {event.choices.map((choice) => (
                  <ChoiceButtonWithOdds
                    key={choice.id}
                    choice={choice}
                    player={player}
                    ctx={{ eventSubtype: event.subtype, eventId: event.id }}
                    onSelect={handlePick}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="zine-inset p-4 flex flex-col gap-3">
                <AnimatedDieBox
                  finalRoll={resolved.dice.roll}
                  rolling={rolling}
                  stampLabel={resolved.dice.stampLabel}
                />
                {!rolling && (
                  <div className="font-mono tabular-nums text-xs sm:text-sm font-semibold">
                    {formatDiceFormula(resolved.dice)}
                  </div>
                )}
              </div>

              {!rolling && (
                <>
                  <p className="text-sm sm:text-base leading-relaxed text-[#111111]">
                    {resolved.outcome.text}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono tabular-nums text-xs font-bold">
                    {formatDeltasList(resolved.outcome.deltas).map((d) => (
                      <span
                        key={d.label}
                        className={d.positive ? 'text-[#111111]' : 'text-[#666666] line-through decoration-1'}
                      >
                        {d.label} {d.value}
                      </span>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onComplete(resolved.choice, resolved.dice, resolved.outcome)
                      }
                      className="zine-btn-ink inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
