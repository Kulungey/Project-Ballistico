import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_CLUBS,
  ALL_EVENTS,
  BITTER_RIVALRY_CHAOS_LINES,
  BUS_RIDE_HOME_SENTENCES,
  GENERIC_COMMENTARY,
  GOAL_BONUS_AMOUNT,
  MATCH_PRE_RITUAL_GAFFER,
  TUNNEL_SENSORY_DETAILS,
  calculateMatchPressure,
  calculateMatchPressureDCAdjustment,
  evaluateTraitUnlock,
  formatDeltasList,
  formatSigned,
  generateTabloidHeadline,
  getClubById,
  getEffectiveClubOvr,
  getInjurySeverity,
  getMoodMatchCommentary,
  getRivalryTier,
  getSelectionInfo,
  getSquadTier,
  hasStatus,
  pickAwayHotelChaosEvent,
  pickEventBySubtypes,
  resolveDiceRoll,
  resolveStepUpSpeech,
  shouldTriggerStepUp,
  type StepUpResolution,
} from '../game/engine';
import {
  drawHeadspaceOptions,
  drawPostMatchOptions,
  pickEventWithWeekCooldown,
  type HeadspaceOption,
} from '../game/matchOptions';
import { playCritFanfare, playInjurySnap, playPencilTap, playStampThud, playWhistle } from '../game/sound';
import type {
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  Fixture,
  GameEvent,
  GameOptions,
  MatchPhase,
  MatchTempo,
  PostMatchDestination,
  RollContext,
  SaveData,
  StatDeltas,
  StatusId,
} from '../game/types';
import {
  AnimatedDieBox,
  ChoiceButtonWithOdds,
  formatDiceReceipt,
  useAnimatedRollDelay,
} from './DiceRollWidget';
import { PlaceholderArtBox } from './PlaceholderArtBox';
import { TeamSheetDrawer } from './TeamSheetDrawer';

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
    preMatchStatuses?: StatusId[];
    teamMoraleDelta?: number;
    lastSeenWeekUpdates?: Record<string, number>;
    usedHeadspaceIds?: string[];
    usedPostMatchOptionIds?: string[];
    openCasinoAfter?: boolean;
  }) => void;
}

interface CommentaryLine {
  minute: number;
  text: string;
  highlight?: 'event' | 'goal' | 'system';
}

function getTempoState(
  homeGoals: number,
  awayGoals: number,
  minute: number,
  isDerby: boolean,
  isHeavyWeather: boolean,
): MatchTempo {
  const diff = Math.abs(homeGoals - awayGoals);
  if ((isDerby && diff <= 1) || (minute >= 68 && diff <= 1)) return 'HEATED';
  if (diff <= 1 || isHeavyWeather || minute >= 45) return 'TIGHT';
  return 'COOL';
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
  const rivalryTier = useMemo(
    () => fixture.rivalryTier ?? getRivalryTier(homeClub.id, awayClub.id, ALL_CLUBS),
    [fixture.rivalryTier, homeClub.id, awayClub.id],
  );
  const isDerby = Boolean(fixture.isDerby) || rivalryTier === 'BITTER';
  const isTitleDecider = fixture.competition === 'EPL' && fixture.matchweek >= 34;
  const playerEff = useMemo(
    () => getEffectiveClubOvr(playerClub, save.clubStates?.[playerClub.id]),
    [playerClub, save.clubStates],
  );
  const oppEff = useMemo(
    () => getEffectiveClubOvr(oppClub, save.clubStates?.[oppClub.id]),
    [oppClub, save.clubStates],
  );
  const pressureInfo = useMemo(
    () =>
      calculateMatchPressure({
        rivalryTier,
        oppEffectiveOvr: oppEff.effectiveOvr,
        playerEffectiveOvr: playerEff.effectiveOvr,
        teamMorale: playerEff.morale,
      }),
    [rivalryTier, oppEff.effectiveOvr, playerEff.effectiveOvr, playerEff.morale],
  );
  const isUnderdog = oppEff.effectiveOvr - playerEff.effectiveOvr >= 8;
  const sfxEnabled = Boolean(options.sfxEnabled);
  const weather = fixture.weather ?? 'DRY';
  const squadTier = getSquadTier(save.player);

  const selection = useMemo(
    () => getSelectionInfo(save.player, playerClub),
    [save.player, playerClub],
  );

  // Deterministic pre-match ritual picks so card stays calm & stable during matchday
  const ritualIndex = useMemo(() => {
    let sum = fixture.dayIndex + fixture.matchweek;
    for (let i = 0; i < fixture.id.length; i++) sum += fixture.id.charCodeAt(i);
    return Math.abs(sum);
  }, [fixture.dayIndex, fixture.matchweek, fixture.id]);

  const gafferRitual = MATCH_PRE_RITUAL_GAFFER[ritualIndex % MATCH_PRE_RITUAL_GAFFER.length];
  const tunnelDetail = TUNNEL_SENSORY_DETAILS[ritualIndex % TUNNEL_SENSORY_DETAILS.length];
  const busRideSentence = BUS_RIDE_HOME_SENTENCES[ritualIndex % BUS_RIDE_HOME_SENTENCES.length];

  const [phase, setPhase] = useState<MatchPhase>('PRE_MATCH');
  const [speed, setSpeed] = useState<1 | 2 | 4>(options.matchSpeed);
  const [paused, setPaused] = useState(false);
  const [teamSheetOpen, setTeamSheetOpen] = useState(false);
  const [headspace, setHeadspace] = useState<HeadspaceOption | null>(null);
  const [playThroughPain, setPlayThroughPain] = useState(Boolean(save.player.playedThroughPain));
  const injurySeverity = getInjurySeverity(save.player.injuryDays);
  const canPlayHurt = injurySeverity === 'KNOCK' || injurySeverity === 'STRAIN';
  const hasNoiseCans = save.player.equippedItemId === 'noise_headphones';
  const awayChaos = useMemo(
    () => (!playerIsHome ? pickAwayHotelChaosEvent(save.lastEventIds) : null),
    [playerIsHome, save.lastEventIds],
  );
  // Mandatory pre-match chaos roll for BITTER rivalries
  const bitterChaos = useMemo<{ line: string; status: StatusId } | null>(() => {
    if (rivalryTier !== 'BITTER') return null;
    const line = BITTER_RIVALRY_CHAOS_LINES[ritualIndex % BITTER_RIVALRY_CHAOS_LINES.length];
    const status: StatusId = ritualIndex % 2 === 0 && !hasNoiseCans ? 'sleep_deprived' : 'fired_up';
    return { line, status };
  }, [rivalryTier, ritualIndex, hasNoiseCans]);
  // 1/3 pre-match STEP UP rally speech event
  const [stepUpTriggered] = useState<boolean>(() =>
    shouldTriggerStepUp({
      oppEffectiveOvr: oppEff.effectiveOvr,
      playerEffectiveOvr: playerEff.effectiveOvr,
      teamMorale: playerEff.morale,
      rivalryTier,
    }),
  );
  const [stepUpChoice, setStepUpChoice] = useState<'none' | 'speech' | 'quiet'>('none');
  const [stepUpResult, setStepUpResult] = useState<StepUpResolution | null>(null);

  const [minute, setMinute] = useState(0);
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [playerGoals, setPlayerGoals] = useState(0);
  const [playerAssists, setPlayerAssists] = useState(0);
  const [playerRating, setPlayerRating] = useState(selection.status === 'reserve' ? 6.0 : 6.4);
  const [approvalDelta, setApprovalDelta] = useState(0);
  const [eventStatDeltas, setEventStatDeltas] = useState<StatDeltas>({});
  const [playerOnPitch, setPlayerOnPitch] = useState(selection.status === 'starter');
  const [pitchPressure, setPitchPressure] = useState(50);
  const [gotRed, setGotRed] = useState(false);
  const [yellowsThisMatch, setYellowsThisMatch] = useState(save.player.yellowCards ?? 0);
  const [unlockedTraitIds, setUnlockedTraitIds] = useState<string[]>([]);
  const [clearedBottleJob, setClearedBottleJob] = useState(false);
  const [rolling, setRolling] = useState(false);

  // Micro-animation flash stamp & shake on major match moments
  const [flashStamp, setFlashStamp] = useState<string | null>(isDerby ? 'DERBY!' : null);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [decisiveTriggered, setDecisiveTriggered] = useState(false);
  const [isDecisiveModal, setIsDecisiveModal] = useState(false);

  const rollDelay = useAnimatedRollDelay();
  const rollTimerRef = useRef<number | null>(null);
  const stampTimerRef = useRef<number | null>(null);

  const triggerStamp = useCallback((label: string, shake = true) => {
    setFlashStamp(label);
    if (shake) {
      setShakeScreen(true);
      window.setTimeout(() => setShakeScreen(false), 320);
    }
    if (stampTimerRef.current !== null) window.clearTimeout(stampTimerRef.current);
    stampTimerRef.current = window.setTimeout(() => setFlashStamp(null), 1350);
  }, []);

  useEffect(() => {
    if (isDerby) {
      const t = window.setTimeout(() => setFlashStamp(null), 1300);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [isDerby]);

  useEffect(() => {
    return () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
      if (stampTimerRef.current !== null) window.clearTimeout(stampTimerRef.current);
    };
  }, []);

  const triggerRollAnim = useCallback(() => {
    if (rollDelay > 0) {
      setRolling(true);
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
      rollTimerRef.current = window.setTimeout(() => setRolling(false), rollDelay);
    } else {
      setRolling(false);
    }
  }, [rollDelay]);

  const tempo = getTempoState(homeGoals, awayGoals, minute, isDerby, weather === 'HEAVY');

  const [commentary, setCommentary] = useState<CommentaryLine[]>(() => {
    const initial: CommentaryLine[] = [
      {
        minute: 0,
        text: `Kickoff: ${homeClub.name} vs ${awayClub.name} (${fixture.competition} / ${weather}).`,
        highlight: 'system',
      },
    ];
    if (isDerby && fixture.derbyLabel) {
      initial.push({
        minute: 0,
        text: `${fixture.derbyLabel.toUpperCase()} — DC +1 and double Manager Trust swing today.`,
        highlight: 'event',
      });
    }
    if (isRivalMatch && save.player.rival) {
      initial.push({
        minute: 0,
        text: `${save.player.rival.name} stands across halfway with shirt tucked in.`,
        highlight: 'event',
      });
    }
    if (squadTier === 'FIRST XI') {
      initial.push({
        minute: 0,
        text: `Opposition scouts circled your name on the sheet before kickoff.`,
        highlight: 'system',
      });
    }
    const moodLine = getMoodMatchCommentary(save.player);
    if (moodLine) {
      initial.push({ minute: 0, text: moodLine, highlight: 'event' });
    }
    if (selection.blockedReason === 'suspended') {
      initial.push({
        minute: 0,
        text: `Suspended. ${save.player.name} sits behind the glass in a padded jacket.`,
        highlight: 'system',
      });
    } else if (selection.blockedReason === 'injured') {
      initial.push({
        minute: 0,
        text: `Injured (${save.player.injuryDays}d left). Watching from the physio row with ice.`,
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
  const lastSeenWeekRef = useRef<Record<string, number>>({ ...(save.lastSeenWeek ?? {}) });

  const [headspaceChoices] = useState<HeadspaceOption[]>(() =>
    drawHeadspaceOptions(
      {
        rivalryTier,
        weather: fixture.weather ?? 'DRY',
        isAway: !playerIsHome,
        originTraitId: save.player.originTraitId,
        activeStatusIds: (save.player.activeStatuses ?? []).map((s) => s.id),
        oppIsMeltdown: oppEff.isMeltdown,
        isUnderdog: oppEff.effectiveOvr - playerEff.effectiveOvr >= 8,
      },
      save.lastHeadspaceIds ?? [],
    ),
  );

  const [preEvent] = useState<GameEvent>(() => {
    const picked = pickEventWithWeekCooldown({
      allEvents: ALL_EVENTS,
      subtypes: ['pre_match'],
      predicate: (ev) => !ev.quiet,
      lastSeenWeek: lastSeenWeekRef.current,
      currentWeek: fixture.matchweek,
    });
    lastSeenWeekRef.current = picked.nextLastSeenWeek;
    return picked.event;
  });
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

  const [postEvent] = useState<GameEvent>(() => {
    const picked = pickEventWithWeekCooldown({
      allEvents: ALL_EVENTS,
      subtypes: ['post_match'],
      predicate: (ev) => !ev.quiet,
      lastSeenWeek: lastSeenWeekRef.current,
      currentWeek: fixture.matchweek,
    });
    lastSeenWeekRef.current = picked.nextLastSeenWeek;
    return picked.event;
  });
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

  const buildCtx = useCallback(
    (ev: GameEvent, min?: number, applyRitualBonus = true): RollContext => {
      let extraBonus = 0;
      const parts: string[] = [];
      if (applyRitualBonus && headspace) {
        extraBonus += headspace.bonusValue;
        parts.push(headspace.bonusLabel);
      }
      if (applyRitualBonus && gafferRitual.bonusStat) {
        // Gaffer tactical cue grants +1 on matching stat check via context bonus
        const matchingChoice = ev.choices.some((c) => c.stat === gafferRitual.bonusStat);
        if (matchingChoice && min !== undefined && min > 0) {
          extraBonus += 1;
          parts.push('GAFFER CUE');
        }
      }
      const scoreDiff = playerIsHome ? homeGoals - awayGoals : awayGoals - homeGoals;
      const pressure = calculateMatchPressureDCAdjustment({
        minute: min ?? minute,
        scoreDiff,
        isAway: !playerIsHome,
        isDerby,
        rivalHeat: save.player.rivalHeat ?? 35,
      });
      if (stepUpResult) {
        const mod =
          stepUpResult.statusGrant === 'giant_killer'
            ? 3
            : stepUpResult.statusGrant === 'rallied'
              ? 2
              : -1;
        extraBonus += mod;
        parts.push(
          stepUpResult.statusGrant === 'giant_killer'
            ? 'GIANT KILLER'
            : stepUpResult.statusGrant === 'rallied'
              ? 'RALLIED'
              : 'FLAT SPEECH',
        );
      }
      if (bitterChaos?.status === 'fired_up') {
        extraBonus += 1;
        parts.push('RIVALRY FIRE');
      } else if (bitterChaos?.status === 'sleep_deprived') {
        extraBonus -= 1;
        parts.push('SLEEP-DEPRIVED');
      }
      return {
        minute: min,
        eventSubtype: ev.subtype,
        eventId: ev.id,
        competition: fixture.competition,
        isTitleDecider,
        isRivalMatch,
        isDerby,
        rivalryTier,
        teamMorale: playerEff.morale,
        isUnderdog,
        isMatch: true,
        isDecision: true,
        weather,
        isAway: !playerIsHome,
        pressureDCBonus: min && min > 0 ? pressure.dcBonus : 0,
        pressureLabel: pressure.label,
        playingThroughPain: playThroughPain && canPlayHurt,
        extraBonus,
        extraBonusLabel: parts.join(' / '),
      };
    },
    [
      fixture.competition,
      headspace,
      gafferRitual.bonusStat,
      isDerby,
      isRivalMatch,
      isTitleDecider,
      rivalryTier,
      playerEff.morale,
      isUnderdog,
      playerIsHome,
      weather,
      homeGoals,
      awayGoals,
      minute,
      save.player.rivalHeat,
      playThroughPain,
      canPlayHurt,
      stepUpResult,
      bitterChaos,
    ],
  );

  const triggerLiveEventAt = useCallback(
    (targetMinute: number) => {
      triggeredMinutesRef.current.add(targetMinute);
      const ev = pickEventBySubtypes(['match'], usedEventIdsRef.current);
      usedEventIdsRef.current = [ev.id, ...usedEventIdsRef.current].slice(0, 6);

      const shouldDecisive =
        !decisiveTriggered &&
        targetMinute >= 70 &&
        (tempo === 'TIGHT' || tempo === 'HEATED' || isDerby);

      setIsDecisiveModal(shouldDecisive);
      if (shouldDecisive) {
        setDecisiveTriggered(true);
        triggerStamp('DECISIVE!', true);
        playStampThud(sfxEnabled);
      } else {
        playWhistle(sfxEnabled);
      }

      setLiveEvent(ev);
      setLiveResolved(null);
      setCommentary((prev) => [
        ...prev,
        {
          minute: targetMinute,
          text: `${shouldDecisive ? 'DECISIVE MOMENT' : 'Key moment'}: ${ev.title} — play paused.`,
          highlight: 'event',
        },
      ]);
    },
    [decisiveTriggered, isDerby, sfxEnabled, tempo, triggerStamp],
  );

  useEffect(() => {
    if (phase !== 'MATCH' || paused || liveEvent !== null || teamSheetOpen) return;
    if (minute >= 90 || gotRed) {
      playWhistle(sfxEnabled);
      setCommentary((prev) => [
        ...prev,
        {
          minute,
          text: `Full Time: ${homeClub.name} ${homeGoals}-${awayGoals} ${awayClub.name}.`,
          highlight: 'system',
        },
      ]);
      const timer = window.setTimeout(() => setPhase('POST_MATCH'), 420);
      return () => window.clearTimeout(timer);
    }

    const tickMs = speed === 4 ? 55 : speed === 2 ? 180 : 380;
    const interval = window.setInterval(() => {
      setMinute((m) => {
        const next = Math.min(90, m + 1);

        setPitchPressure((p) => {
          const swing = (Math.random() - 0.48) * 26;
          return Math.max(8, Math.min(92, Math.round(p + swing)));
        });

        if (selection.status === 'sub' && next === 55 && !playerOnPitch) {
          setPlayerOnPitch(true);
          triggerStamp('CAMEO ON', false);
          setCommentary((prev) => [
            ...prev,
            {
              minute: 55,
              text: `Bench cameo: ${save.player.name} steps onto the grass with fresh legs.`,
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
            triggerStamp('GOAL!', true);
            playStampThud(sfxEnabled);
            setCommentary((prev) => [
              ...prev,
              { minute: next, text: `GOAL — ${homeClub.name} bury it low across the keeper.`, highlight: 'goal' },
            ]);
          } else {
            setAwayGoals((g) => g + 1);
            setPitchPressure(8);
            triggerStamp('GOAL!', true);
            playStampThud(sfxEnabled);
            setCommentary((prev) => [
              ...prev,
              { minute: next, text: `GOAL — ${awayClub.name} counter cleanly into the corner.`, highlight: 'goal' },
            ]);
          }
        } else if (next % 8 === 0) {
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
  }, [
    phase,
    paused,
    liveEvent,
    teamSheetOpen,
    minute,
    gotRed,
    speed,
    selection.status,
    playerOnPitch,
    save.player.name,
    homeClub,
    awayClub,
    homeGoals,
    awayGoals,
    sfxEnabled,
    triggerLiveEventAt,
    triggerStamp,
  ]);

  const handleSkipToKeyMoment = () => {
    if (liveEvent !== null || minute >= 90 || gotRed) return;
    playPencilTap(sfxEnabled);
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
          text: `Bench cameo: ${save.player.name} steps onto the grass with fresh legs.`,
          highlight: 'event',
        });
      }
      if (Math.random() < 0.022) {
        const homeScored = Math.random() < homeClub.attack / (homeClub.attack + awayClub.attack);
        if (homeScored) {
          addHome += 1;
          addedLines.push({ minute: m, text: `GOAL — ${homeClub.name} strike first-time.`, highlight: 'goal' });
        } else {
          addAway += 1;
          addedLines.push({ minute: m, text: `GOAL — ${awayClub.name} score on the break.`, highlight: 'goal' });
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
      cohesion: (prev.cohesion ?? 0) + (deltas.cohesion ?? 0),
    }));
  };

  const handlePickHeadspace = useCallback(
    (opt: HeadspaceOption) => {
      playPencilTap(sfxEnabled);
      setHeadspace(opt);
      accumulateEventDeltas(opt.deltas);
    },
    [sfxEnabled],
  );

  const handleResolvePreChoice = useCallback(
    (choice: EventChoice) => {
      const dice = resolveDiceRoll(save.player, choice, undefined, buildCtx(preEvent, 0));
      const outcome = choice.outcomes[dice.tier];
      setPreResolved({ dice, outcome });
      triggerRollAnim();
      playStampThud(sfxEnabled);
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
    },
    [save.player, buildCtx, preEvent, triggerRollAnim, sfxEnabled],
  );

  const handleResolveLiveChoice = useCallback(
    (choice: EventChoice) => {
      if (!liveEvent) return;
      const dice = resolveDiceRoll(save.player, choice, undefined, buildCtx(liveEvent, minute));
      const outcome = choice.outcomes[dice.tier];
      triggerRollAnim();

      const stakesMult = isDecisiveModal ? 2 : 1;
      const traitEval = evaluateTraitUnlock(save.player, liveEvent, dice.tier, dice.roll, minute);
      let traitNote = '';
      if (traitEval.clearedId) {
        setClearedBottleJob(true);
        traitNote = 'Bottle Job CLEARED by Nat 20.';
      }
      if (traitEval.unlocked) {
        setUnlockedTraitIds((prev) =>
          prev.includes(traitEval.unlocked!.id) ? prev : [...prev, traitEval.unlocked!.id],
        );
        traitNote = traitNote
          ? `${traitNote} Unlocked: ${traitEval.unlocked.label}`
          : `Trait unlocked: ${traitEval.unlocked.label} (${traitEval.unlocked.effectText})`;
      }

      setLiveResolved({ dice, outcome, traitNote });
      accumulateEventDeltas(outcome.deltas);

      const gDelta = outcome.deltas.goals ?? 0;
      const aDelta = outcome.deltas.assists ?? 0;
      const yDelta = outcome.deltas.yellowCards ?? 0;

      if (dice.roll === 20) {
        triggerStamp('NAT 20!', true);
        playCritFanfare(sfxEnabled);
      } else if ((outcome.deltas.injuryDays ?? 0) > 0) {
        triggerStamp('KNOCK!', true);
        playInjurySnap(sfxEnabled);
      } else if (gDelta > 0) {
        triggerStamp('GOAL!', true);
        playStampThud(sfxEnabled);
      } else if (yDelta > 0) {
        triggerStamp('BOOKED!', true);
        playStampThud(sfxEnabled);
      } else {
        playStampThud(sfxEnabled);
      }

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
        setPlayerRating((r) => Math.min(10, +(r + 1.1 * (stakesMult === 2 ? 1.2 : 1)).toFixed(1)));
        setApprovalDelta((d) => d + 5 * stakesMult);
      } else if (dice.tier === 'success') {
        setPlayerRating((r) => Math.min(10, +(r + 0.5 * (stakesMult === 2 ? 1.2 : 1)).toFixed(1)));
        setApprovalDelta((d) => d + 3 * stakesMult);
      } else if (dice.tier === 'fail') {
        setPlayerRating((r) => Math.max(4, +(r - 0.3 * (stakesMult === 2 ? 1.3 : 1)).toFixed(1)));
        setApprovalDelta((d) => d - 1 * stakesMult);
      } else {
        setPlayerRating((r) => Math.max(4, +(r - 0.8).toFixed(1)));
        setApprovalDelta((d) => d - 4 * stakesMult);
        if (playerIsHome) {
          setAwayGoals((g) => g + 1);
          setPitchPressure(12);
        } else {
          setHomeGoals((g) => g + 1);
          setPitchPressure(88);
        }
      }
    },
    [liveEvent, save.player, buildCtx, minute, triggerRollAnim, isDecisiveModal, triggerStamp, sfxEnabled, yellowsThisMatch, playerIsHome],
  );

  const handleResumeAfterLiveEvent = useCallback(() => {
    if (!liveEvent || !liveResolved) return;
    playPencilTap(sfxEnabled);
    const extra: CommentaryLine[] = [];
    if (liveResolved.dice.tier === 'critical_fail') {
      extra.push({
        minute,
        text: `GOAL — ${oppClub.name} punish the error straight from the restart.`,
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
    setIsDecisiveModal(false);
  }, [liveEvent, liveResolved, minute, oppClub.name, sfxEnabled]);

  const handleResolvePostChoice = useCallback(
    (choice: EventChoice) => {
      const dice = resolveDiceRoll(save.player, choice, undefined, buildCtx(postEvent, 90, false));
      const outcome = choice.outcomes[dice.tier];
      setPostResolved({ dice, outcome });
      triggerRollAnim();
      playStampThud(sfxEnabled);
      accumulateEventDeltas(outcome.deltas);
      if (dice.tier === 'critical_success') setApprovalDelta((d) => d + 3);
      else if (dice.tier === 'success') setApprovalDelta((d) => d + 1);
      else if (dice.tier === 'critical_fail') setApprovalDelta((d) => d - 2);
    },
    [save.player, buildCtx, postEvent, triggerRollAnim, sfxEnabled],
  );

  const won = playerIsHome ? homeGoals > awayGoals : awayGoals > homeGoals;
  const drew = homeGoals === awayGoals;

  const previewHeadline = useMemo(() => {
    if (phase !== 'POST_MATCH') return '';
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
    won,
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

  const gafferAftertaste = useMemo(() => {
    if (gotRed) return 'Too loud after the whistle. We speak Tuesday.';
    if (playerGoals > 0 && won) return 'Took your chance cleanly. Same again Thursday.';
    if (won) return 'Solid shift. Keep your elbows in next week.';
    if (drew) return 'Point earned in awkward grass. Take it and shower.';
    if (selection.status === 'reserve') return 'Watched properly, I hope. Work on Pitch Three.';
    return 'Too flat after sixty minutes. Chin up on the bus.';
  }, [gotRed, playerGoals, won, drew, selection.status]);

  const buddyReaction = useMemo(() => {
    const bName = save.player.buddy?.name ?? 'Your mate';
    if (playerGoals > 0) return `${bName} taps your shinpad once in the shower corridor. "Tidy finish, lad."`;
    if (gotRed) return `${bName} hands you a spare towel without making a joke of it.`;
    if (won) return `${bName} drops a packet of plain crisps beside your boots. "Good shift."`;
    if (drew) return `${bName} shrugs. "At least the tea stays hot tonight."`;
    return `${bName} sits next to you on the back row and shares the spare headphones.`;
  }, [save.player.buddy?.name, playerGoals, gotRed, won, drew]);

  const postMatchChoices = useMemo(() => {
    if (phase !== 'POST_MATCH') return [];
    return drawPostMatchOptions(
      {
        won,
        drew,
        rating: playerRating,
        rivalryTier,
        cash: save.player.cash,
        isInjured: save.player.injuryDays > 0 || (eventStatDeltas.injuryDays ?? 0) > 0,
        hasTabloidHeat: hasStatus(save.player, 'tabloid_heat'),
        hasTilted: hasStatus(save.player, 'tilted'),
        financialDistress: Boolean(save.player.financialDistress),
      },
      save.lastPostMatchOptionIds ?? [],
    );
    // Intentionally lock choices when entering POST_MATCH so selection never re-shuffles them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const handleFinish = useCallback(() => {
    playPencilTap(sfxEnabled);
    const preMatchStatuses: StatusId[] = [];
    if (bitterChaos?.status) preMatchStatuses.push(bitterChaos.status);
    if (stepUpResult?.statusGrant) preMatchStatuses.push(stepUpResult.statusGrant);
    if (stepUpResult?.bonusStatus) preMatchStatuses.push(stepUpResult.bonusStatus);
    if (headspace?.statusGrant) preMatchStatuses.push(headspace.statusGrant);
    onCompleteMatchday({
      homeGoals,
      awayGoals,
      playerPlayed: selection.status !== 'reserve' || (playThroughPain && canPlayHurt),
      playerGoals,
      playerAssists,
      playerRating: +playerRating.toFixed(1),
      approvalDelta,
      eventStatDeltas,
      postMatchDest: selectedDest,
      gotRed,
      unlockedTraitIds,
      clearedBottleJob,
      headlineOverride: stepUpResult?.headline ?? previewHeadline,
      preMatchStatuses,
      teamMoraleDelta: stepUpResult?.moraleDelta ?? 0,
      lastSeenWeekUpdates: lastSeenWeekRef.current,
      usedHeadspaceIds: headspaceChoices.map((h) => h.id),
      usedPostMatchOptionIds: postMatchChoices.map((p) => p.id),
      openCasinoAfter: Boolean(selectedDest?.shortcutCasino),
    });
  }, [
    sfxEnabled,
    onCompleteMatchday,
    homeGoals,
    awayGoals,
    selection.status,
    playThroughPain,
    canPlayHurt,
    playerGoals,
    playerAssists,
    playerRating,
    approvalDelta,
    eventStatDeltas,
    selectedDest,
    gotRed,
    unlockedTraitIds,
    clearedBottleJob,
    previewHeadline,
    bitterChaos,
    stepUpResult,
    headspace,
    headspaceChoices,
    postMatchChoices,
  ]);

  // Keyboard shortcuts: 1/2/3 pick choice, Enter/Space advance/resume, Esc closes Team Sheet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && teamSheetOpen) {
        setTeamSheetOpen(false);
        return;
      }
      if (teamSheetOpen) return;

      if (phase === 'PRE_MATCH') {
        if (!headspace && selection.status !== 'reserve') {
          if (e.key === '1' && headspaceChoices[0]) handlePickHeadspace(headspaceChoices[0]);
          if (e.key === '2' && headspaceChoices[1]) handlePickHeadspace(headspaceChoices[1]);
          if (e.key === '3' && headspaceChoices[2]) handlePickHeadspace(headspaceChoices[2]);
          return;
        }
        if (selection.status !== 'reserve' && !preResolved) {
          const idx = e.key === '1' ? 0 : e.key === '2' ? 1 : e.key === '3' ? 2 : -1;
          if (idx >= 0 && preEvent.choices[idx]) handleResolvePreChoice(preEvent.choices[idx]);
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && !rolling && (selection.status === 'reserve' || preResolved)) {
          e.preventDefault();
          playWhistle(sfxEnabled);
          setPhase('MATCH');
        }
        return;
      }

      if (phase === 'MATCH' && liveEvent) {
        if (!liveResolved) {
          const idx = e.key === '1' ? 0 : e.key === '2' ? 1 : e.key === '3' ? 2 : -1;
          if (idx >= 0 && liveEvent.choices[idx]) handleResolveLiveChoice(liveEvent.choices[idx]);
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && !rolling) {
          e.preventDefault();
          handleResumeAfterLiveEvent();
        }
        return;
      }

      if (phase === 'POST_MATCH') {
        if (!postResolved) {
          const idx = e.key === '1' ? 0 : e.key === '2' ? 1 : e.key === '3' ? 2 : -1;
          if (idx >= 0 && postEvent.choices[idx]) handleResolvePostChoice(postEvent.choices[idx]);
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && !rolling && selectedDest) {
          e.preventDefault();
          handleFinish();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    teamSheetOpen,
    phase,
    headspace,
    selection.status,
    preResolved,
    preEvent.choices,
    rolling,
    sfxEnabled,
    liveEvent,
    liveResolved,
    postResolved,
    postEvent.choices,
    selectedDest,
    handlePickHeadspace,
    handleResolvePreChoice,
    handleResolveLiveChoice,
    handleResumeAfterLiveEvent,
    handleResolvePostChoice,
    handleFinish,
  ]);

  const nextKeyMinute = eventMinutesRef.current.find(
    (m) => m > minute && !triggeredMinutesRef.current.has(m),
  );

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-5 flex flex-col items-center justify-center">
      <main
        className={`zine-modal w-full max-w-[1040px] text-[#111111] overflow-hidden relative ${
          shakeScreen ? 'animate-zine-shake' : ''
        }`}
      >
        {/* Inverted flash stamp overlay */}
        {flashStamp && (
          <div className="pointer-events-none absolute top-16 right-6 z-40 animate-zine-stamp border border-[#F4F3EE] bg-[#111111] text-[#F4F3EE] px-4 py-1.5 font-display text-2xl font-bold tracking-wider">
            {flashStamp}
          </div>
        )}

        {/* Scoreboard Header */}
        <header className="px-5 py-3.5 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#E6E4DC]">
              <span>
                {fixture.competition} / {fixture.dateLabel} / {fixture.kickoff} / WX: {weather}
              </span>
              {rivalryTier === 'BITTER' && (
                <span className="border border-[#F4F3EE] bg-[#F4F3EE] text-[#111111] px-1.5 py-0.5 font-bold">
                  [BITTER RIVALS]
                </span>
              )}
              {rivalryTier === 'MODERATE' && (
                <span className="border border-[#F4F3EE] px-1.5 py-0.5 font-bold">
                  [GRUDGE]
                </span>
              )}
              <span className="border border-[#9A9890] px-1.5 py-0.5 font-bold">
                PRESSURE {pressureInfo.pressure}/10
              </span>
              {isRivalMatch && (
                <span className="border border-[#F4F3EE] px-1.5 py-0.5 font-bold">
                  RIVAL
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {homeClub.code} {homeGoals} — {awayGoals} {awayClub.code}
            </h1>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setTeamSheetOpen(true)}
              className="border border-[#F4F3EE] px-2.5 py-1 text-[10px] font-bold hover:bg-[#F4F3EE] hover:text-[#111111] transition-colors"
            >
              TEAM SHEET
            </button>
            <span className={phase === 'PRE_MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#9A9890]'}>
              1. PRE
            </span>
            <span className={phase === 'MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#9A9890]'}>
              2. MATCH
            </span>
            <span className={phase === 'POST_MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#9A9890]'}>
              3. POST
            </span>
          </div>
        </header>

        {/* Active Statuses Strip (0.2 Buffs / Debuffs) */}
        {(save.player.activeStatuses ?? []).length > 0 && (
          <div className="px-5 py-1.5 border-b border-[#111111] bg-[#E6E4DC] flex flex-wrap items-center gap-1.5 font-mono text-[9px]">
            <span className="font-bold text-[#9A9890]">STATUS:</span>
            {(save.player.activeStatuses ?? []).map((st) => (
              <span
                key={st.id}
                className={`border border-[#111111] px-1.5 py-0.5 font-bold ${
                  st.kind === 'buff'
                    ? 'bg-[#111111] text-[#F4F3EE]'
                    : 'bg-[#F4F3EE] text-[#111111]'
                }`}
              >
                {st.label.toUpperCase()} ({st.daysLeft}D)
              </span>
            ))}
          </div>
        )}

        {/* PHASE 1: PRE-MATCH */}
        {phase === 'PRE_MATCH' && (
          <div className="p-5 sm:p-6 flex flex-col gap-4 bg-[#F4F3EE]">
            {/* Mandatory Bitter Rivalry Chaos Roll */}
            {bitterChaos && (
              <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span>
                  <strong className="bg-[#F4F3EE] text-[#111111] px-1 py-0.5 mr-1.5">
                    [BITTER RIVALS CHAOS]
                  </strong>
                  {bitterChaos.line}
                </span>
                <span className="font-bold">
                  [{bitterChaos.status === 'fired_up' ? 'FIRED UP +1' : 'SLEEP-DEPRIVED -1'}]
                </span>
              </div>
            )}

            {/* 1/3 Pre-Match STEP UP Rally Speech Event */}
            {stepUpTriggered && (
              <div className="border border-[#111111] bg-[#F4F3EE] px-3.5 py-2.5 flex flex-col gap-2 font-mono text-[10px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="bg-[#111111] text-[#F4F3EE] px-1 py-0.5 mr-1.5">
                      [STEP UP]
                    </strong>
                    Silent dressing room before kickoff. {playerClub.name} ({playerEff.effectiveOvr} OVR / Morale {playerEff.morale}) vs {oppClub.name} ({oppEff.effectiveOvr} OVR).
                  </span>
                </div>
                {stepUpChoice === 'none' ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = resolveStepUpSpeech(save.player, playerClub.name);
                        setStepUpChoice('speech');
                        setStepUpResult(res);
                        setCommentary((prev) => [
                          ...prev,
                          { minute: 0, text: res.summary, highlight: 'event' },
                        ]);
                        if (res.tier === 'CRIT') {
                          triggerStamp('GIANT KILLER!', true);
                          playCritFanfare(sfxEnabled);
                        } else if (res.tier === 'SUCCESS') {
                          triggerStamp('RALLIED!', false);
                          playStampThud(sfxEnabled);
                        } else {
                          playPencilTap(sfxEnabled);
                        }
                      }}
                      className="zine-btn-ink px-2.5 py-1 text-[10px] font-bold"
                    >
                      ▸ Give the Rally Speech (COM Check)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStepUpChoice('quiet');
                        playPencilTap(sfxEnabled);
                      }}
                      className="zine-btn px-2.5 py-1 text-[10px] font-bold"
                    >
                      Keep Your Head Down
                    </button>
                  </div>
                ) : stepUpChoice === 'quiet' ? (
                  <div className="text-[#9A9890]">
                    You lace your boots in silence. Nobody looks up.
                  </div>
                ) : stepUpResult ? (
                  <div className="border-t border-[#111111] pt-1.5 text-[#111111]">
                    <strong>
                      d20({stepUpResult.rolled}) + COM({stepUpResult.composureMod}) + RSP({stepUpResult.respectBonus}) + ORG({stepUpResult.originBonus}) = {stepUpResult.total} vs DC {stepUpResult.dc}
                    </strong>{' '}
                    — {stepUpResult.summary}
                  </div>
                ) : null}
              </div>
            )}

            {/* Away-Day Hotel Chaos Strip */}
            {awayChaos && (
              <div className="border border-[#111111] bg-[#E6E4DC] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span>
                  <strong className="bg-[#111111] text-[#F4F3EE] px-1 py-0.5 mr-1.5">
                    {awayChaos.counteredByItemId === 'noise_headphones' ? '[FIREWORKS]' : '[AWAY HOTEL]'}
                  </strong>
                  {awayChaos.title}: {hasNoiseCans && awayChaos.counteredByItemId === 'noise_headphones'
                    ? 'Neutralized by Noise-Cancelling Cans. Slept flat through.'
                    : (awayChaos.description ?? 'Rough night on the road.')}
                </span>
              </div>
            )}

            {/* Play Through the Pain Gamble */}
            {canPlayHurt && (
              <div className="border border-[#111111] bg-[#F4F3EE] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span>
                  <strong>[{injurySeverity}]</strong> {save.player.injuryDays}D left. Gamble: play hurt (-2 rolls, risk longer spell / +6 Trust &amp; Fired Up on goal).
                </span>
                <button
                  type="button"
                  onClick={() => setPlayThroughPain((p) => !p)}
                  className={playThroughPain ? 'zine-btn-ink px-2.5 py-1 text-[10px] font-bold' : 'zine-btn px-2.5 py-1 text-[10px] font-bold'}
                >
                  {playThroughPain ? '[x] PLAYING HURT' : '▸ PLAY THROUGH PAIN'}
                </button>
              </div>
            )}
            {/* Tight Pre-Match Ritual Card */}
            <div className="border border-[#111111] bg-[#E6E4DC] p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 flex flex-col gap-1.5">
                <div className="font-mono text-[10px] text-[#9A9890]">
                  PRE-MATCH RITUAL / {playerClub.stadium ?? 'HOME GROUND'}
                </div>
                <p className="text-xs leading-relaxed text-[#111111]">{tunnelDetail}</p>
                <div className="border-t border-[#111111] pt-2 mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">
                    Gaffer: &ldquo;{gafferRitual.line}&rdquo;
                  </span>
                  <span className="font-mono text-[10px] font-bold border border-[#111111] bg-[#F4F3EE] px-1.5 py-0.5">
                    {gafferRitual.label.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-[#111111] pt-2 md:pt-0 md:pl-4 flex flex-col justify-between font-mono text-[11px]">
                <div>
                  <div className="text-[10px] text-[#9A9890]">VERDICT</div>
                  <div className="font-display text-2xl font-bold leading-none">{selection.label}</div>
                </div>
                <div className="text-[10px] text-[#111111] mt-1 tabular-nums">
                  SCORE {selection.score} / START {selection.starterThreshold} / TRUST {save.player.approval}
                </div>
              </div>
            </div>

            {selection.status !== 'reserve' && !headspace && (
              <div className="flex flex-col gap-2">
                <div className="font-mono text-[10px] font-bold text-[#9A9890]">
                  TUNNEL HEADSPACE — 3 OF 18 DRAWN [1/2/3]
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {headspaceChoices.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePickHeadspace(opt)}
                      className="zine-btn p-3 text-left flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold text-[#9A9890]">
                        <span>[{idx + 1}] {opt.tag}</span>
                        <span>+{opt.bonusValue}</span>
                      </div>
                      <span className="text-sm font-semibold leading-snug">{opt.label}</span>
                      <span className="text-[11px] opacity-80 leading-snug">{opt.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selection.status !== 'reserve' && headspace ? (
              <div className="flex flex-col gap-3">
                <PlaceholderArtBox label={preEvent.illustration_placeholder} className="h-32" />
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold">{preEvent.title}</h2>
                  <span className="font-mono text-[10px] font-bold">
                    {headspace.bonusLabel} +{headspace.bonusValue}
                  </span>
                </div>
                {!preResolved ? (
                  <>
                    <p className="text-sm text-[#111111] max-w-[68ch]">{preEvent.description}</p>
                    <div className="flex flex-col gap-2">
                      {preEvent.choices.map((c, idx) => (
                        <ChoiceButtonWithOdds
                          key={c.id}
                          choice={c}
                          index={idx}
                          player={save.player}
                          ctx={buildCtx(preEvent, 0)}
                          onSelect={handleResolvePreChoice}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="zine-inset p-3.5 flex flex-col gap-2.5">
                    <AnimatedDieBox
                      finalRoll={preResolved.dice.roll}
                      rolling={rolling}
                      stampLabel={preResolved.dice.stampLabel}
                    />
                    {!rolling && (
                      <>
                        <div className="font-mono text-[11px] tabular-nums">
                          {formatDiceReceipt(preResolved.dice)}
                        </div>
                        <p className="text-sm">{preResolved.outcome.text}</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : selection.status === 'reserve' ? (
              <PlaceholderArtBox label="FIG. 06 / EMPTY DUGOUT ROW" className="h-40" />
            ) : null}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={(selection.status !== 'reserve' && !preResolved) || rolling}
                onClick={() => {
                  playWhistle(sfxEnabled);
                  setPhase('MATCH');
                }}
                className="zine-btn-ink px-6 py-2.5 text-sm font-semibold"
              >
                Kickoff Match [ENTER] ▸
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: LIVE MATCH WINDOW */}
        {phase === 'MATCH' && (
          <div className="p-5 sm:p-6 flex flex-col gap-3.5 bg-[#F4F3EE]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="font-display text-5xl font-bold tabular-nums min-w-[74px]">
                  {minute}&apos;
                </div>
                <div className="text-xs">
                  <div className="font-bold text-[#111111] flex items-center gap-2">
                    <span>
                      {gotRed
                        ? 'SENT OFF'
                        : selection.blockedReason === 'suspended'
                          ? 'Suspended (stands)'
                          : selection.blockedReason === 'injured'
                            ? 'Injured (physio box)'
                            : selection.status === 'reserve'
                              ? 'Watching from stands'
                              : playerOnPitch
                                ? `On pitch / Rating ${playerRating.toFixed(1)}`
                                : 'Bench cameo pending (55\')'}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 border border-[#111111] ${
                        tempo === 'HEATED'
                          ? 'bg-[#111111] text-[#F4F3EE]'
                          : tempo === 'TIGHT'
                            ? 'bg-[#E6E4DC] text-[#111111]'
                            : 'bg-[#F4F3EE] text-[#9A9890]'
                      }`}
                    >
                      TEMPO: {tempo}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#9A9890] tabular-nums">
                    G {playerGoals} / A {playerAssists} / TRUST {formatSigned(approvalDelta)}
                    {yellowsThisMatch > 0 ? ` / YC ${yellowsThisMatch}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSkipToKeyMoment}
                  disabled={liveEvent !== null || minute >= 90 || gotRed}
                  className="zine-btn-ink px-3 py-1.5 text-xs font-semibold"
                >
                  {nextKeyMinute !== undefined ? 'Next Key Moment ▸' : 'Skip to FT ▸'}
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  disabled={liveEvent !== null}
                  className="zine-btn px-3 py-1.5 text-xs font-semibold"
                >
                  {paused ? 'Resume' : 'Pause'}
                </button>
                {([
                  { val: 1 as const, label: '1×' },
                  { val: 2 as const, label: '2×' },
                  { val: 4 as const, label: 'INSTANT' },
                ]).map((s) => (
                  <button
                    key={s.val}
                    type="button"
                    onClick={() => setSpeed(s.val)}
                    className={
                      speed === s.val
                        ? 'zine-btn-ink px-2.5 py-1.5 font-mono text-[11px] font-bold'
                        : 'zine-btn px-2.5 py-1.5 font-mono text-[11px] font-semibold'
                    }
                  >
                    {s.label}
                  </button>
                ))}
                {selection.status === 'reserve' && (
                  <button
                    type="button"
                    onClick={() => setMinute(90)}
                    className="zine-btn px-3 py-1.5 text-xs font-semibold"
                  >
                    Full Time
                  </button>
                )}
              </div>
            </div>

            {/* Pitch Pressure Bar with live Clutch DC indicator */}
            <div className="border border-[#111111] bg-[#E6E4DC] px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#111111] mb-1">
                <span>{homeClub.code} BOX</span>
                <span className="font-bold">
                  {calculateMatchPressureDCAdjustment({
                    minute,
                    scoreDiff: playerIsHome ? homeGoals - awayGoals : awayGoals - homeGoals,
                    isAway: !playerIsHome,
                    isDerby,
                    rivalHeat: save.player.rivalHeat ?? 35,
                  }).label}
                  {calculateMatchPressureDCAdjustment({
                    minute,
                    scoreDiff: playerIsHome ? homeGoals - awayGoals : awayGoals - homeGoals,
                    isAway: !playerIsHome,
                    isDerby,
                    rivalHeat: save.player.rivalHeat ?? 35,
                  }).dcBonus > 0
                    ? ` (DC +${
                        calculateMatchPressureDCAdjustment({
                          minute,
                          scoreDiff: playerIsHome ? homeGoals - awayGoals : awayGoals - homeGoals,
                          isAway: !playerIsHome,
                          isDerby,
                          rivalHeat: save.player.rivalHeat ?? 35,
                        }).dcBonus
                      })`
                    : ''}
                </span>
                <span>{awayClub.code} BOX</span>
              </div>
              <div className="relative h-5 w-full flex items-center">
                <svg viewBox="0 0 600 20" className="w-full h-5" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="0" y1="10" x2="600" y2="10" stroke="#111111" strokeWidth="1" strokeDasharray="6 4" />
                  <line x1="300" y1="2" x2="300" y2="18" stroke="#111111" strokeWidth="1" />
                  <rect x="0" y="3" width="22" height="14" fill="none" stroke="#111111" strokeWidth="1" />
                  <rect x="578" y="3" width="22" height="14" fill="none" stroke="#111111" strokeWidth="1" />
                </svg>
                <span
                  aria-label={`Ball pressure ${pitchPressure}%`}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#111111] border border-[#F4F3EE] animate-ball-pulse transition-all duration-200"
                  style={{ left: `${pitchPressure}%` }}
                />
              </div>
            </div>

            {/* Match Clock Bar */}
            <div className="h-2 w-full border border-[#111111] bg-[#F4F3EE] overflow-hidden">
              <div
                className="h-full bg-[#111111] transition-all duration-150"
                style={{ width: `${(minute / 90) * 100}%` }}
              />
            </div>

            {/* Streaming Commentary Feed */}
            <div
              ref={feedRef}
              className="h-56 overflow-y-auto border border-[#111111] bg-[#F4F3EE] p-3.5 flex flex-col gap-2 text-xs sm:text-sm"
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
                        : 'text-[#9A9890]'
                  }`}
                >
                  <span className="font-mono tabular-nums text-[11px] w-8 shrink-0 pt-0.5 font-bold">
                    {line.minute}&apos;
                  </span>
                  <span>{line.text}</span>
                </div>
              ))}
            </div>

            {/* Mid-Match Interactive Event Popup (Full-width inverted banner when DECISIVE!) */}
            {liveEvent && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="live-event-title"
              >
                <div className="zine-modal w-full max-w-[680px] max-h-[92vh] overflow-y-auto text-[#111111] animate-reveal-up">
                  <div
                    className={`px-5 py-3 flex items-center justify-between font-mono text-xs ${
                      isDecisiveModal
                        ? 'bg-[#111111] text-[#F4F3EE] border-b border-[#F4F3EE]'
                        : 'bg-[#111111] text-[#F4F3EE]'
                    }`}
                  >
                    <span className="font-bold">
                      {isDecisiveModal ? '[!] DECISIVE MOMENT' : 'MATCH EVENT'} / {minute}&apos;
                    </span>
                    <span>
                      {homeClub.code} {homeGoals} — {awayGoals} {awayClub.code}
                    </span>
                  </div>

                  {isDecisiveModal && (
                    <div className="w-full bg-[#111111] text-[#F4F3EE] px-5 py-2 font-mono text-[10px] border-b border-[#111111]">
                      DOUBLE STAKES: Manager Trust and Rating swing harder on this roll.
                    </div>
                  )}

                  <div className="p-5 flex flex-col gap-3.5 bg-[#F4F3EE]">
                    <PlaceholderArtBox label={liveEvent.illustration_placeholder} className="h-36" />
                    <h2 id="live-event-title" className="font-display text-3xl font-bold">
                      {liveEvent.title}
                    </h2>

                    {!liveResolved ? (
                      <>
                        <p className="text-sm">{liveEvent.description}</p>
                        <div className="flex flex-col gap-2">
                          {liveEvent.choices.map((c, idx) => (
                            <ChoiceButtonWithOdds
                              key={c.id}
                              choice={c}
                              index={idx}
                              player={save.player}
                              ctx={buildCtx(liveEvent, minute)}
                              onSelect={handleResolveLiveChoice}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <div className="zine-inset p-3.5 flex flex-col gap-2.5">
                          <AnimatedDieBox
                            finalRoll={liveResolved.dice.roll}
                            rolling={rolling}
                            stampLabel={liveResolved.dice.stampLabel}
                          />
                          {!rolling && (
                            <div className="font-mono text-[11px] tabular-nums">
                              {formatDiceReceipt(liveResolved.dice)}
                            </div>
                          )}
                        </div>
                        {!rolling && (
                          <>
                            <p className="text-sm">{liveResolved.outcome.text}</p>
                            {liveResolved.traitNote && (
                              <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-1.5 font-mono text-[11px] font-bold">
                                {liveResolved.traitNote}
                              </div>
                            )}
                            <div className="flex flex-wrap gap-3 font-mono text-[11px] font-bold">
                              {formatDeltasList(liveResolved.outcome.deltas).map((d) => (
                                <span
                                  key={d.label}
                                  className={d.positive ? 'text-[#111111]' : 'text-[#9A9890] line-through'}
                                >
                                  {d.label} {d.value}
                                </span>
                              ))}
                            </div>
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={handleResumeAfterLiveEvent}
                                className="zine-btn-ink px-5 py-2 text-xs font-semibold"
                              >
                                Resume Match [ENTER] ▸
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
          <div className="p-5 sm:p-6 flex flex-col gap-4 bg-[#F4F3EE]">
            {/* 4-Word Back Page Headline + Goal Bonus Stamp */}
            <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono text-[#E6E4DC]">BACK PAGE</div>
                <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  {previewHeadline}
                </div>
              </div>
              {playerGoals > 0 && (
                <span className="border border-[#F4F3EE] bg-[#F4F3EE] text-[#111111] px-2.5 py-1 font-mono text-xs font-bold animate-stamp-settle">
                  £{GOAL_BONUS_AMOUNT * playerGoals} GOAL BONUS
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-[#111111]">
              <div>
                <div className="text-[10px] font-mono text-[#9A9890]">FULL TIME</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {homeGoals} — {awayGoals}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-[#9A9890]">RATING</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {selection.status === 'reserve' ? '—' : playerRating.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-[#9A9890]">G / A</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {playerGoals} / {playerAssists}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-[#9A9890]">TRUST</div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {formatSigned(approvalDelta)}
                </div>
              </div>
            </div>

            {/* Aftertaste: Gaffer + Buddy */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="border border-[#111111] bg-[#E6E4DC] p-3">
                <div className="font-mono text-[10px] text-[#9A9890]">GAFFER</div>
                <p className="mt-1 font-medium">&ldquo;{gafferAftertaste}&rdquo;</p>
              </div>
              <div className="border border-[#111111] bg-[#E6E4DC] p-3">
                <div className="font-mono text-[10px] text-[#9A9890]">LOCKER CORRIDOR</div>
                <p className="mt-1 font-medium">{buddyReaction}</p>
              </div>
            </div>

            <section className="flex flex-col gap-2.5">
              <h2 className="text-[10px] font-mono font-bold text-[#9A9890]">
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
                      player={save.player}
                      ctx={buildCtx(postEvent, 90, false)}
                      onSelect={handleResolvePostChoice}
                    />
                  ))}
                </div>
              ) : (
                <div className="zine-inset p-3.5 flex flex-col gap-2 text-xs">
                  <AnimatedDieBox
                    finalRoll={postResolved.dice.roll}
                    rolling={rolling}
                    stampLabel={postResolved.dice.stampLabel}
                  />
                  {!rolling && (
                    <>
                      <div className="font-mono text-[10px] tabular-nums">
                        {formatDiceReceipt(postResolved.dice)}
                      </div>
                      <p className="text-sm">
                        <strong>{postResolved.dice.tierLabel.toUpperCase()}</strong> — {postResolved.outcome.text}
                      </p>
                    </>
                  )}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="text-[10px] font-mono font-bold text-[#9A9890]">
                AFTER THE WHISTLE — 4 OF 20 DRAWN (NON-REPEATING)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {postMatchChoices.map((dest) => {
                  const active = selectedDest?.id === dest.id;
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => {
                        playPencilTap(sfxEnabled);
                        setSelectedDest(dest);
                      }}
                      aria-pressed={active}
                      className={`border border-[#111111] p-3 text-left transition-colors ${
                        active ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {dest.tag && (
                          <span
                            className={`font-mono text-[9px] font-bold px-1 border ${
                              active
                                ? 'border-[#F4F3EE] bg-[#F4F3EE] text-[#111111]'
                                : 'border-[#111111] bg-[#111111] text-[#F4F3EE]'
                            }`}
                          >
                            {dest.tag}
                          </span>
                        )}
                        <span className="text-sm font-semibold">{dest.label}</span>
                      </div>
                      <div className={`text-[11px] mt-0.5 ${active ? 'text-[#E6E4DC]' : 'text-[#9A9890]'}`}>
                        {dest.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedDest && (
                <p className="text-xs font-medium text-[#111111]">
                  ▸ {selectedDest.outcomeText}
                </p>
              )}
            </section>

            <div className="border-t border-[#111111] pt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[11px] text-[#9A9890] max-w-[54ch]">
                {busRideSentence}
              </p>
              <button
                type="button"
                disabled={!postResolved || !selectedDest || rolling}
                onClick={handleFinish}
                className="zine-btn-ink px-6 py-2.5 text-sm font-semibold"
              >
                Return to Hub [ENTER] ▸
              </button>
            </div>
          </div>
        )}
      </main>

      <TeamSheetDrawer
        open={teamSheetOpen}
        fixture={fixture}
        player={save.player}
        selectionStatus={selection.status}
        onClose={() => setTeamSheetOpen(false)}
      />
    </div>
  );
}
