import { useEffect, useState } from 'react';
import {
  ALL_ITEMS,
  BUDDY_LOAN_MAX,
  BUDDY_LOAN_MIN,
  CITY_LOCATIONS,
  MAX_LENDER_LOAN,
  UK_U18_CARD_FLOOR,
  UK_U18_EMERGENCY_BUFFER,
  getBuddyLoanModifier,
  getItemById,
  getItemSellPrice,
} from '../game/engine';
import {
  playCash,
  playClick,
  playCloseModal,
  playDecline,
  playOpenModal,
  playStamp,
  playWireTick,
} from '../game/sound';
import type { CityLocationId, PlayerState, PressTone } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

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
  onOpenCasino: () => void;
}

/**
 * 1-layer-deep City Map modal with 5 distinct tactical locations (FIG. 01-05)
 * and inline tabs for High Street Shop (+ pawn gear) and U18 Bank & Loans.
 */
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
  onOpenCasino,
}: CityMapModalProps) {
  const [tab, setTab] = useState<'map' | 'shop' | 'bank'>('map');
  const [feedback, setFeedback] = useState('');
  const [buddyAmount, setBuddyAmount] = useState(40);
  const [lenderAmount, setLenderAmount] = useState(50);
  const [shaking, setShaking] = useState(false);

  const triggerShake = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 200);
  };

  useEffect(() => {
    if (!open) return;
    playOpenModal(sfxEnabled);
    setFeedback('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playCloseModal(sfxEnabled);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, sfxEnabled]);

  if (!open) return null;

  const equipped = getItemById(player.equippedItemId);
  const buddyMod = getBuddyLoanModifier(player);
  const lenderPrincipal = (player.loans ?? [])
    .filter((l) => l.source === 'lender')
    .reduce((sum, l) => sum + l.balance, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-map-title"
    >
      <div
        className={`zine-modal w-full max-w-[900px] max-h-[90vh] overflow-y-auto text-[#111111] animate-reveal-up ${
          shaking ? 'animate-micro-shake' : ''
        }`}
      >
        <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              EVENING SLOT / 5 TACTICAL LOCATIONS
            </div>
            <h2 id="city-map-title" className="font-display text-2xl font-bold tracking-tight">
              CITY MAP, SHOP &amp; U18 BANK
            </h2>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span>
              BAL: <strong>{player.cash < 0 ? `-£${Math.abs(player.cash)}` : `£${player.cash}`}</strong>
              {(player.debt ?? 0) > 0 && (
                <span className="ml-1.5 border border-[#F4F3EE] px-1 py-0.5 text-[9px]">
                  DEBT £{player.debt}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#F4F3EE] px-2.5 py-1 text-[11px] font-bold hover:bg-[#2b2b2b]"
            >
              [ESC] CLOSE
            </button>
          </div>
        </header>

        {/* Inline tab bar — strictly 1 layer deep */}
        <div className="flex flex-wrap items-center border-b border-[#111111] bg-[#E6E4DC] font-mono text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setTab('map')}
            className={`px-4 py-2 border-r border-[#111111] ${
              tab === 'map' ? 'bg-[#111111] text-[#F4F3EE]' : 'text-[#111111]'
            }`}
          >
            [ 5 LOCATIONS ]
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`px-4 py-2 border-r border-[#111111] ${
              tab === 'shop' ? 'bg-[#111111] text-[#F4F3EE]' : 'text-[#111111]'
            }`}
          >
            [ HIGH STREET SHOP ({ALL_ITEMS.length}) ]
          </button>
          <button
            type="button"
            onClick={() => {
              playClick(sfxEnabled);
              setTab('bank');
            }}
            className={`px-4 py-2 border-r border-[#111111] ${
              tab === 'bank' ? 'bg-[#111111] text-[#F4F3EE]' : 'text-[#111111]'
            }`}
          >
            [ U18 BANK &amp; LOANS ]
          </button>
          <button
            type="button"
            onClick={() => {
              playClick(sfxEnabled);
              onOpenCasino();
            }}
            className="px-4 py-2 border-r border-[#111111] bg-[#F4F3EE] text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
          >
            [ CASINO / BLACKJACK ]
          </button>
          {equipped && (
            <span className="ml-auto pr-4 text-[10px] text-[#111111] hidden sm:inline">
              EQUIPPED: {equipped.name.toUpperCase()}
            </span>
          )}
        </div>

        {feedback && (
          <div className="mx-5 mt-3 border border-[#111111] bg-[#E6E4DC] px-3 py-2 font-mono text-xs font-bold">
            {feedback}
          </div>
        )}

        {tab === 'map' && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#F4F3EE]">
            {CITY_LOCATIONS.map((loc) => (
              <div key={loc.id} className="border border-[#111111] bg-[#F4F3EE] flex flex-col">
                <PlaceholderArtBox label={loc.plateCaption} className="h-24 border-x-0 border-t-0" />
                <div className="p-3 flex flex-col gap-2 flex-1">
                  <div className="font-display text-xl font-bold leading-tight">{loc.name}</div>
                  <p className="text-xs leading-relaxed text-[#111111] flex-1">{loc.summary}</p>
                  <div className="flex flex-col gap-1.5 pt-1">
                    {loc.id === 'high_street' && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTab('shop')}
                          className="zine-btn py-1.5 font-mono text-[9px] font-bold"
                        >
                          ▸ SHOP / PAWN
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('bank')}
                          className="zine-btn py-1.5 font-mono text-[9px] font-bold"
                        >
                          ▸ LOANS DESK
                        </button>
                      </div>
                    )}
                    {loc.id === 'canal_records' && (
                      <button
                        type="button"
                        onClick={() => setTab('bank')}
                        className="zine-btn w-full py-1.5 font-mono text-[9px] font-bold"
                      >
                        ▸ ASK BUDDY FOR LOAN
                      </button>
                    )}
                    {loc.id === 'car_park' && (
                      <div className="grid grid-cols-3 gap-1">
                        {(['HUMILITY', 'MAVERICK', 'VILLAIN'] as const).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => {
                              const res = onLeakQuote(tone);
                              playWireTick(sfxEnabled);
                              setFeedback(`PRINTED TO WIRE: ${res.headline}`);
                            }}
                            className="zine-btn py-1 font-mono text-[8px] font-bold"
                          >
                            {tone === 'HUMILITY' ? 'HUMBLE' : tone}
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onVisitLocation(loc.id)}
                      className="zine-btn-ink w-full py-1.5 font-mono text-[10px] font-bold"
                    >
                      {loc.id === 'club_lounge'
                        ? '▸ REHAB / DRILLS (END DAY)'
                        : loc.id === 'karaoke_arcade'
                          ? '▸ REST OR CHAOS (END DAY)'
                          : loc.id === 'car_park'
                            ? '▸ SCOUT & WALK (END DAY)'
                            : '▸ WALK HERE (END DAY)'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'shop' && (
          <div className="p-5 flex flex-col gap-3 bg-[#F4F3EE]">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span>
                UK U18 Card Rule: purchases hard-decline below £{UK_U18_CARD_FLOOR}. Emergency fines buffer: -£{Math.abs(UK_U18_EMERGENCY_BUFFER)}.
              </span>
              {player.financialDistress && (
                <span className="bg-[#111111] text-[#F4F3EE] px-2 py-0.5 text-[10px] font-bold">
                  [!] CARD FROZEN / DISTRESS
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_ITEMS.map((item) => {
                const owned = (player.inventory ?? []).includes(item.id);
                const isEquipped = player.equippedItemId === item.id;
                const cantAfford = !owned && (player.financialDistress || player.cash - item.price < UK_U18_CARD_FLOOR);
                const sellPrice = getItemSellPrice(item);
                return (
                  <div
                    key={item.id}
                    className="border border-[#111111] bg-[#F4F3EE] p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-display text-lg font-bold leading-tight">
                          {item.name}
                        </span>
                        <span className="font-mono text-xs font-bold shrink-0">
                          £{item.price}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] font-bold mt-0.5">
                        {item.kind === 'gear' ? 'GEAR' : 'CONSUMABLE'} / {item.effectText}
                      </div>
                      {item.tradeoffText && (
                        <div className="font-mono text-[9px] text-[#9A9890] mt-0.5">
                          TRADEOFF: {item.tradeoffText}
                        </div>
                      )}
                      <p className="text-xs text-[#111111] mt-1 leading-snug">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isEquipped || cantAfford}
                        onClick={() => {
                          const res = onPurchaseOrEquip(item.id);
                          if (!res.ok) {
                            playDecline(sfxEnabled);
                            triggerShake();
                          } else {
                            playStamp(sfxEnabled);
                          }
                          setFeedback(res.message);
                        }}
                        className={`flex-1 py-1.5 font-mono text-[10px] font-bold ${
                          isEquipped
                            ? 'border border-[#111111] bg-[#E6E4DC]'
                            : 'zine-btn-ink'
                        }`}
                      >
                        {isEquipped
                          ? '[x] EQUIPPED'
                          : owned
                            ? '▸ EQUIP'
                            : item.kind === 'gear'
                              ? `▸ BUY (£${item.price})`
                              : `▸ BUY & USE (£${item.price})`}
                      </button>
                      {owned && item.kind === 'gear' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = onPawnItem(item.id);
                            playCash(sfxEnabled);
                            setFeedback(res.message);
                          }}
                          className="zine-btn px-2.5 py-1.5 font-mono text-[10px] font-bold shrink-0"
                        >
                          PAWN +£{sellPrice}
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
          <div className="p-5 flex flex-col gap-4 bg-[#F4F3EE]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Route 1: Buddy Micro-Loan */}
              <div className="border border-[#111111] bg-[#F4F3EE] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold">BUDDY MICRO-LOAN</span>
                  <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-mono text-[9px] font-bold">
                    0% / 14D
                  </span>
                </div>
                <p className="text-xs leading-snug">
                  Ask {player.buddy?.name ?? 'your teammate'} quietly for £{BUDDY_LOAN_MIN}-£{BUDDY_LOAN_MAX}. Requires a D20 social check (DC {buddyMod.dc}, mod {buddyMod.totalMod >= 0 ? `+${buddyMod.totalMod}` : buddyMod.totalMod}).
                </p>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span>£{buddyAmount}</span>
                  <input
                    type="range"
                    min={BUDDY_LOAN_MIN}
                    max={BUDDY_LOAN_MAX}
                    step={10}
                    value={buddyAmount}
                    onChange={(e) => setBuddyAmount(Number(e.target.value))}
                    className="flex-1 accent-[#111111]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = onAskBuddyLoan(buddyAmount);
                    if (res.ok) playCash(sfxEnabled);
                    else {
                      playDecline(sfxEnabled);
                      triggerShake();
                    }
                    setFeedback(`[D20 ${res.roll} -> ${res.total} vs DC ${res.dc}] ${res.message}`);
                  }}
                  className="zine-btn-ink py-2 font-mono text-[10px] font-bold"
                >
                  ▸ ROLL &amp; ASK FOR £{buddyAmount}
                </button>
              </div>

              {/* Route 2: Capped U18 Bank / Shady Lender */}
              <div className="border border-[#111111] bg-[#E6E4DC] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold">U18 CASH ADVANCE</span>
                  <span className="bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-mono text-[9px] font-bold">
                    20%/WK
                  </span>
                </div>
                <p className="text-xs leading-snug">
                  Guaranteed cash up to £{MAX_LENDER_LOAN} cap. Compounds 20% weekly; default triggers late fee, Debt Stress, and tabloid leaks.
                </p>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span>£{Math.min(lenderAmount, Math.max(20, MAX_LENDER_LOAN - lenderPrincipal))}</span>
                  <input
                    type="range"
                    min={20}
                    max={Math.max(20, MAX_LENDER_LOAN - lenderPrincipal)}
                    step={10}
                    value={Math.min(lenderAmount, Math.max(20, MAX_LENDER_LOAN - lenderPrincipal))}
                    onChange={(e) => setLenderAmount(Number(e.target.value))}
                    className="flex-1 accent-[#111111]"
                  />
                  <span className="text-[10px]">CAP £{Math.max(0, MAX_LENDER_LOAN - lenderPrincipal)} LEFT</span>
                </div>
                <button
                  type="button"
                  disabled={lenderPrincipal >= MAX_LENDER_LOAN}
                  onClick={() => {
                    const effectiveAmt = Math.min(lenderAmount, Math.max(20, MAX_LENDER_LOAN - lenderPrincipal));
                    const res = onTakeLenderAdvance(effectiveAmt, 0.2);
                    if (res.ok) playCash(sfxEnabled);
                    else {
                      playDecline(sfxEnabled);
                      triggerShake();
                    }
                    setFeedback(res.message);
                  }}
                  className="zine-btn-ink py-2 font-mono text-[10px] font-bold"
                >
                  ▸ TAKE £{Math.min(lenderAmount, Math.max(20, MAX_LENDER_LOAN - lenderPrincipal))} ADVANCE
                </button>
              </div>
            </div>

            {/* Active Loans */}
            <div className="border border-[#111111] bg-[#F4F3EE] p-4">
              <div className="font-mono text-[10px] font-bold mb-2">
                ACTIVE LOANS ({(player.loans ?? []).length}) — TOTAL DEBT £{player.debt ?? 0}
              </div>
              {(player.loans ?? []).length === 0 ? (
                <div className="text-xs text-[#9A9890] font-mono">Clean ledger. Zero outstanding IOUs.</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {(player.loans ?? []).map((loan) => (
                    <div
                      key={loan.id}
                      className="flex items-center justify-between gap-3 border-t border-[#111111]/30 pt-2 font-mono text-xs"
                    >
                      <div>
                        <span className="font-bold">{loan.label}</span>
                        <span className="ml-2 text-[#9A9890]">
                          DUE D{loan.dueDayIndex} {loan.defaulted ? '[OVERDUE]' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">£{loan.balance}</span>
                        <button
                          type="button"
                          disabled={player.cash < loan.balance}
                          onClick={() => {
                            const res = onRepayLoan(loan.id);
                            if (res.ok) playCash(sfxEnabled);
                            else {
                              playDecline(sfxEnabled);
                              triggerShake();
                            }
                            setFeedback(res.message);
                          }}
                          className="zine-btn px-2.5 py-1 text-[10px] font-bold"
                        >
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
      </div>
    </div>
  );
}
