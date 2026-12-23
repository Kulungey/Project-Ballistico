import { getClubById } from '../game/engine';
import type { SeasonAwardSummary, TransferOffer } from '../game/types';

interface TransferWindowModalProps {
  summary: SeasonAwardSummary;
  offers: TransferOffer[];
  onPickOffer: (offer: TransferOffer) => void;
}

export function TransferWindowModal({
  summary,
  offers,
  onPickOffer,
}: TransferWindowModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-window-title"
    >
      <div className="zine-modal w-full max-w-[740px] max-h-[92vh] overflow-y-auto text-[#111111]">
        <div className="px-6 py-4 bg-[#111111] text-[#F4F3EE] flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono text-[#E6E4DC]">
              END OF SEASON {summary.season} / SUMMER WINDOW
            </div>
            <h2 id="transfer-window-title" className="font-display text-3xl font-bold tracking-tight">
              SILVERWARE &amp; TRANSFER MARKET
            </h2>
          </div>
          <span className="border border-[#F4F3EE] px-2 py-0.5 font-mono text-[10px] font-bold">
            WINDOW OPEN
          </span>
        </div>

        <div className="p-6 flex flex-col gap-5 bg-[#F4F3EE]">
          <div className="zine-inset p-4">
            <div className="text-[10px] font-mono font-bold text-[#9A9890]">BACK PAGE</div>
            <div className="font-display text-2xl font-bold leading-tight mt-0.5">
              {summary.headline}
            </div>
            <div className="text-xs font-mono text-[#9A9890] mt-1">
              {summary.clubName} finished #{summary.finishPosition} ({summary.points} pts)
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-mono font-bold">SEASON AWARDS</h3>
            {summary.awards.length === 0 ? (
              <p className="text-xs font-mono text-[#9A9890]">
                No silverware this year. Keep the laces tight.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {summary.awards.map((award) => (
                  <div
                    key={award.id}
                    className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-3.5 py-2.5"
                  >
                    <div className="font-display text-xl font-bold">{award.title.toUpperCase()}</div>
                    <div className="text-[11px] font-mono text-[#E6E4DC]">{award.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5 pt-2 border-t border-[#111111]">
            <h3 className="text-xs font-mono font-bold">CHOOSE YOUR NEXT CLUB</h3>
            <div className="flex flex-col gap-2">
              {offers.map((offer) => {
                const club = getClubById(offer.clubId);
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => onPickOffer(offer)}
                    className="zine-btn w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xl font-bold">{offer.title}</span>
                        <span className="border border-[#111111] bg-[#E6E4DC] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          {offer.tag}
                        </span>
                        {offer.wageOffer && (
                          <span className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                            £{offer.wageOffer}/WK
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#9A9890] mt-0.5">
                        {offer.pitch} ({club.code} / ATT {club.attack} / DEF {club.defense})
                      </p>
                      {offer.scoutingReason && (
                        <p className="font-mono text-[10px] text-[#111111] mt-1">
                          SCOUT NOTE: {offer.scoutingReason}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-sm font-bold shrink-0">▸</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
