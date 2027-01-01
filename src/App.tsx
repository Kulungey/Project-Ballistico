/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CareerHub } from './components/CareerHub';
import { CityMapModal } from './components/CityMapModal';
import { ColdOpenScreen } from './components/ColdOpenScreen';
import { FixturesScreen } from './components/FixturesScreen';
import { GodotFilesModal } from './components/GodotFilesModal';
import { LeagueTableScreen } from './components/LeagueTableScreen';
import { MainMenu } from './components/MainMenu';
import { MatchDayScreen } from './components/MatchDayScreen';
import { OffPitchPopup, type EventStratum } from './components/OffPitchPopup';
import { OptionsModal } from './components/OptionsModal';
import { PlayerCreation } from './components/PlayerCreation';
import { RetirementScreen } from './components/RetirementScreen';
import { ScrapbookModal } from './components/ScrapbookModal';
import { TransferWindowModal } from './components/TransferWindowModal';
import { VerdictScreen } from './components/VerdictScreen';
import { PagerDrawer } from './components/hub/PagerDrawer';
import {
  ALL_CLUBS,
  CLUB_OPTION_MAP,
  EXPANDED_GAME_EVENTS,
  ORIGIN_MAP,
  RECOVERY_LOG_LINE,
  WEEKS_PER_SEASON,
  applyDeltasToPlayer,
  applyOffPitchPopupResult,
  applyRushBackEarlyGamble,
  applyTransferOffer,
  askBuddyForLoan,
  createNewCareer,
  cycleDailyNews,
  ensureRunningGrudge,
  formatDisplayLabel,
  generatePagerMessage,
  getAgentDisplayInfo,
  getClubById,
  grantStatus,
  hasSavedCareer,
  hireTabloidFixer,
  leakPressQuote,
  loadCareerFromStorage,
  loadOptionsFromStorage,
  mapArchetypePositionToLegacy,
  mapClubV1IdToLegacy,
  markAllPagerRead,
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
  pickStratifiedEvent,
  playCasinoWager,
  purchaseOrEquipItem,
  pushPagerMessage,
  recordCompletedFixture,
  refreshDailyNews,
  repayPlayerLoan,
  replyToPagerMessage,
  resolveDressingRoomFine,
  resolveStreetEncounterChoice,
  runRoleLockedTrainingBeat,
  saveCareerToStorage,
  saveOptionsToStorage,
  signSponsorDeal,
  takeLenderAdvance,
  type CasinoGameType,
  type CasinoWagerResult,
  type CreationPayload,
  type EnhancedTrainingResult,
  type StreetEncounter,
  type StreetEncounterApproach,
  type StreetEncounterOutcome,
  type TrainingStance,
} from './game/engine';
import { formatCalendarDate, getFixtureOnDay, getNextUpcomingFixture } from './game/fixtures';
import {
  playBustBuzz,
  playCritFanfare,
  playPagerBeep,
  playPaperTick,
  playPencilTap,
  playStampThud,
} from './game/sound';
import type {
  CareerLogEntry,
  CityLocationId,
  CrtMode,
  DailyNewsEntry,
  DiceBreakdown,
  EventChoice,
  EventOutcome,
  GameEvent,
  GameOptions,
  NewsCategory,
  OriginTraitId,
  PagerReplyId,
  PlayerState,
  PostMatchDestination,
  PressTone,
  SaveData,
  Screen,
  StatDeltas,
  StatusId,
  SundayBackPageData,
  TransferOffer,
  TunnelMicResult,
} from './game/types';

type ActiveModal = null | 'options' | 'godot' | 'city' | 'pager' | 'scrapbook';

const ORIGIN_TRAIT_MAP: Record<string, OriginTraitId> = {
  ORIGIN_ACADEMY: 'academy_golden_boy',
  ORIGIN_STREET: 'street_cage_baller',
  ORIGIN_NONLEAGUE: 'grafter',
  ORIGIN_NEPO: 'silver_tongued_maverick',
  ORIGIN_LATE_BLOOMER: 'old_head',
};

const clampStat = (v: number) => Math.max(15, Math.min(95, Math.round(v)));

function prependFeed(
  feed: DailyNewsEntry[] | undefined,
  dayIndex: number,
  category: NewsCategory,
  text?: string,
  prefix = 'news',
): DailyNewsEntry[] | undefined {
  if (!text) return feed;
  return [{ id: `${prefix}_${dayIndex}_${Date.now()}`, dayIndex, category, text }, ...(feed ?? [])].slice(0, 4);
}

function getSavedSummaryText(): string | null {
  const s = loadCareerFromStorage();
  if (!s) return null;
  const club = getClubById(s.player.clubId);
  return `${s.player.name} · ${club.code} · S${s.player.season} W${s.player.week} · Age ${s.player.age}`;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('MAIN_MENU');
  const [save, setSave] = useState<SaveData | null>(null);
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedCareer());
  const [savedSummary, setSavedSummary] = useState<string | null>(() => getSavedSummaryText());
  const [options, setOptions] = useState<GameOptions>(() => loadOptionsFromStorage());
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [fineFeedback, setFineFeedback] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [popup, setPopup] = useState<{
    event: GameEvent;
    stratum: EventStratum;
    grudgeId: string | null;
    advancesDay: boolean;
  } | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const sfxEnabled = Boolean(options.sfxEnabled);
  const crtMode: CrtMode = options.crtMode ?? 'light';
  const crtBloom: boolean = options.crtBloom ?? true;

  useEffect(() => {
    document.body.dataset.state =
      screen === 'MAIN_MENU' || screen === 'EXIT'
        ? 'title'
        : screen === 'RETIREMENT' || screen === 'VERDICT'
          ? 'gameover'
          : 'playing';
  }, [screen]);

  useEffect(() => {
    document.documentElement.dataset.crt = crtMode;
    document.documentElement.dataset.crtBloom = crtBloom ? 'on' : 'off';
  }, [crtMode, crtBloom]);

  useEffect(() => () => { if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current); }, []);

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
      const club = getClubById(next.player.clubId);
      setSavedSummary(`${next.player.name} · ${club.code} · S${next.player.season} W${next.player.week} · Age ${next.player.age}`);
      triggerSavedFlash();
    },
    [triggerSavedFlash],
  );

  const commitWithLog = useCallback(
    (
      base: SaveData,
      player: PlayerState,
      kind: CareerLogEntry['kind'],
      summary: string,
      extra?: Partial<SaveData>,
    ) => {
      const entry: CareerLogEntry = {
        season: base.player.season,
        week: base.player.week,
        dayLabel: formatCalendarDate(base.player.dayIndex),
        age: base.player.age,
        kind,
        summary,
      };
      const next: SaveData = { ...base, ...extra, player, log: [entry, ...base.log] };
      commitSave(next);
      return next;
    },
    [commitSave],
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

  const handleCycleCrtMode = () => {
    const order: CrtMode[] = ['light', 'late-night', 'off'];
    const nextMode = order[(order.indexOf(crtMode) + 1) % order.length];
    handleOptionsChange({ ...options, crtMode: nextMode });
    playPaperTick(sfxEnabled);
  };

  const handleStartCreation = useCallback(() => {
    setStatusBanner('');
    playPaperTick(sfxEnabled);
    setScreen('CREATION');
  }, [sfxEnabled]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('autostart') === '1') handleStartCreation();
  }, [handleStartCreation]);

  useEffect(() => {
    if (screen !== 'MAIN_MENU' || activeModal !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleStartCreation(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeModal, handleStartCreation]);

  const handleCreateCareer = (payload: CreationPayload) => {
    const legacyClubId = mapClubV1IdToLegacy(payload.clubId);
    const base = createNewCareer(
      payload.name,
      mapArchetypePositionToLegacy(payload.archetypeId),
      legacyClubId,
      Math.random,
      ORIGIN_TRAIT_MAP[payload.originId] ?? 'academy_golden_boy',
    );
    const originMeta = ORIGIN_MAP[payload.originId];
    const clubMeta = CLUB_OPTION_MAP[legacyClubId];
    const startApproval = Math.max(10, Math.min(95, base.player.approval + (originMeta?.coach_favor_delta ?? 0)));

    const player: PlayerState = {
      ...base.player,
      cash: Math.max(0, base.player.cash + (originMeta?.startCashDelta ?? 0)),
      weeklyWage: clubMeta?.weeklyWage ?? base.player.weeklyWage,
      fame: Math.max(0, Math.min(100, (base.player.fame ?? 10) + (originMeta?.startFameDelta ?? 0))),
      approval: startApproval,
      gafferTrust: startApproval,
      stats: {
        pace: clampStat(payload.stats.pace),
        shooting: clampStat(payload.stats.shooting),
        passing: clampStat(payload.stats.passing),
        stamina: clampStat(payload.stats.stamina),
        morale: clampStat(payload.stats.morale),
        form: clampStat(payload.stats.form),
      },
      archetypeId: payload.archetypeId,
      v1OriginId: payload.originId,
      v1AgentId: payload.agentId,
      v1RoleSkills: [...payload.roleSkills],
      v1TraitIds: [...payload.traits],
      heightCm: payload.heightCm,
      weightKg: payload.weightKg,
      biometricTag: payload.biometricTag,
      pipProgress: {},
      hotStreak: 0,
      safeRepStreak: 0,
      matchPrepTag: null,
    };

    commitWithLog(
      base,
      player,
      'system',
      `Registered ${payload.name} (${formatDisplayLabel(payload.archetypeId)} · ${formatDisplayLabel(payload.biometricTag)}). Agent: ${getAgentDisplayInfo(payload.agentId)?.name ?? 'Independent'}.`,
    );
    playStampThud(sfxEnabled);
    setScreen('COLD_OPEN');
  };

  const handleCompleteColdOpen = (deltas: StatDeltas, note: string) => {
    if (!save) return;
    commitWithLog(save, { ...applyDeltasToPlayer(save.player, deltas), coldOpenCompleted: true }, 'system', `Trial complete: ${note}`);
    playPaperTick(sfxEnabled);
    setStatusBanner('Scholar form signed. Morning training starts on Pitch Three.');
    setScreen('HUB');
  };

  const handleLoadGame = () => {
    const loaded = loadCareerFromStorage();
    if (!loaded) { setHasSave(false); setSavedSummary(null); return; }
    setSave(loaded);
    playPaperTick(sfxEnabled);
    setStatusBanner('Loaded saved career.');
    setScreen(
      loaded.pendingVerdict
        ? 'VERDICT'
        : !loaded.player.coldOpenCompleted && loaded.player.appearances === 0 && loaded.player.dayIndex === 0
          ? 'COLD_OPEN'
          : 'HUB',
    );
  };

  const handleSave = () => {
    if (!save) return;
    commitSave(save);
    playStampThud(sfxEnabled);
    setStatusBanner(`Saved on ${formatCalendarDate(save.player.dayIndex)}.`);
  };

  const runSaveAction = (fn: (s: SaveData) => { save: SaveData; summary: string }, sfx: 'paper' | 'stamp' = 'paper') => {
    if (!save) return;
    const res = fn(save);
    commitSave(res.save);
    if (sfx === 'stamp') playStampThud(sfxEnabled);
    else playPaperTick(sfxEnabled);
    setStatusBanner(res.summary);
  };

  const handleAttendMorning = () => {
    if (!save || save.player.injuryDays <= 0) return;
    const res = performMorningTraining(save);
    commitSave(res.save);
    playPencilTap(sfxEnabled);
    setStatusBanner(res.summary);
    if (res.event) setPopup({ event: res.event, stratum: 'QUICK_BEAT', grudgeId: null, advancesDay: false });
  };

  const handleStanceTraining = (stance: TrainingStance): EnhancedTrainingResult | null => {
    if (!save) return null;
    const nextFix = getNextUpcomingFixture(save.fixtures, save.player.dayIndex);
    const res = runRoleLockedTrainingBeat(save.player, stance, { isDerby: Boolean(nextFix?.isDerby) });
    const nextFeed = prependFeed(save.dailyNewsFeed, save.player.dayIndex, 'LOCAL', res.newsHeadline, 'train');
    const stubSummary = res.stubAdded
      ? ` · Ticket Stub: [${res.stubAdded.bonus >= 0 ? `+${res.stubAdded.bonus}` : res.stubAdded.bonus} ${res.stubAdded.label}]`
      : '';

    const nextSave = commitWithLog(
      save,
      res.player,
      res.newsHeadline ? 'headline' : 'train',
      `${res.headline} — ${res.details[0] ?? 'Role drill complete.'}${stubSummary}`,
      { dailyNewsFeed: nextFeed, dailyNews: nextFeed?.[0] ?? save.dailyNews },
    );

    if (res.tier === 'critical_success') playCritFanfare(sfxEnabled);
    else if (res.tier === 'critical_fail') playBustBuzz(sfxEnabled);
    else if (res.stamp === 'NAILED') playStampThud(sfxEnabled);
    else playPencilTap(sfxEnabled);
    setStatusBanner(`${res.headline}: ${res.details[0] ?? ''}${stubSummary}`);

    if (stance !== 'safe_rep' && EXPANDED_GAME_EVENTS.length > 0 && Math.random() * 100 < Math.max(20, options.offPitchChancePct * 0.5)) {
      const picked = pickStratifiedEvent(nextSave, EXPANDED_GAME_EVENTS);
      if (picked.event) setPopup({ event: picked.event, stratum: picked.stratum, grudgeId: picked.grudgeId ?? null, advancesDay: false });
    }
    return res;
  };

  const handleVisitLocation = (locationId: CityLocationId) => {
    if (!save) return;
    setActiveModal(null);
    playPaperTick(sfxEnabled);
    setPopup({ event: pickEventForLocation(locationId, save.lastEventIds), stratum: 'QUICK_BEAT', grudgeId: null, advancesDay: true });
  };

  const handleHireTabloidFixer = () => {
    if (!save) return { ok: false, message: 'No active career.' };
    const res = hireTabloidFixer(save.player);
    if (res.ok) { commitWithLog(save, res.player, 'event', res.message); playStampThud(sfxEnabled); setStatusBanner(res.message); }
    return { ok: res.ok, message: res.message };
  };

  const handleSignSponsor = (dealId: string) => {
    if (!save) return { ok: false, message: 'No active career.' };
    const res = signSponsorDeal(save.player, dealId);
    if (res.ok) { commitWithLog(save, res.player, 'headline', res.message); playStampThud(sfxEnabled); setStatusBanner(res.message); }
    return { ok: res.ok, message: res.message };
  };

  const handleResolveStreetEncounter = (encounter: StreetEncounter, approach: StreetEncounterApproach): StreetEncounterOutcome => {
    if (!save) return { player: {} as PlayerState, passed: false, stamp: 'EXPOSED', summary: 'No active career.' };
    const res = resolveStreetEncounterChoice(save.player, encounter, approach);
    const nextFeed = prependFeed(save.dailyNewsFeed, save.player.dayIndex, 'LOCAL', res.headline, 'street');
    commitWithLog(save, res.player, res.headline ? 'headline' : 'event', `${encounter.title}: ${res.summary}`, {
      dailyNewsFeed: nextFeed,
      dailyNews: nextFeed?.[0] ?? save.dailyNews,
    });
    if (res.passed) playStampThud(sfxEnabled);
    else playBustBuzz(sfxEnabled);
    setStatusBanner(res.summary);
    return res;
  };

  const runResultAction = <T extends { ok: boolean; save: SaveData; message: string }>(
    fn: (s: SaveData) => T,
    fallback: Omit<T, 'save'>,
    sound = false,
  ) => {
    if (!save) return fallback;
    const res = fn(save);
    if (res.ok) {
      commitSave(res.save);
      if (sound) playStampThud(sfxEnabled);
      setStatusBanner(res.message);
    }
    const { save: _discard, ...rest } = res;
    void _discard;
    return rest;
  };

  const handleAskBuddyLoan = (amount: number) => {
    if (!save) return { ok: false, roll: 0, total: 0, dc: 12, message: 'No active career.' };
    const res = askBuddyForLoan(save, amount);
    commitSave(res.save);
    setStatusBanner(res.message);
    return { ok: res.ok, roll: res.roll, total: res.total, dc: res.dc, message: res.message };
  };

  const handleLeakQuote = (tone: PressTone) => {
    if (!save) return { headline: '' };
    const res = leakPressQuote(save, tone);
    commitSave(res.save);
    setStatusBanner(`Wire updated: ${res.headline}`);
    return { headline: res.headline };
  };

  const handleCasinoWager = (stake: number, gameType: CasinoGameType): CasinoWagerResult => {
    if (!save) return { player: {} as PlayerState, ok: false, won: false, roll: 0, dc: 11, netCash: 0, payout: 0, message: 'No active career.' };
    const res = playCasinoWager(save.player, stake, gameType);
    if (!res.ok) return res;
    const nextFeed = prependFeed(save.dailyNewsFeed, save.player.dayIndex, 'RUMOUR', res.headline, 'casino');
    const nextWire = res.headline
      ? [{ id: `wire_casino_${save.player.dayIndex}_${Date.now()}`, dayLabel: formatCalendarDate(save.player.dayIndex), matchweek: save.player.week, tag: 'PRESS' as const, headline: res.headline }, ...(save.leagueWire ?? [])]
      : save.leagueWire;
    commitWithLog(save, res.player, res.headline ? 'headline' : 'event', res.message, {
      dailyNewsFeed: nextFeed,
      dailyNews: nextFeed?.[0] ?? save.dailyNews,
      leagueWire: nextWire,
    });
    setStatusBanner(res.message);
    return res;
  };

  const handleAgentStaffCheck = (kind: 'gaffer' | 'agent') => {
    if (!save) return { ok: false, roll: 0, dc: 12, message: 'No active career.' };
    const p = save.player;
    const agent = getAgentDisplayInfo(p.v1AgentId);
    const roll = Math.floor(Math.random() * 20) + 1;
    const dc = kind === 'gaffer' ? 12 : 11;
    const total = roll + Math.floor((p.stats.morale - 50) / 10) + (kind === 'agent' ? (agent?.media_roll_mod ?? 0) : 0);
    const ok = roll === 20 || (roll !== 1 && total >= dc);

    let nextPlayer = { ...p };
    let message = '';
    if (kind === 'gaffer') {
      const delta = ok ? (roll === 20 ? 7 : 4) : -(roll === 1 ? 5 : 2);
      const nextTrust = Math.max(0, Math.min(100, (p.gafferTrust ?? p.approval) + delta));
      nextPlayer = { ...nextPlayer, approval: nextTrust, gafferTrust: nextTrust };
      message = ok
        ? `Rolled ${total} vs DC ${dc}: Gaffer nodded quietly (+${delta} Manager Trust).`
        : `Rolled ${total} vs DC ${dc}: Conversation ran flat (${delta} Manager Trust).`;
    } else if (ok) {
      const cashGain = Math.round((roll === 20 ? 35 : 18) * (agent?.sponsor_mult ?? 1));
      nextPlayer = grantStatus({ ...nextPlayer, cash: nextPlayer.cash + cashGain }, 'media_darling', 2);
      message = `Rolled ${total} vs DC ${dc}: ${agent?.name ?? 'Agent'} landed a quick local plug (+£${cashGain}, Media Darling).`;
    } else {
      nextPlayer = grantStatus(nextPlayer, 'tabloid_heat', 2);
      message = `Rolled ${total} vs DC ${dc}: Leak backfired into Tabloid Heat (-2 Composure).`;
    }

    commitWithLog(save, nextPlayer, 'event', message);
    setStatusBanner(message);
    return { ok, roll, dc, message };
  };

  const handleSimToMatch = () => {
    if (!save) return;
    const nextFix = getNextUpcomingFixture(save.fixtures, save.player.dayIndex);
    if (!nextFix) return;

    let cursor = save.player.dayIndex;
    let triggered: { event: GameEvent; stratum: EventStratum; grudgeId: string | null } | null = null;
    while (cursor < nextFix.dayIndex) {
      cursor += 1;
      if (cursor < nextFix.dayIndex && Math.random() * 100 < options.offPitchChancePct * 0.5) {
        const pool = EXPANDED_GAME_EVENTS.length > 0 ? EXPANDED_GAME_EVENTS : [pickEventBySubtypes(['goofy', 'home', 'party', 'explore'], save.lastEventIds)];
        const picked = pickStratifiedEvent({ ...save, player: { ...save.player, dayIndex: cursor } }, pool);
        triggered = { event: picked.event, stratum: picked.stratum, grudgeId: picked.grudgeId ?? null };
        break;
      }
    }

    const daysSkipped = Math.max(0, cursor - save.player.dayIndex);
    const injRes = normalizeInjuryState(save.player, daysSkipped > 0 ? -daysSkipped : 0);
    const nextWeek = Math.min(WEEKS_PER_SEASON, Math.floor(cursor / 7) + 1);
    let nextSave: SaveData = refreshDailyNews({
      ...save,
      player: { ...injRes.player, dayIndex: cursor, week: nextWeek, morningDone: false },
      log: injRes.cleared
        ? [{ season: save.player.season, week: nextWeek, dayLabel: formatCalendarDate(cursor), age: save.player.age, kind: 'system', summary: RECOVERY_LOG_LINE }, ...save.log]
        : save.log,
    });

    const dueFollowUp = pickNextDueFollowUp(nextSave);
    if (dueFollowUp) {
      triggered = { event: dueFollowUp.event, stratum: 'TRIGGER_BANGER', grudgeId: null };
      nextSave = { ...nextSave, followUpQueue: dueFollowUp.remainingQueue };
    }

    commitSave(nextSave);
    playPaperTick(sfxEnabled);

    if (triggered) {
      setPopup({ ...triggered, advancesDay: false });
      setStatusBanner(dueFollowUp ? `Follow-up echo: ${dueFollowUp.reason}` : `Sim paused on ${formatCalendarDate(cursor)} — brief detour on the way.`);
    } else {
      setStatusBanner(injRes.cleared ? RECOVERY_LOG_LINE : `Matchday: ${nextFix.competition} (${nextFix.dateLabel}).`);
    }
  };

  const handleCompletePopup = (choice: EventChoice | null, dice: DiceBreakdown | null, outcome: EventOutcome) => {
    if (!save || !popup) return;
    let next = applyOffPitchPopupResult(save, popup.event, dice ? dice.tier : 'success', outcome.deltas, outcome.log, dice?.roll, popup.advancesDay, choice ?? undefined);
    if (popup.grudgeId) {
      const updatedGrudges = (next.player.activeGrudges ?? []).map((g) =>
        g.id !== popup.grudgeId ? g : g.stage >= g.maxStages ? { ...g, resolved: true } : { ...g, stage: g.stage + 1, nextTriggerDay: next.player.dayIndex + 4 },
      );
      next = { ...next, player: { ...next.player, activeGrudges: ensureRunningGrudge({ ...next.player, activeGrudges: updatedGrudges }) } };
    }
    commitSave(next);
    setPopup(null);
    playPaperTick(sfxEnabled);
    setStatusBanner(popup.event.quiet ? `${popup.event.title} — quiet moment noted.` : `${popup.event.title} resolved (${dice?.tierLabel ?? 'Quiet'}).`);
  };

  const handleCompleteMatchday = (payload: {
    homeGoals: number; awayGoals: number; playerPlayed: boolean; playerGoals: number; playerAssists: number;
    playerRating: number; approvalDelta: number; eventStatDeltas: StatDeltas; postMatchDest: PostMatchDestination | null;
    gotRed?: boolean; unlockedTraitIds?: string[]; clearedBottleJob?: boolean; headlineOverride?: string;
    preMatchStatuses?: StatusId[]; teamMoraleDelta?: number; heatDelta?: number; fameDelta?: number;
    sundayBackPage?: SundayBackPageData; rushBackAggravated?: boolean; tunnelMicResult?: TunnelMicResult | null;
  }) => {
    if (!save) return;
    const fixture = getFixtureOnDay(save.fixtures, save.player.dayIndex);
    if (!fixture) return;
    const res = recordCompletedFixture(
      save, fixture, payload.homeGoals, payload.awayGoals, payload.playerPlayed, payload.playerGoals,
      payload.playerAssists, payload.playerRating, payload.approvalDelta, payload.postMatchDest, Math.random, payload.eventStatDeltas,
      {
        gotRed: payload.gotRed, unlockedTraitIds: payload.unlockedTraitIds, clearedBottleJob: payload.clearedBottleJob,
        headlineOverride: payload.headlineOverride, preMatchStatuses: payload.preMatchStatuses,
        teamMoraleDelta: payload.teamMoraleDelta, heatDelta: payload.heatDelta, fameDelta: payload.fameDelta,
        sundayBackPage: payload.sundayBackPage, tunnelMicResult: payload.tunnelMicResult,
      },
    );
    let nextPlayer: PlayerState = { ...res.save.player, matchPrepTag: null };
    if (payload.rushBackAggravated !== undefined) nextPlayer = applyRushBackEarlyGamble(nextPlayer, payload.rushBackAggravated).player;
    commitSave({ ...res.save, player: nextPlayer });
    playStampThud(sfxEnabled);

    if (res.seasonFinished) {
      setStatusBanner(`Season ${res.seasonFinished.season} complete — finished #${res.seasonFinished.finishPosition} (${res.seasonFinished.points} pts).`);
      setScreen(res.retired ? 'RETIREMENT' : res.save.pendingVerdict ? 'VERDICT' : 'HUB');
    } else {
      setStatusBanner(`Full time (${payload.homeGoals}-${payload.awayGoals}) — Sunday Back Page printed.`);
      setScreen(res.retired ? 'RETIREMENT' : 'HUB');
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
    commitWithLog(save, save.player, 'system', `Retired manually at age ${save.player.age}.`);
    setScreen('RETIREMENT');
  };

  const handleOpenPager = () => {
    if (!save) return;
    playPagerBeep(sfxEnabled);
    commitSave({ ...save, player: markAllPagerRead(save.player) });
    setActiveModal('pager');
  };

  const handleReplyPager = (messageId: string, replyId: PagerReplyId) => {
    if (!save) return;
    const res = replyToPagerMessage(save.player, messageId, replyId);
    playStampThud(sfxEnabled);
    commitWithLog(save, res.player, 'event', `Pager reply: ${res.outcomeText}`);
    setStatusBanner(res.outcomeText);
  };

  const handleResolveFine = (fineId: string, action: 'PAY' | 'REFUSE') => {
    if (!save) return;
    const res = resolveDressingRoomFine(save.player, fineId, action);
    setFineFeedback(res.message);
    if (!res.ok) { playBustBuzz(sfxEnabled); return; }
    if (action === 'PAY') playStampThud(sfxEnabled);
    else playBustBuzz(sfxEnabled);
    commitWithLog(save, res.player, 'event', res.message);
    setStatusBanner(res.message);
  };

  const handleCommitCulturePlayer = (nextPlayer: PlayerState, summary: string, triggerPager?: 'CURSED_TRIM' | 'CASINO_RUN') => {
    if (!save) return;
    let finalPlayer = nextPlayer;
    if (triggerPager) {
      finalPlayer = pushPagerMessage(finalPlayer, generatePagerMessage({ ...save, player: finalPlayer }, ALL_CLUBS, triggerPager));
      playPagerBeep(sfxEnabled);
    }
    commitWithLog(save, finalPlayer, 'event', summary);
    setStatusBanner(summary);
  };

  const handleResetToMenu = () => {
    setSave(null);
    setPopup(null);
    setActiveModal(null);
    setStatusBanner('');
    setHasSave(hasSavedCareer());
    setSavedSummary(getSavedSummaryText());
    setScreen('MAIN_MENU');
  };

  const activeFixture = save ? getFixtureOnDay(save.fixtures, save.player.dayIndex) : null;
  const showTransferModal =
    screen === 'HUB' && save !== null && !save.pendingVerdict && Boolean(save.pendingSeasonSummary) && (save.pendingTransferOffers ?? []).length > 0;

  return (
    <div
      className={`crt-stage min-h-screen ${screen === 'MATCHDAY' ? 'crt-matchday-boost' : ''}`}
      data-crt={crtMode}
      data-crt-bloom={crtBloom ? 'on' : 'off'}
    >
      {screen === 'MAIN_MENU' && (
        <MainMenu
          hasSave={hasSave}
          savedSummary={savedSummary}
          crtMode={crtMode}
          crtBloom={crtBloom}
          sfxEnabled={sfxEnabled}
          onCycleCrt={handleCycleCrtMode}
          onStartCareer={handleStartCreation}
          onContinue={handleLoadGame}
          onOptions={() => setActiveModal('options')}
          onExit={() => setScreen('EXIT')}
          onOpenGodotFiles={() => setActiveModal('godot')}
        />
      )}

      {screen === 'EXIT' && (
        <div className="min-h-screen w-full paper-grain flex items-center justify-center p-6">
          <div className="sketch-modal max-w-md w-full overflow-hidden text-[#161513]">
            <div className="px-5 py-3 bg-[#161513] text-[#f6f2e8] font-mono text-[10px] uppercase tracking-[0.16em] flex items-center justify-between crt-surface">
              <span>PROJECT BALLISTICO // BACK COVER</span>
              <span>ISSUE CLOSED</span>
            </div>
            <div className="p-7 text-center">
              <h1 className="font-zine text-5xl font-bold mb-2 crt-bloom-title">FULL TIME</h1>
              <p className="font-mono text-xs text-[#57534a] mb-6 leading-relaxed">
                Programme closed cleanly. Your career dossier remains saved in browser storage — jump back in anytime.
              </p>
              <button
                type="button"
                onClick={() => { playPaperTick(sfxEnabled); setScreen('MAIN_MENU'); }}
                className="sketch-btn-primary crt-surface px-6 py-2.5 text-xs font-bold"
              >
                RETURN TO COVER MENU →
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'CREATION' && <PlayerCreation onBack={() => setScreen('MAIN_MENU')} onCreate={handleCreateCareer} />}
      {screen === 'COLD_OPEN' && save && <ColdOpenScreen save={save} sfxEnabled={sfxEnabled} onComplete={handleCompleteColdOpen} />}

      {screen === 'HUB' && save && (
        <CareerHub
          save={save}
          statusBanner={statusBanner}
          savedFlash={savedFlash}
          sfxEnabled={sfxEnabled}
          crtMode={crtMode}
          onCycleCrtMode={handleCycleCrtMode}
          onOpenPager={handleOpenPager}
          onOpenScrapbook={() => { setFineFeedback(null); playPaperTick(sfxEnabled); setActiveModal('scrapbook'); }}
          onToggleSfx={handleToggleSfx}
          onSimToMatch={handleSimToMatch}
          onPlayMatchday={() => setScreen('MATCHDAY')}
          onAttendMorning={handleAttendMorning}
          onStanceTraining={handleStanceTraining}
          onSkipMorning={() => runSaveAction(performSkipMorningTraining, 'stamp')}
          onEveningGroceries={() => runSaveAction(performGroceries, 'paper')}
          onEveningNightTrainer={(stat) => runSaveAction((s) => performNightTrainer(s, stat), 'stamp')}
          onEveningStayIn={(cleanBoots) => runSaveAction((s) => performEveningStayIn(s, cleanBoots), 'paper')}
          onOpenCityMap={() => { playPaperTick(sfxEnabled); setActiveModal('city'); }}
          onOpenFixtures={() => setScreen('FIXTURES')}
          onOpenLeagueTable={() => setScreen('LEAGUE_TABLE')}
          onSave={handleSave}
          onRetire={handleRetire}
          onOpenGodotFiles={() => setActiveModal('godot')}
          onCycleNews={() => { commitSave(cycleDailyNews(save)); playPaperTick(sfxEnabled); }}
        />
      )}

      {screen === 'MATCHDAY' && save && activeFixture && (
        <MatchDayScreen save={save} fixture={activeFixture} options={options} onCompleteMatchday={handleCompleteMatchday} />
      )}
      {screen === 'FIXTURES' && save && <FixturesScreen save={save} options={options} onBack={() => setScreen('HUB')} />}
      {screen === 'LEAGUE_TABLE' && save && <LeagueTableScreen save={save} onBack={() => setScreen('HUB')} />}
      {screen === 'VERDICT' && save?.pendingVerdict && (
        <VerdictScreen
          save={save}
          verdict={save.pendingVerdict}
          onContinueCareer={() => { commitSave({ ...save, pendingVerdict: null }); setScreen('HUB'); }}
          onNewCareer={handleResetToMenu}
        />
      )}
      {screen === 'RETIREMENT' && save && <RetirementScreen save={save} onStartNewCareer={handleResetToMenu} />}

      {activeModal === 'city' && save && (
        <CityMapModal
          open
          player={save.player}
          sfxEnabled={sfxEnabled}
          onClose={() => setActiveModal(null)}
          onVisitLocation={handleVisitLocation}
          onPurchaseOrEquip={(id) => runResultAction((s) => purchaseOrEquipItem(s, id), { ok: false, message: 'No active career.' }, true)}
          onPawnItem={(id) => runResultAction((s) => pawnPlayerItem(s, id), { ok: false, message: 'No active career.' })}
          onAskBuddyLoan={handleAskBuddyLoan}
          onTakeLenderAdvance={(amt, pct) => runResultAction((s) => takeLenderAdvance(s, amt, pct), { ok: false, message: 'No active career.' })}
          onRepayLoan={(id) => runResultAction((s) => repayPlayerLoan(s, id), { ok: false, message: 'No active career.' })}
          onLeakQuote={handleLeakQuote}
          onCasinoWager={handleCasinoWager}
          onAgentStaffCheck={handleAgentStaffCheck}
          onHireTabloidFixer={handleHireTabloidFixer}
          onSignSponsor={handleSignSponsor}
          onResolveStreetEncounter={handleResolveStreetEncounter}
          onCommitCulturePlayer={handleCommitCulturePlayer}
        />
      )}

      {activeModal === 'pager' && save && (
        <PagerDrawer open messages={save.player.pagerInbox ?? []} onReply={handleReplyPager} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'scrapbook' && save && (
        <ScrapbookModal
          open
          save={save}
          clubs={ALL_CLUBS}
          fineFeedback={fineFeedback}
          onResolveFine={handleResolveFine}
          onClose={() => setActiveModal(null)}
        />
      )}

      {popup && save && (
        <OffPitchPopup
          event={popup.event}
          player={save.player}
          dateLabel={formatCalendarDate(save.player.dayIndex)}
          stratum={popup.stratum}
          sfxEnabled={sfxEnabled}
          onComplete={handleCompletePopup}
        />
      )}

      {showTransferModal && save?.pendingSeasonSummary && (
        <TransferWindowModal
          summary={save.pendingSeasonSummary}
          offers={save.pendingTransferOffers ?? []}
          player={save.player}
          sfxEnabled={sfxEnabled}
          onPickOffer={handlePickTransfer}
        />
      )}

      {activeModal === 'options' && (
        <OptionsModal options={options} onChange={handleOptionsChange} onClose={() => setActiveModal(null)} />
      )}

      <GodotFilesModal open={activeModal === 'godot'} onClose={() => setActiveModal(null)} />

      {/* Global CRT Scanline Bars + Curved Tube Vignette + Sync Roll + Independent Screen-Light Bloom */}
      {crtMode !== 'off' && (
        <div className="crt-overlay-layer" aria-hidden="true">
          <div className="crt-scanlines" />
          <div className="crt-vignette" />
          <div className="crt-sync-bar" />
          {crtBloom && <div className="crt-screen-bloom" />}
        </div>
      )}
    </div>
  );
}
