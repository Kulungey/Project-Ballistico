/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { CareerHub } from './components/CareerHub';
import { FixturesScreen } from './components/FixturesScreen';
import { GodotFilesModal } from './components/GodotFilesModal';
import { LeagueTableScreen } from './components/LeagueTableScreen';
import { MainMenu } from './components/MainMenu';
import { MatchDayScreen } from './components/MatchDayScreen';
import { OffPitchPopup } from './components/OffPitchPopup';
import { OptionsModal } from './components/OptionsModal';
import { PlayerCreation } from './components/PlayerCreation';
import { RetirementScreen } from './components/RetirementScreen';
import { TransferWindowModal } from './components/TransferWindowModal';
import {
  ALL_EVENTS,
  WEEKS_PER_SEASON,
  applyOffPitchPopupResult,
  applyTransferOffer,
  createNewCareer,
  hasSavedCareer,
  loadCareerFromStorage,
  loadOptionsFromStorage,
  performQuickTrain,
  performRestDay,
  pickEventBySubtypes,
  recordCompletedFixture,
  saveCareerToStorage,
  saveOptionsToStorage,
} from './game/engine';
import { formatCalendarDate, getFixtureOnDay, getNextUpcomingFixture } from './game/fixtures';
import type {
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  GameEvent,
  GameOptions,
  Position,
  PostMatchDestination,
  SaveData,
  Screen,
  StatDeltas,
  StatKey,
  TransferOffer,
} from './game/types';

export default function App() {
  const [screen, setScreen] = useState<Screen>('MAIN_MENU');
  const [save, setSave] = useState<SaveData | null>(null);
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedCareer());
  const [options, setOptions] = useState<GameOptions>(() => loadOptionsFromStorage());
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [godotModalOpen, setGodotModalOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const [popupEvent, setPopupEvent] = useState<GameEvent | null>(null);

  useEffect(() => {
    if (screen === 'MAIN_MENU' || screen === 'EXIT') {
      document.body.dataset.state = 'title';
    } else if (screen === 'RETIREMENT') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen]);

  const handleOptionsChange = (next: GameOptions) => {
    setOptions(next);
    saveOptionsToStorage(next);
  };

  const handleStartCreation = useCallback(() => {
    setStatusBanner('');
    setScreen('CREATION');
  }, []);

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

  const handleCreateCareer = (name: string, position: Position, clubId: string) => {
    const next = createNewCareer(name, position, clubId);
    setSave(next);
    setStatusBanner(
      `Season 1 fixtures generated!${
        next.euroCompetition ? ` Your club is in ${next.euroCompetition} midweek nights.` : ''
      }`,
    );
    setScreen('HUB');
  };

  const handleLoadGame = () => {
    const loaded = loadCareerFromStorage();
    if (!loaded) {
      setHasSave(false);
      return;
    }
    setSave(loaded);
    setStatusBanner('Loaded saved career.');
    setScreen('HUB');
  };

  const handleSave = () => {
    if (!save) return;
    saveCareerToStorage(save);
    setHasSave(true);
    setStatusBanner(`Saved on ${formatCalendarDate(save.player.dayIndex)}.`);
  };

  const handleAdvanceDay = () => {
    if (!save) return;
    const wasFatigued = (save.player.moodTags ?? []).some((t) => t.id === 'fatigued');
    const wasInjured = (save.player.injuryDays ?? 0) > 0;
    const updated = performRestDay(save);
    const nextDay = updated.player.dayIndex;
    setSave(updated);

    const matchToday = getFixtureOnDay(updated.fixtures, nextDay);
    if (matchToday) {
      setStatusBanner(`Matchday arrived: ${matchToday.competition} kickoff today!`);
      return;
    }

    // If injured, automatically send player into goofy physio recovery popups
    if (wasInjured) {
      const physioEv = ALL_EVENTS.find((e) => e.id === 'goofy_physio_hamstring');
      if (physioEv && Math.random() < 0.7) {
        setPopupEvent(physioEv);
        setStatusBanner(`Physio check (${updated.player.injuryDays}d left) — choose your recovery!`);
        return;
      }
      setStatusBanner(
        `Physio rest day (${formatCalendarDate(nextDay)}): ${updated.player.injuryDays}d injury remaining.`,
      );
      return;
    }

    if (Math.random() * 100 < options.offPitchChancePct) {
      const ev = pickEventBySubtypes(['goofy', 'home', 'party', 'explore'], updated.lastEventIds);
      setPopupEvent(ev);
      setStatusBanner(
        `Rested on ${formatCalendarDate(nextDay)}${wasFatigued ? ' (Fatigue cleared)' : ''} — something bizarre happened!`,
      );
    } else {
      setStatusBanner(
        `Rest day (${formatCalendarDate(nextDay)}): +${wasFatigued ? '4 Stamina, Fatigue cleared' : '2 Stamina'}.`,
      );
    }
  };

  const handleSimToMatch = () => {
    if (!save) return;
    const nextFix = getNextUpcomingFixture(save.fixtures, save.player.dayIndex);
    if (!nextFix) return;

    let cursor = save.player.dayIndex;
    let triggeredPopup: GameEvent | null = null;
    while (cursor < nextFix.dayIndex) {
      cursor += 1;
      if (cursor < nextFix.dayIndex && Math.random() * 100 < options.offPitchChancePct * 0.65) {
        triggeredPopup = pickEventBySubtypes(['goofy', 'home', 'party', 'explore'], save.lastEventIds);
        break;
      }
    }

    const nextWeek = Math.min(WEEKS_PER_SEASON, Math.floor(cursor / 7) + 1);
    setSave({
      ...save,
      player: { ...save.player, dayIndex: cursor, week: nextWeek },
    });

    if (triggeredPopup) {
      setPopupEvent(triggeredPopup);
      setStatusBanner(`Sim paused on ${formatCalendarDate(cursor)} — something bizarre happened!`);
    } else {
      setStatusBanner(`Arrived at Matchday: ${nextFix.competition} (${nextFix.dateLabel})!`);
    }
  };

  const handleTrainStat = (stat: StatKey) => {
    if (!save) return;
    const res = performQuickTrain(save, stat);
    setSave(res.save);
    setStatusBanner(res.summary);
    if (res.injuredDays > 0) {
      const physioEv = ALL_EVENTS.find((e) => e.id === 'goofy_physio_hamstring');
      if (physioEv) setPopupEvent(physioEv);
    }
  };

  const handleTriggerOffPitchNow = () => {
    if (!save) return;
    const ev = pickEventBySubtypes(['goofy', 'home', 'party', 'explore'], save.lastEventIds);
    setPopupEvent(ev);
  };

  const handleTeamHangout = () => {
    if (!save) return;
    const ev = pickEventBySubtypes(['party', 'goofy'], save.lastEventIds);
    setPopupEvent(ev);
  };

  const handleCompletePopup = (
    _choice: EventChoice,
    dice: DiceBreakdown,
    outcome: EventOutcome,
  ) => {
    if (!save || !popupEvent) return;
    const next = applyOffPitchPopupResult(
      save,
      popupEvent,
      dice.tier,
      outcome.deltas,
      outcome.log,
      dice.roll,
    );
    setSave(next);
    setPopupEvent(null);
    setStatusBanner(`${popupEvent.title} resolved (${dice.tierLabel}).`);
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
      },
    );
    setSave(res.save);
    if (res.seasonFinished) {
      setStatusBanner(
        `Season ${res.seasonFinished.season} complete! Finished #${res.seasonFinished.finishPosition} (${res.seasonFinished.points} pts). Summer Transfer Window open!`,
      );
    } else {
      setStatusBanner(
        `Full time (${payload.homeGoals}-${payload.awayGoals}) · Matchday recorded.`,
      );
    }
    setScreen(res.retired ? 'RETIREMENT' : 'HUB');
  };

  const handlePickTransfer = (offer: TransferOffer) => {
    if (!save) return;
    const next = applyTransferOffer(save, offer);
    setSave(next);
    setStatusBanner(
      offer.kind === 'stay'
        ? `Loyalty deal signed! +${offer.approvalDelta} Approval for Season ${next.player.season}.`
        : `Welcome to your new club! Season ${next.player.season} fixtures generated.`,
    );
  };

  const handleRetire = () => {
    if (!save) return;
    setSave({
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
    });
    setScreen('RETIREMENT');
  };

  const activeFixture = save ? getFixtureOnDay(save.fixtures, save.player.dayIndex) : null;
  const showTransferModal =
    screen === 'HUB' &&
    save !== null &&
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
          <div className="zine-card max-w-md w-full p-8 text-center text-[#111111]">
            <h1 className="font-display text-4xl font-bold mb-2">FULL TIME</h1>
            <p className="text-sm text-[#666666] mb-6">
              Session closed. Safe to close this tab or head back to the menu.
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
        <PlayerCreation onBack={() => setScreen('MAIN_MENU')} onCreate={handleCreateCareer} />
      )}

      {screen === 'HUB' && save && (
        <CareerHub
          save={save}
          statusBanner={statusBanner}
          onAdvanceDay={handleAdvanceDay}
          onSimToMatch={handleSimToMatch}
          onPlayMatchday={() => setScreen('MATCHDAY')}
          onTrainStat={handleTrainStat}
          onTriggerOffPitchNow={handleTriggerOffPitchNow}
          onTeamHangout={handleTeamHangout}
          onOpenFixtures={() => setScreen('FIXTURES')}
          onOpenLeagueTable={() => setScreen('LEAGUE_TABLE')}
          onSave={handleSave}
          onRetire={handleRetire}
          onOpenGodotFiles={() => setGodotModalOpen(true)}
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

      {screen === 'RETIREMENT' && save && (
        <RetirementScreen
          save={save}
          onStartNewCareer={() => {
            setSave(null);
            setPopupEvent(null);
            setStatusBanner('');
            setHasSave(hasSavedCareer());
            setScreen('MAIN_MENU');
          }}
        />
      )}

      {popupEvent && save && (
        <OffPitchPopup
          event={popupEvent}
          player={save.player}
          dateLabel={formatCalendarDate(save.player.dayIndex)}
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
