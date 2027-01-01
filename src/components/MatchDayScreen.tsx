import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_CLUBS,
  BITTER_RIVALRY_CHAOS_LINES,
  BUS_RIDE_HOME_SENTENCES,
  GENERIC_COMMENTARY,
  MATCH_PRE_RITUAL_GAFFER,
  TUNNEL_SENSORY_DETAILS,
  calculateMatchPressure,
  calculateMatchPressureDCAdjustment,
  evaluateTraitUnlock,
  formatSigned,
  generateSundayBackPage,
  generateTabloidHeadline,
  getChalkboardZoneFromEvent,
  getClubById,
  getEffectiveClubOvr,
  getHeatZone,
  getInjurySeverity,
  getMoodMatchCommentary,
  getRivalryTier,
  getSelectionInfo,
  getSquadTier,
  getTouchlineCameoConfig,
  pickAwayHotelChaosEvent,
  pickEventBySubtypes,
  resolveCallYourShotImpact,
  resolveDiceRoll,
  resolveStepUpSpeech,
  resolveTunnelMicChoice,
  shouldTriggerStepUp,
  sortLeagueTable,
  type CallYourShotResolution,
  type StepUpResolution,
} from '../game/engine';
import { isTitleDeciderMatch } from '../game/systems';
import {
  playBustBuzz,
  playCritFanfare,
  playCrowdSwell,
  playInjurySnap,
  playPencilTap,
  playStampThud,
  playTeletextTick,
  playTunnelRoar,
  playWhistle,
} from '../game/sound';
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
  SundayBackPageData,
  TunnelMicResult,
  TunnelMicTone,
} from '../game/types';
import {
  ChoiceButtonWithOdds,
  DiceResultPanel,
  useAnimatedRollDelay,
} from './DiceRollWidget';
import { TacticalChalkboard } from './match/TacticalChalkboard';
import { CallYourShotDice } from './match/CallYourShotDice';
import { PostMatchPhase } from './match/PostMatchPhase';
import { TunnelScreen } from './match/TunnelScreen';
import { TeletextTicker } from './match/TeletextTicker';
import { TunnelMic } from './match/TunnelMic';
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
    heatDelta?: number;
    fameDelta?: number;
    sundayBackPage?: SundayBackPageData;
    rushBackAggravated?: boolean;
    tunnelMicResult?: TunnelMicResult | null;
  }) => void;
}

interface CommentaryLine {
  minute: number;
  text: string;
  highlight?: 'event' | 'goal' | 'system';
}

type HeadspaceOption = {
  id: 'steady' | 'fired' | 'sharp';
  label: string;
  note: string;
  deltas: StatDeltas;
  bonusLabel: string;
  bonusValue: number;
};

const HEADSPACE_OPTIONS: HeadspaceOption[] = [
  {
    id: 'steady',
    label: 'Keep breathing slow',
    note: 'Steady hands on the first whistle (+1 roll bonus today).',
    deltas: { morale: 1 },
    bonusLabel: 'HEADSPACE STEADY',
    bonusValue: 1,
  },
  {
    id: 'fired',
    label: 'Stare at the tunnel floor',
    note: 'Tighter focus for duels and challenges (+1 roll bonus, -1 Stamina).',
    deltas: { form: 2, stamina: -1 },
    bonusLabel: 'HEADSPACE LOCKED',
    bonusValue: 1,
  },
  {
    id: 'sharp',
    label: 'Nod once at the marker',
    note: 'Rival edge — calm confidence before kickoff (+1 Trust).',
    deltas: { approval: 1 },
    bonusLabel: 'HEADSPACE EDGE',
    bonusValue: 1,
  },
];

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
  const playerTableRank = useMemo(() => {
    const sorted = sortLeagueTable(save.league ?? []);
    const idx = sorted.findIndex((row) => row.clubId === playerClub.id);
    return idx >= 0 ? idx + 1 : 99;
  }, [save.league, playerClub.id]);
  const isTitleDecider = isTitleDeciderMatch(fixture.competition, fixture.matchweek, playerTableRank);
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
  const [tunnelWalkedOut, setTunnelWalkedOut] = useState(false);
  const [tickerClearedMinute, setTickerClearedMinute] = useState<number | null>(null);
  const [lastMomentMinute, setLastMomentMinute] = useState(0);
  const [tunnelMicResult, setTunnelMicResult] = useState<TunnelMicResult | null>(null);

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
  const [matchHeatDelta, setMatchHeatDelta] = useState(0);
  const [matchFameDelta, setMatchFameDelta] = useState(0);
  const [ballisticoLanded, setBallisticoLanded] = useState(0);
  const [ballisticoBottled, setBallisticoBottled] = useState(0);
  const [rushBackAggravated, setRushBackAggravated] = useState(false);

  const cameoConfig = useMemo(
    () => getTouchlineCameoConfig(selection.status, save.player.injuryDays),
    [selection.status, save.player.injuryDays],
  );
  const isPlayerBallistico = getHeatZone(save.player.heat ?? 0) === 'BALLISTICO';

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

  const eventMinutesRef = useRef<number[]>(cameoConfig.eventMinutes);
  useEffect(() => {
    if (playThroughPain && canPlayHurt) {
      eventMinutesRef.current = [64, 84];
    } else {
      eventMinutesRef.current = cameoConfig.eventMinutes;
    }
  }, [playThroughPain, canPlayHurt, cameoConfig.eventMinutes]);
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
    impact?: CallYourShotResolution;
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

        const cameoMinute = cameoConfig.isCameo ? cameoConfig.entryMinute : 75;
        if (
          (selection.status === 'sub' || (playThroughPain && canPlayHurt)) &&
          next === cameoMinute &&
          !playerOnPitch
        ) {
          setPlayerOnPitch(true);
          triggerStamp('CAMEO ON', false);
          setCommentary((prev) => [
            ...prev,
            {
              minute: cameoMinute,
              text: `Touchline cameo (${cameoMinute}'): ${save.player.name} steps onto the grass — 15 minutes to steal the headlines.`,
              highlight: 'event',
            },
          ]);
        }

        if (
          eventMinutesRef.current.includes(next) &&
          !triggeredMinutesRef.current.has(next)
        ) {
          if (!playerOnPitch) setPlayerOnPitch(true);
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
    (choice: EventChoice, isBallistico = false, customCtx?: RollContext) => {
      if (!liveEvent) return;
      const rollCtx = customCtx ?? buildCtx(liveEvent, minute);
      const dice = resolveDiceRoll(save.player, choice, undefined, rollCtx);
      const outcome = choice.outcomes[dice.tier];
      const impact = resolveCallYourShotImpact({
        player: save.player,
        dice,
        outcome,
        isBallistico,
        isDerby,
      });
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

      setLiveResolved({ dice, outcome, traitNote, impact });
      accumulateEventDeltas({
        ...outcome.deltas,
        stamina: (outcome.deltas.stamina ?? 0) - impact.energyBurned,
      });
      setMatchHeatDelta((h) => h + impact.heatDelta);
      setMatchFameDelta((f) => f + impact.fameDelta);
      if (isBallistico) {
        if (dice.tier === 'critical_success' || dice.tier === 'success') {
          setBallisticoLanded((n) => n + 1);
        } else {
          setBallisticoBottled((n) => n + 1);
        }
      }
      if (playThroughPain && canPlayHurt && (dice.tier === 'critical_fail' || (outcome.deltas.injuryDays ?? 0) > 0)) {
        setRushBackAggravated(true);
      }

      const gDelta = outcome.deltas.goals ?? 0;
      const aDelta = outcome.deltas.assists ?? 0;
      const yDelta = outcome.deltas.yellowCards ?? 0;

      if (dice.roll === 20 || impact.stamp === 'SCREAMER' || impact.stamp === 'UNTOUCHABLE') {
        triggerStamp(impact.stamp, true);
        playCritFanfare(sfxEnabled);
        playCrowdSwell(sfxEnabled);
      } else if ((outcome.deltas.injuryDays ?? 0) > 0) {
        triggerStamp('STRAINED', true);
        playInjurySnap(sfxEnabled);
      } else if (impact.stampTone === 'red') {
        triggerStamp(impact.stamp, true);
        playBustBuzz(sfxEnabled);
      } else if (gDelta > 0) {
        triggerStamp('GOAL!', true);
        playCrowdSwell(sfxEnabled);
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
        setPlayerRating((r) => Math.min(10, +(r + (1.1 + impact.ratingBoost) * (stakesMult === 2 ? 1.2 : 1)).toFixed(1)));
        setApprovalDelta((d) => d + (5 + impact.approvalBoost) * stakesMult);
      } else if (dice.tier === 'success') {
        setPlayerRating((r) => Math.min(10, +(r + (0.5 + impact.ratingBoost) * (stakesMult === 2 ? 1.2 : 1)).toFixed(1)));
        setApprovalDelta((d) => d + (3 + impact.approvalBoost) * stakesMult);
      } else if (dice.tier === 'fail') {
        setPlayerRating((r) => Math.max(4, +(r - 0.3 * (stakesMult === 2 ? 1.3 : 1) + impact.ratingBoost).toFixed(1)));
        setApprovalDelta((d) => d + (-1 + impact.approvalBoost) * stakesMult);
      } else {
        setPlayerRating((r) => Math.max(4, +(r - 0.8 + impact.ratingBoost).toFixed(1)));
        setApprovalDelta((d) => d + (-4 + impact.approvalBoost) * stakesMult);
        if (playerIsHome) {
          setAwayGoals((g) => g + 1);
          setPitchPressure(12);
        } else {
          setHomeGoals((g) => g + 1);
          setPitchPressure(88);
        }
      }
    },
    [
      liveEvent,
      save.player,
      buildCtx,
      minute,
      isDerby,
      triggerRollAnim,
      isDecisiveModal,
      playThroughPain,
      canPlayHurt,
      triggerStamp,
      sfxEnabled,
      yellowsThisMatch,
      playerIsHome,
    ],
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

  const backPageData = useMemo<SundayBackPageData | null>(() => {
    if (phase !== 'POST_MATCH') return null;
    const totalHeatDelta = matchHeatDelta + (won ? 8 : drew ? 1 : -10) + (tunnelMicResult?.heatDelta ?? 0);
    const totalFameDelta =
      matchFameDelta + (playerGoals > 0 ? 4 : 1) + (isDerby ? 3 : 0) + (tunnelMicResult?.fameDelta ?? 0);
    const base = generateSundayBackPage({
      player: save.player,
      homeCode: homeClub.code,
      awayCode: awayClub.code,
      homeGoals,
      awayGoals,
      won,
      drew,
      isDerby,
      playerGoals,
      playerAssists,
      playerRating,
      playerPlayed: selection.status !== 'reserve' || (playThroughPain && canPlayHurt) || playerOnPitch,
      gotRed,
      ballisticoCallsLanded: ballisticoLanded,
      ballisticoCallsBottled: ballisticoBottled,
      stubsUsed: save.player.matchTicketStubs ?? [],
      fameDelta: totalFameDelta,
      heatDelta: totalHeatDelta,
      opponentName: oppClub.name,
    });
    const sortedBefore = sortLeagueTable(save.league);
    const posBefore = Math.max(1, sortedBefore.findIndex((r) => r.clubId === save.player.clubId) + 1);
    return {
      ...base,
      tunnelMicQuote: tunnelMicResult?.quote,
      tunnelMicTone: tunnelMicResult?.tone,
      leaguePosBefore: posBefore,
      leaguePosAfter: won ? Math.max(1, posBefore - 1) : drew ? posBefore : Math.min(20, posBefore + 1),
    };
  }, [
    phase,
    matchHeatDelta,
    matchFameDelta,
    won,
    drew,
    isDerby,
    playerGoals,
    playerAssists,
    playerRating,
    selection.status,
    playThroughPain,
    canPlayHurt,
    playerOnPitch,
    gotRed,
    ballisticoLanded,
    ballisticoBottled,
    save.player,
    save.league,
    homeClub.code,
    awayClub.code,
    homeGoals,
    awayGoals,
    oppClub.name,
    tunnelMicResult,
  ]);

  const handleFinish = useCallback(() => {
    playPencilTap(sfxEnabled);
    const preMatchStatuses: StatusId[] = [];
    if (bitterChaos?.status) preMatchStatuses.push(bitterChaos.status);
    if (stepUpResult?.statusGrant) preMatchStatuses.push(stepUpResult.statusGrant);
    if (stepUpResult?.bonusStatus) preMatchStatuses.push(stepUpResult.bonusStatus);
    const totalHeatDelta = matchHeatDelta + (won ? 8 : drew ? 1 : -10);
    const totalFameDelta = matchFameDelta + (playerGoals > 0 ? 4 : 1) + (isDerby ? 3 : 0);
    onCompleteMatchday({
      homeGoals,
      awayGoals,
      playerPlayed: selection.status !== 'reserve' || (playThroughPain && canPlayHurt) || playerOnPitch,
      playerGoals,
      playerAssists,
      playerRating: +playerRating.toFixed(1),
      approvalDelta,
      eventStatDeltas,
      postMatchDest: selectedDest,
      gotRed,
      unlockedTraitIds,
      clearedBottleJob,
      headlineOverride: backPageData?.headline ?? stepUpResult?.headline ?? previewHeadline,
      preMatchStatuses,
      teamMoraleDelta: stepUpResult?.moraleDelta ?? 0,
      heatDelta: totalHeatDelta,
      fameDelta: totalFameDelta,
      sundayBackPage: backPageData ?? undefined,
      rushBackAggravated: playThroughPain && canPlayHurt ? rushBackAggravated : undefined,
      tunnelMicResult,
    });
  }, [
    sfxEnabled,
    onCompleteMatchday,
    homeGoals,
    awayGoals,
    selection.status,
    playThroughPain,
    canPlayHurt,
    playerOnPitch,
    playerGoals,
    playerAssists,
    tunnelMicResult,
    playerRating,
    approvalDelta,
    eventStatDeltas,
    selectedDest,
    gotRed,
    unlockedTraitIds,
    clearedBottleJob,
    backPageData,
    previewHeadline,
    bitterChaos,
    stepUpResult,
    matchHeatDelta,
    matchFameDelta,
    won,
    drew,
    isDerby,
    rushBackAggravated,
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
        if (!tunnelWalkedOut) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setTunnelWalkedOut(true);
          }
          return;
        }
        if (!headspace && selection.status !== 'reserve') {
          if (e.key === '1') handlePickHeadspace(HEADSPACE_OPTIONS[0]);
          if (e.key === '2') handlePickHeadspace(HEADSPACE_OPTIONS[1]);
          if (e.key === '3') handlePickHeadspace(HEADSPACE_OPTIONS[2]);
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
        if ((e.key === 'Enter' || e.key === ' ') && !rolling && selectedDest && tunnelMicResult) {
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
    tunnelWalkedOut,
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
    tunnelMicResult,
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
  const livePressureAdj = useMemo(
    () =>
      calculateMatchPressureDCAdjustment({
        minute,
        scoreDiff: playerIsHome ? homeGoals - awayGoals : awayGoals - homeGoals,
        isAway: !playerIsHome,
        isDerby,
        rivalHeat: save.player.rivalHeat ?? 35,
      }),
    [minute, playerIsHome, homeGoals, awayGoals, isDerby, save.player.rivalHeat],
  );

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 sm:px-6 py-5 flex flex-col items-center justify-center">
      <main
        className={`sketch-modal w-full max-w-[1040px] text-[#161513] overflow-hidden relative ${
          shakeScreen ? 'animate-zine-shake' : ''
        }`}
      >
        {/* Inverted flash stamp overlay */}
        {flashStamp && (
          <div className="pointer-events-none absolute top-16 right-6 z-40 animate-zine-stamp border-2 border-[#f6f2e8] bg-[#161513] text-[#f6f2e8] px-4 py-1.5 font-hand text-2xl font-bold tracking-wider">
            {flashStamp}
          </div>
        )}

        {/* Scoreboard Header */}
        <header className="px-5 py-3.5 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-3 crt-surface">
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#e3dac6]">
              <span>
                {fixture.competition} / {fixture.dateLabel} / {fixture.kickoff} / WX: {weather}
              </span>
              {rivalryTier === 'BITTER' && (
                <span className="border border-[#f6f2e8] bg-[#f6f2e8] text-[#161513] px-1.5 py-0.5 font-bold">
                  [BITTER RIVALS]
                </span>
              )}
              {rivalryTier === 'MODERATE' && (
                <span className="border border-[#f6f2e8] px-1.5 py-0.5 font-bold">
                  [GRUDGE]
                </span>
              )}
              <span className="border border-[#57534a] px-1.5 py-0.5 font-bold">
                PRESSURE {pressureInfo.pressure}/10
              </span>
              {isRivalMatch && (
                <span className="border border-[#f6f2e8] px-1.5 py-0.5 font-bold">
                  RIVAL
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight crt-bloom-title">
              {homeClub.code} {homeGoals} — {awayGoals} {awayClub.code}
            </h1>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setTeamSheetOpen(true)}
              className="border border-[#f6f2e8] px-2.5 py-1 text-[10px] font-bold hover:bg-[#f6f2e8] hover:text-[#161513] transition-colors"
            >
              TEAM SHEET
            </button>
            <span className={phase === 'PRE_MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#57534a]'}>
              1. PRE
            </span>
            <span className={phase === 'MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#57534a]'}>
              2. MATCH
            </span>
            <span className={phase === 'POST_MATCH' ? 'underline underline-offset-4 font-bold' : 'text-[#57534a]'}>
              3. POST
            </span>
          </div>
        </header>

        {/* Active Statuses Strip (0.2 Buffs / Debuffs) */}
        {(save.player.activeStatuses ?? []).length > 0 && (
          <div className="px-5 py-1.5 border-b border-[#161513] bg-[#e3dac6] flex flex-wrap items-center gap-1.5 font-mono text-[9px]">
            <span className="font-bold text-[#57534a]">STATUS:</span>
            {(save.player.activeStatuses ?? []).map((st) => (
              <span
                key={st.id}
                className={`border border-[#161513] px-1.5 py-0.5 font-bold ${
                  st.kind === 'buff'
                    ? 'bg-[#161513] text-[#f6f2e8]'
                    : 'bg-[#f6f2e8] text-[#161513]'
                }`}
              >
                {st.label.toUpperCase()} ({st.daysLeft}D)
              </span>
            ))}
          </div>
        )}

        {/* PHASE 1: PRE-MATCH */}
        {phase === 'PRE_MATCH' && !tunnelWalkedOut && (
          <div className="p-5 sm:p-6 bg-[#f6f2e8]">
            <TunnelScreen
              fixture={fixture}
              player={save.player}
              homeClub={homeClub}
              awayClub={awayClub}
              selectionLabel={
                selection.blockedReason === 'suspended'
                  ? 'STANDS (SUSPENDED)'
                  : selection.blockedReason === 'injured'
                    ? 'STANDS (INJURED)'
                    : selection.status === 'starter'
                      ? 'STARTING XI'
                      : 'BENCH CAMEO'
              }
              weatherLabel={fixture.weather ?? 'DRY'}
              isDerby={isDerby}
              opponentScouting={
                oppClub.scoutingNote ??
                `${oppClub.name} (${oppEff.effectiveOvr} OVR · ${(oppClub.playstyle ?? 'BALANCED').replace('_', ' ')}) led by ${oppClub.manager ?? 'their boss'}.`
              }
              rivalCallout={
                save.player.rival && save.player.rival.clubId === oppClub.id
                  ? `${save.player.rival.name} starts opposite you — expect fireworks.`
                  : null
              }
              loadedStubs={save.player.matchTicketStubs ?? []}
              onWalkOut={() => {
                playTunnelRoar(sfxEnabled);
                setTunnelWalkedOut(true);
              }}
            />
          </div>
        )}

        {phase === 'PRE_MATCH' && tunnelWalkedOut && (
          <div className="p-5 sm:p-6 flex flex-col gap-4 bg-[#f6f2e8]">
            {/* Mandatory Bitter Rivalry Chaos Roll */}
            {bitterChaos && (
              <div className="border border-[#161513] bg-[#161513] text-[#f6f2e8] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span>
                  <strong className="bg-[#f6f2e8] text-[#161513] px-1 py-0.5 mr-1.5">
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
              <div className="border border-[#161513] bg-[#f6f2e8] px-3.5 py-2.5 flex flex-col gap-2 font-mono text-[10px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="bg-[#161513] text-[#f6f2e8] px-1 py-0.5 mr-1.5">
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
                      className="sketch-btn-primary px-2.5 py-1 text-[10px] font-bold"
                    >
                      ▸ Give the Rally Speech (COM Check)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStepUpChoice('quiet');
                        playPencilTap(sfxEnabled);
                      }}
                      className="sketch-btn px-2.5 py-1 text-[10px] font-bold"
                    >
                      Keep Your Head Down
                    </button>
                  </div>
                ) : stepUpChoice === 'quiet' ? (
                  <div className="text-[#57534a]">
                    You lace your boots in silence. Nobody looks up.
                  </div>
                ) : stepUpResult ? (
                  <div className="border-t border-[#161513] pt-1.5 text-[#161513]">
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
              <div className="border border-[#161513] bg-[#e3dac6] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span>
                  <strong className="bg-[#161513] text-[#f6f2e8] px-1 py-0.5 mr-1.5">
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
              <div className="border border-[#161513] bg-[#f6f2e8] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span>
                  <strong>[{injurySeverity}]</strong> {save.player.injuryDays}D left. Gamble: play hurt (-2 rolls, risk longer spell / +6 Trust &amp; Fired Up on goal).
                </span>
                <button
                  type="button"
                  onClick={() => setPlayThroughPain((p) => !p)}
                  className={playThroughPain ? 'sketch-btn-primary px-2.5 py-1 text-[10px] font-bold' : 'sketch-btn px-2.5 py-1 text-[10px] font-bold'}
                >
                  {playThroughPain ? '[x] PLAYING HURT' : '▸ PLAY THROUGH PAIN'}
                </button>
              </div>
            )}
            {/* Tight Pre-Match Ritual Card */}
            <div className="border border-[#161513] bg-[#e3dac6] p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 flex flex-col gap-1.5">
                <div className="font-mono text-[10px] text-[#57534a]">
                  PRE-MATCH RITUAL / {playerClub.stadium ?? 'HOME GROUND'}
                </div>
                <p className="text-xs leading-relaxed text-[#161513]">{tunnelDetail}</p>
                <div className="border-t border-[#161513] pt-2 mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">
                    Gaffer: &ldquo;{gafferRitual.line}&rdquo;
                  </span>
                  <span className="font-mono text-[10px] font-bold border border-[#161513] bg-[#f6f2e8] px-1.5 py-0.5">
                    {gafferRitual.label.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-[#161513] pt-2 md:pt-0 md:pl-4 flex flex-col justify-between font-mono text-[11px]">
                <div>
                  <div className="text-[10px] text-[#57534a]">VERDICT</div>
                  <div className="font-display text-2xl font-bold leading-none">{selection.label}</div>
                </div>
                <div className="text-[10px] text-[#161513] mt-1 tabular-nums">
                  SCORE {selection.score} / START {selection.starterThreshold} / TRUST {save.player.approval}
                </div>
              </div>
            </div>

            {selection.status !== 'reserve' && !headspace && (
              <div className="flex flex-col gap-2">
                <div className="font-mono text-[10px] font-bold text-[#57534a]">
                  TUNNEL HEADSPACE — PICK ONE [1/2/3]
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {HEADSPACE_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePickHeadspace(opt)}
                      className="sketch-btn p-3 text-left flex flex-col gap-1"
                    >
                      <span className="font-mono text-[10px] font-bold text-[#57534a]">[{idx + 1}]</span>
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="text-[11px] text-[#57534a]">{opt.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selection.status !== 'reserve' && headspace ? (
              <div className="flex flex-col gap-3">
                <TacticalChalkboard
                  zone="MIDFIELD"
                  minute={0}
                  pitchPressure={50}
                  tempo={tempo}
                  homeCode={homeClub.code}
                  awayCode={awayClub.code}
                  isDerby={isDerby}
                  isBallistico={isPlayerBallistico}
                  momentTitle={cameoConfig.banner}
                />
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold">{preEvent.title}</h2>
                  <span className="font-mono text-[10px] font-bold">
                    {headspace.bonusLabel} +{headspace.bonusValue}
                  </span>
                </div>
                {!preResolved ? (
                  <>
                    <p className="text-sm text-[#161513] max-w-[68ch]">{preEvent.description}</p>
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
                  <DiceResultPanel
                    dice={preResolved.dice}
                    text={preResolved.outcome.text}
                    rolling={rolling}
                    sfxEnabled={sfxEnabled}
                  />
                )}
              </div>
            ) : selection.status === 'reserve' ? (
              <TacticalChalkboard
                zone="DEFENSE"
                minute={0}
                pitchPressure={35}
                tempo={tempo}
                homeCode={homeClub.code}
                awayCode={awayClub.code}
                isDerby={isDerby}
                isBallistico={isPlayerBallistico}
                momentTitle={cameoConfig.banner}
              />
            ) : null}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={(selection.status !== 'reserve' && !preResolved) || rolling}
                onClick={() => {
                  playWhistle(sfxEnabled);
                  setPhase('MATCH');
                }}
                className="sketch-btn-primary px-6 py-2.5 text-sm font-semibold"
              >
                Kickoff Match [ENTER] ▸
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: LIVE MATCH WINDOW */}
        {phase === 'MATCH' && (
          <div className="p-5 sm:p-6 flex flex-col gap-3.5 bg-[#f6f2e8]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="font-display text-5xl font-bold tabular-nums min-w-[74px]">
                  {minute}&apos;
                </div>
                <div className="text-xs">
                  <div className="font-bold text-[#161513] flex items-center gap-2">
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
                      className={`font-mono text-[10px] px-1.5 py-0.5 border border-[#161513] ${
                        tempo === 'HEATED'
                          ? 'bg-[#161513] text-[#f6f2e8]'
                          : tempo === 'TIGHT'
                            ? 'bg-[#e3dac6] text-[#161513]'
                            : 'bg-[#f6f2e8] text-[#57534a]'
                      }`}
                    >
                      TEMPO: {tempo}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#57534a] tabular-nums">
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
                  className="sketch-btn-primary px-3 py-1.5 text-xs font-semibold"
                >
                  {nextKeyMinute !== undefined ? 'Next Key Moment ▸' : 'Skip to FT ▸'}
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  disabled={liveEvent !== null}
                  className="sketch-btn px-3 py-1.5 text-xs font-semibold"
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
                        ? 'sketch-btn-primary px-2.5 py-1.5 font-mono text-[11px] font-bold'
                        : 'sketch-btn px-2.5 py-1.5 font-mono text-[11px] font-semibold'
                    }
                  >
                    {s.label}
                  </button>
                ))}
                {selection.status === 'reserve' && (
                  <button
                    type="button"
                    onClick={() => setMinute(90)}
                    className="sketch-btn px-3 py-1.5 text-xs font-semibold"
                  >
                    Full Time
                  </button>
                )}
              </div>
            </div>

            {/* Pitch Pressure Bar with live Clutch DC indicator */}
            <div className="border border-[#161513] bg-[#e3dac6] px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#161513] mb-1">
                <span>{homeClub.code} BOX</span>
                <span className="font-bold">
                  {livePressureAdj.label}
                  {livePressureAdj.dcBonus > 0 ? ` (DC +${livePressureAdj.dcBonus})` : ''}
                </span>
                <span>{awayClub.code} BOX</span>
              </div>
              <div className="relative h-5 w-full flex items-center">
                <svg viewBox="0 0 600 20" className="w-full h-5" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="0" y1="10" x2="600" y2="10" stroke="#161513" strokeWidth="1" strokeDasharray="6 4" />
                  <line x1="300" y1="2" x2="300" y2="18" stroke="#161513" strokeWidth="1" />
                  <rect x="0" y="3" width="22" height="14" fill="none" stroke="#161513" strokeWidth="1" />
                  <rect x="578" y="3" width="22" height="14" fill="none" stroke="#161513" strokeWidth="1" />
                </svg>
                <span
                  aria-label={`Ball pressure ${pitchPressure}%`}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#161513] border border-[#f6f2e8] animate-ball-pulse transition-all duration-200"
                  style={{ left: `${pitchPressure}%` }}
                />
              </div>
            </div>

            {/* Live Tactical Chalkboard */}
            <TacticalChalkboard
              zone={getChalkboardZoneFromEvent(liveEvent, pitchPressure)}
              minute={minute}
              pitchPressure={pitchPressure}
              tempo={tempo}
              homeCode={homeClub.code}
              awayCode={awayClub.code}
              isDerby={isDerby}
              isBallistico={isPlayerBallistico}
              momentTitle={cameoConfig.banner}
            />

            {/* Match Clock Bar */}
            <div className="h-2 w-full border border-[#161513] bg-[#f6f2e8] overflow-hidden">
              <div
                className="h-full bg-[#161513] transition-all duration-150"
                style={{ width: `${(minute / 90) * 100}%` }}
              />
            </div>

            {/* Streaming Commentary Feed */}
            <div
              ref={feedRef}
              className="h-44 overflow-y-auto border-2 border-[#161513] bg-[#f6f2e8] p-3 flex flex-col gap-1.5 text-xs sm:text-sm"
              aria-live="polite"
            >
              {commentary.map((line, idx) => (
                <div
                  key={`${line.minute}-${idx}`}
                  className={`flex gap-3 ${
                    line.highlight === 'goal'
                      ? 'font-bold text-[#161513] underline underline-offset-2'
                      : line.highlight === 'event' || line.highlight === 'system'
                        ? 'font-semibold text-[#161513]'
                        : 'text-[#57534a]'
                  }`}
                >
                  <span className="font-mono tabular-nums text-[11px] w-8 shrink-0 pt-0.5 font-bold">
                    {line.minute}&apos;
                  </span>
                  <span>{line.text}</span>
                </div>
              ))}
            </div>

            {/* Mid-Match Teletext Broadcast Ticker + Tactical Chalkboard Event Popup */}
            {liveEvent && tickerClearedMinute !== minute && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Live Teletext Broadcast Feed"
              >
                <div className="w-full max-w-[660px]">
                  <TeletextTicker
                    fromMinute={Math.max(1, lastMomentMinute)}
                    toMinute={minute}
                    homeCode={homeClub.code}
                    awayCode={awayClub.code}
                    homeGoals={homeGoals}
                    awayGoals={awayGoals}
                    weather={fixture.weather ?? 'DRY'}
                    instant={speed === 4}
                    onTickSfx={() => playTeletextTick(sfxEnabled)}
                    onComplete={() => {
                      playCrowdSwell(sfxEnabled, isDecisiveModal ? 'high' : 'low');
                      setLastMomentMinute(minute);
                      setTickerClearedMinute(minute);
                    }}
                  />
                </div>
              </div>
            )}

            {liveEvent && tickerClearedMinute === minute && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="live-event-title"
              >
                <div className="sketch-modal w-full max-w-[720px] max-h-[92vh] overflow-y-auto text-[#161513] animate-reveal-up">
                  <div
                    className={`px-5 py-3 flex items-center justify-between font-mono text-xs crt-surface ${
                      isDecisiveModal
                        ? 'bg-[#9e1b1b] text-[#f6f2e8] border-b-2 border-[#161513] crt-bloom-red'
                        : 'bg-[#161513] text-[#f6f2e8]'
                    }`}
                  >
                    <span className="font-bold crt-bloom-ink">
                      {isDecisiveModal ? '[!] DECISIVE MOMENT' : 'MATCH MOMENT'} · {minute}&apos;
                    </span>
                    <span className="font-bold crt-bloom-ink">
                      {homeClub.code} {homeGoals} — {awayGoals} {awayClub.code}
                    </span>
                  </div>

                  {isDecisiveModal && (
                    <div className="w-full bg-[#161513] text-[#f6f2e8] px-5 py-1.5 font-mono text-[10px] font-bold border-b border-[#161513]">
                      DOUBLE STAKES: Manager Trust, Heat, and Rating swing harder on this roll.
                    </div>
                  )}

                  <div className="p-4 sm:p-5 flex flex-col gap-3 bg-[#f6f2e8]">
                    <TacticalChalkboard
                      zone={getChalkboardZoneFromEvent(liveEvent, pitchPressure)}
                      minute={minute}
                      pitchPressure={pitchPressure}
                      tempo={tempo}
                      homeCode={homeClub.code}
                      awayCode={awayClub.code}
                      isDerby={isDerby}
                      isBallistico={isPlayerBallistico}
                      momentTitle={liveEvent.title}
                    />
                    <h2 id="live-event-title" className="font-display text-3xl font-bold leading-none">
                      {liveEvent.title}
                    </h2>
                    {!liveResolved && <p className="text-sm leading-snug">{liveEvent.description}</p>}

                    <CallYourShotDice
                      choices={liveEvent.choices}
                      player={save.player}
                      baseCtx={buildCtx(liveEvent, minute)}
                      stubs={save.player.matchTicketStubs ?? []}
                      rolling={rolling}
                      sfxEnabled={sfxEnabled}
                      resolved={
                        liveResolved
                          ? {
                              dice: liveResolved.dice,
                              text: liveResolved.outcome.text,
                              traitNote: liveResolved.traitNote,
                              impact: liveResolved.impact,
                            }
                          : null
                      }
                      onSelectChoice={(choice, isBallistico, ctx) =>
                        handleResolveLiveChoice(choice, isBallistico, ctx)
                      }
                      onContinue={handleResumeAfterLiveEvent}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PHASE 3: POST-MATCH (Step A: Tunnel Mic -> Step B: Printed Sunday Back Page) */}
        {phase === 'POST_MATCH' && !tunnelMicResult && (
          <div className="p-5 sm:p-6 bg-[#f6f2e8]">
            <TunnelMic
              opponentName={oppClub.name}
              won={won}
              drew={drew}
              playerGoals={playerGoals}
              onSelectTone={(tone: TunnelMicTone) => {
                const res = resolveTunnelMicChoice({
                  tone,
                  won,
                  drew,
                  isDerby,
                  playerGoals,
                  opponentName: oppClub.name,
                });
                playStampThud(sfxEnabled);
                setTunnelMicResult(res);
              }}
            />
          </div>
        )}

        {phase === 'POST_MATCH' && tunnelMicResult && (
          <PostMatchPhase
            player={save.player}
            clubName={playerClub.name}
            backPageData={backPageData}
            homeGoals={homeGoals}
            awayGoals={awayGoals}
            won={won}
            drew={drew}
            isDerby={isDerby}
            isRivalMatch={isRivalMatch}
            gotRed={gotRed}
            playerGoals={playerGoals}
            playerAssists={playerAssists}
            playerRating={playerRating}
            playerOnPitch={playerOnPitch}
            isReserve={selection.status === 'reserve'}
            approvalDelta={approvalDelta}
            eventStatDeltas={eventStatDeltas}
            gafferAftertaste={gafferAftertaste}
            buddyReaction={buddyReaction}
            busRideSentence={busRideSentence}
            postEvent={postEvent}
            postEventCtx={buildCtx(postEvent, 90, false)}
            postResolved={postResolved}
            selectedDest={selectedDest}
            rolling={rolling}
            sfxEnabled={sfxEnabled}
            onResolvePostChoice={handleResolvePostChoice}
            onSelectDest={setSelectedDest}
            onFinish={handleFinish}
          />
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
