import { useEffect, useState } from 'react';
import {
  GROCERIES_COST,
  MAX_PLAYER_TRAITS,
  NIGHT_TRAINER_COST,
  ORIGIN_TRAITS,
  PERSONALITY_LABELS,
  PINBOARD_NOTICES,
  POSITION_TRAITS,
  RESPECT_TIER_BADGES,
  STAT_LABELS,
  WEEKS_PER_SEASON,
  formatCompactName,
  formatSigned,
  generateTeamSheet,
  getBuddyAffinityScore,
  getBuddyTier,
  getBuddyTierLabel,
  getClubById,
  getEffectiveClubOvr,
  getInjurySeverity,
  getItemById,
  getPlayerOverall,
  getRivalTier,
  getRivalTierLabel,
  getSelectionInfo,
  getSquadRespectTier,
  getSquadTier,
  getTotalModifier,
  getWeeklyGrossWage,
  normalizeInjuryState,
  sortLeagueTable,
} from '../game/engine';
import {
  formatCalendarDate,
  getDayOfWeek,
  getFixtureOnDay,
  getNextUpcomingFixture,
} from '../game/fixtures';
import {
  playClick,
  playCloseModal,
  playHover,
  playOpenModal,
  playWireTick,
} from '../game/sound';
import type { DailyNewsEntry, SaveData, StatKey, TicketStub } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface CareerHubProps {
  save: SaveData;
  statusBanner: string;
  savedFlash: boolean;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onSimToMatch: () => void;
  onPlayMatchday: () => void;
  onAttendMorning: () => void;
  onSkipMorning: () => void;
  onEveningGroceries: () => void;
  onEveningNightTrainer: (stat: 'passing' | 'shooting' | 'pace') => void;
  onEveningStayIn: (cleanBoots: boolean) => void;
  onOpenCityMap: () => void;
  onOpenFixtures: () => void;
  onOpenLeagueTable: () => void;
  onOpenBank?: () => void;
  onExploreStreetRps?: () => void;
  onSave: () => void;
  onRetire: () => void;
  onOpenGodotFiles: () => void;
  onCycleNews: () => void;
}

type HubTab = 'today' | 'player' | 'squad';
type HubModal = 'none' | 'actions' | 'squad_finances' | 'retire';
type SquadFinanceTab = 'team' | 'finances' | 'table';

const ALL_STAT_KEYS: StatKey[] = ['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'];

function AffinityBar({ pct }: { pct: number }) {
  const clamped = Math.max(4, Math.min(100, pct));
  return (
    <div className="h-2 w-full border border-[#111111] bg-[#F4F3EE] overflow-hidden">
      <div
        className="h-full bg-[#111111] transition-all duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function CareerHub({
  save,
  statusBanner,
  savedFlash,
  sfxEnabled,
  onToggleSfx,
  onSimToMatch,
  onPlayMatchday,
  onAttendMorning,
  onSkipMorning,
  onEveningGroceries,
  onEveningNightTrainer,
  onEveningStayIn,
  onOpenCityMap,
  onOpenFixtures,
  onOpenLeagueTable,
  onSave,
  onRetire,
  onOpenGodotFiles,
  onCycleNews,
}: CareerHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>('today');
  const [activeModal, setActiveModal] = useState<HubModal>('none');
  const [sfTab, setSfTab] = useState<SquadFinanceTab>('team');
  const [showNightPicker, setShowNightPicker] = useState(false);
  const [selectedStub, setSelectedStub] = useState<TicketStub | null>(null);
  const [selectedNews, setSelectedNews] = useState<DailyNewsEntry | null>(null);

  useEffect(() => {
    if (activeModal === 'none' && !selectedNews) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (selectedNews) {
          setSelectedNews(null);
        } else {
          playCloseModal(sfxEnabled);
          setActiveModal('none');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, selectedNews, sfxEnabled]);

  const openModal = (modal: HubModal) => {
    playOpenModal(sfxEnabled);
    setShowNightPicker(false);
    setActiveModal(modal);
  };

  const closeModal = () => {
    playCloseModal(sfxEnabled);
    setActiveModal('none');
  };

  const { player, log, fixtures } = save;
  const club = getClubById(player.clubId);
  const clubEff = getEffectiveClubOvr(club, save.clubStates?.[club.id]);
  const ovr = getPlayerOverall(player);
  const selection = getSelectionInfo(player, club);
  const squadTier = getSquadTier(player);
  const equippedItem = getItemById(player.equippedItemId);
  const dow = getDayOfWeek(player.dayIndex);
  const isNightTrainerDay = dow === 'Tue' || dow === 'Thu';
  const alreadyFatigued = (player.moodTags ?? []).some((t) => t.id === 'fatigued');
  const normalizedPlayer = normalizeInjuryState(player).player;
  const isInjured = normalizedPlayer.injuryDays > 0;
  const injSeverity = getInjurySeverity(normalizedPlayer.injuryDays);
  const injuryLabel = `${injSeverity === 'NONE' ? 'INJURED' : injSeverity} ${normalizedPlayer.injuryDays}D`;
  const compactName = formatCompactName(player.name);
  const buddyAffinityScore = player.buddyTrust ?? getBuddyAffinityScore(player.buddy);
  const buddyTierLabel = getBuddyTierLabel(getBuddyTier(buddyAffinityScore));
  const rivalHeatScore = player.rivalHeat ?? 35;
  const rivalTierLabel = getRivalTierLabel(getRivalTier(rivalHeatScore));
  const gafferTrust = player.gafferTrust ?? player.approval;
  const squadRespect = player.squadRespect ?? 42;
  const respectBadge = RESPECT_TIER_BADGES[getSquadRespectTier(squadRespect)];
  const activeStatuses = player.activeStatuses ?? [];
  const totalDebt = player.debt ?? 0;
  const cashDisplay = player.cash < 0 ? `-£${Math.abs(player.cash)}` : `£${player.cash}`;

  const todayFixture = getFixtureOnDay(fixtures, player.dayIndex);
  const nextFixture = getNextUpcomingFixture(fixtures, player.dayIndex);
  const daysUntilMatch = nextFixture ? nextFixture.dayIndex - player.dayIndex : 0;
  const opponentClub = nextFixture
    ? getClubById(
        nextFixture.homeClubId === player.clubId ? nextFixture.awayClubId : nextFixture.homeClubId,
      )
    : null;
  const oppEff = opponentClub
    ? getEffectiveClubOvr(opponentClub, save.clubStates?.[opponentClub.id])
    : null;

  const dailyNewsFeed: DailyNewsEntry[] =
    Array.isArray(save.dailyNewsFeed) && save.dailyNewsFeed.length > 0
      ? save.dailyNewsFeed.slice(0, 4)
      : save.dailyNews
        ? [save.dailyNews]
        : [];

  // Combine top 1-2 live wire headlines + daily news (max 5 total)
  const combinedWire: Array<{ id: string; tag: string; text: string; inverted?: boolean }> = [
    ...(save.leagueWire ?? []).slice(0, 2).map((w) => ({
      id: w.id,
      tag: w.tag,
      text: w.headline,
      inverted: w.tag === 'RIVAL' || w.tag === 'UPSET',
    })),
    ...dailyNewsFeed.map((d) => ({
      id: d.id,
      tag: d.category,
      text: d.text,
      inverted: d.text.includes('[BITTER RIVALS]') || d.text.includes('DERBY'),
    })),
  ].slice(0, 5);

  const statusLine = statusBanner || log[0]?.summary || 'Ready on Pitch Three.';
  const pinboardLines =
    PINBOARD_NOTICES[(save.pinboardIndex ?? 0) % PINBOARD_NOTICES.length] ?? PINBOARD_NOTICES[0];

  const sortedLeague = sortLeagueTable(save.league);
  const tablePos = Math.max(1, sortedLeague.findIndex((r) => r.clubId === club.id) + 1);
  const payslip = player.lastPayslip;

  const rivalAvg =
    player.rival && (player.rival.appearances ?? 0) > 0
      ? ((player.rival.ratingSum ?? 0) / (player.rival.appearances ?? 1)).toFixed(1)
      : '--';
  const myAvg =
    player.ratedApps > 0 ? (player.ratingSum / player.ratedApps).toFixed(1) : '--';

  const tabClass = (tab: HubTab) =>
    activeTab === tab
      ? 'bg-[#111111] text-[#F4F3EE] px-4 py-1.5 font-mono text-[10px] font-bold tracking-wider border-r border-[#111111] whitespace-nowrap'
      : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC] px-4 py-1.5 font-mono text-[10px] font-bold tracking-wider border-r border-[#111111] whitespace-nowrap transition-colors';

  const teamSheet =
    nextFixture && activeModal === 'squad_finances' && sfTab === 'team'
      ? generateTeamSheet(
          getClubById(nextFixture.homeClubId),
          getClubById(nextFixture.awayClubId),
          player,
          selection.status,
          nextFixture.homeClubId === player.clubId,
        )
      : null;

  return (
    <div className="h-screen max-h-screen overflow-hidden w-full pitch-backdrop p-2.5 flex flex-col items-center justify-center">
      <div className="zine-card w-full max-w-[1240px] h-full max-h-[696px] text-[#111111] overflow-hidden flex flex-col">
        {/* Slim Ink Header with [SFX: ON / OFF] */}
        <header className="h-12 shrink-0 px-4 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight whitespace-nowrap leading-none">
              {(activeTab === 'today' ? compactName : player.name).toUpperCase()}
            </h1>
            <span className="text-[10px] font-mono text-[#E6E4DC] whitespace-nowrap hidden sm:inline">
              {player.position} / {club.name} (#{tablePos}) / {squadTier}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-mono tabular-nums shrink-0">
            <span className="border border-[#F4F3EE] px-1.5 py-0.5 font-bold hidden md:inline">
              MW {player.week}/{WEEKS_PER_SEASON}
            </span>
            <span className="font-bold underline underline-offset-4">
              {formatCalendarDate(player.dayIndex)}
            </span>
            <button
              type="button"
              onClick={onToggleSfx}
              className="border border-[#F4F3EE] px-2 py-0.5 font-bold hover:bg-[#F4F3EE] hover:text-[#111111]"
            >
              [{sfxEnabled ? 'SFX: ON' : 'SFX: OFF'}]
            </button>
            {savedFlash && (
              <span className="bg-[#F4F3EE] text-[#111111] px-1.5 py-0.5 font-bold animate-saved-flash">
                SAVED
              </span>
            )}
          </div>
        </header>

        {/* Single-line Status Ticker */}
        <div className="h-7 shrink-0 px-4 bg-[#E6E4DC] border-b border-[#111111] flex items-center gap-2 text-[10px] font-mono">
          <span className="shrink-0 bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 leading-none font-bold">
            DISPATCH
          </span>
          <span role="status" className="truncate font-semibold text-[#111111]">
            {statusLine}
          </span>
        </div>

        {/* Clean Tab Bar */}
        <nav
          role="tablist"
          aria-label="Career Hub sections"
          className="h-8 shrink-0 flex items-center bg-[#F4F3EE] border-b border-[#111111]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'today'}
            onClick={() => {
              playClick(sfxEnabled);
              setActiveTab('today');
            }}
            className={tabClass('today')}
          >
            TODAY
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'player'}
            onClick={() => {
              playClick(sfxEnabled);
              setActiveTab('player');
            }}
            className={tabClass('player')}
          >
            PLAYER &amp; TRAITS
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'squad'}
            onClick={() => {
              playClick(sfxEnabled);
              setActiveTab('squad');
            }}
            className={tabClass('squad')}
          >
            SQUAD &amp; LOG
          </button>
          <div className="ml-auto pr-4 font-mono text-[10px] text-[#9A9890] hidden sm:block">
            {dow.toUpperCase()} / {player.morningDone ? 'EVENING OPEN' : 'MORNING PENDING'} / PANTRY {player.pantry}/3
          </div>
        </nav>

        {/* TAB 1: DE-CLUTTERED 2-SECOND TODAY SCREEN (3 Columns, Zero Scroll at 1280x720) */}
        {activeTab === 'today' && (
          <main className="flex-1 min-h-0 bg-[#F4F3EE] p-4 grid grid-cols-12 gap-4 items-stretch overflow-hidden">
            {/* LEFT: Live NEWS / WIRE (max 5 punchy headlines) */}
            <section className="col-span-12 md:col-span-4 border border-[#111111] bg-[#F4F3EE] flex flex-col min-h-0">
              <div className="px-3 py-2 border-b border-[#111111] bg-[#E6E4DC] flex items-center justify-between gap-2 font-mono text-[10px] font-bold shrink-0">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#111111] animate-live-dot" aria-hidden="true" />
                  NEWS / WIRE
                </span>
                <button
                  type="button"
                  onMouseEnter={() => playHover(sfxEnabled)}
                  onClick={() => {
                    playWireTick(sfxEnabled);
                    onCycleNews();
                  }}
                  className="border border-[#111111] bg-[#F4F3EE] px-2 py-0.5 text-[9px] font-bold hover:bg-[#111111] hover:text-[#F4F3EE]"
                >
                  [NEXT]
                </button>
              </div>

              <div className="flex-1 min-h-0 flex flex-col divide-y divide-[#111111]/20 overflow-hidden">
                {combinedWire.map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() =>
                      setSelectedNews({
                        id: item.id,
                        dayIndex: player.dayIndex,
                        category: 'LOCAL',
                        text: item.text,
                      })
                    }
                    className="flex-1 min-h-0 px-3 py-2 text-left flex flex-col justify-center gap-1 hover:bg-[#E6E4DC]/80 transition-colors animate-wire-slide"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 font-mono text-[8.5px] font-bold leading-none ${
                          item.inverted
                            ? 'bg-[#111111] text-[#F4F3EE]'
                            : 'border border-[#111111] bg-[#E6E4DC] text-[#111111]'
                        }`}
                      >
                        {item.tag}
                      </span>
                      {idx === 0 && nextFixture?.rivalryTier === 'BITTER' && (
                        <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-mono text-[8.5px] font-bold leading-none">
                          [BITTER RIVALS]
                        </span>
                      )}
                      {idx === 0 && nextFixture?.rivalryTier === 'MODERATE' && (
                        <span className="border border-[#111111] px-1.5 py-0.5 font-mono text-[8.5px] font-bold leading-none">
                          [GRUDGE]
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[10.5px] leading-snug text-[#111111] line-clamp-2">
                      {item.text}
                      {idx === 0 && <span className="animate-cursor-blink ml-0.5 font-bold">_</span>}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* CENTER: Fixture Card + Status Strip + 1 Primary CTA */}
            <section className="col-span-12 md:col-span-5 flex flex-col gap-3 min-h-0 justify-between">
              {nextFixture && opponentClub && oppEff ? (
                <div className="border-2 border-[#111111] bg-[#E6E4DC] p-4 flex flex-col gap-3 flex-1 min-h-0 justify-between">
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold">
                      <span>
                        {todayFixture ? 'MATCHDAY TODAY' : `NEXT IN ${daysUntilMatch}D`} / {nextFixture.competition} / {nextFixture.weather ?? 'DRY'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {nextFixture.rivalryTier === 'BITTER' && (
                          <span className="bg-[#111111] text-[#F4F3EE] px-2 py-0.5 text-[9.5px] font-bold animate-stamp-slam">
                            [BITTER RIVALS]
                          </span>
                        )}
                        {nextFixture.rivalryTier === 'MODERATE' && (
                          <span className="border border-[#111111] bg-[#F4F3EE] px-2 py-0.5 text-[9.5px] font-bold">
                            [GRUDGE]
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-1">
                      <div className="font-mono text-[10px] text-[#9A9890]">
                        {nextFixture.homeClubId === player.clubId ? 'HOME FIXTURE' : 'AWAY FIXTURE'} / {nextFixture.dateLabel} / {nextFixture.kickoff}
                      </div>
                      <h2 className="font-display text-5xl font-bold leading-none tracking-tight mt-1">
                        {nextFixture.homeClubId === player.clubId ? 'vs ' : '@ '}
                        {opponentClub.name.toUpperCase()}
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 font-mono text-[10px] tabular-nums">
                      <div className="border border-[#111111] bg-[#F4F3EE] px-2.5 py-2">
                        <div className="text-[8.5px] text-[#9A9890]">{club.code} (YOU)</div>
                        <div className="font-bold text-xs">
                          EFF {clubEff.effectiveOvr} / MOR {clubEff.morale}
                        </div>
                        {clubEff.isMeltdown && (
                          <span className="inline-block mt-1 bg-[#111111] text-[#F4F3EE] px-1 text-[8px] font-bold">
                            [MELTDOWN]
                          </span>
                        )}
                      </div>
                      <div className="border border-[#111111] bg-[#F4F3EE] px-2.5 py-2">
                        <div className="text-[8.5px] text-[#9A9890]">{opponentClub.code} (OPP)</div>
                        <div className="font-bold text-xs">
                          EFF {oppEff.effectiveOvr} / MOR {oppEff.morale}
                        </div>
                        {oppEff.isMeltdown && (
                          <span className="inline-block mt-1 bg-[#111111] text-[#F4F3EE] px-1 text-[8px] font-bold">
                            [MELTDOWN]
                          </span>
                        )}
                      </div>
                    </div>

                    <PlaceholderArtBox
                      label={
                        todayFixture
                          ? `FIG. 01 / ${club.code} vs ${opponentClub.code}`
                          : `FIG. 01 / PITCH THREE (${dow.toUpperCase()})`
                      }
                      className="h-28 mt-1"
                    />
                  </div>

                  {/* Primary CTA — Strictly 1 prominent button */}
                  <button
                    type="button"
                    onMouseEnter={() => playHover(sfxEnabled)}
                    onClick={() => {
                      playClick(sfxEnabled);
                      if (todayFixture) onPlayMatchday();
                      else onSimToMatch();
                    }}
                    className="zine-btn-ink w-full py-3.5 font-mono text-sm font-bold tracking-wider"
                  >
                    {todayFixture ? '[PLAY MATCHDAY]' : '[ADVANCE DAY]'}
                  </button>
                </div>
              ) : (
                <div className="border-2 border-[#111111] bg-[#E6E4DC] p-6 text-center font-mono text-xs flex-1 flex items-center justify-center">
                  Season fixtures complete. Check your Front Page Verdict.
                </div>
              )}

              {/* Active Statuses Strip */}
              <div className="border border-[#111111] bg-[#F4F3EE] px-3 py-2 flex flex-col gap-1.5 shrink-0">
                <div className="flex items-center justify-between font-mono text-[9.5px] font-bold">
                  <span>ACTIVE STATUSES &amp; CONDITIONS</span>
                  <span className="text-[#9A9890]">
                    {selection.label.toUpperCase()} / {player.dressingRoomMood ?? 'TENSE'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[22px] items-center font-mono text-[9.5px]">
                  {isInjured && (
                    <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-bold">
                      [{injuryLabel}]
                    </span>
                  )}
                  {alreadyFatigued && (
                    <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-bold">
                      [FATIGUED -2]
                    </span>
                  )}
                  {(player.suspendedMatches ?? 0) > 0 && (
                    <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-bold">
                      [SUSPENDED {player.suspendedMatches}M]
                    </span>
                  )}
                  {activeStatuses.map((st) => (
                    <span
                      key={st.id}
                      className={`px-1.5 py-0.5 border border-[#111111] font-bold ${
                        st.kind === 'buff'
                          ? 'bg-[#111111] text-[#F4F3EE]'
                          : 'bg-[#E6E4DC] text-[#111111]'
                      }`}
                    >
                      [{st.kind === 'buff' ? 'BUFF' : 'DEBUFF'}: {st.label.toUpperCase()} {st.daysLeft}D]
                    </span>
                  ))}
                  {!isInjured &&
                    !alreadyFatigued &&
                    (player.suspendedMatches ?? 0) === 0 &&
                    activeStatuses.length === 0 && (
                      <span className="text-[#9A9890]">Clear ledger — no active buffs or debuffs.</span>
                    )}
                </div>
              </div>
            </section>

            {/* RIGHT: Compact Player Card + 3 Grouped Hub Buttons */}
            <section className="col-span-12 md:col-span-3 flex flex-col gap-3 min-h-0 justify-between">
              <div className="border border-[#111111] bg-[#F4F3EE] p-3.5 flex flex-col gap-2 font-mono text-xs tabular-nums">
                <div className="flex items-baseline justify-between border-b border-[#111111] pb-1.5">
                  <span className="text-[10px] font-bold text-[#9A9890]">PLAYER CARD</span>
                  <span className="font-display text-3xl font-bold leading-none">OVR {ovr}</span>
                </div>

                <div className="flex justify-between py-0.5 border-b border-[#111111]/15">
                  <span>MORALE / FORM</span>
                  <strong>{player.stats.morale} / {player.stats.form}</strong>
                </div>
                <div className="flex justify-between py-0.5 border-b border-[#111111]/15">
                  <span>CASH / DEBT</span>
                  <strong className={player.financialDistress ? 'bg-[#111111] text-[#F4F3EE] px-1' : ''}>
                    {cashDisplay}{totalDebt > 0 ? ` (-£${totalDebt})` : ''}
                  </strong>
                </div>
                <div className="flex justify-between py-0.5 border-b border-[#111111]/15">
                  <span>GAFFER TRUST</span>
                  <strong>{gafferTrust}/100</strong>
                </div>
                <div className="flex justify-between py-0.5 border-b border-[#111111]/15">
                  <span>SQUAD RESPECT</span>
                  <strong>{squadRespect} {respectBadge}</strong>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>STAMINA / SHP</span>
                  <strong>{player.stats.stamina} / {player.matchSharpness ?? 54}%</strong>
                </div>
                {player.financialDistress && (
                  <div className="bg-[#111111] text-[#F4F3EE] px-2 py-1 text-[9.5px] font-bold text-center">
                    [FINANCIAL DISTRESS: £0 FLOOR]
                  </div>
                )}
              </div>

              {/* Free Morning Choice — explicit [TRAIN] / [SKIP TRAINING] outside modal */}
              {!todayFixture && !player.morningDone && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onMouseEnter={() => playHover(sfxEnabled)}
                    onClick={() => {
                      playClick(sfxEnabled);
                      onAttendMorning();
                    }}
                    className="zine-btn-ink px-2 py-2 font-mono text-[10px] font-bold"
                  >
                    {isInjured ? '[PHYSIO REHAB]' : '[TRAIN]'}
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => playHover(sfxEnabled)}
                    onClick={() => {
                      playClick(sfxEnabled);
                      onSkipMorning();
                    }}
                    className="zine-btn px-2 py-2 font-mono text-[10px] font-bold"
                  >
                    [SKIP TRAINING]
                  </button>
                </div>
              )}

              {/* Strictly 3 Grouped Single-Entry Hub Buttons */}
              <div className="flex flex-col gap-2 flex-1 justify-end">
                <button
                  type="button"
                  onMouseEnter={() => playHover(sfxEnabled)}
                  onClick={() => openModal('actions')}
                  className="zine-btn w-full px-3.5 py-2.5 text-left flex flex-col gap-0.5 border-2"
                >
                  <span className="font-mono text-xs font-bold">[ACTIONS]</span>
                  <span className="font-mono text-[9.5px] text-[#9A9890]">
                    Train / Skip / Rest / Shop / Explore
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => playHover(sfxEnabled)}
                  onClick={() => {
                    playClick(sfxEnabled);
                    onOpenCityMap();
                  }}
                  className="zine-btn w-full px-3.5 py-2.5 text-left flex flex-col gap-0.5 border-2"
                >
                  <span className="font-mono text-xs font-bold">[CITY &amp; CASINO]</span>
                  <span className="font-mono text-[9.5px] text-[#9A9890]">
                    5 spots / Shop / Bank / Blackjack
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => playHover(sfxEnabled)}
                  onClick={() => {
                    setSfTab('team');
                    openModal('squad_finances');
                  }}
                  className="zine-btn w-full px-3.5 py-2.5 text-left flex flex-col gap-0.5 border-2"
                >
                  <span className="font-mono text-xs font-bold">[SQUAD &amp; FINANCES]</span>
                  <span className="font-mono text-[9.5px] text-[#9A9890]">
                    Team sheet / Loans / League table
                  </span>
                </button>
              </div>
            </section>
          </main>
        )}

        {/* TAB 2: PLAYER & TRAITS */}
        {activeTab === 'player' && (
          <main className="flex-1 min-h-0 overflow-y-auto bg-[#F4F3EE] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 animate-reveal-up">
            <section className="md:col-span-6 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[#111111] pb-1.5">
                <h2 className="text-xs font-mono font-bold">ATTRIBUTES &amp; FORM</h2>
                <span className="text-[10px] font-mono text-[#9A9890]">VAL / MOD</span>
              </div>
              <div className="flex flex-col gap-2">
                {ALL_STAT_KEYS.map((key) => {
                  const val = player.stats[key];
                  const mod = getTotalModifier(player, key);
                  const isTrait = POSITION_TRAITS[player.position].includes(key);
                  return (
                    <div key={key}>
                      <div className="flex items-baseline justify-between text-xs mb-0.5">
                        <span className="font-bold">
                          {STAT_LABELS[key]}
                          {isTrait && <span className="ml-1 font-mono text-[10px] text-[#9A9890]">(+2 ROLE)</span>}
                        </span>
                        <span className="font-mono tabular-nums text-[#9A9890]">
                          <strong className="text-sm text-[#111111]">{val}</strong> / {formatSigned(mod.totalMod)}
                        </span>
                      </div>
                      <div className="h-2 w-full border border-[#111111] bg-[#E6E4DC]">
                        <div
                          className={`h-full transition-all duration-300 ${isTrait ? 'bg-[#111111]' : 'bg-[#9A9890]'}`}
                          style={{ width: `${Math.min(100, Math.max(2, val))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border border-[#111111] bg-[#E6E4DC] p-3 font-mono text-[11px] tabular-nums flex flex-col gap-1">
                <div className="font-bold border-b border-[#111111] pb-1 mb-0.5">
                  SCHOLAR PAYSLIP (EST. £{getWeeklyGrossWage(player)}/WK)
                </div>
                {payslip ? (
                  <>
                    <div className="flex justify-between">
                      <span>WEEK {payslip.week} GROSS</span>
                      <span>+£{payslip.gross}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>DIGS &amp; BUS/KIT</span>
                      <span>-£{payslip.digs + payslip.busKit}</span>
                    </div>
                    <div className="border-t border-[#111111] pt-1 flex justify-between font-bold">
                      <span>NET / BALANCE</span>
                      <span>
                        {payslip.net >= 0 ? `+£${payslip.net}` : `-£${Math.abs(payslip.net)}`} / {cashDisplay}
                      </span>
                    </div>
                  </>
                ) : (
                  <span>First weekly slip prints Monday morning.</span>
                )}
              </div>
            </section>

            <section className="md:col-span-6 flex flex-col gap-4">
              <div>
                <div className="flex items-baseline justify-between border-b border-[#111111] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">EQUIPPED GEAR</h2>
                  <button
                    type="button"
                    onClick={() => {
                      playClick(sfxEnabled);
                      onOpenCityMap();
                    }}
                    className="font-mono text-[10px] font-bold underline"
                  >
                    OPEN SHOP
                  </button>
                </div>
                {equippedItem ? (
                  <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-2 font-mono text-xs flex justify-between">
                    <strong>{equippedItem.name.toUpperCase()}</strong>
                    <span>{equippedItem.effectText}</span>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[#9A9890]">Standard academy issue.</p>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b border-[#111111] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">TRAITS &amp; QUIRKS</h2>
                  <span className="text-[10px] font-mono text-[#9A9890]">
                    {player.traits.length} / {MAX_PLAYER_TRAITS}
                  </span>
                </div>
                {player.originTraitId && ORIGIN_TRAITS[player.originTraitId] && (() => {
                  const origin = ORIGIN_TRAITS[player.originTraitId];
                  return (
                    <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-2 mb-2 font-mono">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold">
                          [ORIGIN] {origin.name.toUpperCase()}
                        </span>
                        <span className="text-[10px] text-[#E6E4DC] shrink-0">
                          {origin.statStamp}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#E6E4DC] mt-0.5 leading-snug">
                        {origin.perkStamp} // TRADE-OFF: {origin.tradeoffStamp}
                      </div>
                    </div>
                  );
                })()}
                {player.traits.length === 0 ? (
                  <p className="text-xs font-mono text-[#9A9890]">
                    {player.originTraitId
                      ? '0 / 5 earned quirks — gained through decisive moments.'
                      : 'Earned through decisive moments.'}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {player.traits.map((tr) => (
                      <span
                        key={tr.id}
                        className={`border border-[#111111] px-2 py-1 text-[10px] font-mono font-bold ${
                          tr.negative ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#E6E4DC] text-[#111111]'
                        }`}
                      >
                        {tr.label} ({tr.effectText})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b border-[#111111] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">ACTIVE STATUSES</h2>
                  <span className="text-[10px] font-mono text-[#9A9890]">{activeStatuses.length} active</span>
                </div>
                {activeStatuses.length === 0 ? (
                  <p className="text-xs font-mono text-[#9A9890]">Steady week — clear head.</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {activeStatuses.map((st) => (
                      <div
                        key={st.id}
                        className={`border border-[#111111] px-2.5 py-1 text-xs font-mono flex justify-between ${
                          st.kind === 'buff' ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#E6E4DC] text-[#111111]'
                        }`}
                      >
                        <span>[{st.kind === 'buff' ? 'BUFF' : 'DEBUFF'}] {st.label}: {st.effectText}</span>
                        <span>{st.daysLeft}d</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </main>
        )}

        {/* TAB 3: SQUAD & LOG */}
        {activeTab === 'squad' && (
          <main className="flex-1 min-h-0 overflow-y-auto bg-[#F4F3EE] p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 animate-reveal-up">
            <section className="lg:col-span-5 flex flex-col gap-3">
              {player.buddy && (
                <div className="border border-[#111111] bg-[#E6E4DC] p-3">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>BUDDY / {buddyTierLabel}</span>
                    <span>{buddyAffinityScore}/100</span>
                  </div>
                  <div className="font-display text-2xl font-bold">{player.buddy.name}</div>
                  <p className="text-xs font-mono mt-0.5">{player.buddy.quirk}</p>
                  <div className="mt-2"><AffinityBar pct={buddyAffinityScore} /></div>
                </div>
              )}
              {player.rival && (
                <div className="border border-[#111111] bg-[#F4F3EE] p-3">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>RIVAL / {rivalTierLabel} ({rivalHeatScore})</span>
                    <span>AVG {rivalAvg}</span>
                  </div>
                  <div className="font-display text-2xl font-bold">{player.rival.name}</div>
                  <p className="text-xs font-mono mt-0.5">{player.rival.quirk}</p>
                  <div className="mt-2 pt-2 border-t border-[#111111]/30 flex justify-between font-mono text-[10px] tabular-nums">
                    <span>RIVAL: {player.rival.goals ?? 0}G {player.rival.assists ?? 0}A</span>
                    <span>YOU: {player.seasonGoals}G {player.seasonAssists}A ({myAvg})</span>
                  </div>
                </div>
              )}
              <div className="border border-[#111111] bg-[#E6E4DC] p-3">
                <div className="font-mono text-[10px] font-bold border-b border-[#111111] pb-1 mb-1">
                  CLUB PINBOARD
                </div>
                {pinboardLines.map((line, i) => (
                  <p key={i} className="font-mono text-[10px] leading-relaxed">— {line}</p>
                ))}
              </div>
            </section>

            <section className="lg:col-span-7 flex flex-col gap-3">
              <div>
                <div className="flex items-center justify-between border-b border-[#111111] pb-1 mb-1.5">
                  <h2 className="font-mono text-xs font-bold">MATCHDAY TICKET STUBS</h2>
                  <span className="font-mono text-[10px] text-[#9A9890]">{(save.ticketStubs ?? []).length}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(save.ticketStubs ?? []).slice(0, 8).map((stub) => (
                    <button
                      key={stub.fixtureId}
                      type="button"
                      onClick={() =>
                        setSelectedStub((prev) => (prev?.fixtureId === stub.fixtureId ? null : stub))
                      }
                      className={`border border-[#111111] px-2 py-1 font-mono text-[10px] tabular-nums ${
                        selectedStub?.fixtureId === stub.fixtureId
                          ? 'bg-[#111111] text-[#F4F3EE]'
                          : 'bg-[#E6E4DC] text-[#111111]'
                      }`}
                    >
                      {stub.opponentCode} {stub.score}
                    </button>
                  ))}
                  {(save.ticketStubs ?? []).length === 0 && (
                    <span className="font-mono text-xs text-[#9A9890]">No ticket stubs yet.</span>
                  )}
                </div>
                {selectedStub && (
                  <div className="mt-1.5 border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-1.5 font-mono text-[10px]">
                    {selectedStub.dateLabel} / {selectedStub.opponentName} / Rating {selectedStub.rating ?? '--'} — &ldquo;{selectedStub.headline}&rdquo;
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between border-b border-[#111111] pb-1 mb-1">
                  <h2 className="font-mono text-xs font-bold">CAREER LOG</h2>
                  <span className="font-mono text-[10px] text-[#9A9890]">{log.length} lines</span>
                </div>
                <ul className="divide-y divide-[#111111]/15 max-h-48 overflow-y-auto pr-1">
                  {log.slice(0, 20).map((entry, idx) => (
                    <li key={`${entry.season}-${entry.week}-${idx}`} className="py-1 text-[11px] flex gap-2">
                      <span className="font-mono text-[10px] text-[#9A9890] shrink-0">
                        {entry.dayLabel ?? `W${entry.week}`}
                      </span>
                      <span className={entry.kind === 'headline' ? 'font-bold' : ''}>{entry.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </main>
        )}

        {/* Slim Footer */}
        <footer className="h-10 shrink-0 px-4 bg-[#E6E4DC] border-t border-[#111111] flex items-center gap-2 font-mono text-[10px] font-bold">
          <button type="button" onClick={onOpenFixtures} className="zine-btn px-3 py-1">
            Fixtures
          </button>
          <button type="button" onClick={onOpenLeagueTable} className="zine-btn px-3 py-1">
            Table
          </button>
          <button type="button" onClick={onSave} className="zine-btn px-3 py-1">
            Save
          </button>
          <button type="button" onClick={onOpenGodotFiles} className="zine-btn px-3 py-1">
            Godot 4 Files
          </button>
          <button
            type="button"
            onClick={() => openModal('retire')}
            className="zine-btn px-3 py-1 ml-auto"
          >
            Retire
          </button>
        </footer>
      </div>

      {/* MODAL 1: [ACTIONS] — Morning Training / Physio / Explore / Rest */}
      {activeModal === 'actions' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Daily Actions"
        >
          <div className="zine-modal w-full max-w-[660px] text-[#111111] overflow-hidden animate-reveal-up">
            <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] text-[#E6E4DC]">
                  {formatCalendarDate(player.dayIndex)} / DAILY SCHEDULE
                </div>
                <h2 className="font-display text-2xl font-bold leading-none">ACTIONS</h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="border border-[#F4F3EE] px-2.5 py-1 font-mono text-[10px] font-bold hover:bg-[#F4F3EE] hover:text-[#111111]"
              >
                [ESC] CLOSE
              </button>
            </header>

            <div className="p-5 bg-[#F4F3EE] flex flex-col gap-3">
              {/* Morning Choice — Always Optional */}
              <div className="border border-[#111111] p-3 bg-[#E6E4DC] flex flex-col gap-2">
                <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                  <span>MORNING (09:30 / PITCH 3)</span>
                  <span>{player.morningDone ? '[x] DONE' : '[OPTIONAL CHOICE]'}</span>
                </div>
                {player.morningDone ? (
                  <p className="font-mono text-xs">Morning logged. Pick one slot below.</p>
                ) : isInjured ? (
                  <button
                    type="button"
                    onClick={() => {
                      onAttendMorning();
                      closeModal();
                    }}
                    className="zine-btn-ink py-2.5 px-4 font-mono text-xs font-bold"
                  >
                    [PHYSIO REHAB — {injuryLabel}]
                  </button>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onAttendMorning();
                        closeModal();
                      }}
                      className="zine-btn-ink p-3 text-left flex flex-col gap-0.5"
                    >
                      <span className="font-mono text-xs font-bold">[TRAIN]</span>
                      <span className="font-mono text-[9.5px] opacity-85">+Sharpness / +Trust / -Stamina</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSkipMorning();
                        closeModal();
                      }}
                      className="zine-btn p-3 text-left flex flex-col gap-0.5"
                    >
                      <span className="font-mono text-xs font-bold">[SKIP TRAINING]</span>
                      <span className="font-mono text-[9.5px] text-[#9A9890]">
                        Saves Stamina / -3 Trust / -2 Sharpness
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Evening / Free Time — Always Unlocked */}
              <div className="border border-[#111111] p-3 flex flex-col gap-2 bg-[#F4F3EE]">
                <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                  <span>CITY, REST &amp; EXTRAS (ALWAYS OPEN)</span>
                  <span>{isNightTrainerDay ? 'NIGHT TRAINER OPEN' : 'TUE/THU ONLY'}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onEveningGroceries();
                      closeModal();
                    }}
                    className="zine-btn p-2.5 text-left flex flex-col gap-0.5"
                  >
                    <span className="font-mono text-xs font-bold">[CORNER SHOP -£{GROCERIES_COST}]</span>
                    <span className="font-mono text-[9px] text-[#9A9890]">Refill Pantry 3/3</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isNightTrainerDay}
                    onClick={() => setShowNightPicker((p) => !p)}
                    className="zine-btn p-2.5 text-left flex flex-col gap-0.5"
                  >
                    <span className="font-mono text-xs font-bold">[NIGHT TRAINER -£{NIGHT_TRAINER_COST}]</span>
                    <span className="font-mono text-[9px] text-[#9A9890]">+1 permanent stat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onEveningStayIn(false);
                      closeModal();
                    }}
                    className="zine-btn p-2.5 text-left flex flex-col gap-0.5"
                  >
                    <span className="font-mono text-xs font-bold">[REST / STAY IN]</span>
                    <span className="font-mono text-[9px] text-[#9A9890]">Free / clears Fatigue</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      onOpenCityMap();
                    }}
                    className="zine-btn-ink p-2.5 text-left flex flex-col gap-0.5"
                  >
                    <span className="font-mono text-xs font-bold">[EXPLORE CITY]</span>
                    <span className="font-mono text-[9px] opacity-85">5 spots / 25% Street RPS</span>
                  </button>
                </div>

                {showNightPicker && isNightTrainerDay && (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#111111]">
                    {(['passing', 'shooting', 'pace'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          onEveningNightTrainer(st);
                          closeModal();
                        }}
                        className="zine-btn py-1.5 font-mono text-[10px] font-bold"
                      >
                        +1 {st === 'shooting' ? 'FINISHING' : STAT_LABELS[st].toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={player.bootCondition === 'CLEAN'}
                    onClick={() => {
                      onEveningStayIn(true);
                      closeModal();
                    }}
                    className="zine-btn px-3 py-1 font-mono text-[10px] font-bold"
                  >
                    [CLEAN BOOTS +1 MORALE]
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: [SQUAD & FINANCES] — Tabbed Drawer (Team Sheet / Loans / League Table) */}
      {activeModal === 'squad_finances' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Squad and Finances"
        >
          <div className="zine-modal w-full max-w-[820px] max-h-[88vh] flex flex-col text-[#111111] overflow-hidden animate-reveal-up">
            <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold leading-none">SQUAD &amp; FINANCES</h2>
              <button
                type="button"
                onClick={closeModal}
                className="border border-[#F4F3EE] px-2.5 py-1 font-mono text-[10px] font-bold hover:bg-[#F4F3EE] hover:text-[#111111]"
              >
                [ESC] CLOSE
              </button>
            </header>

            <div className="flex border-b border-[#111111] bg-[#E6E4DC] font-mono text-[10px] font-bold shrink-0">
              {(['team', 'finances', 'table'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    playClick(sfxEnabled);
                    setSfTab(t);
                  }}
                  className={`px-4 py-2 border-r border-[#111111] ${
                    sfTab === t ? 'bg-[#111111] text-[#F4F3EE]' : 'text-[#111111]'
                  }`}
                >
                  {t === 'team' ? '[TEAM SHEET]' : t === 'finances' ? '[LOANS / U18 BANK]' : '[LEAGUE TABLE]'}
                </button>
              ))}
            </div>

            <div className="p-4 bg-[#F4F3EE] overflow-y-auto flex-1 min-h-0">
              {sfTab === 'team' && teamSheet && (
                <div className="flex flex-col gap-3">
                  <div className="font-mono text-[10px] font-bold flex flex-wrap justify-between gap-2 bg-[#E6E4DC] border border-[#111111] px-3 py-1.5">
                    <span>RESPECT: {squadRespect} {respectBadge}</span>
                    <span>TRUST: {gafferTrust}/100</span>
                    <span>ROOM: {player.dressingRoomMood ?? 'TENSE'}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {(player.teammates ?? []).map((tm) => (
                      <div key={tm.id} className="border border-[#111111] p-2.5 bg-[#F4F3EE] font-mono text-[10px] flex flex-col gap-1">
                        <div className="flex justify-between font-bold">
                          <span>{tm.name} ({tm.pos})</span>
                          <span>{PERSONALITY_LABELS[tm.personality]}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 border border-[#111111] bg-[#E6E4DC]">
                            <div className="h-full bg-[#111111]" style={{ width: `${tm.approval}%` }} />
                          </div>
                          <span className="tabular-nums font-bold">{tm.approval}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="font-mono text-[10px] text-[#9A9890]">
                    MATCHDAY XI STAMP: <strong>{teamSheet.playerStamp}</strong>
                  </div>
                </div>
              )}

              {sfTab === 'finances' && (
                <div className="flex flex-col gap-3 font-mono text-xs">
                  <div className="border border-[#111111] bg-[#E6E4DC] p-3 flex flex-wrap justify-between gap-2">
                    <span>BALANCE: <strong>{cashDisplay}</strong></span>
                    <span>TOTAL DEBT: <strong>£{totalDebt}</strong></span>
                    <span>RULE: <strong>£0 FLOOR / -£25 BUFFER</strong></span>
                  </div>
                  {(player.loans ?? []).length === 0 ? (
                    <p className="text-[#9A9890]">No active loans. Clean scholar account.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {(player.loans ?? []).map((loan) => (
                        <div key={loan.id} className="border border-[#111111] p-2.5 flex justify-between">
                          <span>{loan.label} (DUE D{loan.dueDayIndex})</span>
                          <strong>£{loan.balance}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      onOpenCityMap();
                    }}
                    className="zine-btn-ink py-2 font-mono text-xs font-bold"
                  >
                    [OPEN CITY MAP / U18 BANK &amp; LOANS]
                  </button>
                </div>
              )}

              {sfTab === 'table' && (
                <div className="flex flex-col gap-2">
                  <table className="w-full border-collapse text-left font-mono text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-[#111111] text-[9.5px] text-[#9A9890]">
                        <th className="py-1 px-1.5">#</th>
                        <th className="py-1 px-1.5">CLUB</th>
                        <th className="py-1 px-1.5 text-right">P</th>
                        <th className="py-1 px-1.5 text-right">GD</th>
                        <th className="py-1 px-1.5 text-right">PTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedLeague.map((row, idx) => {
                        const c = getClubById(row.clubId);
                        const isMe = c.id === club.id;
                        const div =
                          idx === 3 ? 'border-b-2 border-b-[#111111]' : idx === 17 ? 'border-t-2 border-t-[#111111]' : 'border-t border-t-[#111111]/15';
                        return (
                          <tr
                            key={row.clubId}
                            className={`${div} ${isMe ? 'bg-[#111111] text-[#F4F3EE] font-bold' : ''}`}
                          >
                            <td className="py-1 px-1.5">{idx + 1}</td>
                            <td className="py-1 px-1.5">{c.code} — {c.name}</td>
                            <td className="py-1 px-1.5 text-right">{row.played}</td>
                            <td className="py-1 px-1.5 text-right">{row.gf - row.ga >= 0 ? `+${row.gf - row.ga}` : row.gf - row.ga}</td>
                            <td className="py-1 px-1.5 text-right font-bold">{row.points}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      onOpenLeagueTable();
                    }}
                    className="zine-btn py-1.5 font-mono text-[10px] font-bold"
                  >
                    [OPEN FULL LEAGUE TABLE]
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Retire Confirm */}
      {activeModal === 'retire' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="zine-modal w-full max-w-[440px] p-5 bg-[#F4F3EE] text-[#111111] flex flex-col gap-4 animate-reveal-up">
            <h2 className="font-display text-2xl font-bold">END CAREER NOW?</h2>
            <p className="font-mono text-xs">
              Retire at age {player.age} and print your legacy front-page sheet?
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeModal} className="zine-btn px-4 py-1.5 font-mono text-xs font-bold">
                [ESC] CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  closeModal();
                  onRetire();
                }}
                className="zine-btn-ink px-4 py-1.5 font-mono text-xs font-bold"
              >
                [CONFIRM RETIRE]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* News Detail Popover */}
      {selectedNews && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedNews(null)}
        >
          <div
            className="zine-modal w-full max-w-[460px] p-4 bg-[#F4F3EE] text-[#111111] animate-reveal-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#111111] pb-2 mb-3 font-mono text-[10px] font-bold">
              <span>DISPATCH / {formatCalendarDate(selectedNews.dayIndex)}</span>
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="zine-btn px-2 py-0.5 text-[9px]"
              >
                [ESC] CLOSE
              </button>
            </div>
            <p className="font-mono text-xs leading-relaxed">{selectedNews.text}</p>
          </div>
        </div>
      )}
    </div>
  );
}
