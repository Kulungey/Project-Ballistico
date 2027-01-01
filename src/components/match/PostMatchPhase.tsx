import {
  GOAL_BONUS_AMOUNT,
  formatSigned,
  getDynamicPostMatchActions,
  hasStatus,
} from '../../game/engine';
import { playPencilTap } from '../../game/sound';
import type {
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  GameEvent,
  PlayerState,
  PostMatchDestination,
  RollContext,
  StatDeltas,
  SundayBackPageData,
} from '../../game/types';
import { ChoiceButtonWithOdds, DiceResultPanel } from '../DiceRollWidget';
import { SundayBackPage } from './SundayBackPage';

interface PostMatchPhaseProps {
  player: PlayerState;
  clubName: string;
  backPageData: SundayBackPageData | null;
  homeGoals: number;
  awayGoals: number;
  won: boolean;
  drew: boolean;
  isDerby: boolean;
  isRivalMatch: boolean;
  gotRed: boolean;
  playerGoals: number;
  playerAssists: number;
  playerRating: number;
  playerOnPitch: boolean;
  isReserve: boolean;
  approvalDelta: number;
  eventStatDeltas: StatDeltas;
  gafferAftertaste: string;
  buddyReaction: string;
  busRideSentence: string;
  postEvent: GameEvent;
  postEventCtx: RollContext;
  postResolved: { dice: DiceBreakdown; outcome: EventOutcome } | null;
  selectedDest: PostMatchDestination | null;
  rolling: boolean;
  sfxEnabled: boolean;
  onResolvePostChoice: (choice: EventChoice) => void;
  onSelectDest: (dest: PostMatchDestination) => void;
  onFinish: () => void;
}

export function PostMatchPhase({
  player,
  clubName,
  backPageData,
  homeGoals,
  awayGoals,
  won,
  drew,
  isDerby,
  isRivalMatch,
  gotRed,
  playerGoals,
  playerAssists,
  playerRating,
  playerOnPitch,
  isReserve,
  approvalDelta,
  eventStatDeltas,
  gafferAftertaste,
  buddyReaction,
  busRideSentence,
  postEvent,
  postEventCtx,
  postResolved,
  selectedDest,
  rolling,
  sfxEnabled,
  onResolvePostChoice,
  onSelectDest,
  onFinish,
}: PostMatchPhaseProps) {
  const actions = getDynamicPostMatchActions({
    won,
    drew,
    goalDiff: Math.abs(homeGoals - awayGoals),
    rating: playerRating,
    isDerby,
    gotRed,
    isInjured: player.injuryDays > 0 || (eventStatDeltas.injuryDays ?? 0) > 0,
    playerGoals,
    hasDebtStress: hasStatus(player, 'debt_stress') || Boolean(player.financialDistress),
    hasTabloidHeat: hasStatus(player, 'tabloid_heat'),
    rivalMatch: isRivalMatch,
    heat: player.heat ?? 0,
    fame: player.fame ?? 8,
  });

  return (
    <div className="p-5 sm:p-6 flex flex-col gap-4 bg-[#f6f2e8]">
      {backPageData && <SundayBackPage data={backPageData} playerName={player.name} clubName={clubName} />}

      {playerGoals > 0 && (
        <div className="flex justify-end">
          <span className="sketch-stamp crt-bloom-stamp crt-surface bg-[#161513] text-[#f6f2e8] text-xs">
            +£{GOAL_BONUS_AMOUNT * playerGoals} GOAL BONUS EARNED
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b-2 border-[#161513]">
        <div>
          <div className="text-[10px] font-mono font-bold text-[#57534a]">FULL TIME</div>
          <div className="font-display text-3xl font-bold tabular-nums">{homeGoals} — {awayGoals}</div>
        </div>
        <div>
          <div className="text-[10px] font-mono font-bold text-[#57534a]">RATING</div>
          <div className="font-display text-3xl font-bold tabular-nums">
            {isReserve && !playerOnPitch ? '—' : playerRating.toFixed(1)}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-mono font-bold text-[#57534a]">G / A</div>
          <div className="font-display text-3xl font-bold tabular-nums">{playerGoals} / {playerAssists}</div>
        </div>
        <div>
          <div className="text-[10px] font-mono font-bold text-[#57534a]">GAFFER TRUST</div>
          <div className="font-display text-3xl font-bold tabular-nums">{formatSigned(approvalDelta)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="border-2 border-[#161513] bg-[#e3dac6] p-3">
          <div className="font-mono text-[10px] font-bold text-[#57534a]">GAFFER</div>
          <p className="mt-1 font-medium">&ldquo;{gafferAftertaste}&rdquo;</p>
        </div>
        <div className="border-2 border-[#161513] bg-[#e3dac6] p-3">
          <div className="font-mono text-[10px] font-bold text-[#57534a]">LOCKER CORRIDOR</div>
          <p className="mt-1 font-medium">{buddyReaction}</p>
        </div>
      </div>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-[10px] font-mono font-bold text-[#57534a]">
          POST-MATCH / {postEvent.title.toUpperCase()}
        </h2>
        {!postResolved ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm">{postEvent.description}</p>
            {postEvent.choices.map((c, idx) => (
              <ChoiceButtonWithOdds
                key={c.id}
                choice={c}
                index={idx}
                player={player}
                ctx={postEventCtx}
                onSelect={onResolvePostChoice}
              />
            ))}
          </div>
        ) : (
          <DiceResultPanel
            dice={postResolved.dice}
            text={`${postResolved.dice.tierLabel.toUpperCase()} — ${postResolved.outcome.text}`}
            rolling={rolling}
            sfxEnabled={sfxEnabled}
          />
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[10px] font-mono font-bold text-[#57534a]">AFTER THE WHISTLE (CONTEXT-AWARE)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {actions.map((dest) => {
            const active = selectedDest?.id === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => { playPencilTap(sfxEnabled); onSelectDest(dest); }}
                aria-pressed={active}
                className={`border border-[#161513] p-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#161513] text-[#f6f2e8] crt-surface' : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {dest.tag && (
                    <span className={`font-mono text-[9px] font-bold px-1 border ${active ? 'border-[#f6f2e8] bg-[#f6f2e8] text-[#161513]' : 'border-[#161513] bg-[#161513] text-[#f6f2e8]'}`}>
                      {dest.tag}
                    </span>
                  )}
                  <span className="text-sm font-semibold">{dest.label}</span>
                </div>
                <div className={`text-[11px] mt-0.5 ${active ? 'text-[#e3dac6]' : 'text-[#57534a]'}`}>{dest.subtitle}</div>
              </button>
            );
          })}
        </div>
        {selectedDest && <p className="text-xs font-medium text-[#161513]">▸ {selectedDest.outcomeText}</p>}
      </section>

      <div className="border-t border-[#161513] pt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-[#57534a] max-w-[54ch]">{busRideSentence}</p>
        <button
          type="button"
          disabled={!postResolved || !selectedDest || rolling}
          onClick={onFinish}
          className="sketch-btn-primary crt-surface px-6 py-2.5 text-sm font-semibold"
        >
          FOLD PAPER &amp; START NEXT WEEK →
        </button>
      </div>
    </div>
  );
}
