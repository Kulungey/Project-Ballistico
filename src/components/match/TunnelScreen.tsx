import type { Club, Fixture, MatchTicketStub, PlayerState } from '../../game/types';

interface TunnelScreenProps {
  fixture: Fixture;
  player: PlayerState;
  homeClub: Club;
  awayClub: Club;
  selectionLabel: 'STARTING XI' | 'BENCH CAMEO' | 'STANDS (SUSPENDED)' | 'STANDS (INJURED)';
  weatherLabel: string;
  isDerby: boolean;
  opponentScouting: string;
  rivalCallout?: string | null;
  loadedStubs: MatchTicketStub[];
  onWalkOut: () => void;
}

export function TunnelScreen({
  fixture,
  player,
  homeClub,
  awayClub,
  selectionLabel,
  weatherLabel,
  isDerby,
  opponentScouting,
  rivalCallout,
  loadedStubs,
  onWalkOut,
}: TunnelScreenProps) {
  const studSetup = player.studSetup ?? 'STANDARD';
  const weather = fixture.weather ?? 'DRY';
  const studNote =
    studSetup === 'LONG_STUDS'
      ? weather === 'HEAVY' || weather === 'DRIZZLE'
        ? 'LONG STUDS ACTIVE — Wet-pitch passing slip penalty CANCELLED!'
        : 'LONG STUDS FITTED — Ready if the clouds open up.'
      : studSetup === 'BLADES'
        ? weather === 'DRY'
          ? 'SPEED BLADES ACTIVE — +1 Pace bonus locked on dry turf!'
          : 'SPEED BLADES FITTED — Slick on wet turf; watch your footing.'
        : 'STANDARD CLUB ISSUE — Visit the Boot Room before wet away trips.';

  const isUnavailable = selectionLabel.startsWith('STANDS');

  return (
    <section className="sketch-card bg-[#f6f2e8] text-[#161513] overflow-hidden animate-reveal-up">
      {/* Dark Tunnel Header */}
      <div className="px-5 py-3 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-3 crt-surface">
        <div>
          <div className="font-mono text-[9.5px] uppercase tracking-widest opacity-80">
            PRE-MATCH TUNNEL CHECK · {fixture.dateLabel} · {fixture.kickoff}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight crt-bloom-ink">
            {homeClub.name.toUpperCase()} vs {awayClub.name.toUpperCase()}
          </h2>
        </div>
        <span
          className={`px-3 py-1 font-mono text-xs font-bold uppercase -rotate-2 border-2 crt-bloom-stamp ${
            isUnavailable
              ? 'border-[#9e1b1b] bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'
              : 'border-[#f6f2e8] bg-[#f6f2e8] text-[#161513]'
          }`}
        >
          {selectionLabel}
        </span>
      </div>

      <div className="p-5 flex flex-col gap-3.5">
        {/* Terrace Chant Banner (when unlocked) */}
        {player.terraceChant && (
          <div className="bg-[#161513] text-[#f6f2e8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 crt-bloom-chalk">
            <div>
              <div className="font-mono text-[9px] uppercase tracking-widest opacity-75">
                ♪ NORTH STAND SINGING BEFORE KICK-OFF
              </div>
              <div className="font-display text-sm italic crt-bloom-ink">
                “{player.terraceChant.lines[0]} {player.terraceChant.lines[3]}”
              </div>
            </div>
            <span className="font-mono text-[9px] border border-[#f6f2e8]/60 px-2 py-0.5 uppercase">
              CULT HERO CHANT
            </span>
          </div>
        )}

        {/* Conditions + Opposition Scout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col gap-1">
            <div className="font-mono text-[9px] font-bold uppercase text-[#57534a]">
              PITCH CONDITIONS & KIT MAN STUDS
            </div>
            <div className="font-display text-sm font-bold text-[#161513]">
              {weatherLabel} · {studSetup.replace('_', ' ')}
            </div>
            <p className="font-mono text-[10.5px] text-[#57534a] leading-snug">
              {studNote}
            </p>
          </div>

          <div className="sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col gap-1">
            <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-[#57534a]">
              <span>OPPOSITION SCOUTING BRIEF</span>
              {isDerby && (
                <span className="bg-[#9e1b1b] text-[#f6f2e8] px-1.5 py-0.5 crt-bloom-red">
                  DERBY DAY!
                </span>
              )}
            </div>
            <p className="font-sans text-xs text-[#161513] leading-snug">
              {opponentScouting}
            </p>
            {rivalCallout && (
              <p className="font-mono text-[10px] font-bold text-[#9e1b1b] mt-0.5">
                RIVAL WATCH: {rivalCallout}
              </p>
            )}
          </div>
        </div>

        {/* Loaded Match Ticket Stubs Fan */}
        <div className="sketch-box-flat p-3 bg-[#ebe3d0]">
          <div className="flex items-center justify-between font-mono text-[9.5px] font-bold uppercase text-[#57534a] mb-1.5">
            <span>LOADED MIDWEEK MATCH TICKET STUBS ({loadedStubs.length})</span>
            <span>CASHED AUTOMATICALLY ON KEY ROLLS</span>
          </div>
          {loadedStubs.length === 0 ? (
            <div className="font-mono text-[11px] text-[#57534a]">
              No midweek stubs pocketed — relying on raw attributes and form today.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {loadedStubs.map((stub) => (
                <span
                  key={stub.id}
                  className={`px-2 py-1 font-mono text-[10px] font-bold border-2 ${
                    stub.bonus < 0
                      ? 'border-[#9e1b1b] bg-[#fdfbf5] text-[#9e1b1b] crt-bloom-red'
                      : 'border-[#161513] bg-[#fdfbf5] text-[#161513]'
                  }`}
                >
                  [{stub.bonus >= 0 ? `+${stub.bonus}` : stub.bonus} {stub.label}]
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Walkout CTA */}
        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            onClick={onWalkOut}
            className="sketch-btn-primary px-6 py-2.5 font-mono text-xs sm:text-sm font-bold tracking-wide"
          >
            ▸ WALK OUT THE TUNNEL →
          </button>
        </div>
      </div>
    </section>
  );
}
