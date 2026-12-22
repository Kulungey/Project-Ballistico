import { useState } from 'react';
import {
  CalendarDays,
  Code2,
  Dumbbell,
  FastForward,
  LogOut,
  Play,
  Save,
  Sparkles,
  StepForward,
  Trophy,
  Users,
} from 'lucide-react';
import {
  MAX_PLAYER_TRAITS,
  POSITION_TRAITS,
  STAT_LABELS,
  WEEKS_PER_SEASON,
  formatSigned,
  getClubById,
  getPlayerOverall,
  getSelectionInfo,
  getTotalModifier,
} from '../game/engine';
import {
  formatCalendarDate,
  getDayOfWeek,
  getFixtureOnDay,
  getNextUpcomingFixture,
  getShortDate,
} from '../game/fixtures';
import type { SaveData, StatKey } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface CareerHubProps {
  save: SaveData;
  statusBanner: string;
  onAdvanceDay: () => void;
  onSimToMatch: () => void;
  onPlayMatchday: () => void;
  onTrainStat: (stat: StatKey) => void;
  onTriggerOffPitchNow: () => void;
  onTeamHangout: () => void;
  onOpenFixtures: () => void;
  onOpenLeagueTable: () => void;
  onSave: () => void;
  onRetire: () => void;
  onOpenGodotFiles: () => void;
}

type HubTab = 'today' | 'player' | 'squad';

const TRAINABLE_STATS: StatKey[] = ['pace', 'shooting', 'passing', 'stamina'];
const ALL_STAT_KEYS: StatKey[] = ['pace', 'shooting', 'passing', 'stamina', 'morale', 'form'];

function AffinityBar({ value }: { value: number }) {
  const pct = Math.max(8, Math.round(((value + 5) / 10) * 100));
  return (
    <div className="h-2 w-full border border-[#111111] bg-[#F4F3EE] overflow-hidden">
      <div
        className={`h-full ${value < 0 ? 'bg-[#666666]' : 'bg-[#111111]'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/**
 * Subtle sketchbook margin doodle: ~16px hand-drawn SVG football rolling along a dashed divider.
 */
function RollingFootballDivider({ speedClass }: { speedClass: 'ball-doodle-slow' | 'ball-doodle-normal' | 'ball-doodle-fast' }) {
  return (
    <div className="relative w-full h-6 flex items-center overflow-hidden select-none" aria-hidden="true">
      <div className="w-full border-t-2 border-dashed border-[#111111]/60" />
      <div
        className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none ${speedClass}`}
      >
        {/* Two tiny comic speed lines trailing behind */}
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none" className="shrink-0">
          <line x1="2" y1="3" x2="12" y2="3" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="6" y1="7.5" x2="13" y2="7.5" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {/* Hand-drawn ~16px B&W football with pentagon scribble */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="#F4F3EE"
          className="ball-doodle-spin shrink-0"
        >
          <circle cx="10" cy="10" r="8" stroke="#111111" strokeWidth="2" fill="#FFFFFF" />
          <polygon
            points="10,6.2 13.4,8.7 12.1,12.6 7.9,12.6 6.6,8.7"
            fill="#111111"
          />
          <line x1="10" y1="2" x2="10" y2="6.2" stroke="#111111" strokeWidth="1.4" />
          <line x1="17.5" y1="7.5" x2="13.4" y2="8.7" stroke="#111111" strokeWidth="1.4" />
          <line x1="14.7" y1="16.2" x2="12.1" y2="12.6" stroke="#111111" strokeWidth="1.4" />
          <line x1="5.3" y1="16.2" x2="7.9" y2="12.6" stroke="#111111" strokeWidth="1.4" />
          <line x1="2.5" y1="7.5" x2="6.6" y2="8.7" stroke="#111111" strokeWidth="1.4" />
        </svg>
      </div>
    </div>
  );
}

export function CareerHub({
  save,
  statusBanner,
  onAdvanceDay,
  onSimToMatch,
  onPlayMatchday,
  onTrainStat,
  onTriggerOffPitchNow,
  onTeamHangout,
  onOpenFixtures,
  onOpenLeagueTable,
  onSave,
  onRetire,
  onOpenGodotFiles,
}: CareerHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>('today');
  const [showTrainPicker, setShowTrainPicker] = useState(false);
  const [confirmRetire, setConfirmRetire] = useState(false);

  const { player, log, fixtures } = save;
  const club = getClubById(player.clubId);
  const ovr = getPlayerOverall(player);
  const selection = getSelectionInfo(player, club);
  const trainStreak = player.trainStreak ?? 0;
  const nextStamCost = Math.min(3, 1 + trainStreak);
  const activeMoodTags = player.moodTags ?? [];
  const traits = player.traits ?? [];
  const trophies = player.trophies ?? [];
  const alreadyFatigued = activeMoodTags.some((t) => t.id === 'fatigued');
  const isInjured = (player.injuryDays ?? 0) > 0;

  const doodleSpeedClass =
    alreadyFatigued || isInjured
      ? 'ball-doodle-slow'
      : trainStreak >= 2 || player.stats.form >= 68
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
        nextFixture.homeClubId === player.clubId
          ? nextFixture.awayClubId
          : nextFixture.homeClubId,
      )
    : null;

  const isRivalMatch = Boolean(
    opponentClub && player.rival && opponentClub.id === player.rival.clubId,
  );

  const statusBadges: Array<{ label: string; invert?: boolean }> = [];
  if (isInjured) {
    statusBadges.push({ label: `INJURED ${player.injuryDays}d`, invert: true });
  }
  if ((player.suspendedMatches ?? 0) > 0) {
    statusBadges.push({ label: `SUSPENDED ×${player.suspendedMatches}`, invert: true });
  }
  if ((player.yellowCards ?? 0) > 0) {
    statusBadges.push({ label: `YELLOW ×${player.yellowCards}`, invert: false });
  }
  if (alreadyFatigued) {
    statusBadges.push({ label: 'FATIGUED -2', invert: true });
  }
  if (statusBadges.length === 0) {
    statusBadges.push({ label: 'FIT', invert: false });
  }

  // Filter out the latest headline from the feed so it appears only ONCE in the top ticker
  const filteredLog = log.filter((entry) => {
    if (
      save.lastHeadline &&
      entry.kind === 'headline' &&
      entry.summary.includes(save.lastHeadline)
    ) {
      return false;
    }
    return true;
  });

  const primaryTickerLeft = save.lastHeadline
    ? { label: 'BACK PAGE', text: `“${save.lastHeadline}”` }
    : {
        label: 'GOAL',
        text:
          selection.blockedReason === 'suspended'
            ? `Serving ${player.suspendedMatches}-match ban`
            : selection.blockedReason === 'injured'
              ? `Physio room (${player.injuryDays}d left)`
              : selection.status === 'starter'
                ? `Starting XI locked (keep ≥ ${selection.starterThreshold})`
                : `Need +${Math.max(1, selection.approvalNeededForStart)} Approval for Starting XI`,
      };

  const tabClass = (tab: HubTab) =>
    activeTab === tab
      ? 'bg-[#111111] text-[#F4F3EE] px-4 py-2 font-mono text-xs font-bold tracking-wider border-r-2 border-[#111111] whitespace-nowrap'
      : 'bg-white text-[#111111] hover:bg-[#E5E5E0] px-4 py-2 font-mono text-xs font-bold tracking-wider border-r-2 border-[#111111] whitespace-nowrap transition-colors';

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 py-3 flex flex-col items-center justify-center">
      <div className="zine-card w-full max-w-[1080px] text-[#111111] overflow-hidden flex flex-col">
        {/* Slim Ink Header */}
        <header className="px-5 py-2.5 bg-[#111111] text-[#F4F3EE] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight whitespace-nowrap leading-none">
              {player.name.toUpperCase()}
            </h1>
            <span className="text-[11px] font-mono text-[#E5E5E0] whitespace-nowrap">
              {player.position} · {club.name}
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono tabular-nums text-[#F4F3EE]">
            <span className="font-bold underline underline-offset-4">
              {formatCalendarDate(player.dayIndex)}
            </span>
            <span>
              Age {player.age} · S{player.season} W{player.week}/{WEEKS_PER_SEASON}
            </span>
          </div>
        </header>

        {/* Single Slim Ticker Line (BACK PAGE headline appears ONLY ONCE) */}
        <div className="px-5 py-1.5 bg-[#F4F3EE] border-b-2 border-[#111111] flex items-center justify-between gap-4 text-[11px] font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 text-[10px] font-bold">
              {primaryTickerLeft.label}
            </span>
            <span className="truncate font-semibold text-[#111111]">
              {primaryTickerLeft.text}
            </span>
          </div>
          {statusBanner && (
            <span role="status" className="hidden md:inline shrink-0 text-[#666666] truncate max-w-[520px]">
              {statusBanner}
            </span>
          )}
        </div>

        {/* Clean Top Tab Bar */}
        <nav
          role="tablist"
          aria-label="Career Hub sections"
          className="flex items-center bg-white border-b-2 border-[#111111] overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'today'}
            onClick={() => setActiveTab('today')}
            className={tabClass('today')}
          >
            [ TODAY ]
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'player'}
            onClick={() => setActiveTab('player')}
            className={tabClass('player')}
          >
            [ PLAYER &amp; TRAITS ]
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'squad'}
            onClick={() => setActiveTab('squad')}
            className={tabClass('squad')}
          >
            [ SQUAD &amp; LOG ]
          </button>
          <div className="ml-auto pr-4 pl-3 font-mono text-[10px] text-[#666666] whitespace-nowrap hidden sm:block">
            TRAITS {traits.length}/{MAX_PLAYER_TRAITS} · TROPHIES {trophies.length}
          </div>
        </nav>

        {/* TAB 1: TODAY (Clean, airy, zero scrolling at 1280×720) */}
        {activeTab === 'today' && (
          <main className="bg-white px-5 sm:px-7 py-4 flex flex-col gap-3">
            {/* Slim 7-Day Rolling Calendar Strip */}
            <div className="grid grid-cols-7 gap-1.5">
              {weekStrip.map((slot) => (
                <div
                  key={slot.dayIndex}
                  className={`border-2 border-[#111111] px-1.5 py-1 text-center ${
                    slot.isToday
                      ? 'bg-[#111111] text-[#F4F3EE]'
                      : slot.fixture
                        ? 'bg-[#E5E5E0] text-[#111111]'
                        : 'bg-white text-[#666666]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold leading-tight">{slot.dow}</div>
                  <div className="text-[10px] leading-tight truncate">{slot.shortDate}</div>
                  <div className="text-[10px] font-mono font-bold leading-tight truncate">
                    {slot.fixture ? slot.fixture.competition : slot.isToday ? 'TODAY' : '—'}
                  </div>
                </div>
              ))}
            </div>

            {/* Subtle dashed divider with rolling hand-drawn SVG football doodle */}
            <RollingFootballDivider speedClass={doodleSpeedClass} />

            {/* Spacious 2-Column Main Stage */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center py-2">
              {/* Left Column: Square Portrait + Compact Stat Pills + Status/Mood Badges */}
              <section className="md:col-span-5 flex flex-col items-center gap-3">
                <PlaceholderArtBox
                  label="256x256"
                  className="aspect-square w-48 sm:w-52 shrink-0"
                />

                <div className="w-full max-w-[260px] grid grid-cols-2 gap-1.5 font-mono text-[11px] tabular-nums">
                  <div className="border-2 border-[#111111] bg-[#F4F3EE] px-2.5 py-1 text-center font-bold">
                    OVR {ovr}
                  </div>
                  <div className="border-2 border-[#111111] bg-[#F4F3EE] px-2.5 py-1 text-center font-bold">
                    APP {player.approval}/100
                  </div>
                  <div className="border-2 border-[#111111] bg-white px-2.5 py-1 text-center font-bold truncate">
                    {selection.label}
                  </div>
                  <div className="border-2 border-[#111111] bg-white px-2.5 py-1 text-center font-bold">
                    G {player.goals} · A {player.assists}
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-1.5">
                  {statusBadges.map((b) => (
                    <span
                      key={b.label}
                      className={`border-2 border-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                        b.invert
                          ? 'bg-[#111111] text-[#F4F3EE]'
                          : 'bg-white text-[#111111]'
                      }`}
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              </section>

              {/* Right Column: Next Match Card + 2 Primary Actions + 2 Subtle Secondary Buttons */}
              <section className="md:col-span-7 flex flex-col gap-4">
                {nextFixture && opponentClub && (
                  <div className="zine-inset p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-mono font-bold text-[#666666] flex flex-wrap items-center gap-2">
                        <span>
                          {todayFixture
                            ? `MATCHDAY TODAY • ${nextFixture.competition}`
                            : `${nextFixture.dayOfWeek} ${nextFixture.competition} • in ${daysUntilMatch} day${daysUntilMatch === 1 ? '' : 's'}`}
                        </span>
                        {isRivalMatch && (
                          <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 text-[10px]">
                            RIVAL GRUDGE
                          </span>
                        )}
                      </div>
                      <div className="font-display text-4xl font-bold text-[#111111] leading-tight mt-0.5">
                        {nextFixture.homeClubId === player.clubId ? 'vs ' : '@ '}
                        {opponentClub.name}
                      </div>
                      <div className="text-xs font-mono text-[#666666] mt-0.5">
                        {nextFixture.dateLabel} · {nextFixture.kickoff}
                        {nextFixture.restRuleTag ? ` · [${nextFixture.restRuleTag}]` : ''}
                      </div>
                    </div>

                    {todayFixture ? (
                      <button
                        type="button"
                        onClick={onPlayMatchday}
                        className="zine-btn-ink inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold whitespace-nowrap shrink-0"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        Play Matchday
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onSimToMatch}
                        className="zine-btn-ink inline-flex items-center gap-2 px-5 py-3 text-sm font-bold whitespace-nowrap shrink-0"
                      >
                        <FastForward className="h-4 w-4" aria-hidden="true" />
                        Sim to Match
                      </button>
                    )}
                  </div>
                )}

                {!todayFixture ? (
                  <div className="flex flex-col gap-3">
                    {/* 2 Primary Big Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={isInjured}
                        onClick={() => setShowTrainPicker((p) => !p)}
                        aria-expanded={showTrainPicker}
                        className="zine-btn-ink px-5 py-4 text-left flex flex-col gap-1"
                      >
                        <span className="inline-flex items-center gap-2 text-base font-bold">
                          <Dumbbell className="h-4 w-4" aria-hidden="true" />
                          Train Today
                        </span>
                        <span className="text-xs font-mono text-[#E5E5E0]">
                          {isInjured
                            ? 'Disabled while injured'
                            : `-${nextStamCost} Stamina · +Approval${
                                alreadyFatigued ? ' · Knock risk' : trainStreak >= 2 ? ' · Fatigue risk' : ''
                              }`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowTrainPicker(false);
                          onAdvanceDay();
                        }}
                        className="zine-btn px-5 py-4 text-left flex flex-col gap-1"
                      >
                        <span className="inline-flex items-center gap-2 text-base font-bold">
                          <StepForward className="h-4 w-4" aria-hidden="true" />
                          {isInjured ? 'Physio Rest' : 'Rest / Next Day'}
                        </span>
                        <span className="text-xs font-mono text-[#666666]">
                          {isInjured
                            ? `Heal 1d (${player.injuryDays}d left)`
                            : 'Recover stamina & clear Fatigue'}
                        </span>
                      </button>
                    </div>

                    {showTrainPicker && (
                      <div className="zine-inset p-2.5 grid grid-cols-4 gap-2">
                        {TRAINABLE_STATS.map((stat) => (
                          <button
                            key={stat}
                            type="button"
                            onClick={() => {
                              setShowTrainPicker(false);
                              onTrainStat(stat);
                            }}
                            className="zine-btn px-2 py-2 text-xs font-mono font-bold"
                          >
                            {STAT_LABELS[stat]}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 2 Subtle Secondary Buttons */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={onTriggerOffPitchNow}
                        className="border-2 border-[#111111]/60 bg-white hover:bg-[#F4F3EE] hover:border-[#111111] px-4 py-2 text-xs font-mono font-semibold text-[#111111] inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Off-Pitch Chaos
                      </button>

                      <button
                        type="button"
                        onClick={onTeamHangout}
                        className="border-2 border-[#111111]/60 bg-white hover:bg-[#F4F3EE] hover:border-[#111111] px-4 py-2 text-xs font-mono font-semibold text-[#111111] inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        Squad Banter
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="zine-inset p-5 text-sm font-medium text-[#111111]">
                    Matchday is here. Click <strong>Play Matchday</strong> above to enter Pre-Match → Live Match → Post-Match.
                  </div>
                )}
              </section>
            </div>
          </main>
        )}

        {/* TAB 2: PLAYER & TRAITS */}
        {activeTab === 'player' && (
          <main className="bg-white p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[430px]">
            <section className="md:col-span-6 flex flex-col gap-3">
              <div className="flex items-baseline justify-between border-b-2 border-[#111111] pb-1.5">
                <h2 className="text-xs font-mono font-bold">ATTRIBUTES</h2>
                <span className="text-[11px] font-mono text-[#666666]">Rating · Mod</span>
              </div>
              <div className="flex flex-col gap-3">
                {ALL_STAT_KEYS.map((key) => {
                  const val = player.stats[key];
                  const mod = getTotalModifier(player, key);
                  const isTrait = POSITION_TRAITS[player.position].includes(key);
                  return (
                    <div key={key}>
                      <div className="flex items-baseline justify-between text-xs mb-1">
                        <span className="font-bold text-[#111111]">
                          {STAT_LABELS[key]}
                          {isTrait && <span className="ml-1 font-mono text-[#666666]">(+2*)</span>}
                        </span>
                        <span className="font-mono tabular-nums text-[#666666]">
                          <strong className="text-sm text-[#111111]">{val}</strong> · {formatSigned(mod.totalMod)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full border border-[#111111] bg-[#F4F3EE] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${isTrait ? 'bg-[#111111]' : 'bg-[#666666]'}`}
                          style={{ width: `${Math.min(100, Math.max(2, val))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] font-mono text-[#666666] pt-1">
                * Position trait bonus · Apps {player.appearances} · Goals {player.goals} · Assists {player.assists}
              </p>
            </section>

            <section className="md:col-span-6 flex flex-col gap-5">
              <div>
                <div className="flex items-baseline justify-between border-b-2 border-[#111111] pb-1.5 mb-2.5">
                  <h2 className="text-xs font-mono font-bold">TRAITS &amp; QUIRKS</h2>
                  <span className="text-[11px] font-mono text-[#666666]">
                    {traits.length} / {MAX_PLAYER_TRAITS}
                  </span>
                </div>
                {traits.length === 0 ? (
                  <p className="text-xs font-mono text-[#666666]">
                    None unlocked yet — roll crits or survive weird events.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {traits.map((tr) => (
                      <span
                        key={tr.id}
                        title={tr.effectText}
                        className={`border-2 border-[#111111] px-2.5 py-1 text-[11px] font-mono font-bold ${
                          tr.negative ? 'bg-[#111111] text-[#F4F3EE]' : 'bg-[#F4F3EE] text-[#111111]'
                        }`}
                      >
                        {tr.label} ({tr.effectText})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b-2 border-[#111111] pb-1.5 mb-2.5">
                  <h2 className="text-xs font-mono font-bold">ACTIVE MOOD &amp; CHAOS TAGS</h2>
                  <span className="text-[11px] font-mono text-[#666666]">{activeMoodTags.length} active</span>
                </div>
                {activeMoodTags.length === 0 ? (
                  <p className="text-xs font-mono text-[#666666]">Suspiciously calm week.</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {activeMoodTags.map((tag) => (
                      <div
                        key={tag.id}
                        className={`border-2 border-[#111111] px-3 py-1.5 text-xs font-mono flex items-center justify-between gap-2 ${
                          tag.id === 'fatigued' || (tag.statDelta ?? 0) < 0 || (tag.rollBonus ?? 0) < 0
                            ? 'bg-[#111111] text-[#F4F3EE]'
                            : 'bg-[#F4F3EE] text-[#111111]'
                        }`}
                      >
                        <span className="font-semibold">
                          {tag.label}: {tag.effectText}
                        </span>
                        <span className="shrink-0 opacity-80">{tag.daysLeft}d</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between border-b-2 border-[#111111] pb-1.5 mb-2.5">
                  <h2 className="text-xs font-mono font-bold">TROPHIES</h2>
                  <span className="text-[11px] font-mono text-[#666666]">{trophies.length} won</span>
                </div>
                {trophies.length === 0 ? (
                  <p className="text-xs font-mono text-[#666666]">
                    No silverware yet — finish Season {player.season} strong.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {trophies.map((t) => (
                      <div
                        key={t.id}
                        className="border-2 border-[#111111] bg-[#F4F3EE] px-3 py-1.5 text-xs font-mono flex items-center justify-between gap-2"
                      >
                        <span className="font-bold">S{t.season} · {t.title}</span>
                        <span className="text-[#666666] truncate">{t.detail}</span>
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
          <main className="bg-white p-5 sm:p-6 flex flex-col gap-5 min-h-[430px]">
            {(player.buddy || player.rival) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {player.buddy && (
                  <div className="border-2 border-[#111111] bg-[#F4F3EE] p-4">
                    <div className="flex items-baseline justify-between text-[11px] font-mono font-bold">
                      <span>SQUAD BUDDY · {player.buddy.role.toUpperCase()}</span>
                      <span>{formatSigned(player.buddy.affinity)} / 5</span>
                    </div>
                    <div className="font-display text-2xl font-bold mt-0.5">{player.buddy.name}</div>
                    <p className="text-xs font-mono text-[#666666] mt-0.5">{player.buddy.quirk}</p>
                    <div className="mt-2.5">
                      <AffinityBar value={player.buddy.affinity} />
                    </div>
                  </div>
                )}
                {player.rival && (
                  <div className="border-2 border-[#111111] bg-white p-4">
                    <div className="flex items-baseline justify-between text-[11px] font-mono font-bold">
                      <span>LEAGUE RIVAL · {getClubById(player.rival.clubId).name.toUpperCase()}</span>
                      <span>{formatSigned(player.rival.affinity)} / 5</span>
                    </div>
                    <div className="font-display text-2xl font-bold mt-0.5">{player.rival.name}</div>
                    <p className="text-xs font-mono text-[#666666] mt-0.5">{player.rival.quirk}</p>
                    <div className="mt-2.5">
                      <AffinityBar value={player.rival.affinity} />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex items-baseline justify-between border-b-2 border-[#111111] pb-1.5 mb-2">
                <h2 className="text-xs font-mono font-bold">ACTIVITY &amp; NEWS FEED</h2>
                <span className="text-[11px] font-mono text-[#666666]">{filteredLog.length} entries</span>
              </div>
              <ul className="divide-y divide-[#111111]/20 max-h-56 overflow-y-auto pr-1">
                {filteredLog.map((entry, idx) => (
                  <li
                    key={`${entry.season}-${entry.week}-${idx}`}
                    className={`py-2 text-xs flex gap-3 leading-relaxed ${
                      entry.kind === 'headline' ? 'font-bold text-[#111111]' : ''
                    }`}
                  >
                    <span className="font-mono tabular-nums text-[#666666] shrink-0">
                      {entry.dayLabel ?? `S${entry.season} W${entry.week}`}
                    </span>
                    <span className="text-[#111111]">{entry.summary}</span>
                  </li>
                ))}
              </ul>
            </div>
          </main>
        )}

        {/* Inline Retire Confirmation */}
        {confirmRetire && (
          <div
            role="alertdialog"
            aria-labelledby="retire-title"
            className="border-t-2 border-[#111111] bg-[#111111] text-[#F4F3EE] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3"
          >
            <p id="retire-title" className="text-xs font-mono font-medium">
              Retire now at age {player.age} and print your back-page legacy?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmRetire(false)}
                className="border-2 border-[#F4F3EE] px-3 py-1 text-xs font-mono font-semibold text-[#F4F3EE] hover:bg-[#2b2b2b]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRetire(false);
                  onRetire();
                }}
                className="border-2 border-[#F4F3EE] bg-[#F4F3EE] px-3 py-1 text-xs font-mono font-bold text-[#111111]"
              >
                Confirm Retire
              </button>
            </div>
          </div>
        )}

        {/* Compact Footer / Menu Row */}
        <footer className="px-5 py-2.5 bg-[#F4F3EE] border-t-2 border-[#111111] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenFixtures}
            className="zine-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold"
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Fixtures
          </button>
          <button
            type="button"
            onClick={onOpenLeagueTable}
            className="zine-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
          <button
            type="button"
            onClick={onSave}
            className="zine-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>
          <button
            type="button"
            onClick={onOpenGodotFiles}
            className="zine-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold"
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Godot 4 Files
          </button>
          <button
            type="button"
            onClick={() => setConfirmRetire(true)}
            className="zine-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold ml-auto"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Retire
          </button>
        </footer>
      </div>
    </div>
  );
}
