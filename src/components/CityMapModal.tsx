import { useEffect, useState } from 'react';
import {
  ALL_ITEMS,
  CITY_LOCATIONS,
  OVERDRAFT_FLOOR,
  getItemById,
} from '../game/engine';
import type { CityLocationId, PlayerState } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface CityMapModalProps {
  open: boolean;
  player: PlayerState;
  onClose: () => void;
  onVisitLocation: (locationId: CityLocationId) => void;
  onPurchaseOrEquip: (itemId: string) => { ok: boolean; message: string };
}

/**
 * 1-layer-deep City Map modal with 5 framed locations (FIG. 01-05)
 * and an inline tab toggle for the High Street Item Shop (zero stacked modals).
 */
export function CityMapModal({
  open,
  player,
  onClose,
  onVisitLocation,
  onPurchaseOrEquip,
}: CityMapModalProps) {
  const [highStreetTab, setHighStreetTab] = useState<'map' | 'shop'>('map');
  const [shopFeedback, setShopFeedback] = useState('');

  useEffect(() => {
    if (!open) return;
    setShopFeedback('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const equipped = getItemById(player.equippedItemId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-map-title"
    >
      <div className="zine-modal w-full max-w-[820px] max-h-[90vh] overflow-y-auto text-[#111111] animate-reveal-up">
        <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] text-[#E6E4DC]">
              EVENING SLOT / WANDER OUT
            </div>
            <h2 id="city-map-title" className="font-display text-2xl font-bold tracking-tight">
              CITY MAP &amp; HIGH STREET SHOP
            </h2>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span>
              CASH: <strong>{player.cash < 0 ? `-£${Math.abs(player.cash)}` : `£${player.cash}`}</strong>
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

        {/* Inline tab bar — no nested modal */}
        <div className="flex items-center border-b border-[#111111] bg-[#E6E4DC] font-mono text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setHighStreetTab('map')}
            className={`px-4 py-2 border-r border-[#111111] ${
              highStreetTab === 'map' ? 'bg-[#111111] text-[#F4F3EE]' : 'text-[#111111]'
            }`}
          >
            [ 5 LOCATIONS ]
          </button>
          <button
            type="button"
            onClick={() => setHighStreetTab('shop')}
            className={`px-4 py-2 border-r border-[#111111] ${
              highStreetTab === 'shop' ? 'bg-[#111111] text-[#F4F3EE]' : 'text-[#111111]'
            }`}
          >
            [ HIGH STREET ITEM SHOP (8) ]
          </button>
          {equipped && (
            <span className="ml-auto pr-4 text-[10px] text-[#111111] hidden sm:inline">
              EQUIPPED: {equipped.name.toUpperCase()}
            </span>
          )}
        </div>

        {highStreetTab === 'map' ? (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#F4F3EE]">
            {CITY_LOCATIONS.map((loc) => (
              <div key={loc.id} className="border border-[#111111] bg-[#F4F3EE] flex flex-col">
                <PlaceholderArtBox label={loc.plateCaption} className="h-24 border-x-0 border-t-0" />
                <div className="p-3 flex flex-col gap-2 flex-1">
                  <div className="font-display text-xl font-bold leading-tight">{loc.name}</div>
                  <p className="text-xs leading-relaxed text-[#111111] flex-1">{loc.summary}</p>
                  <div className="flex flex-col gap-1.5 pt-1">
                    {loc.hasShop && (
                      <button
                        type="button"
                        onClick={() => setHighStreetTab('shop')}
                        className="zine-btn w-full py-1.5 font-mono text-[10px] font-bold"
                      >
                        ▸ OPEN ITEM SHOP
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onVisitLocation(loc.id)}
                      className="zine-btn-ink w-full py-1.5 font-mono text-[10px] font-bold"
                    >
                      ▸ WALK HERE (END DAY)
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-5 flex flex-col gap-3 bg-[#F4F3EE]">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span>
                Overdraft floor: -£{Math.abs(OVERDRAFT_FLOOR)} (Club Advance). Gear equips 1 slot; consumables apply immediately.
              </span>
              {player.cash < 0 && (
                <span className="bg-[#111111] text-[#F4F3EE] px-2 py-0.5 text-[10px] font-bold">
                  [!] OVERDRAFT ACTIVE
                </span>
              )}
            </div>

            {shopFeedback && (
              <div className="border border-[#111111] bg-[#E6E4DC] px-3 py-2 font-mono text-xs font-bold">
                {shopFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_ITEMS.map((item) => {
                const owned = (player.inventory ?? []).includes(item.id);
                const isEquipped = player.equippedItemId === item.id;
                const cantAfford = !owned && player.cash - item.price < OVERDRAFT_FLOOR;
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
                      <p className="text-xs text-[#111111] mt-1 leading-snug">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isEquipped || cantAfford}
                      onClick={() => {
                        const res = onPurchaseOrEquip(item.id);
                        setShopFeedback(res.message);
                      }}
                      className={
                        isEquipped
                          ? 'border border-[#111111] bg-[#E6E4DC] py-1.5 font-mono text-[10px] font-bold'
                          : 'zine-btn-ink py-1.5 font-mono text-[10px] font-bold'
                      }
                    >
                      {isEquipped
                        ? '[x] EQUIPPED'
                        : owned
                          ? '▸ EQUIP'
                          : item.kind === 'gear'
                            ? `▸ BUY & EQUIP (£${item.price})`
                            : `▸ BUY & USE (£${item.price})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
