import { useEffect, useState } from 'react';
import {
  ALL_ITEMS,
  BUDDY_LOAN_MAX,
  BUDDY_LOAN_MIN,
  CITY_LOCATIONS,
  FAME_SPONSORS,
  MAX_LENDER_LOAN,
  TABLOID_FIXER_COST,
  UK_U18_CARD_FLOOR,
  UK_U18_EMERGENCY_BUFFER,
  getAgentDisplayInfo,
  getBuddyLoanModifier,
  getCasinoGames,
  getClubById,
  getFameTierInfo,
  getFameValue,
  getItemById,
  getItemSellPrice,
  hasDisguiseProtection,
  hasVipCasinoPass,
  recordFanPodcast,
  rollCityStreetEncounter,
  visitBackStreetBarber,
  visitKitManBootRoom,
  visitTerracePub,
  type CasinoGameType,
  type CasinoWagerResult,
  type CultureVisitResult,
  type StreetEncounter,
  type StreetEncounterApproach,
  type StreetEncounterOutcome,
} from '../game/engine';
import {
  playBustBuzz,
  playCameraShutter,
  playChipClink,
  playClippersBuzz,
  playDiceRattle,
  playOverdraftBuzz,
  playPaperTick,
  playStampThud,
  playWireTick,
} from '../game/sound';
import type { CityLocationId, PlayerState, PressTone, StudSetup } from '../game/types';
import { CultureSpotsPanel } from './city/CultureSpotsPanel';
import { PushYourLuckCasino } from './city/PushYourLuckCasino';

interface CityMapModalProps {
  open: boolean;
  player: PlayerState;
  sfxEnabled?: boolean;
  onClose: () => void;
  onVisitLocation: (locationId: CityLocationId) => void;
  onPurchaseOrEquip: (itemId: string) => { ok: boolean; message: string };
  onPawnItem: (itemId: string) => { ok: boolean; message: string };
  onAskBuddyLoan: (amount: number) => { ok: boolean; roll: number; total: number; dc: number; message: string };
  onTakeLenderAdvance: (amount: number, interestPct: number) => { ok: boolean; message: string };
  onRepayLoan: (loanId: string) => { ok: boolean; message: string };
  onLeakQuote: (tone: PressTone) => { headline: string };
  onCasinoWager?: (stake: number, gameType: CasinoGameType) => CasinoWagerResult;
  onAgentStaffCheck?: (kind: 'gaffer' | 'agent') => { ok: boolean; roll: number; dc: number; message: string };
  onHireTabloidFixer?: () => { ok: boolean; message: string };
  onSignSponsor?: (dealId: string) => { ok: boolean; message: string };
  onResolveStreetEncounter?: (encounter: StreetEncounter, approach: StreetEncounterApproach) => StreetEncounterOutcome;
  onCommitCulturePlayer?: (nextPlayer: PlayerState, summary: string, triggerPager?: 'CURSED_TRIM' | 'CASINO_RUN') => void;
}

const WALK_LABELS: Partial<Record<CityLocationId, string>> = {
  club_lounge: '▸ REHAB / DRILLS (END DAY)',
  karaoke_arcade: '▸ REST OR CHAOS (END DAY)',
  car_park: '▸ SCOUT & WALK (END DAY)',
};

export function CityMapModal({
  open,
  player,
  sfxEnabled = false,
  onClose,
  onVisitLocation,
  onPurchaseOrEquip,
  onPawnItem,
  onAskBuddyLoan,
  onTakeLenderAdvance,
  onRepayLoan,
  onLeakQuote,
  onCasinoWager,
  onAgentStaffCheck,
  onHireTabloidFixer,
  onSignSponsor,
  onResolveStreetEncounter,
  onCommitCulturePlayer,
}: CityMapModalProps) {
  const [tab, setTab] = useState<'map' | 'culture' | 'shop' | 'bank' | 'casino' | 'agent'>('map');
  const [feedback, setFeedback] = useState('');
  const [cultureResult, setCultureResult] = useState<CultureVisitResult | null>(null);
  const [buddyAmount, setBuddyAmount] = useState(40);
  const [lenderAmount, setLenderAmount] = useState(50);
  const [casinoStake, setCasinoStake] = useState(15);
  const [activeEncounter, setActiveEncounter] = useState<StreetEncounter | null>(null);
  const [encounterResult, setEncounterResult] = useState<StreetEncounterOutcome | null>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback('');
    setCultureResult(null);
    setActiveEncounter(null);
    setEncounterResult(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const equipped = getItemById(player.equippedItemId);
  const buddyMod = getBuddyLoanModifier(player);
  const agentInfo = getAgentDisplayInfo(player.v1AgentId);
  const casinoGames = getCasinoGames();
  const fameVal = getFameValue(player);
  const fameInfo = getFameTierInfo(fameVal);
  const hasHoodie = hasDisguiseProtection(player);
  const hasVipPass = hasVipCasinoPass(player);
  const lenderPrincipal = (player.loans ?? []).filter((l) => l.source === 'lender').reduce((s, l) => s + l.balance, 0);
  const hasActiveScandal =
    Boolean(player.scandalPending) ||
    (player.activeStatuses ?? []).some((s) => s.id === 'paparazzi_circus' || s.id === 'tabloid_heat') ||
    (player.matchTicketStubs ?? []).some((st) => st.tone === 'red' && st.label.includes('CIRCUS'));

  const runAction = (res: { ok: boolean; message: string }) => {
    if (res.ok) playStampThud(sfxEnabled);
    else playOverdraftBuzz(sfxEnabled);
    setFeedback(res.message);
  };

  const runCulture = (res: CultureVisitResult, trigger?: 'CURSED_TRIM') => {
    setCultureResult(res);
    if (res.soundCue === 'clippers') playClippersBuzz(sfxEnabled);
    else if (res.soundCue === 'camera') playCameraShutter(sfxEnabled);
    else if (res.soundCue === 'stamp') playStampThud(sfxEnabled);
    else if (res.soundCue === 'buzz') playBustBuzz(sfxEnabled);
    else playPaperTick(sfxEnabled);
    if (res.ok && onCommitCulturePlayer) onCommitCulturePlayer(res.player, `${res.title}: ${res.headline}`, trigger);
  };

  const handleWalkLocation = (locId: CityLocationId) => {
    if (onResolveStreetEncounter) {
      const encounter = rollCityStreetEncounter(player, locId);
      if (encounter) {
        if (encounter.isAmbush) playCameraShutter(sfxEnabled);
        else playWireTick(sfxEnabled);
        setActiveEncounter(encounter);
        setEncounterResult(null);
        return;
      }
    }
    onVisitLocation(locId);
  };

  const handleEncounterChoice = (approach: StreetEncounterApproach) => {
    if (!activeEncounter || !onResolveStreetEncounter) return;
    const outcome = onResolveStreetEncounter(activeEncounter, approach);
    if (outcome.stamp === 'EXPOSED') playCameraShutter(sfxEnabled);
    else if (outcome.passed) playStampThud(sfxEnabled);
    else playBustBuzz(sfxEnabled);
    setEncounterResult(outcome);
    setFeedback(outcome.summary);
  };

  const cashText = player.cash < 0 ? `-£${Math.abs(player.cash)}` : `£${player.cash}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="city-map-title">
      <div className="sketch-modal w-full max-w-[920px] max-h-[92vh] overflow-y-auto text-[#161513] animate-reveal-up">
        <header className="px-5 py-3 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-3 crt-surface">
          <div>
            <div className="font-mono text-[10px] text-[#e3dac6] flex items-center gap-2">
              <span>BEAT 2 · OUTER WORLD</span>
              <span className={`px-1.5 py-0.5 font-bold ${fameInfo.tone === 'red' ? 'bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red' : fameInfo.tone === 'gold' ? 'bg-[#f6f2e8] text-[#161513]' : 'bg-[#2a2824] text-[#f6f2e8]'}`}>
                FAME {fameVal} · {fameInfo.label.toUpperCase()}
              </span>
            </div>
            <h2 id="city-map-title" className="font-display text-2xl font-bold tracking-tight crt-bloom-ink">
              CITY MAP, SHOP, CASINO &amp; FIXER
            </h2>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span>
              BAL: <strong>{cashText}</strong>
              {(player.debt ?? 0) > 0 && (
                <span className="ml-1.5 border border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8] px-1 py-0.5 text-[9px] crt-bloom-red">
                  DEBT £{player.debt}
                </span>
              )}
            </span>
            <button type="button" onClick={onClose} className="border border-[#f6f2e8] px-2.5 py-1 text-[11px] font-bold hover:bg-[#2a2824] cursor-pointer">
              [ESC] CLOSE
            </button>
          </div>
        </header>

        <div className="px-5 py-1.5 bg-[#e3dac6] border-b border-[#161513] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <span>{fameInfo.cityNote}</span>
          <div className="flex items-center gap-1.5">
            {hasHoodie && <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[9px] font-bold">HOODIE SHIELD</span>}
            {hasVipPass && <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[9px] font-bold">VIP BACKROOM PASS</span>}
            {hasActiveScandal && (
              <button type="button" onClick={() => setTab('agent')} className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 text-[9px] font-bold cursor-pointer crt-bloom-red">
                SCANDAL ACTIVE · CALL FIXER
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center border-b-2 border-[#161513] bg-[#f6f2e8] font-mono text-[11px] font-bold">
          {([
            ['map', '[ LOCATIONS ]'],
            ['culture', '[ BARBER · PUB · BOOTS · POD ]'],
            ['shop', `[ SHOP (${ALL_ITEMS.length}) ]`],
            ['bank', '[ U18 BANK ]'],
            ['casino', '[ VELVET CASINO ]'],
            ['agent', '[ AGENT & FIXER ]'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-2 border-r border-[#161513] cursor-pointer ${tab === id ? 'bg-[#161513] text-[#f6f2e8] crt-surface' : 'text-[#161513] hover:bg-[#e3dac6]'}`}
            >
              {label}
            </button>
          ))}
          {equipped && <span className="ml-auto pr-4 text-[10px] text-[#57534a] hidden lg:inline">GEAR: {equipped.name.toUpperCase()}</span>}
        </div>

        {feedback && (
          <div className="mx-5 mt-3 border-2 border-[#161513] bg-[#e3dac6] px-3 py-2 font-mono text-xs font-bold">{feedback}</div>
        )}

        {tab === 'culture' && (
          <div className="p-5 bg-[#f6f2e8]">
            <CultureSpotsPanel
              player={player}
              club={getClubById(player.clubId)}
              lastResult={cultureResult}
              onBarber={(style) => {
                const res = visitBackStreetBarber(player, style);
                runCulture(res, res.isCursedTrim ? 'CURSED_TRIM' : undefined);
              }}
              onPub={() => runCulture(visitTerracePub(player, getClubById(player.clubId)))}
              onBootRoom={(studs: StudSetup) => runCulture(visitKitManBootRoom(player, getClubById(player.clubId), studs))}
              onPodcast={(angle) => runCulture(recordFanPodcast(player, angle))}
            />
          </div>
        )}

        {tab === 'map' && activeEncounter && (
          <div className="p-5 bg-[#f6f2e8]">
            <div className="border-2 border-[#161513] bg-[#f6f2e8] p-4 shadow-[4px_4px_0_#161513] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`persona-slash font-mono text-[10px] font-bold px-2 py-0.5 ${activeEncounter.isAmbush ? 'bg-[#9e1b1b] crt-bloom-red' : ''}`}>
                  <span>{activeEncounter.kicker}</span>
                </span>
                {encounterResult && (
                  <span className={`sketch-stamp text-xs animate-stamp-slam ${encounterResult.stamp === 'EXPOSED' ? 'sketch-stamp-red crt-bloom-red' : 'bg-[#161513] text-[#f6f2e8] crt-surface'}`}>
                    {encounterResult.stamp}
                  </span>
                )}
              </div>
              <h3 className="font-display text-3xl font-bold leading-none">{activeEncounter.title}</h3>
              <p className="text-sm leading-relaxed">{activeEncounter.description}</p>
              {!encounterResult ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <button type="button" onClick={() => handleEncounterChoice('play_hero')} className="sketch-btn-primary p-3 text-left flex flex-col gap-1">
                    <span className="font-mono text-[10px] font-bold">▸ PLAY THE HERO</span>
                    <span className="font-mono text-[9px] opacity-85">+1 HOME CROWD stub · +6 Fame · -2 Stamina</span>
                  </button>
                  <button type="button" onClick={() => handleEncounterChoice('snap_back')} className="sketch-btn-red p-3 text-left flex flex-col gap-1">
                    <span className="font-mono text-[10px] font-bold">▸ SNAP BACK</span>
                    <span className="font-mono text-[9px] opacity-90">+16 Heat · Villain Stub OR Paparazzi Scandal!</span>
                  </button>
                  <button type="button" onClick={() => handleEncounterChoice('slip_out')} className="sketch-btn p-3 text-left flex flex-col gap-1">
                    <span className="font-mono text-[10px] font-bold">▸ SLIP OUT (D20)</span>
                    <span className="font-mono text-[9px] text-[#57534a]">DC {activeEncounter.isAmbush ? 14 : 11}{hasHoodie ? ' · Hoodie +2' : ''} · Stay unseen</span>
                  </button>
                </div>
              ) : (
                <div className="border-t-2 border-[#161513] pt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-xs font-bold flex-1">{encounterResult.summary}</p>
                  <button
                    type="button"
                    onClick={() => { const locId = activeEncounter.location; setActiveEncounter(null); setEncounterResult(null); onVisitLocation(locId); }}
                    className="sketch-btn-primary px-4 py-2 font-mono text-[10px] font-bold"
                  >
                    ▸ CONTINUE INTO LOCATION →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'map' && !activeEncounter && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#f6f2e8]">
            {CITY_LOCATIONS.map((loc) => (
              <div key={loc.id} className="border-2 border-[#161513] bg-[#f6f2e8] flex flex-col">
                <div className="px-3 py-1.5 bg-[#161513] text-[#f6f2e8] font-mono text-[9px] font-bold tracking-wider flex items-center justify-between crt-surface">
                  <span>{loc.plateCaption}</span>
                  <span className="text-[#e3dac6]">● OPEN</span>
                </div>
                <div className="p-3 flex flex-col gap-2 flex-1">
                  <div className="font-display text-xl font-bold leading-tight">{loc.name}</div>
                  <p className="text-xs leading-snug text-[#161513] flex-1">{loc.summary}</p>
                  <div className="flex flex-col gap-1.5 pt-1">
                    {loc.id === 'high_street' && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={() => setTab('shop')} className="sketch-btn py-1.5 font-mono text-[9px] font-bold">▸ SHOP / SINKS</button>
                        <button type="button" onClick={() => setTab('bank')} className="sketch-btn py-1.5 font-mono text-[9px] font-bold">▸ LOANS DESK</button>
                      </div>
                    )}
                    {loc.id === 'canal_records' && (
                      <button type="button" onClick={() => setTab('bank')} className="sketch-btn w-full py-1.5 font-mono text-[9px] font-bold">▸ ASK BUDDY FOR LOAN</button>
                    )}
                    {loc.id === 'car_park' && (
                      <div className="grid grid-cols-3 gap-1">
                        {(['HUMILITY', 'MAVERICK', 'VILLAIN'] as const).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => { playWireTick(sfxEnabled); setFeedback(`PRINTED TO WIRE: ${onLeakQuote(tone).headline}`); }}
                            className="sketch-btn py-1 font-mono text-[8px] font-bold"
                          >
                            {tone === 'HUMILITY' ? 'HUMBLE' : tone}
                          </button>
                        ))}
                      </div>
                    )}
                    <button type="button" onClick={() => handleWalkLocation(loc.id)} className="sketch-btn-primary w-full py-1.5 font-mono text-[10px] font-bold">
                      {WALK_LABELS[loc.id] ?? '▸ WALK HERE (END DAY)'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'shop' && (
          <div className="p-5 flex flex-col gap-3 bg-[#f6f2e8]">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
              <span>Gear boosts Training &amp; Match Day D20s. Cryo, Shady Tonic &amp; Squad Tab snap stubs straight onto Saturday&apos;s Match Ticket!</span>
              {player.financialDistress && <span className="bg-[#9e1b1b] text-[#f6f2e8] px-2 py-0.5 text-[10px] font-bold crt-bloom-red">CARD FROZEN · DISTRESS</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_ITEMS.map((item) => {
                const owned = (player.inventory ?? []).includes(item.id);
                const isPassive = item.id === 'stealth_hoodie' || item.id === 'vip_backroom_pass';
                const isEquipped = player.equippedItemId === item.id || (isPassive && owned);
                const cantAfford = !owned && (player.financialDistress || player.cash - item.price < UK_U18_CARD_FLOOR);
                return (
                  <div key={item.id} className={`border-2 border-[#161513] p-3 flex flex-col justify-between gap-2 ${isPassive || item.id === 'cryo_session' || item.id === 'squad_night_out' ? 'bg-[#e3dac6]' : 'bg-[#f6f2e8]'}`}>
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-display text-lg font-bold leading-tight">{item.name}</span>
                        <span className="font-mono text-xs font-bold shrink-0">£{item.price}</span>
                      </div>
                      <div className="font-mono text-[10px] font-bold mt-0.5">
                        {isPassive ? 'PASSIVE SHIELD' : item.kind === 'gear' ? 'GEAR' : 'SATURDAY STUB / SINK'} · {item.effectText}
                      </div>
                      {item.tradeoffText && <div className="font-mono text-[9px] ink-red font-bold mt-0.5">TRADEOFF: {item.tradeoffText}</div>}
                      <p className="text-xs text-[#161513] mt-1 leading-snug">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isEquipped || cantAfford}
                        onClick={() => runAction(onPurchaseOrEquip(item.id))}
                        className={`flex-1 py-1.5 font-mono text-[10px] font-bold ${isEquipped ? 'border-2 border-[#161513] bg-[#e3dac6] text-[#161513]' : 'sketch-btn-primary'}`}
                      >
                        {isEquipped ? (isPassive ? '[x] PASSIVE ACTIVE' : '[x] EQUIPPED') : owned ? '▸ EQUIP' : item.kind === 'gear' ? `▸ BUY (£${item.price})` : `▸ BUY & SNAP (£${item.price})`}
                      </button>
                      {owned && item.kind === 'gear' && (
                        <button type="button" onClick={() => runAction(onPawnItem(item.id))} className="sketch-btn px-2.5 py-1.5 font-mono text-[10px] font-bold shrink-0">
                          PAWN +£{getItemSellPrice(item)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'bank' && (
          <div className="p-5 flex flex-col gap-4 bg-[#f6f2e8]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border-2 border-[#161513] bg-[#f6f2e8] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold">BUDDY MICRO-LOAN</span>
                  <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 font-mono text-[9px] font-bold">0% / 14D</span>
                </div>
                <p className="text-xs leading-snug">
                  Ask {player.buddy?.name ?? 'your teammate'} quietly for £{BUDDY_LOAN_MIN}-£{BUDDY_LOAN_MAX}. D20 social check (DC {buddyMod.dc}, mod {buddyMod.totalMod >= 0 ? `+${buddyMod.totalMod}` : buddyMod.totalMod}).
                </p>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span>£{buddyAmount}</span>
                  <input type="range" min={BUDDY_LOAN_MIN} max={BUDDY_LOAN_MAX} step={10} value={buddyAmount} onChange={(e) => setBuddyAmount(Number(e.target.value))} className="flex-1 accent-[#161513]" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = onAskBuddyLoan(buddyAmount);
                    runAction({ ok: res.ok, message: `[D20 ${res.roll} -> ${res.total} vs DC ${res.dc}] ${res.message}` });
                  }}
                  className="sketch-btn-primary py-2 font-mono text-[10px] font-bold"
                >
                  ▸ ROLL &amp; ASK FOR £{buddyAmount}
                </button>
              </div>

              <div className="border-2 border-[#161513] bg-[#e3dac6] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold">U18 CASH ADVANCE</span>
                  <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 font-mono text-[9px] font-bold">20%/WK</span>
                </div>
                <p className="text-xs leading-snug">Guaranteed cash up to £{MAX_LENDER_LOAN} cap. Emergency buffer floor: -£{Math.abs(UK_U18_EMERGENCY_BUFFER)}.</p>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span>£{lenderAmount}</span>
                  <input type="range" min={20} max={Math.max(20, MAX_LENDER_LOAN - lenderPrincipal)} step={10} value={Math.min(lenderAmount, Math.max(20, MAX_LENDER_LOAN - lenderPrincipal))} onChange={(e) => setLenderAmount(Number(e.target.value))} className="flex-1 accent-[#161513]" />
                  <span className="text-[10px]">CAP £{Math.max(0, MAX_LENDER_LOAN - lenderPrincipal)} LEFT</span>
                </div>
                <button type="button" disabled={lenderPrincipal >= MAX_LENDER_LOAN} onClick={() => runAction(onTakeLenderAdvance(lenderAmount, 0.2))} className="sketch-btn-primary py-2 font-mono text-[10px] font-bold">
                  ▸ TAKE £{lenderAmount} ADVANCE
                </button>
              </div>
            </div>

            <div className="border-2 border-[#161513] bg-[#f6f2e8] p-4">
              <div className="font-mono text-[10px] font-bold mb-2">ACTIVE LOANS ({(player.loans ?? []).length}) — TOTAL DEBT £{player.debt ?? 0}</div>
              {(player.loans ?? []).length === 0 ? (
                <div className="text-xs text-[#57534a] font-mono">Clean ledger. Zero outstanding IOUs.</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {(player.loans ?? []).map((loan) => (
                    <div key={loan.id} className="flex items-center justify-between gap-3 border-t border-[#161513]/30 pt-2 font-mono text-xs">
                      <div>
                        <span className="font-bold">{loan.label}</span>
                        <span className="ml-2 text-[#57534a]">DUE D{loan.dueDayIndex} {loan.defaulted ? '[OVERDUE]' : ''}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">£{loan.balance}</span>
                        <button type="button" disabled={player.cash < loan.balance} onClick={() => runAction(onRepayLoan(loan.id))} className="sketch-btn px-2.5 py-1 text-[10px] font-bold">
                          REPAY FULL
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'casino' && (
          <div className="p-5 flex flex-col gap-4 bg-[#f6f2e8]">
            <PushYourLuckCasino
              player={player}
              onPlayChip={() => playChipClink(sfxEnabled)}
              onPlayDice={() => playDiceRattle(sfxEnabled)}
              onPlayCamera={() => playCameraShutter(sfxEnabled)}
              onUpdatePlayer={(nextPlayer, summary, caughtByPaps) => {
                setFeedback(summary);
                onCommitCulturePlayer?.(nextPlayer, summary, caughtByPaps ? 'CASINO_RUN' : undefined);
              }}
            />

            {/* Compact Quick Side-Bets Strip */}
            <div className="border-2 border-[#161513] bg-[#e3dac6] p-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold">
                <div className="flex items-center gap-2">
                  <span>QUICK SIDE TABLES · STAKE £{casinoStake}</span>
                  {hasVipPass ? (
                    <span className="bg-[#161513] text-[#f6f2e8] px-1.5 py-0.5 text-[9px]">VIP SHIELD</span>
                  ) : fameVal >= 45 ? (
                    <span className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 text-[9px] crt-bloom-red">PAPARAZZI ZONE</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5">
                  {[10, 25, 50].map((amt) => (
                    <button key={amt} type="button" disabled={player.cash < amt || player.financialDistress} onClick={() => setCasinoStake(amt)} className={`px-2 py-0.5 text-[10px] font-bold ${casinoStake === amt ? 'sketch-btn-primary' : 'sketch-btn'}`}>
                      £{amt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['coin_flip', 'blackjack', 'accumulator'] as CasinoGameType[]).map((key) => {
                  const game = casinoGames[key];
                  const cantBet = player.financialDistress || player.cash < casinoStake || casinoStake < 5;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={cantBet || !onCasinoWager}
                      onClick={() => {
                        if (!onCasinoWager) return;
                        playChipClink(sfxEnabled);
                        const res = onCasinoWager(casinoStake, key);
                        if (res.message.includes('PAPARAZZI AMBUSH')) playCameraShutter(sfxEnabled);
                        else if (res.won) playStampThud(sfxEnabled);
                        else playBustBuzz(sfxEnabled);
                        setFeedback(res.headline ? `${res.message} · WIRE: ${res.headline}` : res.message);
                      }}
                      className="sketch-btn p-2.5 text-left flex flex-col gap-0.5"
                    >
                      <div className="flex justify-between font-mono text-[9.5px] font-bold">
                        <span>{game.label.toUpperCase()}</span>
                        <span>{game.multiplier}× · DC {game.dc}</span>
                      </div>
                      <span className="font-mono text-[9px] opacity-75">Bet £{Math.min(casinoStake, Math.max(5, player.cash))} · Heavy Legs {Math.round(game.hangoverChance * 100)}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'agent' && (
          <div className="p-5 flex flex-col gap-4 bg-[#f6f2e8]">
            <div className={`border-2 p-3.5 flex flex-wrap items-center justify-between gap-3 ${hasActiveScandal ? 'bg-[#f6f2e8] border-[#9e1b1b]' : 'bg-[#e3dac6] border-[#161513]'}`}>
              <div>
                <div className="font-mono text-[10px] font-bold flex items-center gap-2">
                  <span>TABLOID FIXER DESK</span>
                  {hasActiveScandal && <span className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 text-[9px] crt-bloom-red">ACTIVE SCANDAL</span>}
                </div>
                <p className="font-mono text-xs mt-0.5">Pay <strong>£{TABLOID_FIXER_COST}</strong> upfront to kill pending scandals and rip scandal stubs off Saturday&apos;s Match Ticket.</p>
              </div>
              <button
                type="button"
                disabled={!onHireTabloidFixer || !hasActiveScandal || player.cash < TABLOID_FIXER_COST}
                onClick={() => onHireTabloidFixer && runAction(onHireTabloidFixer())}
                className={`${hasActiveScandal ? 'sketch-btn-red' : 'sketch-btn'} px-4 py-2 font-mono text-[10px] font-bold shrink-0`}
              >
                ▸ KILL STORY (-£{TABLOID_FIXER_COST})
              </button>
            </div>

            <div className="border-2 border-[#161513] bg-[#f6f2e8] p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold border-b border-[#161513] pb-1.5">
                <span>COMMERCIAL &amp; DIRTY SPONSORS</span>
                <span>{player.activeSponsor ? `ACTIVE: ${player.activeSponsor.name.toUpperCase()} (+£${player.activeSponsor.weeklyCash}/WK)` : 'NO ACTIVE SPONSOR'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {FAME_SPONSORS.map((deal) => {
                  const isCurrent = player.activeSponsor?.id === deal.id;
                  const locked = fameVal < deal.minFame;
                  return (
                    <div key={deal.id} className={`border border-[#161513] p-2.5 flex flex-col justify-between gap-2 ${deal.dirty ? 'bg-[#e3dac6]' : 'bg-[#f6f2e8]'}`}>
                      <div>
                        <div className="flex items-center justify-between font-mono text-[9px] font-bold">
                          <span>FAME {deal.minFame}+</span>
                          <span className={deal.dirty ? 'bg-[#9e1b1b] text-[#f6f2e8] px-1' : 'bg-[#161513] text-[#f6f2e8] px-1'}>+£{deal.weeklyCash}/WK</span>
                        </div>
                        <div className="font-display text-lg font-bold leading-tight mt-0.5">{deal.name}</div>
                        <p className="font-mono text-[9.5px] text-[#57534a] mt-0.5">{deal.tagline}</p>
                      </div>
                      <button
                        type="button"
                        disabled={locked || isCurrent || !onSignSponsor}
                        onClick={() => onSignSponsor && runAction(onSignSponsor(deal.id))}
                        className={isCurrent ? 'sketch-btn py-1.5 font-mono text-[9.5px] font-bold' : 'sketch-btn-primary py-1.5 font-mono text-[9.5px] font-bold'}
                      >
                        {isCurrent ? '[x] SIGNED' : locked ? `LOCKED (FAME ${deal.minFame})` : '▸ SIGN DEAL'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border-2 border-[#161513] bg-[#e3dac6] p-4 flex flex-col gap-2">
                <div className="font-mono text-[10px] font-bold">REPRESENTATION</div>
                <div className="font-display text-2xl font-bold">{agentInfo ? agentInfo.name : 'Independent Scholar'}</div>
                {agentInfo ? (
                  <>
                    <p className="text-xs leading-relaxed">{agentInfo.perk}</p>
                    <div className="border-t border-[#161513]/30 pt-2 font-mono text-[10px] space-y-1">
                      <div><strong>Upside:</strong> {agentInfo.buff_summary}</div>
                      <div><strong>Trade-Off:</strong> {agentInfo.tax_summary}</div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs leading-relaxed">No agent signed yet. Standard academy scholar terms apply.</p>
                )}
              </div>

              <div className="border-2 border-[#161513] bg-[#f6f2e8] p-4 flex flex-col gap-2.5">
                <div className="font-mono text-[10px] font-bold">STAFF POLITICS</div>
                <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
                  <div className="border border-[#161513] bg-[#e3dac6] p-2">
                    <div className="text-[9px] text-[#57534a]">MANAGER TRUST</div>
                    <div className="font-bold text-lg">{player.gafferTrust ?? player.approval}/100</div>
                  </div>
                  <div className="border border-[#161513] bg-[#e3dac6] p-2">
                    <div className="text-[9px] text-[#57534a]">SQUAD COHESION</div>
                    <div className="font-bold text-lg">{player.teamCohesion}/100</div>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 mt-auto">
                  <button type="button" disabled={!onAgentStaffCheck} onClick={() => onAgentStaffCheck && runAction(onAgentStaffCheck('gaffer'))} className="sketch-btn-primary w-full py-2 font-mono text-[10px] font-bold">
                    ▸ WORK THE GAFFER (COMPOSURE D20)
                  </button>
                  <button type="button" disabled={!onAgentStaffCheck} onClick={() => onAgentStaffCheck && runAction(onAgentStaffCheck('agent'))} className="sketch-btn w-full py-2 font-mono text-[10px] font-bold">
                    ▸ AGENT MEDIA PLUG (COMPOSURE D20)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
