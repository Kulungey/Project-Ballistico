import { useCallback, useEffect, useRef, useState } from 'react';
import { formatDeltasList, resolveDiceRoll } from '../game/engine';
import { playCritFanfare, playInjurySnap, playStampThud } from '../game/sound';
import type { DiceBreakdown, EventChoice, EventOutcome, GameEvent, PlayerState } from '../game/types';
import {
  AnimatedDieBox,
  ChoiceButtonWithOdds,
  checkMinStatLocked,
  formatDiceReceipt,
  useAnimatedRollDelay,
} from './DiceRollWidget';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface OffPitchPopupProps {
  event: GameEvent;
  player: PlayerState;
  dateLabel: string;
  sfxEnabled?: boolean;
  onComplete: (choice: EventChoice, dice: DiceBreakdown, outcome: EventOutcome) => void;
}

const SUBTYPE_LABEL: Record<string, string> = {
  goofy: 'OFF-PITCH INCIDENT',
  home: 'RECOVERY & ROUTINE',
  party: 'SQUAD EVENING',
  explore: 'CITY OUTING',
  pre_match: 'PRE-MATCH',
  match: 'MATCH EVENT',
  post_match: 'POST-MATCH',
  press: 'PRESS & WIRE',
};

export function OffPitchPopup({
  event,
  player,
  dateLabel,
  sfxEnabled = false,
  onComplete,
}: OffPitchPopupProps) {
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

  const handlePick = useCallback(
    (choice: EventChoice) => {
      if (checkMinStatLocked(player, choice).locked) return;
      const dice = resolveDiceRoll(player, choice, undefined, {
        eventSubtype: event.subtype,
        eventId: event.id,
        isPresser: event.id.includes('presser') || event.id.includes('press'),
        isLinkUp: event.id.includes('buddy') || event.id === 'sol_chips_with_buddy',
        isSocial: event.subtype === 'party' || event.subtype === 'explore',
        isChaosEvent: event.subtype === 'goofy' || event.subtype === 'party' || Boolean(event.awayOnly),
        isAuthorityCheck:
          event.id.includes('gaffer') ||
          event.id.includes('presser') ||
          event.id.includes('hard_leader') ||
          event.id.includes('fines'),
        isFlairCheck:
          choice.stat === 'passing' &&
          (event.id.includes('flair') || event.id.includes('free_kick') || event.id.includes('skill')),
        isDecision: true,
      });
      const outcome = choice.outcomes[dice.tier];
      setResolved({ choice, dice, outcome });
      const playOutcomeSfx = () => {
        if (dice.tier === 'critical_success') playCritFanfare(sfxEnabled);
        else if ((outcome.deltas.injuryDays ?? 0) > 0) playInjurySnap(sfxEnabled);
        else playStampThud(sfxEnabled);
      };
      if (rollDelay > 0) {
        setRolling(true);
        timerRef.current = window.setTimeout(() => {
          setRolling(false);
          playOutcomeSfx();
        }, rollDelay);
      } else {
        setRolling(false);
        playOutcomeSfx();
      }
    },
    [player, event, rollDelay, sfxEnabled],
  );

  const handleQuietContinue = useCallback(() => {
    const choice = event.choices[0];
    const deltas = event.quietDelta ?? choice.outcomes.success.deltas;
    const fakeDice: DiceBreakdown = {
      roll: 10,
      statKey: choice.stat,
      statValue: player.stats[choice.stat],
      attributeMod: 0,
      traitBonus: 0,
      formBonus: 0,
      totalMod: 0,
      total: 10,
      dc: 1,
      tier: 'success',
      tierLabel: 'Quiet Day',
      stampLabel: 'QUIET',
      bonusLineItems: [],
    };
    onComplete(choice, fakeDice, {
      text: event.description,
      deltas,
      log: choice.outcomes.success.log,
    });
  }, [event, player.stats, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (event.quiet) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          handleQuietContinue();
        }
        return;
      }
      if (!resolved) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < event.choices.length) {
          e.preventDefault();
          handlePick(event.choices[idx]);
        }
      } else if (!rolling && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onComplete(resolved.choice, resolved.dice, resolved.outcome);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, resolved, rolling, handlePick, handleQuietContinue, onComplete]);

  const promptText = event.description;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-event-title"
    >
      <div className="zine-modal w-full max-w-[680px] max-h-[90vh] overflow-y-auto text-[#111111] animate-reveal-up">
        <div className="px-5 py-2.5 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3 font-mono text-[10px]">
          <span>
            {event.quiet
              ? 'QUIET MOMENT / NO DICE'
              : event.followUpOnly
                ? 'FOLLOW-UP CONSEQUENCE'
                : event.awayOnly
                  ? 'AWAY-DAY CHAOS'
                  : SUBTYPE_LABEL[event.subtype] ?? 'EVENT'}
          </span>
          <span>{dateLabel}</span>
        </div>

        <div className="p-5 flex flex-col gap-3.5 bg-[#F4F3EE]">
          <PlaceholderArtBox
            label={event.illustration_placeholder ?? (event.awayOnly ? 'FIG. 06 / AWAY HOTEL' : 'FIG. 02 / PITCH SIDE')}
            className="h-32 sm:h-36"
          />

          <h2
            id="popup-event-title"
            className="font-display text-3xl font-bold tracking-tight text-[#111111]"
          >
            {event.title}
          </h2>

          {event.quiet ? (
            <>
              <p className="text-sm leading-relaxed text-[#111111]">{promptText}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#111111]">
                <span className="font-mono text-xs font-bold">
                  {formatDeltasList(event.quietDelta ?? { morale: 1 })
                    .map((d) => `${d.label} ${d.value}`)
                    .join('  /  ')}
                </span>
                <button
                  type="button"
                  onClick={handleQuietContinue}
                  className="zine-btn-ink px-5 py-2 font-mono text-xs font-bold"
                >
                  ▸ CONTINUE [ENTER]
                </button>
              </div>
            </>
          ) : !resolved ? (
            <>
              <p className="text-sm leading-relaxed text-[#111111]">{promptText}</p>
              <div className="flex flex-col gap-2">
                {event.choices.map((choice, idx) => (
                  <ChoiceButtonWithOdds
                    key={choice.id ?? idx}
                    choice={choice}
                    index={idx}
                    player={player}
                    ctx={{
                      eventSubtype: event.subtype,
                      eventId: event.id,
                      isPresser: event.id.includes('presser') || event.id.includes('press'),
                      isLinkUp: event.id.includes('buddy') || event.id === 'sol_chips_with_buddy',
                      isSocial: event.subtype === 'party' || event.subtype === 'explore',
                      isChaosEvent: event.subtype === 'goofy' || event.subtype === 'party' || Boolean(event.awayOnly),
                      isAuthorityCheck:
                        event.id.includes('gaffer') ||
                        event.id.includes('presser') ||
                        event.id.includes('hard_leader') ||
                        event.id.includes('fines'),
                      isFlairCheck:
                        choice.stat === 'passing' &&
                        (event.id.includes('flair') || event.id.includes('free_kick') || event.id.includes('skill')),
                      isDecision: true,
                    }}
                    onSelect={handlePick}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="zine-inset p-3.5 flex flex-col gap-2.5">
                <AnimatedDieBox
                  finalRoll={resolved.dice.roll}
                  rolling={rolling}
                  stampLabel={resolved.dice.stampLabel}
                  sfxEnabled={sfxEnabled}
                />
                {!rolling && (
                  <div className="font-mono tabular-nums text-[11px] font-semibold border-t border-[#111111]/40 pt-2">
                    {formatDiceReceipt(resolved.dice)}
                  </div>
                )}
              </div>

              {!rolling && (
                <>
                  <p className="text-sm leading-relaxed text-[#111111]">
                    {resolved.outcome.text}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-xs font-bold">
                    {formatDeltasList(resolved.outcome.deltas).map((d) => (
                      <span
                        key={d.label}
                        className={d.positive ? 'text-[#111111]' : 'text-[#9A9890] line-through'}
                      >
                        {d.label} {d.value}
                      </span>
                    ))}
                    {resolved.choice.followUpEventId && (
                      <span className="border border-[#111111] bg-[#E6E4DC] px-1.5 py-0.5 text-[10px]">
                        [!] ECHO IN {resolved.choice.followUpDelayDays ?? 2}D
                      </span>
                    )}
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onComplete(resolved.choice, resolved.dice, resolved.outcome)}
                      className="zine-btn-ink px-5 py-2 font-mono text-xs font-bold"
                    >
                      ▸ CONTINUE [ENTER]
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
