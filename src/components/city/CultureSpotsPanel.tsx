import type { Club, PlayerState, StudSetup } from '../../game/types';
import type { CultureVisitResult } from '../../game/state/cityCulture';

interface CultureSpotsPanelProps {
  player: PlayerState;
  club: Club | undefined;
  lastResult: CultureVisitResult | null;
  onBarber: (style: 'SAFE_TRIM' | 'FLASH_FADE') => void;
  onPub: () => void;
  onBootRoom: (studs: StudSetup) => void;
  onPodcast: (angle: 'HYPE_CLUB' | 'ROAST_RIVAL') => void;
}

export function CultureSpotsPanel({
  player,
  club,
  lastResult,
  onBarber,
  onPub,
  onBootRoom,
  onPodcast,
}: CultureSpotsPanelProps) {
  const activeStuds = player.studSetup ?? 'STANDARD';
  const fame = player.fame ?? 8;

  return (
    <div className="flex flex-col gap-3">
      {lastResult && (
        <div
          className={`p-3 border-2 flex items-start justify-between gap-3 ${
            lastResult.isBad
              ? 'border-[#9e1b1b] bg-[#fdfbf5] crt-bloom-red'
              : 'border-[#161513] bg-[#fdfbf5]'
          }`}
        >
          <div>
            <div className="font-mono text-[9px] font-bold uppercase text-[#57534a]">
              {lastResult.title}
            </div>
            <div className="font-display text-sm font-bold text-[#161513]">
              {lastResult.headline}
            </div>
            <p className="font-sans text-xs text-[#161513] mt-0.5 leading-snug">
              {lastResult.body}
            </p>
          </div>
          <span
            className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase shrink-0 -rotate-2 border-2 crt-bloom-stamp ${
              lastResult.isBad
                ? 'border-[#9e1b1b] text-[#9e1b1b]'
                : 'border-[#161513] bg-[#161513] text-[#f6f2e8]'
            }`}
          >
            {lastResult.stamp}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* 1. Sweeney's Back-Street Barber */}
        <div className="sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-[#57534a]">
              <span>HIGH STREET · TRIM & FADE</span>
              <span>£40 / £80</span>
            </div>
            <h3 className="font-display text-base font-bold mt-0.5">
              Sweeney’s Back-Street Barber
            </h3>
            <p className="font-sans text-xs text-[#57534a] mt-1 leading-snug">
              Clean roll loads <strong>[+1 CAMERA APPEAL]</strong> Match Stub & Fame. Roll a 1 and leave with a <em>Viral Cursed Trim</em> + £100 fine.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onBarber('SAFE_TRIM')}
              className="sketch-btn px-2 py-1.5 font-mono text-[10px] font-bold"
            >
              SAFE TRIM (£40)
            </button>
            <button
              type="button"
              onClick={() => onBarber('FLASH_FADE')}
              className="sketch-btn-primary px-2 py-1.5 font-mono text-[10px] font-bold"
            >
              FLASH FADE (£80)
            </button>
          </div>
        </div>

        {/* 2. The Iron Anchor (Terrace Local Pub) */}
        <div className="sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-[#57534a]">
              <span>TERRACE LOCAL · £25 ROUND</span>
              <span className={fame >= 45 ? 'text-[#9e1b1b]' : ''}>
                {fame >= 45 ? 'HIGH FAME: PAP RISK!' : 'LOW PROFILE: SAFE'}
              </span>
            </div>
            <h3 className="font-display text-base font-bold mt-0.5">
              The Iron Anchor Pub
            </h3>
            <p className="font-sans text-xs text-[#57534a] mt-1 leading-snug">
              {fame < 45
                ? `Blend in with ${club?.name ?? 'club'} regulars for [+1 SCOUTED WEAKNESS] Match Stub & +12 Cult Hero pts.`
                : 'Too famous for a quiet pint — selfie mob + 2 AM kebab-van press leak risk!'}
            </p>
          </div>
          <button
            type="button"
            onClick={onPub}
            className="sketch-btn-primary px-3 py-1.5 font-mono text-[10px] font-bold"
          >
            ▸ STEP INTO THE IRON ANCHOR (£25)
          </button>
        </div>

        {/* 3. The Boot Room (Kit Man Ernie) */}
        <div className="sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-[#57534a]">
              <span>TRAINING GROUND · KIT MAN ERNIE</span>
              <span>EQUIPPED: {activeStuds.replace('_', ' ')}</span>
            </div>
            <h3 className="font-display text-base font-bold mt-0.5">
              The Boot Room (Stud Setup)
            </h3>
            <p className="font-sans text-xs text-[#57534a] mt-1 leading-snug">
              <strong>Long Studs</strong> cancel wet-pitch passing slip penalties. <strong>Blades</strong> grant +1 Pace on dry turf.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {(
              [
                { id: 'STANDARD', label: 'STANDARD' },
                { id: 'LONG_STUDS', label: 'LONG STUDS' },
                { id: 'BLADES', label: 'BLADES' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onBootRoom(opt.id)}
                className={
                  activeStuds === opt.id
                    ? 'sketch-btn-primary px-1.5 py-1.5 font-mono text-[9px] font-bold'
                    : 'sketch-btn px-1.5 py-1.5 font-mono text-[9px] font-semibold'
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Fan Podcast / Fanzine Mic */}
        <div className="sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase text-[#57534a]">
              <span>BACK-ROOM STUDIO · FREE</span>
              <span>SPONSOR + HEAT</span>
            </div>
            <h3 className="font-display text-base font-bold mt-0.5">
              Fan Podcast & Fanzine Mic
            </h3>
            <p className="font-sans text-xs text-[#57534a] mt-1 leading-snug">
              Hype the club for Cult Hero points & £75, or roast your Rival for viral Fame & £150 (risks Gaffer Hairdryer!).
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onPodcast('HYPE_CLUB')}
              className="sketch-btn px-2 py-1.5 font-mono text-[10px] font-bold"
            >
              HYPE CLUB (+£75)
            </button>
            <button
              type="button"
              onClick={() => onPodcast('ROAST_RIVAL')}
              className="sketch-btn-red px-2 py-1.5 font-mono text-[10px] font-bold"
            >
              ROAST RIVAL (£150)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
