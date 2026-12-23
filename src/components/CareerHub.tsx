import { useEffect, useRef, useState } from 'react';
import {
  GROCERIES_COST,
  MAX_PLAYER_TRAITS,
  NIGHT_TRAINER_COST,
  PINBOARD_NOTICES,
  POSITION_TRAITS,
  STAT_LABELS,
  TRAINING_SKIP_FINE,
  WEEKS_PER_SEASON,
  formatCompactName,
  formatSigned,
  getBuddyAffinityScore,
  getBuddyTier,
  getBuddyTierLabel,
  getClubById,
  getInjurySeverity,
  getItemById,
  getPlayerOverall,
  getRivalTier,
  getRivalTierLabel,
  getSelectionInfo,
  getSquadTier,
  getTotalModifier,
  getWeeklyGrossWage,
  normalizeInjuryState,
} from '../game/engine';
import {
  formatCalendarDate,
  getDayOfWeek,
  getFixtureOnDay,
  getNextUpcomingFixture,
  getShortDate,
} from '../game/fixtures';
import type { DailyNewsEntry, SaveData, StatKey, TicketStub } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';
import { TeamSheetDrawer } from './TeamSheetDrawer';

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
  onSave: () => void;
  onRetire: () => void;
  onOpenGodotFiles: () => void;
  onCycleNews: () => void;
}

type HubTab = 'today' | 'player' | 'squad';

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

/** Tiny flat ECG / form line SVG for PLAYER & TRAITS */
function FormSparkLine({ form }: { form: number }) {
  const yMid = 10;
  const amp = Math.max(2, Math.min(8, Math.round((form - 40) / 7)));
  const points = `0,${yMid} 10,${yMid} 16,${yMid - amp} 22,${yMid + amp * 0.7} 28,${yMid - amp * 0.5} 34,${yMid} 56,${yMid}`;
  return (
    <svg width="56" height="20" viewBox="0 0 56 20" fill="none" aria-hidden="true" className="shrink-0">
      <polyline points={points} stroke="#111111" strokeWidth="1.5" />
    </svg>
  );
}

/** Subtle rolling football divider + crisp MW X/18 bar */
function RollingFootballBar({
  speedClass,
  week,
}: {
  speedClass: 'ball-doodle-slow' | 'ball-doodle-normal' | 'ball-doodle-fast';
  week: number;
}) {
  const pct = Math.min(100, Math.round((week / WEEKS_PER_SEASON) * 100));
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex-1 h-5 flex items-center overflow-hidden" aria-hidden="true">
        <div className="w-full border-t border-dashed border-[#111111]/60" />
        <div
          className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none ${speedClass}`}
        >
          <svg width="12" height="8" viewBox="0 0 12 8" fill="none" className="shrink-0">
            <line x1="1" y1="2.5" x2="10" y2="2.5" stroke="#111111" strokeWidth="1.2" />
            <line x1="4" y1="6" x2="11" y2="6" stroke="#111111" strokeWidth="1.2" />
          </svg>
          <svg width="14" height="14" viewBox="0 0 20 20" fill="#F4F3EE" className="ball-doodle-spin shrink-0">
            <circle cx="10" cy="10" r="8" stroke="#111111" strokeWidth="2" fill="#F4F3EE" />
            <polygon points="10,6.2 13.4,8.7 12.1,12.6 7.9,12.6 6.6,8.7" fill="#111111" />
          </svg>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 font-mono text-[10px] tabular-nums">
        <span>MW {week}/{WEEKS_PER_SEASON}</span>
        <div className="w-20 h-1.5 border border-[#111111] bg-[#E6E4DC]">
          <div className="h-full bg-[#111111]" style={{ width: `${pct}%` }} />
        </div>
      </div>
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
  const [showNightPicker, setShowNightPicker] = useState(false);
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [teamSheetOpen, setTeamSheetOpen] = useState(false);
  const [selectedStub, setSelectedStub] = useState<TicketStub | null>(null);
  const [selectedNews, setSelectedNews] = useState<DailyNewsEntry | null>(null);
  const newsBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedNews) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedNews(null);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (newsBoxRef.current && !newsBoxRef.current.contains(e.target as Node)) {
        setSelectedNews(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [selectedNews]);

  const { player, log, fixtures } = save;
  const club = getClubById(player.clubId);
  const ovr = getPlayerOverall(player);
  const selection = getSelectionInfo(player, club);
  const squadTier = getSquadTier(player);
  const equippedItem = getItemById(player.equippedItemId);
  const weeksLeft = Math.max(0, WEEKS_PER_SEASON - player.week + 1);
  const dow = getDayOfWeek(player.dayIndex);
  const isNightTrainerDay = dow === 'Tue' || dow === 'Thu';
  const alreadyFatigued = (player.moodTags ?? []).some((t) => t.id === 'fatigued');
  const normalizedPlayer = normalizeInjuryState(player).player;
  const isInjured = normalizedPlayer.injuryDays > 0;
  const injSeverity = getInjurySeverity(normalizedPlayer.injuryDays);
  const injuryLabel = `${injSeverity === 'NONE' ? 'INJURED' : injSeverity} — ${normalizedPlayer.injuryDays}D LEFT`;
  const compactName = formatCompactName(player.name);
  const buddyAffinityScore = player.buddyTrust ?? getBuddyAffinityScore(player.buddy);
  const buddyTierLabel = getBuddyTierLabel(getBuddyTier(buddyAffinityScore));
  const rivalHeatScore = player.rivalHeat ?? 35;
  const rivalTierLabel = getRivalTierLabel(getRivalTier(rivalHeatScore));
  const activeStatuses = player.activeStatuses ?? [];
  const totalDebt = player.debt ?? 0;
  const coverUpReady = buddyAffinityScore >= 70 && !player.buddyCoverUpUsed;

  const doodleSpeedClass =
    alreadyFatigued || isInjured
      ? 'ball-doodle-slow'
      : (player.trainStreak ?? 0) >= 2 || player.stats.form >= 68
        ? 'ball-doodle-fast'
        : 'ball-doodle-normal';

  const todayFixture = getFixtureOnDay(fixtures, player.dayIndex);
  const nextFixture = getNextUpcomingFixture(fixtures, player.dayIndex);
  const daysUntilMatch = nextFixture ? nextFixture.dayIndex - player.dayIndex : 0;

  const weekStrip = Array.from({ length: 7 }, (_, i) => {
    const idx = player.dayIndex + i;
    const fix = fixtures.find((f) => f.dayIndex === idx && !f.played) ?? null;
    return {
      dayIndex: idx,
      dow: getDayOfWeek(idx),
      shortDate: getShortDate(idx),
      fixture: fix,
      isToday: i === 0,
    };
  });

  const opponentClub = nextFixture
    ? getClubById(
        nextFixture.homeClubId === player.clubId ? nextFixture.awayClubId : nextFixture.homeClubId,
      )
    : null;

  const isRivalMatch = Boolean(
    opponentClub && player.rival && opponentClub.id === player.rival.clubId,
  );

  const dailyNewsFeed: DailyNewsEntry[] =
    Array.isArray(save.dailyNewsFeed) && save.dailyNewsFeed.length > 0
      ? save.dailyNewsFeed.slice(0, 3)
      : save.dailyNews
        ? [save.dailyNews]
        : [];
  const statusLine =
    statusBanner || log[0]?.summary || 'Ready for morning training on Pitch Three.';

  const pinboardLines =
    PINBOARD_NOTICES[(save.pinboardIndex ?? 0) % PINBOARD_NOTICES.length] ?? PINBOARD_NOTICES[0];

  const tabClass = (tab: HubTab) =>
    activeTab === tab
      ? 'bg-[#111111] text-[#F4F3EE] px-4 py-1.5 font-mono text-[11px] font-bold tracking-wider border-r border-[#111111] whitespace-nowrap'
      : 'bg-[#F4F3EE] text-[#111111] hover:bg-[#E6E4DC] px-4 py-1.5 font-mono text-[11px] font-bold tracking-wider border-r border-[#111111] whitespace-nowrap transition-colors';

  const cashDisplay = player.cash < 0 ? `-£${Math.abs(player.cash)}` : `£${player.cash}`;

  const tierFlavor =
    squadTier === 'FIRST XI'
      ? 'Scouts tag your name on the sheet.'
      : squadTier === 'ROTATION'
        ? 'Fighting for set pieces and starts.'
        : 'Buried press notes. Keep your head down.';

  const rivalAvg =
    player.rival && (player.rival.appearances ?? 0) > 0
      ? ((player.rival.ratingSum ?? 0) / (player.rival.appearances ?? 1)).toFixed(1)
      : '—';
  const myAvg =
    player.ratedApps > 0 ? (player.ratingSum / player.ratedApps).toFixed(1) : '—';

  const payslip = player.lastPayslip;

  return (
    <div className="min-h-screen w-full pitch-backdrop px-3 sm:px-5 py-2 flex flex-col items-center justify-center">
      <div className="zine-card w-full max-w-[1160px] text-[#111111] overflow-hidden flex flex-col">
        {/* Slim Ink Header with Contract Review Countdown */}
        <header className="px-4 py-2 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight whitespace-nowrap leading-none">
              {(activeTab === 'today' ? compactName : player.name).toUpperCase()}
            </h1>
            <span className="text-[10px] font-mono text-[#E6E4DC] whitespace-nowrap">
              {player.position} / {club.name} / {squadTier}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10px] font-mono tabular-nums text-[#F4F3EE]">
            <span className="border border-[#F4F3EE] px-1.5 py-0.5 font-bold">
              CONTRACT REVIEW — WKS LEFT: {weeksLeft}
            </span>
            <span className="font-bold underline underline-offset-4">
              {formatCalendarDate(player.dayIndex)}
            </span>
            {savedFlash && (
              <span className="bg-[#F4F3EE] text-[#111111] px-1.5 py-0.5 font-bold animate-saved-flash">
                SAVED
              </span>
            )}
          </div>
        </header>

        {/* Single-Purpose Career / Day Status Ticker Bar */}
        <div className="h-7 px-4 bg-[#E6E4DC] border-b border-[#111111] flex items-center gap-2 text-[10px] font-mono">
          <span className="shrink-0 bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 leading-none font-bold">
            STATUS
          </span>
          <span role="status" className="truncate font-semibold text-[#111111]">
            {statusLine}
          </span>
        </div>

        {/* Tab Bar */}
        <nav
          role="tablist"
          aria-label="Career Hub sections"
          className="flex items-center bg-[#F4F3EE] border-b border-[#111111] overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'today'}
            onClick={() => setActiveTab('today')}
            className={tabClass('today')}
          >
            TODAY
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'player'}
            onClick={() => setActiveTab('player')}
            className={tabClass('player')}
          >
            PLAYER &amp; TRAITS
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'squad'}
            onClick={() => setActiveTab('squad')}
            className={tabClass('squad')}
          >
            SQUAD &amp; LOG
          </button>
          <div className="ml-auto pr-4 pl-3 font-mono text-[10px] text-[#9A9890] whitespace-nowrap hidden sm:block">
            CASH {cashDisplay} / PANTRY {player.pantry}/3 / BOOTS {player.bootCondition}
          </div>
        </nav>

        {/* TAB 1: TODAY — Strictly Zero-Scroll at 1280x720 and 1440x900 */}
        {activeTab === 'today' && (
          <main className="bg-[#F4F3EE] px-4 py-2.5 flex flex-col gap-2">
            {/* Slim 7-Day Rolling Calendar Strip */}
            <div className="grid grid-cols-7 gap-1">
              {weekStrip.map((slot) => (
                <div
                  key={slot.dayIndex}
                  className={`border border-[#111111] px-1 py-1 text-center ${
                    slot.isToday
                      ? 'bg-[#111111] text-[#F4F3EE]'
                      : slot.fixture
                        ? 'bg-[#E6E4DC] text-[#111111]'
                        : 'bg-[#F4F3EE] text-[#9A9890]'
                  }`}
                >
                  <div className="text-[9px] font-mono font-bold leading-tight">
                    {slot.dow} {slot.shortDate}
                  </div>
                  <div className="text-[9px] font-mono font-bold leading-tight truncate mt-0.5 flex items-center justify-center gap-1">
                    {slot.fixture ? (
                      <>
                        <span>{slot.fixture.competition}</span>
                        {slot.fixture.isDerby && (
                          <span className="bg-[#111111] text-[#F4F3EE] px-1 text-[8px]">DERBY</span>
                        )}
                      </>
                    ) : slot.isToday ? (
                      'TODAY'
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
              ))}
            </div>

            <RollingFootballBar speedClass={doodleSpeedClass} week={player.week} />

            {/* Tight Locked 2-Column Main Stage */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Left Column: Compact Portrait + Metrics + Tier Note + NEWS / WIRE */}
              <section className="md:col-span-4 flex flex-col gap-1.5 min-h-0">
                <div className="flex gap-2.5 items-start">
                  <PlaceholderArtBox
                    label="FIG. 01 / PITCH THREE"
                    className="w-24 h-24 sm:w-[100px] sm:h-[100px] shrink-0"
                  />
                  <div className="flex-1 flex flex-col gap-1 font-mono text-[10px] tabular-nums">
                    <div className="border border-[#111111] bg-[#E6E4DC] px-2 py-0.5 flex justify-between">
                      <span>OVR</span>
                      <strong>{ovr}</strong>
                    </div>
                    <div className="border border-[#111111] bg-[#E6E4DC] px-2 py-0.5 flex justify-between">
                      <span>TRUST</span>
                      <strong>{player.approval}/100</strong>
                    </div>
                    <div className="border border-[#111111] bg-[#F4F3EE] px-2 py-0.5 flex justify-between">
                      <span>COHESION</span>
                      <strong>{player.teamCohesion}/100</strong>
                    </div>
                    <div className="border border-[#111111] bg-[#F4F3EE] px-2 py-0.5 flex justify-between">
                      <span>STAMINA</span>
                      <strong>{player.stats.stamina}</strong>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 font-mono text-[10px] tabular-nums text-center">
                  <div className={`border border-[#111111] py-0.5 ${player.cash < 0 || player.financialDistress ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE]'}`}>
                    <div className="text-[8px] opacity-75">
                      {player.financialDistress ? '[DISTRESS]' : totalDebt > 0 ? '[DEBT]' : 'CASH'}
                    </div>
                    <strong>{cashDisplay}{totalDebt > 0 ? ` / -£${totalDebt}` : ''}</strong>
                  </div>
                  <div className={`border border-[#111111] py-0.5 ${player.pantry === 0 ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE]'}`}>
                    <div className="text-[8px] opacity-75">PANTRY</div>
                    <strong>{player.pantry}/3</strong>
                  </div>
                  <div className="border border-[#111111] bg-[#F4F3EE] py-0.5">
                    <div className="text-[8px] opacity-75">FIT / SHP</div>
                    <strong>{player.stats.stamina}/{player.matchSharpness ?? 54}</strong>
                  </div>
                </div>

                <div className="border border-[#111111] bg-[#E6E4DC] px-2.5 py-1 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between font-mono text-[9.5px] font-bold">
                    <span>{squadTier} / {player.dressingRoomMood ?? 'TENSE'}</span>
                    <span>{selection.label.toUpperCase()}</span>
                  </div>
                  <div className="font-mono text-[9px] text-[#111111] truncate">
                    BUDDY: {buddyTierLabel} / RIVAL: {rivalTierLabel} / TONE: {player.pressTone ?? 'HUMILITY'}
                  </div>
                </div>

                <div className="border border-[#111111] bg-[#F4F3EE] px-2 py-1 font-mono text-[9.5px] flex flex-wrap gap-x-1.5 gap-y-0.5">
                  <span className="font-bold">G {player.goals} / A {player.assists}</span>
                  <span>FORM {player.stats.form}</span>
                  {equippedItem && <span>[{equippedItem.name.split(' ')[0].toUpperCase()}]</span>}
                  {isInjured && (
                    <span className="bg-[#111111] text-[#F4F3EE] px-1">{injuryLabel}</span>
                  )}
                  {alreadyFatigued && <span className="bg-[#111111] text-[#F4F3EE] px-1">FATIGUED -2</span>}
                  {activeStatuses.slice(0, 3).map((st) => (
                    <span
                      key={st.id}
                      className={`px-1 border border-[#111111] text-[8.5px] font-bold ${
                        st.kind === 'buff' ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#E6E4DC] text-[#111111]'
                      }`}
                    >
                      {st.kind === 'buff' ? '[BUFF] ' : ''}{st.label.toUpperCase()} {st.daysLeft}D
                    </span>
                  ))}
                  {activeStatuses.length > 3 && (
                    <span className="text-[8.5px] text-[#9A9890]">+{activeStatuses.length - 3}</span>
                  )}
                  {(player.moodTags ?? []).some((t) => t.id === 'hungry') && (
                    <span className="bg-[#111111] text-[#F4F3EE] px-1">HUNGRY</span>
                  )}
                  {(player.suspendedMatches ?? 0) > 0 && (
                    <span className="bg-[#111111] text-[#F4F3EE] px-1">SUSP</span>
                  )}
                </div>

                {/* Compact NEWS / WIRE Card — aligns flush with bottom of BEAT 2 */}
                <div
                  ref={newsBoxRef}
                  className="relative flex-1 min-h-0 border border-[#111111] bg-[#F4F3EE] flex flex-col"
                >
                  <div className="px-2 py-1 border-b border-[#111111] bg-[#E6E4DC] flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
                    <span>NEWS / WIRE</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNews(null);
                        onCycleNews();
                      }}
                      className="border border-[#111111] bg-[#F4F3EE] hover:bg-[#111111] hover:text-[#F4F3EE] px-1.5 py-0 leading-tight transition-colors"
                    >
                      [ NEXT ]
                    </button>
                  </div>
                  <div className="flex-1 flex flex-col justify-between divide-y divide-[#111111]/15">
                    {dailyNewsFeed.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setSelectedNews((prev) => (prev?.id === item.id ? null : item))
                        }
                        aria-expanded={selectedNews?.id === item.id}
                        className={`w-full px-2 py-1 text-left flex items-start gap-1.5 hover:bg-[#E6E4DC]/70 transition-colors focus:outline-none ${
                          selectedNews?.id === item.id ? 'bg-[#E6E4DC]' : ''
                        }`}
                      >
                        <span className="shrink-0 mt-0.5 bg-[#111111] text-[#F4F3EE] px-1 py-0 font-mono text-[8px] font-bold leading-tight">
                          {item.category}
                        </span>
                        <span className="font-mono text-[9.5px] leading-tight text-[#111111] line-clamp-2">
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>

                  {selectedNews && (
                    <div
                      role="dialog"
                      aria-label="News dispatch detail"
                      className="absolute left-0 bottom-full mb-1.5 z-40 w-[min(360px,calc(100vw-2rem))] border border-[#111111] bg-[#F4F3EE] p-2.5 shadow-[2px_2px_0_#111111]"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-[#111111] font-mono text-[9px] font-bold">
                        <span className="flex items-center gap-1.5">
                          <span className="bg-[#111111] text-[#F4F3EE] px-1 py-0 leading-tight">
                            {selectedNews.category}
                          </span>
                          <span>{formatCalendarDate(selectedNews.dayIndex)}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedNews(null)}
                          className="border border-[#111111] bg-[#F4F3EE] hover:bg-[#111111] hover:text-[#F4F3EE] px-1.5 py-0.5 transition-colors"
                        >
                          [ ESC ] CLOSE
                        </button>
                      </div>
                      <p className="font-mono text-[11px] leading-relaxed text-[#111111]">
                        {selectedNews.text}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Right Column: Next Match Card + Beat 1 (Morning) + Beat 2 (Evening) */}
              <section className="md:col-span-8 flex flex-col gap-2">
                {/* Next Match Card */}
                {nextFixture && opponentClub && (
                  <div className="border border-[#111111] bg-[#E6E4DC] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold flex flex-wrap items-center gap-1.5">
                        <span>
                          {todayFixture ? 'MATCHDAY TODAY' : `IN ${daysUntilMatch}D`} / {nextFixture.competition} / {nextFixture.weather ?? 'DRY'}
                        </span>
                        {nextFixture.isDerby && (
                          <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 text-[9px]">
                            DERBY — {nextFixture.derbyLabel}
                          </span>
                        )}
                        {isRivalMatch && (
                          <span className="border border-[#111111] px-1 text-[9px]">
                            RIVAL
                          </span>
                        )}
                      </div>
                      <div className="font-display text-3xl font-bold leading-tight">
                        {nextFixture.homeClubId === player.clubId ? 'vs ' : '@ '}
                        {opponentClub.name}
                      </div>
                      <div className="font-mono text-[10px] text-[#9A9890]">
                        {nextFixture.dateLabel} / {nextFixture.kickoff}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTeamSheetOpen(true)}
                        className="zine-btn px-3 py-2 font-mono text-[10px] font-bold"
                      >
                        TEAM SHEET
                      </button>
                      {todayFixture ? (
                        <button
                          type="button"
                          onClick={onPlayMatchday}
                          className="zine-btn-ink px-4 py-2 font-mono text-[11px] font-bold"
                        >
                          ▸ PLAY MATCHDAY
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onSimToMatch}
                          className="zine-btn-ink px-4 py-2 font-mono text-[11px] font-bold"
                        >
                          ▸ SIM TO MATCH
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {todayFixture ? (
                  <div className="border border-[#111111] bg-[#F4F3EE] px-4 py-6 text-center">
                    <div className="font-display text-2xl font-bold">KICKOFF READY</div>
                    <p className="font-mono text-xs mt-1 text-[#9A9890]">
                      Pre-Match Ritual — Live Tempo — Post-Match Aftertaste
                    </p>
                  </div>
                ) : (
                  <>
                    {/* BEAT 1 — MORNING (MANDATORY) */}
                    <div
                      className={`border border-[#111111] p-2.5 flex flex-col gap-1.5 ${
                        player.morningDone ? 'bg-[#E6E4DC] opacity-75' : 'bg-[#F4F3EE]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                        <span>BEAT 1 — MORNING (09:30 / PITCH 3)</span>
                        <span>{player.morningDone ? '[x] DONE' : '[!] MANDATORY'}</span>
                      </div>

                      {player.morningDone ? (
                        <div className="font-mono text-[11px] text-[#111111]">
                          Morning slot logged. Pick one Evening action below to advance the calendar.
                        </div>
                      ) : isInjured ? (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs">
                            {injuryLabel}. Morning shifts to Physio Rehab with zero skip penalty.
                          </span>
                          <button
                            type="button"
                            onClick={onAttendMorning}
                            className="zine-btn-ink px-3.5 py-2 font-mono text-[10px] font-bold shrink-0"
                          >
                            ▸ PHYSIO REHAB
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={onAttendMorning}
                            className="zine-btn-ink px-3 py-2 text-left flex flex-col gap-0.5"
                          >
                            <span className="font-mono text-[11px] font-bold">
                              ▸ ATTEND CLUB TRAINING
                            </span>
                            <span className="font-mono text-[9px] opacity-85">
                              +Cohesion / +Trust / +Form / -Stamina
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={onSkipMorning}
                            className="zine-btn px-3 py-2 text-left flex flex-col gap-0.5"
                          >
                            <span className="font-mono text-[11px] font-bold">
                              ▸ SKIP TRAINING
                            </span>
                            <span className="font-mono text-[9px] text-[#9A9890]">
                              {coverUpReady
                                ? 'Buddy cover-up ready (waives £30 fine once)'
                                : `-Trust / -Cohesion / -£${TRAINING_SKIP_FINE} fine`}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* BEAT 2 — EVENING (1 SLOT — REAL FRICTION) */}
                    <div
                      className={`border border-[#111111] p-2.5 flex flex-col gap-1.5 ${
                        player.morningDone ? 'bg-[#F4F3EE]' : 'bg-[#E6E4DC] opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                        <span>BEAT 2 — EVENING (PICK ONE SLOT)</span>
                        <span>{isNightTrainerDay ? 'NIGHT TRAINER OPEN' : 'NEXT TRAINER: TUE/THU'}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!player.morningDone}
                          onClick={() => {
                            setShowNightPicker(false);
                            onEveningGroceries();
                          }}
                          className="zine-btn px-2.5 py-2 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[10px] font-bold">
                            ▸ CORNER SHOP (-£{GROCERIES_COST})
                          </span>
                          <span className="font-mono text-[9px] text-[#9A9890]">
                            Refill Pantry 3/3 (prevents Hungry)
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={!player.morningDone || !isNightTrainerDay}
                          onClick={() => setShowNightPicker((p) => !p)}
                          className="zine-btn px-2.5 py-2 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[10px] font-bold">
                            ▸ NIGHT TRAINER (-£{NIGHT_TRAINER_COST})
                          </span>
                          <span className="font-mono text-[9px] text-[#9A9890]">
                            {isNightTrainerDay ? '+1 permanent stat / extra Stamina' : 'Tue & Thu evenings only'}
                          </span>
                        </button>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={!player.morningDone}
                            onClick={() => {
                              setShowNightPicker(false);
                              onEveningStayIn(false);
                            }}
                            className="zine-btn flex-1 px-2 py-2 text-left flex flex-col gap-0.5"
                          >
                            <span className="font-mono text-[10px] font-bold">▸ STAY IN</span>
                            <span className="font-mono text-[9px] text-[#9A9890]">
                              Free / clear Fatigue
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={!player.morningDone || player.bootCondition === 'CLEAN'}
                            onClick={() => {
                              setShowNightPicker(false);
                              onEveningStayIn(true);
                            }}
                            className="zine-btn px-2 py-2 text-left flex flex-col gap-0.5"
                          >
                            <span className="font-mono text-[10px] font-bold">CLEAN BOOTS</span>
                            <span className="font-mono text-[9px] text-[#9A9890]">+1 Morale</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={!player.morningDone}
                          onClick={() => {
                            setShowNightPicker(false);
                            onOpenCityMap();
                          }}
                          className="zine-btn-ink px-2.5 py-2 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[10px] font-bold">
                            ▸ WANDER OUT (CITY MAP)
                          </span>
                          <span className="font-mono text-[9px] opacity-85">
                            5 spots / High Street Shop
                          </span>
                        </button>
                      </div>

                      {showNightPicker && isNightTrainerDay && player.morningDone && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[#111111]">
                          {(['passing', 'shooting', 'pace'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                setShowNightPicker(false);
                                onEveningNightTrainer(st);
                              }}
                              className="zine-btn py-1.5 font-mono text-[10px] font-bold"
                            >
                              +1 {st === 'shooting' ? 'FINISHING' : STAT_LABELS[st].toUpperCase()}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>
            </div>
          </main>
        )}

        {/* TAB 2: PLAYER & TRAITS */}
        {activeTab === 'player' && (
          <main className="bg-[#F4F3EE] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 min-h-[430px] animate-reveal-up">
            <section className="md:col-span-6 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[#111111] pb-1.5">
                <h2 className="text-xs font-mono font-bold">ATTRIBUTES &amp; FORM</h2>
                <div className="flex items-center gap-2">
                  <FormSparkLine form={player.stats.form} />
                  <span className="text-[10px] font-mono text-[#9A9890]">VAL / MOD</span>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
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

              {/* Scholar Payslip Receipt Card */}
              <div className="border border-[#111111] bg-[#E6E4DC] p-3 font-mono text-[11px] tabular-nums flex flex-col gap-1 mt-1">
                <div className="font-bold border-b border-[#111111] pb-1 mb-0.5">
                  SCHOLAR PAYSLIP RECEIPT (EST. £{getWeeklyGrossWage(player)}/WK)
                </div>
                {payslip ? (
                  <>
                    <div className="flex justify-between">
                      <span>WEEK {payslip.week} GROSS</span>
                      <span>+£{payslip.gross}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>DIGS &amp; BUS/KIT KITTY</span>
                      <span>-£{payslip.digs + payslip.busKit}</span>
                    </div>
                    {payslip.goalBonus > 0 && (
                      <div className="flex justify-between">
                        <span>GOAL BONUS</span>
                        <span>+£{payslip.goalBonus}</span>
                      </div>
                    )}
                    {(payslip.interestCharged ?? 0) > 0 && (
                      <div className="flex justify-between">
                        <span>LOAN INTEREST</span>
                        <span>-£{payslip.interestCharged}</span>
                      </div>
                    )}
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

              {/* Compact U18 Debt & Loans summary */}
              <div className="border border-[#111111] bg-[#F4F3EE] p-3 font-mono text-[10px] flex flex-col gap-1">
                <div className="flex items-center justify-between font-bold border-b border-[#111111] pb-1">
                  <span>U18 ACCOUNT / DEBT £{totalDebt}</span>
                  <button
                    type="button"
                    onClick={onOpenCityMap}
                    className="underline underline-offset-2"
                  >
                    OPEN BANK
                  </button>
                </div>
                {(player.loans ?? []).length === 0 ? (
                  <span className="text-[#9A9890]">£0 card floor / -£25 emergency buffer. No active loans.</span>
                ) : (
                  (player.loans ?? []).map((l) => (
                    <div key={l.id} className="flex justify-between">
                      <span>{l.label}</span>
                      <strong>£{l.balance} (D{l.dueDayIndex})</strong>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="md:col-span-6 flex flex-col gap-4">
              {/* Equipped Gear */}
              <div>
                <div className="flex items-baseline justify-between border-b border-[#111111] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">EQUIPPED GEAR</h2>
                  <button
                    type="button"
                    onClick={onOpenCityMap}
                    className="font-mono text-[10px] font-bold underline underline-offset-2"
                  >
                    SHOP
                  </button>
                </div>
                {equippedItem ? (
                  <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-2 font-mono text-xs flex justify-between">
                    <strong>{equippedItem.name.toUpperCase()}</strong>
                    <span>{equippedItem.effectText}</span>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[#9A9890]">
                    Standard academy issue. Visit the High Street shop to buy boots or tape.
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b border-[#111111] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">TRAITS &amp; QUIRKS</h2>
                  <span className="text-[10px] font-mono text-[#9A9890]">
                    {player.traits.length} / {MAX_PLAYER_TRAITS}
                  </span>
                </div>
                {player.traits.length === 0 ? (
                  <p className="text-xs font-mono text-[#9A9890]">
                    Earned through decisive moments, crits, and quiet nights.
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
                  <h2 className="text-xs font-mono font-bold">ACTIVE STATUSES &amp; MOOD TAGS</h2>
                  <span className="text-[10px] font-mono text-[#9A9890]">
                    {activeStatuses.length + (player.moodTags ?? []).length + (isInjured ? 1 : 0)} active
                  </span>
                </div>
                {isInjured && (
                  <div className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-2.5 py-1.5 text-xs font-mono font-bold mb-1.5 flex justify-between">
                    <span>{injuryLabel}</span>
                    <span>PHYSIO</span>
                  </div>
                )}
                {activeStatuses.length === 0 && (player.moodTags ?? []).length === 0 && !isInjured ? (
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
                        <span>
                          [{st.kind === 'buff' ? 'BUFF' : 'DEBUFF'}] {st.label}: {st.effectText}
                        </span>
                        <span>{st.daysLeft}d</span>
                      </div>
                    ))}
                    {(player.moodTags ?? []).map((tag) => (
                      <div
                        key={tag.id}
                        className="border border-[#111111] bg-[#E6E4DC] px-2.5 py-1 text-xs font-mono flex justify-between"
                      >
                        <span>{tag.label}: {tag.effectText}</span>
                        <span>{tag.daysLeft}d</span>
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
          <main className="bg-[#F4F3EE] p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[430px] animate-reveal-up">
            {/* Left: Buddy, Rival, Club Pinboard */}
            <section className="lg:col-span-5 flex flex-col gap-3">
              {player.buddy && (
                <div className="border border-[#111111] bg-[#E6E4DC] p-3">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>BUDDY / {buddyTierLabel}</span>
                    <span>{buddyAffinityScore}/100</span>
                  </div>
                  <div className="font-display text-2xl font-bold">{player.buddy.name}</div>
                  <p className="text-xs font-mono text-[#111111] mt-0.5">{player.buddy.quirk}</p>
                  <div className="mt-2">
                    <AffinityBar pct={buddyAffinityScore} />
                  </div>
                  <div className="font-mono text-[9px] text-[#9A9890] mt-1">
                    STATUS {player.buddy.squadStatus ?? 'BENCH'} / FORM {player.buddy.form ?? 55} / COVER-UP: {player.buddyCoverUpUsed ? 'USED' : buddyAffinityScore >= 70 ? 'READY' : 'LOCKED (70+)'}
                  </div>
                </div>
              )}

              {player.rival && (
                <div className="border border-[#111111] bg-[#F4F3EE] p-3">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>RIVAL / {rivalTierLabel} ({rivalHeatScore})</span>
                    <span>AVG {rivalAvg}</span>
                  </div>
                  <div className="font-display text-2xl font-bold">{player.rival.name}</div>
                  <p className="text-xs font-mono text-[#111111] mt-0.5">{player.rival.quirk}</p>
                  <div className="mt-2 pt-2 border-t border-[#111111]/30 grid grid-cols-2 gap-2 font-mono text-[10px] tabular-nums">
                    <div>
                      <strong>RIVAL</strong>: {player.rival.goals ?? 0}G {player.rival.assists ?? 0}A ({rivalAvg})
                    </div>
                    <div className="text-right">
                      <strong>YOU</strong>: {player.seasonGoals}G {player.seasonAssists}A ({myAvg})
                    </div>
                  </div>
                  <div className="mt-1.5 font-mono text-[9px] text-[#9A9890]">
                    PRESS TONE: <strong>{player.pressTone ?? 'HUMILITY'}</strong> / ROOM: <strong>{player.dressingRoomMood ?? 'TENSE'}</strong>
                  </div>
                </div>
              )}

              {/* Rotating 2-line Club Pinboard */}
              <div className="border border-[#111111] bg-[#E6E4DC] p-3">
                <div className="font-mono text-[10px] font-bold border-b border-[#111111] pb-1 mb-1.5">
                  CLUB PINBOARD
                </div>
                {pinboardLines.map((line, i) => (
                  <p key={i} className="font-mono text-[10px] leading-relaxed">
                    — {line}
                  </p>
                ))}
              </div>
            </section>

            {/* Right: Living Press Wire + Ticket Stub Archive + Log */}
            <section className="lg:col-span-7 flex flex-col gap-3">
              <div>
                <div className="flex items-center justify-between border-b border-[#111111] pb-1 mb-1.5">
                  <h2 className="font-mono text-xs font-bold flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#111111] animate-live-dot" aria-hidden="true" />
                    LEAGUE &amp; PRESS WIRE
                  </h2>
                  <span className="font-mono text-[10px] text-[#9A9890]">
                    {(save.leagueWire ?? []).length} dispatches
                  </span>
                </div>
                <ul className="divide-y divide-[#111111]/20 max-h-32 overflow-y-auto pr-1">
                  {(save.leagueWire ?? []).length === 0 ? (
                    <li className="py-2 font-mono text-xs text-[#9A9890]">
                      Quiet wire — matchday dispatches post after kickoff.
                    </li>
                  ) : (
                    (save.leagueWire ?? []).map((w) => (
                      <li key={w.id} className="py-1.5 text-xs flex gap-2">
                        <span className="font-mono text-[9px] font-bold border border-[#111111] px-1 h-fit shrink-0">
                          {w.tag}
                        </span>
                        <span>{w.headline}</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              {/* Ticket Stub Archive */}
              <div>
                <div className="flex items-center justify-between border-b border-[#111111] pb-1 mb-1.5">
                  <h2 className="font-mono text-xs font-bold">MATCHDAY TICKET STUBS</h2>
                  <span className="font-mono text-[10px] text-[#9A9890]">
                    {(save.ticketStubs ?? []).length} played
                  </span>
                </div>
                {(save.ticketStubs ?? []).length === 0 ? (
                  <p className="font-mono text-xs text-[#9A9890] py-2">
                    Your stub strip is empty until your first matchday whistle.
                  </p>
                ) : (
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
                        {stub.opponentCode} {stub.score} ({stub.weather})
                      </button>
                    ))}
                  </div>
                )}
                {selectedStub && (
                  <div className="mt-1.5 border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3 py-1.5 font-mono text-[10px]">
                    {selectedStub.dateLabel} / {selectedStub.opponentName} / Rating {selectedStub.rating ?? '—'} — &ldquo;{selectedStub.headline}&rdquo;
                  </div>
                )}
              </div>

              <div className="flex-1 min-h-0">
                <div className="flex items-center justify-between border-b border-[#111111] pb-1 mb-1">
                  <h2 className="font-mono text-xs font-bold">CAREER LOG</h2>
                  <span className="font-mono text-[10px] text-[#9A9890]">{log.length} lines</span>
                </div>
                <ul className="divide-y divide-[#111111]/15 max-h-28 overflow-y-auto pr-1">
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

        {/* Inline Retire Confirmation */}
        {confirmRetire && (
          <div
            role="alertdialog"
            className="border-t border-[#111111] bg-[#111111] text-[#F4F3EE] px-4 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <p className="text-xs font-mono">
              End career now at age {player.age} and print your legacy sheet?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmRetire(false)}
                className="border border-[#F4F3EE] px-3 py-1 font-mono text-[10px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRetire(false);
                  onRetire();
                }}
                className="border border-[#F4F3EE] bg-[#F4F3EE] text-[#111111] px-3 py-1 font-mono text-[10px] font-bold"
              >
                Confirm Retire
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="px-4 py-2 bg-[#E6E4DC] border-t border-[#111111] flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold">
          <button type="button" onClick={onOpenFixtures} className="zine-btn px-3 py-1">
            Fixtures
          </button>
          <button type="button" onClick={onOpenLeagueTable} className="zine-btn px-3 py-1">
            Table
          </button>
          <button type="button" onClick={onSave} className="zine-btn px-3 py-1">
            Save
          </button>
          <button type="button" onClick={onToggleSfx} className="zine-btn px-3 py-1">
            {sfxEnabled ? 'SFX: ON' : 'SFX: OFF'}
          </button>
          <button type="button" onClick={onOpenGodotFiles} className="zine-btn px-3 py-1">
            Godot 4 Files
          </button>
          <button
            type="button"
            onClick={() => setConfirmRetire(true)}
            className="zine-btn px-3 py-1 ml-auto"
          >
            Retire
          </button>
        </footer>
      </div>

      {nextFixture && (
        <TeamSheetDrawer
          open={teamSheetOpen}
          fixture={nextFixture}
          player={player}
          selectionStatus={selection.status}
          onClose={() => setTeamSheetOpen(false)}
        />
      )}
    </div>
  );
}
