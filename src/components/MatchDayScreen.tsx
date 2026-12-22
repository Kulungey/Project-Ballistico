import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, FastForward, Pause, Play, SkipForward } from 'lucide-react';
import {
  GENERIC_COMMENTARY,
  POST_MATCH_DESTINATIONS,
  evaluateTraitUnlock,
  formatDeltasList,
  formatSigned,
  generateTabloidHeadline,
  getClubById,
  getMoodMatchCommentary,
  getSelectionInfo,
  pickEventBySubtypes,
  resolveDiceRoll,
} from '../game/engine';
import type {
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  Fixture,
  GameEvent,
  GameOptions,
  MatchPhase,
  PostMatchDestination,
  RollContext,
  SaveData,
  StatDeltas,
} from '../game/types';
import {
  AnimatedDieBox,
  ChoiceButtonWithOdds,
  formatDiceFormula,
  useAnimatedRollDelay,
} from './DiceRollWidget';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface MatchDayScreenProps {
  save: SaveData;
  fixture: Fixture;
  options: GameOptions;
  onCompleteMatchday: (payload: {
    homeGoals: number;
    awayGoals: number;
    playerPlayed: boolean;
    playerGoals: number;
    playerAssists: number;
    playerRating: number;
    approvalDelta: number;
    eventStatDeltas: StatDeltas;
    postMatchDest: PostMatchDestination | null;
    gotRed?: boolean;
    unlockedTraitIds?: string[];
    clearedBottleJob?: boolean;
    headlineOverride?: string;
  }) => void;
}

interface CommentaryLine {
  minute: number;
  text: string;
  highlight?: 'event' | 'goal' | 'system';
}

export function MatchDayScreen({
  save,
  fixture,
  options,
  onCompleteMatchday,
}: MatchDayScreenProps) {
  const homeClub = getClubById(fixture.homeClubId);
  const awayClub = getClubById(fixture.awayClubId);
  const playerIsHome = fixture.homeClubId === save.player.clubId;
  const playerClub = playerIsHome ? homeClub : awayClub;
  const oppClub = playerIsHome ? awayClub : homeClub;
  const isRivalMatch = Boolean(save.player.rival && oppClub.id === save.player.rival.clubId);
  const isTitleDecider = fixture.competition === 'EPL' && fixture.matchweek >= 16;

  const selection = useMemo(
    () => getSelectionInfo(save.player, playerClub),
    [save.player, playerClub],
  );

  const [phase, setPhase] = useState<MatchPhase>('PRE_MATCH');
  const [speed, setSpeed] = useState<1 | 2 | 4>(options.matchSpeed);
  const [paused, setPaused] = useState(false);

  const [minute, setMinute] = useState(0);
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [playerGoals, setPlayerGoals] = useState(0);
  const [playerAssists, setPlayerAssists] = useState(0);
  const [playerRating, setPlayerRating] = useState(selection.status === 'reserve' ? 6.0 : 6.4);
  const [approvalDelta, setApprovalDelta] = useState(0);
  const [eventStatDeltas, setEventStatDeltas] = useState<StatDeltas>({});
  const [playerOnPitch, setPlayerOnPitch] = useState(selection.status === 'starter');
  const [pitchPressure, setPitchPressure] = useState(50); // 0 = away box, 100 = home attack
  const [gotRed, setGotRed] = useState(false);
  const [yellowsThisMatch, setYellowsThisMatch] = useState(save.player.yellowCards ?? 0);
  const [unlockedTraitIds, setUnlockedTraitIds] = useState<string[]>([]);
  const [clearedBottleJob, setClearedBottleJob] = useState(false);
  const [rolling, setRolling] = useState(false);
  const rollDelay = useAnimatedRollDelay();
  const rollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    };
  }, []);

  const triggerRollAnim = () => {
    if (rollDelay > 0) {
      setRolling(true);
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
      rollTimerRef.current = window.setTimeout(() => setRolling(false), rollDelay);
    } else {
      setRolling(false);
    }
  };

  // Seed kickoff commentary + optional mood / buddy / rival callback lines!
  const [commentary, setCommentary] = useState<CommentaryLine[]>(() => {
    const initial: CommentaryLine[] = [
      { minute: 0, text: `Kickoff! ${homeClub.name} vs ${awayClub.name} (${fixture.competition}).`, highlight: 'system' },
    ];
    if (isRivalMatch && save.player.rival) {
      initial.push({
        minute: 0,
        text: `GRUDGE MATCH! ${save.player.rival.name} stares straight across halfway.`,
        highlight: 'event',
      });
    } else if (save.player.buddy && save.player.buddy.affinity >= 3) {
      initial.push({
        minute: 0,
        text: `Buddy Chemistry: ${save.player.buddy.name} nods from the line — pure trust today.`,
        highlight: 'event',
      });
    }
    const moodLine = getMoodMatchCommentary(save.player);
    if (moodLine) {
      initial.push({ minute: 0, text: moodLine, highlight: 'event' });
    }
    if (selection.blockedReason === 'suspended') {
      initial.push({
        minute: 0,
        text: `Suspended! ${save.player.name} sits in Row Z sipping tea while serving a ban.`,
        highlight: 'system',
      });
    } else if (selection.blockedReason === 'injured') {
      initial.push({
        minute: 0,
        text: `Injured! ${save.player.name} watches with an ice pack (${save.player.injuryDays}d left).`,
        highlight: 'system',
      });
    }
    return initial;
  });

  const eventMinutesRef = useRef<number[]>(
    selection.status === 'starter'
      ? [24, 58, 84]
      : selection.status === 'sub'
        ? [62, 85]
        : [],
  );
  const triggeredMinutesRef = useRef<Set<number>>(new Set());
  const usedEventIdsRef = useRef<string[]>([...save.lastEventIds]);

  const [preEvent] = useState<GameEvent>(() =>
    pickEventBySubtypes(['pre_match'], usedEventIdsRef.current),
  );
  const [preResolved, setPreResolved] = useState<{
    dice: DiceBreakdown;
    outcome: EventOutcome;
  } | null>(null);

  const [liveEvent, setLiveEvent] = useState<GameEvent | null>(null);
  const [liveResolved, setLiveResolved] = useState<{
    dice: DiceBreakdown;
    outcome: EventOutcome;
    traitNote?: string;
  } | null>(null);

  const [postEvent] = useState<GameEvent>(() =>
    pickEventBySubtypes(['post_match'], usedEventIdsRef.current),
  );
  const [postResolved, setPostResolved] = useState<{
    dice: DiceBreakdown;
    outcome: EventOutcome;
  } | null>(null);
  const [selectedDest, setSelectedDest] = useState<PostMatchDestination | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [commentary]);

  const buildCtx = (ev: GameEvent, min?: number): RollContext => ({
    minute: min,
    eventSubtype: ev.subtype,
    eventId: ev.id,
    competition: fixture.competition,
    isTitleDecider,
    isRivalMatch,
  });

  const triggerLiveEventAt = (targetMinute: number) => {
    triggeredMinutesRef.current.add(targetMinute);
    const ev = pickEventBySubtypes(['match'], usedEventIdsRef.current);
    usedEventIdsRef.current = [ev.id, ...usedEventIdsRef.current].slice(0, 6);
    setLiveEvent(ev);
    setLiveResolved(null);
    setCommentary((prev) => [
      ...prev,
      { minute: targetMinute, text: `Key moment! ${ev.title} — play paused for your roll.`, highlight: 'event' },
    ]);
  };

  // Live ticking match clock during MATCH phase
  useEffect(() => {
    if (phase !== 'MATCH' || paused || liveEvent !== null) return;
    if (minute >= 90 || gotRed) {
      setCommentary((prev) => [
        ...prev,
        {
          minute,
          text: `Full Time! Final score: ${homeClub.name} ${homeGoals}-${awayGoals} ${awayClub.name}.`,
          highlight: 'system',
        },
      ]);
      const timer = window.setTimeout(() => setPhase('POST_MATCH'), 450);
      return () => window.clearTimeout(timer);
    }

    const tickMs = speed === 4 ? 110 : speed === 2 ? 220 : 400;
    const interval = window.setInterval(() => {
      setMinute((m) => {
        const next = Math.min(90, m + 1);

        // Nudge monochrome pitch pressure marker organically
        setPitchPressure((p) => {
          const swing = (Math.random() - 0.48) * 26;
          return Math.max(8, Math.min(92, Math.round(p + swing)));
        });

        if (selection.status === 'sub' && next === 55 && !playerOnPitch) {
          setPlayerOnPitch(true);
          setCommentary((prev) => [
            ...prev,
            {
              minute: 55,
              text: `Substitution! ${save.player.name} jogs on to cheers from the dugout.`,
              highlight: 'event',
            },
          ]);
        }

        if (
          eventMinutesRef.current.includes(next) &&
          !triggeredMinutesRef.current.has(next)
        ) {
          triggerLiveEventAt(next);
          return next;
        }

        if (Math.random() < 0.022) {
          const homeScored = Math.random() < homeClub.attack / (homeClub.attack + awayClub.attack);
          if (homeScored) {
            setHomeGoals((g) => g + 1);
            setPitchPressure(92);
            setCommentary((prev) => [
              ...prev,
              { minute: next, text: `GOAL! ${homeClub.name} find the back of the net!`, highlight: 'goal' },
            ]);
          } else {
            setAwayGoals((g) => g + 1);
            setPitchPressure(8);
            setCommentary((prev) => [
              ...prev,
              { minute: next, text: `GOAL! ${awayClub.name} strike from a sharp break!`, highlight: 'goal' },
            ]);
          }
        } else if (next % 7 === 0) {
          setCommentary((prev) => {
            const recent = new Set(prev.slice(-6).map((c) => c.text));
            const fresh = GENERIC_COMMENTARY.filter((l) => !recent.has(l));
            const pool = fresh.length > 0 ? fresh : GENERIC_COMMENTARY;
            const line = pool[Math.floor(Math.random() * pool.length)];
            return [...prev, { minute: next, text: line }];
          });
        }

        return next;
      });
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [phase, paused, liveEvent, minute, gotRed, speed, selection.status, playerOnPitch, save.player.name, homeClub, awayClub, homeGoals, awayGoals]);

  const handleSkipToKeyMoment = () => {
    if (liveEvent !== null || minute >= 90 || gotRed) return;
    const nextEventMin = eventMinutesRef.current.find(
      (m) => m > minute && !triggeredMinutesRef.current.has(m),
    );
    const target = nextEventMin ?? 90;

    const addedLines: CommentaryLine[] = [];
    let addHome = 0;
    let addAway = 0;
    for (let m = minute + 1; m < target; m++) {
      if (selection.status === 'sub' && m === 55 && !playerOnPitch) {
        setPlayerOnPitch(true);
        addedLines.push({
          minute: 55,
          text: `Substitution! ${save.player.name} jogs on to cheers from the dugout.`,
          highlight: 'event',
        });
      }
      if (Math.random() < 0.022) {
        const homeScored = Math.random() < homeClub.attack / (homeClub.attack + awayClub.attack);
        if (homeScored) {
          addHome += 1;
          addedLines.push({ minute: m, text: `GOAL! ${homeClub.name} find the back of the net!`, highlight: 'goal' });
        } else {
          addAway += 1;
          addedLines.push({ minute: m, text: `GOAL! ${awayClub.name} strike from a sharp break!`, highlight: 'goal' });
        }
      }
    }
    if (addHome > 0) setHomeGoals((g) => g + addHome);
    if (addAway > 0) setAwayGoals((g) => g + addAway);
    if (addedLines.length > 0) setCommentary((prev) => [...prev, ...addedLines]);

    setMinute(target);
    if (nextEventMin !== undefined) {
      triggerLiveEventAt(nextEventMin);
    }
  };

  const accumulateEventDeltas = (deltas: StatDeltas) => {
    setEventStatDeltas((prev) => ({
      pace: (prev.pace ?? 0) + (deltas.pace ?? 0),
      shooting: (prev.shooting ?? 0) + (deltas.shooting ?? 0),
      passing: (prev.passing ?? 0) + (deltas.passing ?? 0),
      stamina: (prev.stamina ?? 0) + (deltas.stamina ?? 0),
      morale: (prev.morale ?? 0) + (deltas.morale ?? 0),
      form: (prev.form ?? 0) + (deltas.form ?? 0),
      approval: (prev.approval ?? 0) + (deltas.approval ?? 0),
      yellowCards: (prev.yellowCards ?? 0) + (deltas.yellowCards ?? 0),
      injuryDays: (prev.injuryDays ?? 0) + (deltas.injuryDays ?? 0),
      buddy: (prev.buddy ?? 0) + (deltas.buddy ?? 0),
      rival: (prev.rival ?? 0) + (deltas.rival ?? 0),
    }));
  };

  const handleResolvePreChoice = (choice: EventChoice) => {
    const dice = resolveDiceRoll(save.player, choice, undefined, buildCtx(preEvent, 0));
    const outcome = choice.outcomes[dice.tier];
    setPreResolved({ dice, outcome });
    triggerRollAnim();
    accumulateEventDeltas(outcome.deltas);
    if (dice.tier === 'critical_success') {
      setApprovalDelta((d) => d + 4);
      setPlayerRating((r) => Math.min(10, r + 0.3));
    } else if (dice.tier === 'success') {
      setApprovalDelta((d) => d + 2);
      setPlayerRating((r) => Math.min(10, r + 0.1));
    } else if (dice.tier === 'critical_fail') {
      setApprovalDelta((d) => d - 3);
      setPlayerRating((r) => Math.max(4, r - 0.3));
    }
  };

  const handleResolveLiveChoice = (choice: EventChoice) => {
    if (!liveEvent) return;
    const dice = resolveDiceRoll(save.player, choice, undefined, buildCtx(liveEvent, minute));
    const outcome = choice.outcomes[dice.tier];
    triggerRollAnim();

    const traitEval = evaluateTraitUnlock(save.player, liveEvent, dice.tier, dice.roll, minute);
    let traitNote = '';
    if (traitEval.clearedId) {
      setClearedBottleJob(true);
      traitNote = 'Bottle Job CLEARED by Nat 20!';
    }
    if (traitEval.unlocked) {
      setUnlockedTraitIds((prev) => (prev.includes(traitEval.unlocked!.id) ? prev : [...prev, traitEval.unlocked!.id]));
      traitNote = traitNote
        ? `${traitNote} Unlocked: ${traitEval.unlocked.label}`
        : `Trait Unlocked: ${traitEval.unlocked.label} (${traitEval.unlocked.effectText})`;
    }

    setLiveResolved({ dice, outcome, traitNote });
    accumulateEventDeltas(outcome.deltas);

    const gDelta = outcome.deltas.goals ?? 0;
    const aDelta = outcome.deltas.assists ?? 0;
    const yDelta = outcome.deltas.yellowCards ?? 0;

    if (yDelta > 0) {
      const nextY = yellowsThisMatch + yDelta;
      setYellowsThisMatch(nextY);
      if (nextY >= 2) {
        setGotRed(true);
      }
    }

    if (gDelta > 0) {
      setPlayerGoals((g) => g + gDelta);
      if (playerIsHome) {
        setHomeGoals((g) => g + gDelta);
        setPitchPressure(96);
      } else {
        setAwayGoals((g) => g + gDelta);
        setPitchPressure(4);
      }
    }
    if (aDelta > 0) {
      setPlayerAssists((a) => a + aDelta);
      if (playerIsHome) {
        setHomeGoals((g) => g + 1);
        setPitchPressure(92);
      } else {
        setAwayGoals((g) => g + 1);
        setPitchPressure(8);
      }
    }

    if (dice.tier === 'critical_success') {
      setPlayerRating((r) => Math.min(10, +(r + 1.1).toFixed(1)));
      setApprovalDelta((d) => d + 5);
    } else if (dice.tier === 'success') {
      setPlayerRating((r) => Math.min(10, +(r + 0.5).toFixed(1)));
      setApprovalDelta((d) => d + 3);
    } else if (dice.tier === 'fail') {
      setPlayerRating((r) => Math.max(4, +(r - 0.3).toFixed(1)));
      setApprovalDelta((d) => d - 1);
    } else {
      setPlayerRating((r) => Math.max(4, +(r - 0.8).toFixed(1)));
      setApprovalDelta((d) => d - 4);
      if (playerIsHome) {
        setAwayGoals((g) => g + 1);
        setPitchPressure(12);
      } else {
        setHomeGoals((g) => g + 1);
        setPitchPressure(88);
      }
    }
  };

  const handleResumeAfterLiveEvent = () => {
    if (!liveEvent || !liveResolved) return;
    const extra: CommentaryLine[] = [];
    if (liveResolved.dice.tier === 'critical_fail') {
      extra.push({
        minute,
        text: `GOAL! ${oppClub.name} punish the mistake immediately on the counter!`,
        highlight: 'goal',
      });
    }
    setCommentary((prev) => [
      ...prev,
      {
        minute,
        text: `[${liveResolved.dice.tierLabel}] ${liveResolved.outcome.log}${
          liveResolved.traitNote ? ` (${liveResolved.traitNote})` : ''
        }`,
        highlight:
          liveResolved.dice.tier === 'success' || liveResolved.dice.tier === 'critical_success'
            ? 'goal'
            : 'event',
      },
      ...extra,
    ]);
    setLiveEvent(null);
    setLiveResolved(null);
  };

  const handleResolvePostChoice = (choice: EventChoice) => {
    const dice = resolveDiceRoll(save.player, choice, undefined, buildCtx(postEvent, 90));
    const outcome = choice.outcomes[dice.tier];
    setPostResolved({ dice, outcome });
    triggerRollAnim();
    accumulateEventDeltas(outcome.deltas);
    if (dice.tier === 'critical_success') setApprovalDelta((d) => d + 3);
    else if (dice.tier === 'success') setApprovalDelta((d) => d + 1);
    else if (dice.tier === 'critical_fail') setApprovalDelta((d) => d - 2);
  };

  const previewHeadline = useMemo(() => {
    if (phase !== 'POST_MATCH') return '';
    const won = playerIsHome ? homeGoals > awayGoals : awayGoals > homeGoals;
    return generateTabloidHeadline({
      playerName: save.player.name,
      competition: fixture.competition,
      playerGoals,
      playerAssists,
      playerRating,
      playerPlayed: selection.status !== 'reserve',
      won,
      gotRed,
      gotYellow: (eventStatDeltas.yellowCards ?? 0) > 0,
      wasSuspended: selection.blockedReason === 'suspended',
      wasInjured: selection.blockedReason === 'injured',
      hasUnderwearTag: (save.player.moodTags ?? []).some(
        (t) => t.id === 'missing_boxers' || t.id === 'gaffers_fav',
      ),
      opponentName: oppClub.name,
      rng: () => 0.2,
    });
  }, [
    phase,
    playerIsHome,
    homeGoals,
    awayGoals,
    save.player.name,
    save.player.moodTags,
    fixture.competition,
    playerGoals,
    playerAssists,
    playerRating,
    selection.status,
    selection.blockedReason,
    gotRed,
    eventStatDeltas.yellowCards,
    oppClub.name,
  ]);

  const handleFinish = () => {
    onCompleteMatchday({
      homeGoals,
      awayGoals,
      playerPlayed: selection.status !== 'reserve',
      playerGoals,
      playerAssists,
      playerRating: +playerRating.toFixed(1),
      approvalDelta,
      eventStatDeltas,
      postMatchDest: selectedDest,
      gotRed,
      unlockedTraitIds,
      clearedBottleJob,
      headlineOverride: previewHeadline,
    });
  };

  const nextKeyMinute = eventMinutesRef.current.find(
    (m) => m > minute && !triggeredMinutesRef.current.has(m),
  );

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-6 flex flex-col items-center justify-center">
      <main className="zine-card w-full max-w-[1040px] text-[#111111] overflow-hidden">
        {/* Monochrome Scoreboard Header */}
        <header className="px-6 py-4 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-[11px] font-mono text-[#E5E5E0]">
              {fixture.competition} · {fixture.dateLabel} · {fixture.kickoff}
              {isRivalMatch ? ' · RIVAL GRUDGE' : ''}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {homeClub.code} {homeGoals} – {awayGoals} {awayClub.code}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <span className={phase === 'PRE_MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#999999]'}>
              1. Pre-Match
            </span>
            <span className={phase === 'MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#999999]'}>
              2. Match
            </span>
            <span className={phase === 'POST_MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#999999]'}>
              3. Post-Match
            </span>
          </div>
        </header>

        {/* PHASE 1: PRE-MATCH */}
        {phase === 'PRE_MATCH' && (
          <div className="p-6 sm:p-8 flex flex-col gap-5 bg-white">
            <div className="zine-inset p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#666666]">SQUAD SELECTION VERDICT</div>
                <div className="font-display text-2xl font-bold">{selection.label}</div>
                <p className="text-xs text-[#666666]">
                  {selection.blockedReason === 'suspended'
                    ? 'Serving a disciplinary ban. Watch from the stands.'
                    : selection.blockedReason === 'injured'
                      ? `Out injured (${save.player.injuryDays}d left). Rest from the stands.`
                      : selection.status === 'starter'
                        ? 'Starting from minute 1. Expect 3 key moments.'
                        : selection.status === 'sub'
                          ? 'Bench today — expect to come on at 55’!'
                          : 'Stats & Approval are too low. Watch from the stands and train harder.'}
                </p>
              </div>
              <div className="font-mono text-xs tabular-nums text-right">
                <div>Score: <strong>{selection.score}</strong></div>
                <div>Start needs {selection.starterThreshold}</div>
                <div>Approval: {save.player.approval}/100</div>
              </div>
            </div>

            {selection.status !== 'reserve' ? (
              <div className="flex flex-col gap-4">
                <PlaceholderArtBox label={preEvent.illustration_placeholder} className="h-40 sm:h-44" />
                <h2 className="font-display text-2xl font-bold">{preEvent.title}</h2>
                {!preResolved ? (
                  <>
                    <p className="text-sm text-[#111111] max-w-[68ch]">{preEvent.description}</p>
                    <div className="flex flex-col gap-2">
                      {preEvent.choices.map((c) => (
                        <ChoiceButtonWithOdds
                          key={c.id}
                          choice={c}
                          player={save.player}
                          ctx={buildCtx(preEvent, 0)}
                          onSelect={handleResolvePreChoice}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="zine-inset p-4 flex flex-col gap-3">
                    <AnimatedDieBox
                      finalRoll={preResolved.dice.roll}
                      rolling={rolling}
                      stampLabel={preResolved.dice.stampLabel}
                    />
                    {!rolling && (
                      <>
                        <div className="font-mono text-xs tabular-nums">
                          {formatDiceFormula(preResolved.dice)}
                        </div>
                        <p className="text-sm">{preResolved.outcome.text}</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <PlaceholderArtBox label="640x360" className="h-44" />
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={(selection.status !== 'reserve' && !preResolved) || rolling}
                onClick={() => setPhase('MATCH')}
                className="zine-btn-ink inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold"
              >
                Kickoff Match
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: LIVE MATCH WINDOW */}
        {phase === 'MATCH' && (
          <div className="p-6 sm:p-8 flex flex-col gap-4 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="font-display text-5xl font-bold tabular-nums min-w-[78px]">
                  {minute}&apos;
                </div>
                <div className="text-xs text-[#666666]">
                  <div className="font-bold text-[#111111]">
                    {gotRed
                      ? 'SENT OFF (RED CARD)'
                      : selection.blockedReason === 'suspended'
                        ? 'Suspended (stands)'
                        : selection.blockedReason === 'injured'
                          ? 'Injured (physio box)'
                          : selection.status === 'reserve'
                            ? 'Watching from the stands'
                            : playerOnPitch
                              ? `On pitch · Rating ${playerRating.toFixed(1)}`
                              : 'Warming up (sub at 55’)'}
                  </div>
                  <div className="font-mono tabular-nums">
                    G: {playerGoals} · A: {playerAssists} · App Δ: {formatSigned(approvalDelta)}
                    {yellowsThisMatch > 0 ? ` · YC×${yellowsThisMatch}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSkipToKeyMoment}
                  disabled={liveEvent !== null || minute >= 90 || gotRed}
                  className="zine-btn-ink inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  {nextKeyMinute !== undefined ? 'Skip to Key Moment' : 'Skip to FT'}
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  disabled={liveEvent !== null}
                  className="zine-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
                >
                  {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                  {paused ? 'Resume' : 'Pause'}
                </button>
                {([1, 2, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={
                      speed === s
                        ? 'zine-btn-ink px-2.5 py-2 font-mono text-xs font-bold'
                        : 'zine-btn px-2.5 py-2 font-mono text-xs font-semibold'
                    }
                  >
                    {s}×
                  </button>
                ))}
                {selection.status === 'reserve' && (
                  <button
                    type="button"
                    onClick={() => setMinute(90)}
                    className="zine-btn inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold"
                  >
                    <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                    Full Time
                  </button>
                )}
              </div>
            </div>

            {/* Minimal Monochrome Horizontal Scribble Pitch Pressure Bar */}
            <div className="border-2 border-[#111111] bg-[#F4F3EE] px-3 py-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#666666] mb-1">
                <span>{homeClub.code} BOX</span>
                <span>PITCH PRESSURE</span>
                <span>{awayClub.code} BOX</span>
              </div>
              <div className="relative h-5 w-full flex items-center">
                <svg viewBox="0 0 600 20" className="w-full h-5" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="0" y1="10" x2="600" y2="10" stroke="#111111" strokeWidth="2" strokeDasharray="6 4" />
                  <line x1="300" y1="2" x2="300" y2="18" stroke="#111111" strokeWidth="2" />
                  <rect x="0" y="3" width="22" height="14" fill="none" stroke="#111111" strokeWidth="2" />
                  <rect x="578" y="3" width="22" height="14" fill="none" stroke="#111111" strokeWidth="2" />
                </svg>
                {/* Moving monochrome football marker */}
                <span
                  aria-label={`Ball pressure ${pitchPressure}%`}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#111111] border-2 border-[#F4F3EE] transition-all duration-200"
                  style={{ left: `${pitchPressure}%` }}
                />
              </div>
            </div>

            {/* Match Clock Bar */}
            <div className="h-2.5 w-full border-2 border-[#111111] bg-[#F4F3EE] overflow-hidden">
              <div
                className="h-full bg-[#111111] transition-all duration-150"
                style={{ width: `${(minute / 90) * 100}%` }}
              />
            </div>

            {/* Streaming Commentary Feed */}
            <div
              ref={feedRef}
              className="h-60 overflow-y-auto border-2 border-[#111111] bg-[#F4F3EE] p-4 flex flex-col gap-2 text-sm"
              aria-live="polite"
            >
              {commentary.map((line, idx) => (
                <div
                  key={`${line.minute}-${idx}`}
                  className={`flex gap-3 ${
                    line.highlight === 'goal'
                      ? 'font-bold text-[#111111] underline underline-offset-2'
                      : line.highlight === 'event' || line.highlight === 'system'
                        ? 'font-semibold text-[#111111]'
                        : 'text-[#666666]'
                  }`}
                >
                  <span className="font-mono tabular-nums text-xs w-8 shrink-0 pt-0.5 font-bold">
                    {line.minute}&apos;
                  </span>
                  <span>{line.text}</span>
                </div>
              ))}
            </div>

            {/* Mid-Match Interactive Event Popup */}
            {liveEvent && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="live-event-title"
              >
                <div className="zine-card w-full max-w-[680px] max-h-[92vh] overflow-y-auto text-[#111111]">
                  <div className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between text-xs font-mono">
                    <span className="font-bold">MATCH EVENT · {minute}&apos;</span>
                    <span>
                      {homeClub.code} {homeGoals} – {awayGoals} {awayClub.code}
                    </span>
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col gap-4 bg-white">
                    <PlaceholderArtBox label={liveEvent.illustration_placeholder} className="h-40 sm:h-44" />
                    <h2 id="live-event-title" className="font-display text-3xl font-bold">
                      {liveEvent.title}
                    </h2>

                    {!liveResolved ? (
                      <>
                        <p className="text-sm sm:text-base">{liveEvent.description}</p>
                        <div className="flex flex-col gap-2">
                          {liveEvent.choices.map((c) => (
                            <ChoiceButtonWithOdds
                              key={c.id}
                              choice={c}
                              player={save.player}
                              ctx={buildCtx(liveEvent, minute)}
                              onSelect={handleResolveLiveChoice}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <div className="zine-inset p-4 flex flex-col gap-3">
                          <AnimatedDieBox
                            finalRoll={liveResolved.dice.roll}
                            rolling={rolling}
                            stampLabel={liveResolved.dice.stampLabel}
                          />
                          {!rolling && (
                            <div className="font-mono text-xs tabular-nums">
                              {formatDiceFormula(liveResolved.dice)}
                            </div>
                          )}
                        </div>
                        {!rolling && (
                          <>
                            <p className="text-sm sm:text-base">{liveResolved.outcome.text}</p>
                            {liveResolved.traitNote && (
                              <div className="border-2 border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-1.5 font-mono text-xs font-bold">
                                {liveResolved.traitNote}
                              </div>
                            )}
                            <div className="flex flex-wrap gap-4 font-mono text-xs font-bold">
                              {formatDeltasList(liveResolved.outcome.deltas).map((d) => (
                                <span
                                  key={d.label}
                                  className={d.positive ? 'text-[#111111]' : 'text-[#666666] line-through'}
                                >
                                  {d.label} {d.value}
                                </span>
                              ))}
                            </div>
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={handleResumeAfterLiveEvent}
                                className="zine-btn-ink inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold"
                              >
                                Resume Match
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
            )}
          </div>
        )}

        {/* PHASE 3: POST-MATCH */}
        {phase === 'POST_MATCH' && (
          <div className="p-6 sm:p-8 flex flex-col gap-5 bg-white">
            {/* Tabloid Headline Strip */}
            <div className="border-2 border-[#111111] bg-[#111111] text-[#F4F3EE] px-4 py-2.5">
              <div className="text-[10px] font-mono text-[#E5E5E0]">TOMORROW&apos;S BACK PAGE</div>
              <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                &ldquo;{previewHeadline}&rdquo;
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b-2 border-[#111111]">
              <div>
                <div className="text-xs font-mono text-[#666666]">FULL TIME</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {homeGoals} – {awayGoals}
                </div>
              </div>
              <div>
                <div className="text-xs font-mono text-[#666666]">RATING</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {selection.status === 'reserve' ? '—' : playerRating.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-xs font-mono text-[#666666]">G / A</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {playerGoals} / {playerAssists}
                </div>
              </div>
              <div>
                <div className="text-xs font-mono text-[#666666]">APPROVAL</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {formatSigned(approvalDelta)}
                </div>
              </div>
            </div>

            <section className="flex flex-col gap-3">
              <h2 className="text-xs font-mono font-bold">
                POST-MATCH: {postEvent.title.toUpperCase()}
              </h2>
              {!postResolved ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm">{postEvent.description}</p>
                  {postEvent.choices.map((c) => (
                    <ChoiceButtonWithOdds
                      key={c.id}
                      choice={c}
                      player={save.player}
                      ctx={buildCtx(postEvent, 90)}
                      onSelect={handleResolvePostChoice}
                    />
                  ))}
                </div>
              ) : (
                <div className="zine-inset p-3.5 flex flex-col gap-2 text-sm">
                  <AnimatedDieBox
                    finalRoll={postResolved.dice.roll}
                    rolling={rolling}
                    stampLabel={postResolved.dice.stampLabel}
                  />
                  {!rolling && (
                    <div>
                      <strong>{postResolved.dice.tierLabel.toUpperCase()}</strong> — {postResolved.outcome.text}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-xs font-mono font-bold">
                AFTER THE MATCH — WHERE DO YOU GO?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {POST_MATCH_DESTINATIONS.map((dest) => {
                  const active = selectedDest?.id === dest.id;
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => setSelectedDest(dest)}
                      aria-pressed={active}
                      className={`border-2 border-[#111111] p-3.5 text-left transition-colors ${
                        active ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-white text-[#111111] hover:bg-[#E5E5E0]'
                      }`}
                    >
                      <div className="text-sm font-semibold">{dest.label}</div>
                      <div className={`text-xs mt-0.5 ${active ? 'text-[#E5E5E0]' : 'text-[#666666]'}`}>
                        {dest.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedDest && (
                <p className="text-xs font-medium text-[#111111]">
                  → {selectedDest.outcomeText}
                </p>
              )}
            </section>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={!postResolved || !selectedDest || rolling}
                onClick={handleFinish}
                className="zine-btn-ink inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold"
              >
                Return to Calendar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
