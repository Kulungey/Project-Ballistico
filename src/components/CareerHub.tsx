import { useEffect, useRef, useState } from 'react';
import {
  ALL_CLUBS,
  CAREER_TAG_DEFS,
  GROCERIES_COST,
  MAX_PLAYER_TRAITS,
  NIGHT_TRAINER_COST,
  PINBOARD_NOTICES,
  POSITION_TRAITS,
  WEEK_BEAT_META,
  WEEKS_PER_SEASON,
  formatCompactName,
  formatDisplayLabel,
  formatSigned,
  getAgentDisplayInfo,
  getBuddyAffinityScore,
  getBuddyTier,
  getBuddyTierLabel,
  getClubById,
  getCurrentWeekBeat,
  getFameTierInfo,
  getFameValue,
  getHeatValue,
  getHeatZone,
  getInjurySeverity,
  getItemById,
  getLockerRoomHeatWhisper,
  getMonthlyAnchorBadge,
  getPlayerBiometrics,
  getPlayerOverall,
  getRivalTier,
  getRivalTierLabel,
  getRoleTrainingCurriculum,
  getSelectionInfo,
  getSkillDisplayName,
  getSquadTier,
  getTotalModifier,
  getTraitDisplayName,
  getUnreadPagerCount,
  getWeeklyGrossWage,
  normalizeInjuryState,
  type EnhancedTrainingResult,
  type TrainingStance,
} from '../game/engine';
import {
  formatCalendarDate,
  getDayOfWeek,
  getFixtureOnDay,
  getNextUpcomingFixture,
} from '../game/fixtures';
import type { CrtMode, DailyNewsEntry, SaveData, StatKey, TicketStub } from '../game/types';
import { TeamSheetDrawer } from './TeamSheetDrawer';
import { HeatPendulum } from './hub/HeatPendulum';
import { MatchTicketStack } from './hub/MatchTicketStack';
import { InlineTrainingPanel } from './hub/InlineTrainingPanel';
import { CompassStrip } from './hub/CompassStrip';

interface CareerHubProps {
  save: SaveData;
  statusBanner: string;
  savedFlash: boolean;
  sfxEnabled: boolean;
  crtMode?: CrtMode;
  onCycleCrtMode?: () => void;
  onOpenPager?: () => void;
  onOpenScrapbook?: () => void;
  onToggleSfx: () => void;
  onSimToMatch: () => void;
  onPlayMatchday: () => void;
  onAttendMorning: () => void;
  onStanceTraining?: (stance: TrainingStance) => EnhancedTrainingResult | null;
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
    <div className="h-2 w-full border border-[#161513] bg-[#f6f2e8] overflow-hidden">
      <div
        className="h-full bg-[#161513] transition-all duration-300"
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
      <polyline points={points} stroke="#161513" strokeWidth="1.5" />
    </svg>
  );
}


export function CareerHub({
  save,
  statusBanner,
  savedFlash,
  sfxEnabled,
  crtMode = 'light',
  onCycleCrtMode,
  onOpenPager,
  onOpenScrapbook,
  onToggleSfx,
  onSimToMatch,
  onPlayMatchday,
  onAttendMorning,
  onStanceTraining,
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

  const todayFixture = getFixtureOnDay(fixtures, player.dayIndex);
  const nextFixture = getNextUpcomingFixture(fixtures, player.dayIndex);
  const daysUntilMatch = nextFixture ? nextFixture.dayIndex - player.dayIndex : 0;
  const unreadPagerCount = getUnreadPagerCount(player);
  const unpaidFinesCount = (player.activeFines ?? []).filter((f) => f.status === 'UNPAID').length;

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
      ? 'bg-[#161513] text-[#f6f2e8] px-4 py-1.5 font-mono text-[11px] font-bold tracking-wider border-r border-[#161513] whitespace-nowrap'
      : 'bg-[#f6f2e8] text-[#161513] hover:bg-[#e3dac6] px-4 py-1.5 font-mono text-[11px] font-bold tracking-wider border-r border-[#161513] whitespace-nowrap transition-colors';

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
  const roleCurriculum = getRoleTrainingCurriculum(player);
  const playerBio = getPlayerBiometrics(player);
  const playerAgent = getAgentDisplayInfo(player.v1AgentId);
  const lockedNightStat: 'passing' | 'shooting' | 'pace' =
    roleCurriculum.primaryStat === 'shooting' || roleCurriculum.primaryStat === 'pace' || roleCurriculum.primaryStat === 'passing'
      ? roleCurriculum.primaryStat
      : roleCurriculum.secondaryStat === 'shooting' || roleCurriculum.secondaryStat === 'pace' || roleCurriculum.secondaryStat === 'passing'
        ? roleCurriculum.secondaryStat
        : 'passing';

  const heatValue = getHeatValue(player);
  const heatZone = getHeatZone(heatValue);
  const fameValue = getFameValue(player);
  const fameInfo = getFameTierInfo(fameValue);
  const currentBeat = getCurrentWeekBeat(player, Boolean(todayFixture));
  const beatMeta = WEEK_BEAT_META[currentBeat];
  const anchorBadge = getMonthlyAnchorBadge(nextFixture, player);
  const lockerWhisper = getLockerRoomHeatWhisper(player);
  const hubFrameClass =
    heatZone === 'BALLISTICO'
      ? 'hub-frame-ballistico'
      : heatZone === 'ON_TILT'
        ? 'hub-frame-tilt'
        : '';

  const famePillClass =
    fameInfo.tone === 'red'
      ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#f6f2e8]'
      : fameInfo.tone === 'gold'
        ? 'bg-[#f6f2e8] text-[#161513] border-[#161513]'
        : 'bg-[#2a2824] text-[#f6f2e8] border-[#f6f2e8]/50';

  return (
    <div className="min-h-screen w-full pitch-backdrop px-2 sm:px-4 py-1.5 flex flex-col items-center justify-center">
      <div className={`sketch-card w-full max-w-[1200px] text-[#161513] overflow-hidden flex flex-col ${hubFrameClass}`}>
        {/* Slim Ink Header with Fame Tier, Heat State & 3-Beat Week Indicator */}
        <header className="px-3.5 py-1.5 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-2 crt-surface">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight whitespace-nowrap leading-none crt-bloom-ink">
              {(activeTab === 'today' ? compactName : player.name).toUpperCase()}
            </h1>
            <span className="text-[10px] font-mono text-[#e3dac6] whitespace-nowrap">
              {player.position} · {club.name} · {squadTier}
            </span>
            <span className={`px-1.5 py-0.5 font-mono text-[9px] font-bold border whitespace-nowrap ${famePillClass}`}>
              FAME {fameValue} · {fameInfo.label.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[9.5px] font-mono tabular-nums text-[#f6f2e8]">
            {onOpenPager && (
              <button
                type="button"
                onClick={onOpenPager}
                className={`px-1.5 py-0.5 font-bold border transition-colors ${
                  unreadPagerCount > 0
                    ? 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'
                    : 'border-[#f6f2e8]/70 hover:bg-[#f6f2e8] hover:text-[#161513]'
                }`}
              >
                [PAGER{unreadPagerCount > 0 ? ` (${unreadPagerCount})` : ''}]
              </button>
            )}
            {onOpenScrapbook && (
              <button
                type="button"
                onClick={onOpenScrapbook}
                className={`px-1.5 py-0.5 font-bold border transition-colors ${
                  unpaidFinesCount > 0
                    ? 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'
                    : 'border-[#f6f2e8]/70 hover:bg-[#f6f2e8] hover:text-[#161513]'
                }`}
              >
                [SCRAPBOOK{unpaidFinesCount > 0 ? ` !${unpaidFinesCount}` : ''}]
              </button>
            )}
            {onCycleCrtMode && (
              <button
                type="button"
                onClick={onCycleCrtMode}
                title="Cycle CRT Scanline Mode"
                className="border border-[#f6f2e8]/70 px-1.5 py-0.5 font-bold hover:bg-[#f6f2e8] hover:text-[#161513]"
              >
                [CRT: {crtMode.toUpperCase()}]
              </button>
            )}
            <span className="border border-[#f6f2e8]/70 px-1.5 py-0.5 font-bold hidden lg:inline">
              {beatMeta.shortLabel}
            </span>
            <span className="font-bold underline underline-offset-4">
              {formatCalendarDate(player.dayIndex)}
            </span>
            {savedFlash && (
              <span className="bg-[#f6f2e8] text-[#161513] px-1.5 py-0.5 font-bold animate-saved-flash">
                SAVED
              </span>
            )}
          </div>
        </header>

        {/* Single-Purpose Status Ticker Bar */}
        <div className="h-6 px-3.5 bg-[#e3dac6] border-b border-[#161513] flex items-center gap-2 text-[10px] font-mono">
          <span
            className={`shrink-0 px-1.5 py-0.5 leading-none font-bold ${
              player.scandalPending
                ? 'bg-[#9e1b1b] text-[#f6f2e8]'
                : heatZone === 'BALLISTICO'
                  ? 'bg-[#161513] text-[#f6f2e8] border border-[#161513]'
                  : 'bg-[#161513] text-[#f6f2e8]'
            }`}
          >
            {player.scandalPending ? 'SCANDAL' : heatZone === 'BALLISTICO' ? 'BALLISTICO' : 'WIRE'}
          </span>
          <span role="status" className="truncate font-semibold text-[#161513]">
            {player.scandalPending
              ? `${player.scandalPending.headline} — Pay Tabloid Fixer (£500) in City Map before Sunday!`
              : statusLine}
          </span>
        </div>

        {/* Tab Bar */}
        <nav
          role="tablist"
          aria-label="Career Hub sections"
          className="flex items-center bg-[#f6f2e8] border-b-2 border-[#161513] overflow-x-auto"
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
          <div className="ml-auto pr-3.5 pl-3 font-mono text-[10px] text-[#57534a] whitespace-nowrap hidden sm:flex items-center gap-2.5">
            <span>CASH <strong className="text-[#161513]">{cashDisplay}</strong></span>
            <span>PANTRY <strong className="text-[#161513]">{player.pantry}/3</strong></span>
            <span>BOOTS <strong className="text-[#161513]">{player.bootCondition}</strong></span>
            {player.activeSponsor && (
              <span className="bg-[#161513] text-[#f6f2e8] border border-[#161513] px-1.5 py-0 text-[9px] font-bold">
                SPONSOR +£{player.activeSponsor.weeklyCash}/WK
              </span>
            )}
          </div>
        </nav>

        {/* TAB 1: TODAY — Strictly Zero-Scroll at 1280x720 */}
        {activeTab === 'today' && (
          <main className="bg-[#f6f2e8] px-3.5 py-2 flex flex-col gap-2">
            <CompassStrip save={save} clubs={ALL_CLUBS} onOpenScrapbook={onOpenScrapbook} />

            {/* Tight Locked 2-Column Main Stage */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
              {/* Left Column: Compact Dossier + Heat Pendulum + Statuses + NEWS / WIRE */}
              <section className="md:col-span-4 flex flex-col gap-1.5 min-h-0">
                {/* 4-Metric Dossier Strip */}
                <div className="grid grid-cols-4 gap-1 font-mono text-[10px] tabular-nums text-center">
                  <div className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] py-1">
                    <div className="text-[8px] opacity-80">OVR</div>
                    <strong className="text-sm leading-none">{ovr}</strong>
                  </div>
                  <div className="border border-[#161513] bg-[#e3dac6] py-1">
                    <div className="text-[8px] text-[#57534a]">TRUST</div>
                    <strong>{player.approval}</strong>
                  </div>
                  <div className="border border-[#161513] bg-[#e3dac6] py-1">
                    <div className="text-[8px] text-[#57534a]">COHESION</div>
                    <strong>{player.teamCohesion}</strong>
                  </div>
                  <div className="border border-[#161513] bg-[#f6f2e8] py-1">
                    <div className="text-[8px] text-[#57534a]">STAMINA</div>
                    <strong>{player.stats.stamina}</strong>
                  </div>
                </div>

                {/* Economy / Selection / Sharpness Strip */}
                <div className="grid grid-cols-3 gap-1 font-mono text-[9.5px] tabular-nums text-center">
                  <div className={`border border-[#161513] py-0.5 ${player.cash < 0 || player.financialDistress ? 'bg-[#9e1b1b] text-[#f6f2e8]' : 'bg-[#f6f2e8]'}`}>
                    <div className="text-[8px] opacity-75">
                      {player.financialDistress ? 'DISTRESS' : totalDebt > 0 ? 'DEBT' : 'CASH'}
                    </div>
                    <strong>{cashDisplay}</strong>
                  </div>
                  <div className="border border-[#161513] bg-[#e3dac6] py-0.5">
                    <div className="text-[8px] text-[#57534a]">SQUAD</div>
                    <strong className="truncate block px-0.5">{selection.label.toUpperCase()}</strong>
                  </div>
                  <div className="border border-[#161513] bg-[#f6f2e8] py-0.5">
                    <div className="text-[8px] text-[#57534a]">G / A · SHP</div>
                    <strong>{player.goals}/{player.assists} · {player.matchSharpness ?? 54}</strong>
                  </div>
                </div>

                {/* Heat / Tilt Pendulum */}
                <HeatPendulum player={player} compact />

                {/* Active Statuses & Career Tags Strip */}
                <div className="border border-[#161513] bg-[#f6f2e8] px-2 py-1 font-mono text-[9px] flex flex-wrap gap-1 items-center">
                  {isInjured && (
                    <span className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 font-bold">{injuryLabel}</span>
                  )}
                  {alreadyFatigued && (
                    <span className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 font-bold">FATIGUED -2</span>
                  )}
                  {(player.suspendedMatches ?? 0) > 0 && (
                    <span className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 font-bold">SUSPENDED</span>
                  )}
                  {equippedItem && (
                    <span className="border border-[#161513] bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 font-bold">
                      {equippedItem.name.split(' ')[0].toUpperCase()}
                    </span>
                  )}
                  {(player.careerTags ?? []).slice(0, 2).map((tid) => {
                    const def = CAREER_TAG_DEFS[tid];
                    if (!def) return null;
                    return (
                      <span
                        key={tid}
                        className={`px-1.5 py-0.5 font-bold border border-[#161513] ${
                          def.tone === 'red'
                            ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#9e1b1b]'
                            : 'bg-[#161513] text-[#f6f2e8]'
                        }`}
                      >
                        {def.label.toUpperCase()}
                      </span>
                    );
                  })}
                  {activeStatuses.slice(0, 2).map((st) => (
                    <span
                      key={st.id}
                      className={`px-1 py-0.5 border text-[8.5px] font-bold ${
                        st.kind === 'buff'
                          ? 'bg-[#161513] text-[#f6f2e8] border-[#161513]'
                          : 'bg-[#f6f2e8] text-[#9e1b1b] border-[#9e1b1b]'
                      }`}
                    >
                      {st.label.toUpperCase()} {st.daysLeft}D
                    </span>
                  ))}
                  {!isInjured && !alreadyFatigued && activeStatuses.length === 0 && (player.careerTags ?? []).length === 0 && (
                    <span className="text-[#57534a] truncate">{lockerWhisper}</span>
                  )}
                </div>

                {/* Compact NEWS / WIRE Card */}
                <div
                  ref={newsBoxRef}
                  className="relative flex-1 min-h-0 border-2 border-[#161513] bg-[#f6f2e8] flex flex-col"
                >
                  <div className="px-2 py-1 border-b border-[#161513] bg-[#e3dac6] flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
                    <span>NEWS / WIRE</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNews(null);
                        onCycleNews();
                      }}
                      className="border border-[#161513] bg-[#f6f2e8] hover:bg-[#161513] hover:text-[#f6f2e8] px-1.5 py-0 leading-tight transition-colors"
                    >
                      [ NEXT ]
                    </button>
                  </div>
                  <div className="flex-1 flex flex-col divide-y divide-[#161513]/20">
                    {dailyNewsFeed.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setSelectedNews((prev) => (prev?.id === item.id ? null : item))
                        }
                        aria-expanded={selectedNews?.id === item.id}
                        className={`w-full flex-1 px-2 py-1.5 text-left flex items-start gap-1.5 hover:bg-[#e3dac6]/70 transition-colors focus:outline-none ${
                          selectedNews?.id === item.id ? 'bg-[#e3dac6]' : ''
                        }`}
                      >
                        <span className="shrink-0 mt-0.5 bg-[#161513] text-[#f6f2e8] px-1 py-0 font-mono text-[8px] font-bold leading-tight">
                          {item.category}
                        </span>
                        <span className="font-mono text-[9.5px] leading-tight text-[#161513] line-clamp-2">
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>

                  {selectedNews && (
                    <div
                      role="dialog"
                      aria-label="News dispatch detail"
                      className="absolute left-0 bottom-full mb-1.5 z-40 w-[min(360px,calc(100vw-2rem))] border-2 border-[#161513] bg-[#f6f2e8] p-2.5 shadow-[3px_3px_0_#161513]"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-[#161513] font-mono text-[9px] font-bold">
                        <span className="flex items-center gap-1.5">
                          <span className="bg-[#161513] text-[#f6f2e8] px-1 py-0 leading-tight">
                            {selectedNews.category}
                          </span>
                          <span>{formatCalendarDate(selectedNews.dayIndex)}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedNews(null)}
                          className="border border-[#161513] bg-[#f6f2e8] hover:bg-[#161513] hover:text-[#f6f2e8] px-1.5 py-0.5 transition-colors"
                        >
                          [ ESC ] CLOSE
                        </button>
                      </div>
                      <p className="font-mono text-[11px] leading-relaxed text-[#161513]">
                        {selectedNews.text}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Right Column: Next Match Card + Saturday Match Ticket + Beat 1 Training + Beat 2 City/Evening */}
              <section className="md:col-span-8 flex flex-col gap-2">
                {/* Next Match Card */}
                {nextFixture && opponentClub && (
                  <div className="border-2 border-[#161513] bg-[#e3dac6] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[9.5px] font-bold flex flex-wrap items-center gap-1.5">
                        <span>
                          {todayFixture ? 'MATCHDAY TODAY' : `IN ${daysUntilMatch}D`} · {nextFixture.competition} · {nextFixture.weather ?? 'DRY'}
                        </span>
                        {nextFixture.isDerby && (
                          <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[8.5px]">
                            DERBY · {nextFixture.derbyLabel}
                          </span>
                        )}
                        {isRivalMatch && (
                          <span className="border border-[#161513] bg-[#f6f2e8] text-[#161513] px-1.5 py-0.5 text-[8.5px]">
                            RIVAL CLASH
                          </span>
                        )}
                      </div>
                      <div className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                        {nextFixture.homeClubId === player.clubId ? 'vs ' : '@ '}
                        {opponentClub.name}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTeamSheetOpen(true)}
                        className="sketch-btn px-2.5 py-1.5 font-mono text-[10px] font-bold"
                      >
                        TEAM SHEET
                      </button>
                      {todayFixture ? (
                        <button
                          type="button"
                          onClick={onPlayMatchday}
                          className="sketch-btn-primary px-4 py-1.5 font-mono text-[11px] font-bold"
                        >
                          ▸ KICKOFF MATCHDAY
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onSimToMatch}
                          className="sketch-btn-primary px-4 py-1.5 font-mono text-[11px] font-bold"
                        >
                          ▸ SIM TO MATCH
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Saturday Match Ticket Stubs Stack */}
                <MatchTicketStack
                  stubs={player.matchTicketStubs ?? []}
                  nextFixture={nextFixture}
                  opponentName={opponentClub?.name ?? null}
                  daysUntilMatch={daysUntilMatch}
                  anchorBadge={anchorBadge}
                />

                {todayFixture ? (
                  <div className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] px-4 py-5 text-center flex flex-col items-center gap-2">
                    <div className="border border-[#f6f2e8] px-2.5 py-0.5 font-mono text-[10px] font-bold">
                      STADIUM TUNNEL OPEN · MATCH TICKET LOCKED
                    </div>
                    <div className="font-display text-3xl font-bold">KICKOFF READY</div>
                    <p className="font-mono text-[11px] text-[#e3dac6]">
                      {(player.matchTicketStubs ?? []).length} weekday stub(s) loaded for Saturday&apos;s chalkboard moments.
                    </p>
                    <button
                      type="button"
                      onClick={onPlayMatchday}
                      className="sketch-btn px-5 py-2 font-mono text-xs font-bold mt-1"
                    >
                      ▸ WALK OUT TO THE PITCH
                    </button>
                  </div>
                ) : (
                  <>
                    {/* BEAT 1 — TRAINING GROUND (INLINE STANCE + D20 ODDS + RUBBER STAMP) */}
                    <InlineTrainingPanel
                      player={player}
                      isDerby={Boolean(nextFixture?.isDerby)}
                      isInjured={isInjured}
                      injuryLabel={injuryLabel}
                      coverUpReady={coverUpReady}
                      onAttendRehab={onAttendMorning}
                      onRunTrainingStance={(stance) =>
                        onStanceTraining ? onStanceTraining(stance) : null
                      }
                      onSkipMorning={onSkipMorning}
                    />

                    {/* BEAT 2 — EVENING / CITY NIGHT */}
                    <div
                      className={`border-2 border-[#161513] p-2.5 flex flex-col gap-1.5 ${
                        player.morningDone ? 'bg-[#f6f2e8]' : 'bg-[#e3dac6] opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                        <span>BEAT 2 · CITY NIGHT (PICK ONE TO ADVANCE DAY)</span>
                        <span className="text-[#57534a]">
                          {isNightTrainerDay ? 'NIGHT TRAINER OPEN' : 'TRAINER: TUE/THU'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          disabled={!player.morningDone}
                          onClick={() => {
                            setShowNightPicker(false);
                            onEveningGroceries();
                          }}
                          className="sketch-btn px-2 py-1.5 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[9.5px] font-bold">▸ GROCERIES -£{GROCERIES_COST}</span>
                          <span className="font-mono text-[8.5px] text-[#57534a]">Refill Pantry 3/3</span>
                        </button>

                        <button
                          type="button"
                          disabled={!player.morningDone || !isNightTrainerDay}
                          onClick={() => setShowNightPicker((p) => !p)}
                          className="sketch-btn px-2 py-1.5 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[9.5px] font-bold">▸ TRAINER -£{NIGHT_TRAINER_COST}</span>
                          <span className="font-mono text-[8.5px] text-[#57534a]">
                            {isNightTrainerDay ? '+1 Role Stat' : 'Tue/Thu only'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={!player.morningDone}
                          onClick={() => {
                            setShowNightPicker(false);
                            onEveningStayIn(player.bootCondition !== 'CLEAN');
                          }}
                          className="sketch-btn px-2 py-1.5 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[9.5px] font-bold">
                            ▸ STAY IN{player.bootCondition !== 'CLEAN' ? ' + BOOTS' : ''}
                          </span>
                          <span className="font-mono text-[8.5px] text-[#57534a]">Free · Clear Fatigue</span>
                        </button>

                        <button
                          type="button"
                          disabled={!player.morningDone}
                          onClick={() => {
                            setShowNightPicker(false);
                            onOpenCityMap();
                          }}
                          className="sketch-btn-primary px-2 py-1.5 text-left flex flex-col gap-0.5"
                        >
                          <span className="font-mono text-[9.5px] font-bold">▸ CITY MAP</span>
                          <span className="font-mono text-[8.5px] opacity-85">Shop · Casino · Fixer</span>
                        </button>
                      </div>

                      {showNightPicker && isNightTrainerDay && player.morningDone && (
                        <div className="pt-1 border-t border-[#161513] flex items-center justify-between gap-2">
                          <span className="font-mono text-[9px] text-[#57534a]">
                            Locked to {roleCurriculum.archetypeName}:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNightPicker(false);
                              onEveningNightTrainer(lockedNightStat);
                            }}
                            className="sketch-btn-primary px-3 py-1 font-mono text-[10px] font-bold"
                          >
                            +1 {formatDisplayLabel(lockedNightStat).toUpperCase()} (-£{NIGHT_TRAINER_COST})
                          </button>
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
          <main className="bg-[#f6f2e8] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 min-h-[430px] animate-reveal-up">
            <section className="md:col-span-6 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[#161513] pb-1.5">
                <h2 className="text-xs font-mono font-bold">ATTRIBUTES &amp; FORM</h2>
                <div className="flex items-center gap-2">
                  <FormSparkLine form={player.stats.form} />
                  <span className="text-[10px] font-mono text-[#57534a]">VAL / MOD</span>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                {ALL_STAT_KEYS.map((key) => {
                  const val = player.stats[key];
                  const xp = player.statXp?.[key] ?? 0;
                  const mod = getTotalModifier(player, key);
                  const isTrait = POSITION_TRAITS[player.position].includes(key);
                  const isRolePrimary = roleCurriculum.primaryStat === key;
                  return (
                    <div key={key}>
                      <div className="flex items-baseline justify-between text-xs mb-0.5">
                        <span className="font-bold">
                          {formatDisplayLabel(key)}
                          {isRolePrimary && <span className="ml-1 font-mono text-[9px] bg-[#161513] text-[#f6f2e8] px-1">ROLE LOCK</span>}
                          {!isRolePrimary && isTrait && <span className="ml-1 font-mono text-[10px] text-[#57534a]">(+2 ROLE)</span>}
                        </span>
                        <span className="font-mono tabular-nums text-[#57534a]">
                          {xp > 0 && <span className="mr-1.5 text-[9px] text-[#161513]">XP {Math.round(xp * 100)}%</span>}
                          <strong className="text-sm text-[#161513]">{val}</strong> / {formatSigned(mod.totalMod)}
                        </span>
                      </div>
                      <div className="h-2 w-full border border-[#161513] bg-[#e3dac6]">
                        <div
                          className={`h-full transition-all duration-300 ${isTrait || isRolePrimary ? 'bg-[#161513]' : 'bg-[#57534a]'}`}
                          style={{ width: `${Math.min(100, Math.max(2, val))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Scholar Payslip Receipt Card */}
              <div className="border border-[#161513] bg-[#e3dac6] p-3 font-mono text-[11px] tabular-nums flex flex-col gap-1 mt-1">
                <div className="font-bold border-b border-[#161513] pb-1 mb-0.5">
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
                    <div className="border-t border-[#161513] pt-1 flex justify-between font-bold">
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
              <div className="border border-[#161513] bg-[#f6f2e8] p-3 font-mono text-[10px] flex flex-col gap-1">
                <div className="flex items-center justify-between font-bold border-b border-[#161513] pb-1">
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
                  <span className="text-[#57534a]">£0 card floor / -£25 emergency buffer. No active loans.</span>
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
                <div className="flex items-baseline justify-between border-b border-[#161513] pb-1 mb-2">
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
                  <div className="border border-[#161513] bg-[#161513] text-[#f6f2e8] px-3 py-2 font-mono text-xs flex justify-between">
                    <strong>{equippedItem.name.toUpperCase()}</strong>
                    <span>{equippedItem.effectText}</span>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[#57534a]">
                    Standard academy issue. Visit the High Street shop to buy boots or tape.
                  </p>
                )}
              </div>

              {/* Role Archetype, Frame & Agent Card */}
              <div className="border border-[#161513] bg-[#e3dac6] p-3 font-mono text-[10px] flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-bold border-b border-[#161513] pb-1">
                  <span>DOSSIER PROFILE</span>
                  <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[9px]">
                    {playerBio ? formatDisplayLabel(playerBio.tag).toUpperCase() : 'MODERN BUILD'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57534a]">ROLE ARCHETYPE</span>
                  <strong>{roleCurriculum.archetypeName}</strong>
                </div>
                {player.heightCm && player.weightKg && (
                  <div className="flex justify-between">
                    <span className="text-[#57534a]">BIOMETRICS</span>
                    <strong>{player.heightCm} cm / {player.weightKg} kg</strong>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#57534a]">AGENT</span>
                  <strong>{playerAgent ? playerAgent.name : 'Independent'}</strong>
                </div>
                {(player.v1RoleSkills ?? []).length > 0 && (
                  <div className="pt-1 border-t border-[#161513]/25 flex flex-wrap gap-1">
                    {(player.v1RoleSkills ?? []).map((sid) => (
                      <span key={sid} className="border border-[#161513] bg-[#f6f2e8] px-1.5 py-0.5 font-bold">
                        {getSkillDisplayName(sid)}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b border-[#161513] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">TRAITS &amp; QUIRKS</h2>
                  <span className="text-[10px] font-mono text-[#57534a]">
                    {player.traits.length + (player.v1TraitIds ?? []).length} / {MAX_PLAYER_TRAITS + 2}
                  </span>
                </div>
                {player.traits.length === 0 && (player.v1TraitIds ?? []).length === 0 ? (
                  <p className="text-xs font-mono text-[#57534a]">
                    Earned through decisive moments, crits, and quiet nights.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(player.v1TraitIds ?? []).map((tid) => (
                      <span
                        key={tid}
                        className="border border-[#161513] bg-[#161513] text-[#f6f2e8] px-2 py-1 text-[10px] font-mono font-bold"
                      >
                        {getTraitDisplayName(tid)}
                      </span>
                    ))}
                    {player.traits.map((tr) => (
                      <span
                        key={tr.id}
                        className={`border border-[#161513] px-2 py-1 text-[10px] font-mono font-bold ${
                          tr.negative ? 'bg-[#161513] text-[#f6f2e8]' : 'bg-[#e3dac6] text-[#161513]'
                        }`}
                      >
                        {tr.label} ({tr.effectText})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b border-[#161513] pb-1 mb-2">
                  <h2 className="text-xs font-mono font-bold">ACTIVE STATUSES &amp; MOOD TAGS</h2>
                  <span className="text-[10px] font-mono text-[#57534a]">
                    {activeStatuses.length + (player.moodTags ?? []).length + (isInjured ? 1 : 0)} active
                  </span>
                </div>
                {isInjured && (
                  <div className="border border-[#161513] bg-[#161513] text-[#f6f2e8] px-2.5 py-1.5 text-xs font-mono font-bold mb-1.5 flex justify-between">
                    <span>{injuryLabel}</span>
                    <span>PHYSIO</span>
                  </div>
                )}
                {activeStatuses.length === 0 && (player.moodTags ?? []).length === 0 && !isInjured ? (
                  <p className="text-xs font-mono text-[#57534a]">Steady week — clear head.</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {activeStatuses.map((st) => (
                      <div
                        key={st.id}
                        className={`border border-[#161513] px-2.5 py-1 text-xs font-mono flex justify-between ${
                          st.kind === 'buff' ? 'bg-[#161513] text-[#f6f2e8]' : 'bg-[#e3dac6] text-[#161513]'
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
                        className="border border-[#161513] bg-[#e3dac6] px-2.5 py-1 text-xs font-mono flex justify-between"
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
          <main className="bg-[#f6f2e8] p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[430px] animate-reveal-up">
            {/* Left: Buddy, Rival, Club Pinboard */}
            <section className="lg:col-span-5 flex flex-col gap-3">
              {player.buddy && (
                <div className="border border-[#161513] bg-[#e3dac6] p-3">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>BUDDY / {buddyTierLabel}</span>
                    <span>{buddyAffinityScore}/100</span>
                  </div>
                  <div className="font-display text-2xl font-bold">{player.buddy.name}</div>
                  <p className="text-xs font-mono text-[#161513] mt-0.5">{player.buddy.quirk}</p>
                  <div className="mt-2">
                    <AffinityBar pct={buddyAffinityScore} />
                  </div>
                  <div className="font-mono text-[9px] text-[#57534a] mt-1">
                    STATUS {player.buddy.squadStatus ?? 'BENCH'} / FORM {player.buddy.form ?? 55} / COVER-UP: {player.buddyCoverUpUsed ? 'USED' : buddyAffinityScore >= 70 ? 'READY' : 'LOCKED (70+)'}
                  </div>
                </div>
              )}

              {player.rival && (
                <div className="border border-[#161513] bg-[#f6f2e8] p-3">
                  <div className="flex justify-between font-mono text-[10px] font-bold">
                    <span>RIVAL / {rivalTierLabel} ({rivalHeatScore})</span>
                    <span>AVG {rivalAvg}</span>
                  </div>
                  <div className="font-display text-2xl font-bold">{player.rival.name}</div>
                  <p className="text-xs font-mono text-[#161513] mt-0.5">{player.rival.quirk}</p>
                  <div className="mt-2 pt-2 border-t border-[#161513]/30 grid grid-cols-2 gap-2 font-mono text-[10px] tabular-nums">
                    <div>
                      <strong>RIVAL</strong>: {player.rival.goals ?? 0}G {player.rival.assists ?? 0}A ({rivalAvg})
                    </div>
                    <div className="text-right">
                      <strong>YOU</strong>: {player.seasonGoals}G {player.seasonAssists}A ({myAvg})
                    </div>
                  </div>
                  <div className="mt-1.5 font-mono text-[9px] text-[#57534a]">
                    PRESS TONE: <strong>{player.pressTone ?? 'HUMILITY'}</strong> / ROOM: <strong>{player.dressingRoomMood ?? 'TENSE'}</strong>
                  </div>
                </div>
              )}

              {/* Rotating 2-line Club Pinboard */}
              <div className="border border-[#161513] bg-[#e3dac6] p-3">
                <div className="font-mono text-[10px] font-bold border-b border-[#161513] pb-1 mb-1.5">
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
                <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1.5">
                  <h2 className="font-mono text-xs font-bold flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#161513] animate-live-dot" aria-hidden="true" />
                    LEAGUE &amp; PRESS WIRE
                  </h2>
                  <span className="font-mono text-[10px] text-[#57534a]">
                    {(save.leagueWire ?? []).length} dispatches
                  </span>
                </div>
                <ul className="divide-y divide-[#161513]/20 max-h-32 overflow-y-auto pr-1">
                  {(save.leagueWire ?? []).length === 0 ? (
                    <li className="py-2 font-mono text-xs text-[#57534a]">
                      Quiet wire — matchday dispatches post after kickoff.
                    </li>
                  ) : (
                    (save.leagueWire ?? []).map((w) => (
                      <li key={w.id} className="py-1.5 text-xs flex gap-2">
                        <span className="font-mono text-[9px] font-bold border border-[#161513] px-1 h-fit shrink-0">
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
                <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1.5">
                  <h2 className="font-mono text-xs font-bold">MATCHDAY TICKET STUBS</h2>
                  <span className="font-mono text-[10px] text-[#57534a]">
                    {(save.ticketStubs ?? []).length} played
                  </span>
                </div>
                {(save.ticketStubs ?? []).length === 0 ? (
                  <p className="font-mono text-xs text-[#57534a] py-2">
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
                        className={`border border-[#161513] px-2 py-1 font-mono text-[10px] tabular-nums ${
                          selectedStub?.fixtureId === stub.fixtureId
                            ? 'bg-[#161513] text-[#f6f2e8]'
                            : 'bg-[#e3dac6] text-[#161513]'
                        }`}
                      >
                        {stub.opponentCode} {stub.score} ({stub.weather})
                      </button>
                    ))}
                  </div>
                )}
                {selectedStub && (
                  <div className="mt-1.5 border border-[#161513] bg-[#161513] text-[#f6f2e8] px-3 py-1.5 font-mono text-[10px]">
                    {selectedStub.dateLabel} / {selectedStub.opponentName} / Rating {selectedStub.rating ?? '—'} — &ldquo;{selectedStub.headline}&rdquo;
                  </div>
                )}
              </div>

              <div className="flex-1 min-h-0">
                <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1">
                  <h2 className="font-mono text-xs font-bold">CAREER LOG</h2>
                  <span className="font-mono text-[10px] text-[#57534a]">{log.length} lines</span>
                </div>
                <ul className="divide-y divide-[#161513]/15 max-h-28 overflow-y-auto pr-1">
                  {log.slice(0, 20).map((entry, idx) => (
                    <li key={`${entry.season}-${entry.week}-${idx}`} className="py-1 text-[11px] flex gap-2">
                      <span className="font-mono text-[10px] text-[#57534a] shrink-0">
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
            className="border-t border-[#161513] bg-[#161513] text-[#f6f2e8] px-4 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <p className="text-xs font-mono">
              End career now at age {player.age} and print your legacy sheet?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmRetire(false)}
                className="border border-[#f6f2e8] px-3 py-1 font-mono text-[10px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRetire(false);
                  onRetire();
                }}
                className="border border-[#f6f2e8] bg-[#f6f2e8] text-[#161513] px-3 py-1 font-mono text-[10px] font-bold"
              >
                Confirm Retire
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="px-4 py-2 bg-[#e3dac6] border-t border-[#161513] flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold">
          <button type="button" onClick={onOpenFixtures} className="sketch-btn px-3 py-1">
            Fixtures
          </button>
          <button type="button" onClick={onOpenLeagueTable} className="sketch-btn px-3 py-1">
            Table
          </button>
          <button type="button" onClick={onSave} className="sketch-btn px-3 py-1">
            Save
          </button>
          <button type="button" onClick={onToggleSfx} className="sketch-btn px-3 py-1">
            {sfxEnabled ? 'SFX: ON' : 'SFX: OFF'}
          </button>
          <button type="button" onClick={onOpenGodotFiles} className="sketch-btn px-3 py-1">
            Godot 4 Files
          </button>
          <button
            type="button"
            onClick={() => setConfirmRetire(true)}
            className="sketch-btn px-3 py-1 ml-auto"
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
