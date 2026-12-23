/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CareerHub } from './components/CareerHub';
import { CasinoModal } from './components/CasinoModal';
import { CityMapModal } from './components/CityMapModal';
import { ColdOpenScreen } from './components/ColdOpenScreen';
import { FixturesScreen } from './components/FixturesScreen';
import { GodotFilesModal } from './components/GodotFilesModal';
import { LeagueTableScreen } from './components/LeagueTableScreen';
import { MainMenu } from './components/MainMenu';
import { MatchDayScreen } from './components/MatchDayScreen';
import { OffPitchPopup } from './components/OffPitchPopup';
import { OptionsModal } from './components/OptionsModal';
import { PlayerCreation } from './components/PlayerCreation';
import { RetirementScreen } from './components/RetirementScreen';
import { RpsModal } from './components/RpsModal';
import { TransferWindowModal } from './components/TransferWindowModal';
import { VerdictScreen } from './components/VerdictScreen';
import {
  ALL_EVENTS,
  RECOVERY_LOG_LINE,
  WEEKS_PER_SEASON,
  applyDeltasToPlayer,
  applyOffPitchPopupResult,
  applyTransferOffer,
  askBuddyForLoan,
  createNewCareer,
  cycleDailyNews,
  hasSavedCareer,
  leakPressQuote,
  loadCareerFromStorage,
  loadOptionsFromStorage,
  normalizeInjuryState,
  pawnPlayerItem,
  performEveningStayIn,
  performGroceries,
  performMorningTraining,
  performNightTrainer,
  performSkipMorningTraining,
  pickEventBySubtypes,
  pickEventForLocation,
  pickNextDueFollowUp,
  purchaseOrEquipItem,
  recordCompletedFixture,
  refreshDailyNews,
  repayPlayerLoan,
  saveCareerToStorage,
  saveOptionsToStorage,
  takeLenderAdvance,
} from './game/engine';
import { formatCalendarDate, getFixtureOnDay, getNextUpcomingFixture } from './game/fixtures';
import { pickEventWithWeekCooldown } from './game/matchOptions';
import {
  applyCasinoHandToPlayer,
  applyRpsResultToPlayer,
  shouldTriggerRpsChallenge,
} from './game/minigames';
import { playPaperTick, playPencilTap, playStampThud, unlockAudio } from './game/sound';
import type {
  CityLocationId,
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  GameEvent,
  GameOptions,
  OriginTraitId,
  Position,
  PostMatchDestination,
  PressTone,
  SaveData,
  Screen,
  StatDeltas,
  StatusId,
  TransferOffer,
} from './game/types';

export default function App() {
  const [screen, setScreen] = useState<Screen>('MAIN_MENU');
  const [save, setSave] = useState<SaveData | null>(null);
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedCareer());
  const [options, setOptions] = useState<GameOptions>(() => loadOptionsFromStorage());
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [godotModalOpen, setGodotModalOpen] = useState(false);
  const [cityMapOpen, setCityMapOpen] = useState(false);
  const [casinoOpen, setCasinoOpen] = useState(false);
  const [rpsOpen, setRpsOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [popupEvent, setPopupEvent] = useState<GameEvent | null>(null);
  const [popupAdvancesDay, setPopupAdvancesDay] = useState(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onFirstGesture = () => unlockAudio();
    window.addEventListener('pointerdown', onFirstGesture, { once: true });
    window.addEventListener('keydown', onFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  const sfxEnabled = Boolean(options.sfxEnabled);

  useEffect(() => {
    if (screen === 'MAIN_MENU' || screen === 'EXIT') {
      document.body.dataset.state = 'title';
    } else if (screen === 'RETIREMENT' || screen === 'VERDICT') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const triggerSavedFlash = useCallback(() => {
    setSavedFlash(true);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setSavedFlash(false), 750);
  }, []);

  const commitSave = useCallback(
    (next: SaveData) => {
      setSave(next);
      saveCareerToStorage(next);
      setHasSave(true);
      triggerSavedFlash();
    },
    [triggerSavedFlash],
  );

  const handleOptionsChange = (next: GameOptions) => {
    setOptions(next);
    saveOptionsToStorage(next);
  };

  const handleToggleSfx = () => {
    const next = { ...options, sfxEnabled: !options.sfxEnabled };
    handleOptionsChange(next);
    if (next.sfxEnabled) playPencilTap(true);
  };

  const handleStartCreation = useCallback(() => {
    setStatusBanner('');
    playPaperTick(sfxEnabled);
    setScreen('CREATION');
  }, [sfxEnabled]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      handleStartCreation();
    }
  }, [handleStartCreation]);

  useEffect(() => {
    if (screen !== 'MAIN_MENU' || godotModalOpen || optionsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStartCreation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, godotModalOpen, optionsOpen, handleStartCreation]);

  const handleCreateCareer = (
    name: string,
    position: Position,
    clubId: string,
    originTraitId: OriginTraitId,
  ) => {
    const next = createNewCareer(name, position, clubId, Math.random, originTraitId);
    commitSave(next);
    playStampThud(sfxEnabled);
    setScreen('COLD_OPEN');
  };

  const handleCompleteColdOpen = (deltas: StatDeltas, note: string) => {
    if (!save) return;
    const updatedPlayer = {
      ...applyDeltasToPlayer(save.player, deltas),
      coldOpenCompleted: true,
    };
    const next: SaveData = {
      ...save,
      player: updatedPlayer,
      log: [
        {
          season: save.player.season,
          week: save.player.week,
          dayLabel: formatCalendarDate(save.player.dayIndex),
          age: save.player.age,
          kind: 'system',
          summary: `Trial complete: ${note}`,
        },
        ...save.log,
      ],
    };
    commitSave(next);
    playPaperTick(sfxEnabled);
    setStatusBanner(`Scholar form signed. Morning training starts on Pitch Three.`);
    setScreen('HUB');
  };

  const handleLoadGame = () => {
    const loaded = loadCareerFromStorage();
    if (!loaded) {
      setHasSave(false);
      return;
    }
    setSave(loaded);
    playPaperTick(sfxEnabled);
    setStatusBanner('Loaded saved career.');
    if (loaded.pendingVerdict) {
      setScreen('VERDICT');
    } else if (!loaded.player.coldOpenCompleted && loaded.player.appearances === 0 && loaded.player.dayIndex === 0) {
      setScreen('COLD_OPEN');
    } else {
      setScreen('HUB');
    }
  };

  const handleSave = () => {
    if (!save) return;
    commitSave(save);
    playStampThud(sfxEnabled);
    setStatusBanner(`Saved on ${formatCalendarDate(save.player.dayIndex)}.`);
  };

  const handleAttendMorning = () => {
    if (!save) return;
    const res = performMorningTraining(save);
    commitSave(res.save);
    playPencilTap(sfxEnabled);
    setStatusBanner(res.summary);
    if (res.event) {
      setPopupAdvancesDay(false);
      setPopupEvent(res.event);
    }
  };

  const handleSkipMorning = () => {
    if (!save) return;
    const res = performSkipMorningTraining(save);
    commitSave(res.save);
    playStampThud(sfxEnabled);
    setStatusBanner(res.summary);
  };

  const handleEveningGroceries = () => {
    if (!save) return;
    const res = performGroceries(save);
    commitSave(res.save);
    playPaperTick(sfxEnabled);
    setStatusBanner(res.summary);
  };

  const handleEveningNightTrainer = (stat: 'passing' | 'shooting' | 'pace') => {
    if (!save) return;
    const res = performNightTrainer(save, stat);
    commitSave(res.save);
    playStampThud(sfxEnabled);
    setStatusBanner(res.summary);
  };

  const handleEveningStayIn = (cleanBoots: boolean) => {
    if (!save) return;
    const res = performEveningStayIn(save, cleanBoots);
    commitSave(res.save);
    playPaperTick(sfxEnabled);
    setStatusBanner(res.summary);
  };

  const handleVisitLocation = (locationId: CityLocationId) => {
    if (!save) return;
    setCityMapOpen(false);
    playPaperTick(sfxEnabled);
    // 25% chance during Explore to meet a Street RPS hustler
    if (shouldTriggerRpsChallenge()) {
      setRpsOpen(true);
      setStatusBanner('Alley hustler blocks the pavement — best-of-3 RPS challenge.');
      return;
    }
    const picked = pickEventWithWeekCooldown({
      allEvents: ALL_EVENTS,
      predicate: (ev) => ev.location === locationId && !ev.awayOnly && !ev.followUpOnly,
      lastSeenWeek: save.lastSeenWeek ?? {},
      currentWeek: save.player.week,
    });
    commitSave({ ...save, lastSeenWeek: picked.nextLastSeenWeek });
    setPopupAdvancesDay(true);
    setPopupEvent(picked.event);
  };

  const handleCasinoHandSettled = (payload: {
    payoutDelta: number;
    winStreak: number;
    sessionLoss: number;
  }): { notes: string[]; tabloidHeadline?: string } => {
    if (!save) return { notes: [] };
    const nextFix = getNextUpcomingFixture(save.fixtures, save.player.dayIndex);
    const rivalryTier = nextFix?.rivalryTier ?? 'NEUTRAL';
    const res = applyCasinoHandToPlayer(
      save.player,
      payload.payoutDelta,
      payload.winStreak,
      payload.sessionLoss,
      rivalryTier,
    );
    const nextWire = res.tabloidHeadline
      ? [
          {
            id: `wire_casino_${save.player.dayIndex}_${Date.now()}`,
            dayLabel: formatCalendarDate(save.player.dayIndex),
            matchweek: save.player.week,
            tag: 'PRESS' as const,
            headline: res.tabloidHeadline,
          },
          ...(save.leagueWire ?? []),
        ].slice(0, 12)
      : save.leagueWire ?? [];
    commitSave({
      ...save,
      player: res.player,
      leagueWire: nextWire,
      log:
        res.notes.length > 0
          ? [
              {
                season: save.player.season,
                week: save.player.week,
                dayLabel: formatCalendarDate(save.player.dayIndex),
                age: save.player.age,
                kind: 'event',
                summary: res.notes[0],
              },
              ...save.log,
            ]
          : save.log,
    });
    if (res.notes.length > 0) setStatusBanner(res.notes[0]);
    return { notes: res.notes, tabloidHeadline: res.tabloidHeadline };
  };

  const handleCompleteRps = (winner: 'PLAYER' | 'HUSTLER', stake: number) => {
    if (!save) return;
    setRpsOpen(false);
    const res = applyRpsResultToPlayer(save.player, winner, stake);
    commitSave({
      ...save,
      player: {
        ...res.player,
        morningDone: false,
        dayIndex: save.player.dayIndex + 1,
        week: Math.min(WEEKS_PER_SEASON, Math.floor((save.player.dayIndex + 1) / 7) + 1),
      },
      log: [
        {
          season: save.player.season,
          week: save.player.week,
          dayLabel: formatCalendarDate(save.player.dayIndex),
          age: save.player.age,
          kind: 'event',
          summary: res.summary,
        },
        ...save.log,
      ],
    });
    setStatusBanner(res.summary);
  };

  const handlePurchaseOrEquip = (itemId: string): { ok: boolean; message: string } => {
    if (!save) return { ok: false, message: 'No active career.' };
    const res = purchaseOrEquipItem(save, itemId);
    if (res.ok) {
      commitSave(res.save);
      playStampThud(sfxEnabled);
      setStatusBanner(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const handlePawnItem = (itemId: string): { ok: boolean; message: string } => {
    if (!save) return { ok: false, message: 'No active career.' };
    const res = pawnPlayerItem(save, itemId);
    if (res.ok) {
      commitSave(res.save);
      setStatusBanner(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const handleAskBuddyLoan = (amount: number) => {
    if (!save) return { ok: false, roll: 0, total: 0, dc: 12, message: 'No active career.' };
    const res = askBuddyForLoan(save, amount);
    commitSave(res.save);
    setStatusBanner(res.message);
    return { ok: res.ok, roll: res.roll, total: res.total, dc: res.dc, message: res.message };
  };

  const handleTakeLenderAdvance = (amount: number, interestPct: number) => {
    if (!save) return { ok: false, message: 'No active career.' };
    const res = takeLenderAdvance(save, amount, interestPct);
    if (res.ok) {
      commitSave(res.save);
      setStatusBanner(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const handleRepayLoan = (loanId: string) => {
    if (!save) return { ok: false, message: 'No active career.' };
    const res = repayPlayerLoan(save, loanId);
    if (res.ok) {
      commitSave(res.save);
      setStatusBanner(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const handleLeakQuote = (tone: PressTone) => {
    if (!save) return { headline: '' };
    const res = leakPressQuote(save, tone);
    commitSave(res.save);
    setStatusBanner(`Wire updated: ${res.headline}`);
    return { headline: res.headline };
  };

  const handleSimToMatch = () => {
    if (!save) return;
    const nextFix = getNextUpcomingFixture(save.fixtures, save.player.dayIndex);
    if (!nextFix) return;

    let cursor = save.player.dayIndex;
    let triggeredPopup: GameEvent | null = null;
    let nextLastSeenWeek = { ...(save.lastSeenWeek ?? {}) };
    while (cursor < nextFix.dayIndex) {
      cursor += 1;
      if (cursor < nextFix.dayIndex && Math.random() * 100 < options.offPitchChancePct * 0.5) {
        const picked = pickEventWithWeekCooldown({
          allEvents: ALL_EVENTS,
          subtypes: ['goofy', 'home', 'party', 'explore'],
          predicate: (ev) => !ev.quiet && !ev.awayOnly && !ev.followUpOnly,
          lastSeenWeek: nextLastSeenWeek,
          currentWeek: Math.min(WEEKS_PER_SEASON, Math.floor(cursor / 7) + 1),
        });
        triggeredPopup = picked.event;
        nextLastSeenWeek = picked.nextLastSeenWeek;
        break;
      }
    }

    const daysSkipped = Math.max(0, cursor - save.player.dayIndex);
    const injRes = normalizeInjuryState(save.player, daysSkipped > 0 ? -daysSkipped : 0);
    const nextWeek = Math.min(WEEKS_PER_SEASON, Math.floor(cursor / 7) + 1);
    let nextSave: SaveData = refreshDailyNews({
      ...save,
      lastSeenWeek: nextLastSeenWeek,
      player: {
        ...injRes.player,
        dayIndex: cursor,
        week: nextWeek,
        morningDone: false,
      },
      log: injRes.cleared
        ? [
            {
              season: save.player.season,
              week: nextWeek,
              dayLabel: formatCalendarDate(cursor),
              age: save.player.age,
              kind: 'system',
              summary: RECOVERY_LOG_LINE,
            },
            ...save.log,
          ]
        : save.log,
    });

    // Trigger due multi-stage follow-up consequence chain if queued
    const dueFollowUp = pickNextDueFollowUp(nextSave);
    if (dueFollowUp) {
      triggeredPopup = dueFollowUp.event;
      nextSave = { ...nextSave, followUpQueue: dueFollowUp.remainingQueue };
    }

    commitSave(nextSave);
    playPaperTick(sfxEnabled);

    if (triggeredPopup) {
      setPopupAdvancesDay(false);
      setPopupEvent(triggeredPopup);
      setStatusBanner(
        dueFollowUp
          ? `Follow-up echo: ${dueFollowUp.reason}`
          : `Sim paused on ${formatCalendarDate(cursor)} — brief detour on the way.`,
      );
    } else if (injRes.cleared) {
      setStatusBanner(RECOVERY_LOG_LINE);
    } else {
      setStatusBanner(`Matchday: ${nextFix.competition} (${nextFix.dateLabel}).`);
    }
  };

  const handleCompletePopup = (
    choice: EventChoice | null,
    dice: DiceBreakdown | null,
    outcome: EventOutcome,
  ) => {
    if (!save || !popupEvent) return;
    const tier = dice ? dice.tier : 'success';
    const next = applyOffPitchPopupResult(
      save,
      popupEvent,
      tier,
      outcome.deltas,
      outcome.log,
      dice?.roll,
      popupAdvancesDay,
      choice ?? undefined,
    );
    commitSave(next);
    setPopupEvent(null);
    setPopupAdvancesDay(false);
    playPaperTick(sfxEnabled);
    setStatusBanner(
      popupEvent.quiet
        ? `${popupEvent.title} — quiet moment noted.`
        : `${popupEvent.title} resolved (${dice?.tierLabel ?? 'Quiet'}).`,
    );
  };

  const handleCompleteMatchday = (payload: {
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
  }) => {
    if (!save) return;
    const fixture = getFixtureOnDay(save.fixtures, save.player.dayIndex);
    if (!fixture) return;
    const res = recordCompletedFixture(
      save,
      fixture,
      payload.homeGoals,
      payload.awayGoals,
      payload.playerPlayed,
      payload.playerGoals,
      payload.playerAssists,
      payload.playerRating,
      payload.approvalDelta,
      payload.postMatchDest,
      Math.random,
      payload.eventStatDeltas,
      {
        gotRed: payload.gotRed,
        unlockedTraitIds: payload.unlockedTraitIds,
        clearedBottleJob: payload.clearedBottleJob,
        headlineOverride: payload.headlineOverride,
        preMatchStatuses: payload.preMatchStatuses,
        teamMoraleDelta: payload.teamMoraleDelta,
      },
    );
    const savedWithPools: SaveData = {
      ...res.save,
      lastSeenWeek: {
        ...(save.lastSeenWeek ?? {}),
        ...(payload.lastSeenWeekUpdates ?? {}),
      },
      lastHeadspaceIds: payload.usedHeadspaceIds ?? save.lastHeadspaceIds ?? [],
      lastPostMatchOptionIds: payload.usedPostMatchOptionIds ?? save.lastPostMatchOptionIds ?? [],
    };
    commitSave(savedWithPools);
    playStampThud(sfxEnabled);

    if (res.seasonFinished) {
      setStatusBanner(
        `Season ${res.seasonFinished.season} complete — finished #${res.seasonFinished.finishPosition} (${res.seasonFinished.points} pts).`,
      );
      if (res.retired) {
        setScreen('RETIREMENT');
      } else if (res.save.pendingVerdict) {
        setScreen('VERDICT');
      } else {
        setScreen('HUB');
      }
    } else {
      setStatusBanner(`Full time (${payload.homeGoals}-${payload.awayGoals}) — matchday logged.`);
      setScreen(res.retired ? 'RETIREMENT' : 'HUB');
      if (!res.retired && payload.openCasinoAfter) {
        setCasinoOpen(true);
      }
    }
  };

  const handlePickTransfer = (offer: TransferOffer) => {
    if (!save) return;
    const next = applyTransferOffer(save, offer);
    commitSave(next);
    playStampThud(sfxEnabled);
    setStatusBanner(
      offer.kind === 'stay'
        ? `Extended stay signed. Season ${next.player.season} fixtures generated.`
        : `Signed for ${offer.title}. Season ${next.player.season} fixtures generated.`,
    );
  };

  const handleRetire = () => {
    if (!save) return;
    const next: SaveData = {
      ...save,
      log: [
        {
          season: save.player.season,
          week: save.player.week,
          dayLabel: formatCalendarDate(save.player.dayIndex),
          age: save.player.age,
          kind: 'system',
          summary: `Retired manually at age ${save.player.age}.`,
        },
        ...save.log,
      ],
    };
    commitSave(next);
    setScreen('RETIREMENT');
  };

  const handleCycleNews = () => {
    if (!save) return;
    commitSave(cycleDailyNews(save));
    playPaperTick(sfxEnabled);
  };

  const handleResetToMenu = () => {
    setSave(null);
    setPopupEvent(null);
    setPopupAdvancesDay(false);
    setCityMapOpen(false);
    setStatusBanner('');
    setHasSave(hasSavedCareer());
    setScreen('MAIN_MENU');
  };

  const activeFixture = save ? getFixtureOnDay(save.fixtures, save.player.dayIndex) : null;
  const showTransferModal =
    screen === 'HUB' &&
    save !== null &&
    !save.pendingVerdict &&
    save.pendingSeasonSummary !== null &&
    save.pendingSeasonSummary !== undefined &&
    (save.pendingTransferOffers ?? []).length > 0;

  return (
    <>
      {screen === 'MAIN_MENU' && (
        <MainMenu
          hasSave={hasSave}
          onNewGame={handleStartCreation}
          onLoadGame={handleLoadGame}
          onOpenOptions={() => setOptionsOpen(true)}
          onExit={() => setScreen('EXIT')}
          onOpenGodotFiles={() => setGodotModalOpen(true)}
        />
      )}

      {screen === 'EXIT' && (
        <div className="min-h-screen w-full pitch-backdrop flex items-center justify-center p-6">
          <div className="zine-modal max-w-md w-full p-8 text-center text-[#111111]">
            <h1 className="font-display text-4xl font-bold mb-2">FULL TIME</h1>
            <p className="text-sm text-[#9A9890] mb-6">
              Session closed. Safe to close this tab or head back to the programme menu.
            </p>
            <button
              type="button"
              onClick={() => setScreen('MAIN_MENU')}
              className="zine-btn-ink px-6 py-2.5 text-sm font-semibold"
            >
              Return to Main Menu
            </button>
          </div>
        </div>
      )}

      {screen === 'CREATION' && (
        <PlayerCreation
          onBack={() => setScreen('MAIN_MENU')}
          onCreate={handleCreateCareer}
          sfxEnabled={sfxEnabled}
        />
      )}

      {screen === 'COLD_OPEN' && save && (
        <ColdOpenScreen save={save} sfxEnabled={sfxEnabled} onComplete={handleCompleteColdOpen} />
      )}

      {screen === 'HUB' && save && (
        <CareerHub
          save={save}
          statusBanner={statusBanner}
          savedFlash={savedFlash}
          sfxEnabled={sfxEnabled}
          onToggleSfx={handleToggleSfx}
          onSimToMatch={handleSimToMatch}
          onPlayMatchday={() => setScreen('MATCHDAY')}
          onAttendMorning={handleAttendMorning}
          onSkipMorning={handleSkipMorning}
          onEveningGroceries={handleEveningGroceries}
          onEveningNightTrainer={handleEveningNightTrainer}
          onEveningStayIn={handleEveningStayIn}
          onOpenCityMap={() => {
            playPaperTick(sfxEnabled);
            setCityMapOpen(true);
          }}
          onOpenFixtures={() => setScreen('FIXTURES')}
          onOpenLeagueTable={() => setScreen('LEAGUE_TABLE')}
          onSave={handleSave}
          onRetire={handleRetire}
          onOpenGodotFiles={() => setGodotModalOpen(true)}
          onCycleNews={handleCycleNews}
        />
      )}

      {screen === 'MATCHDAY' && save && activeFixture && (
        <MatchDayScreen
          save={save}
          fixture={activeFixture}
          options={options}
          onCompleteMatchday={handleCompleteMatchday}
        />
      )}

      {screen === 'FIXTURES' && save && (
        <FixturesScreen save={save} options={options} onBack={() => setScreen('HUB')} />
      )}

      {screen === 'LEAGUE_TABLE' && save && (
        <LeagueTableScreen save={save} onBack={() => setScreen('HUB')} />
      )}

      {screen === 'VERDICT' && save?.pendingVerdict && (
        <VerdictScreen
          save={save}
          verdict={save.pendingVerdict}
          onContinueCareer={() => {
            commitSave({ ...save, pendingVerdict: null });
            setScreen('HUB');
          }}
          onNewCareer={handleResetToMenu}
        />
      )}

      {screen === 'RETIREMENT' && save && (
        <RetirementScreen save={save} onStartNewCareer={handleResetToMenu} />
      )}

      {cityMapOpen && save && (
        <CityMapModal
          open={cityMapOpen}
          player={save.player}
          sfxEnabled={sfxEnabled}
          onClose={() => setCityMapOpen(false)}
          onVisitLocation={handleVisitLocation}
          onPurchaseOrEquip={handlePurchaseOrEquip}
          onPawnItem={handlePawnItem}
          onAskBuddyLoan={handleAskBuddyLoan}
          onTakeLenderAdvance={handleTakeLenderAdvance}
          onRepayLoan={handleRepayLoan}
          onLeakQuote={handleLeakQuote}
          onOpenCasino={() => {
            setCityMapOpen(false);
            setCasinoOpen(true);
          }}
        />
      )}

      {casinoOpen && save && (
        <CasinoModal
          open={casinoOpen}
          player={save.player}
          rivalryTier={
            getNextUpcomingFixture(save.fixtures, save.player.dayIndex)?.rivalryTier ?? 'NEUTRAL'
          }
          sfxEnabled={sfxEnabled}
          onClose={() => setCasinoOpen(false)}
          onHandSettled={handleCasinoHandSettled}
        />
      )}

      {rpsOpen && save && (
        <RpsModal
          open={rpsOpen}
          player={save.player}
          sfxEnabled={sfxEnabled}
          onComplete={handleCompleteRps}
        />
      )}

      {popupEvent && save && (
        <OffPitchPopup
          event={popupEvent}
          player={save.player}
          dateLabel={formatCalendarDate(save.player.dayIndex)}
          sfxEnabled={sfxEnabled}
          onComplete={handleCompletePopup}
        />
      )}

      {showTransferModal && save?.pendingSeasonSummary && (
        <TransferWindowModal
          summary={save.pendingSeasonSummary}
          offers={save.pendingTransferOffers ?? []}
          onPickOffer={handlePickTransfer}
        />
      )}

      <OptionsModal
        open={optionsOpen}
        options={options}
        onChange={handleOptionsChange}
        onClose={() => setOptionsOpen(false)}
      />

      <GodotFilesModal open={godotModalOpen} onClose={() => setGodotModalOpen(false)} />
    </>
  );
}
