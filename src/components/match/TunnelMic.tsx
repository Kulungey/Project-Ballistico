import type { TunnelMicTone } from '../../game/types';

interface TunnelMicProps {
  opponentName: string;
  won: boolean;
  drew: boolean;
  playerGoals: number;
  onSelectTone: (tone: TunnelMicTone) => void;
}

export function TunnelMic({
  opponentName,
  won,
  drew,
  playerGoals,
  onSelectTone,
}: TunnelMicProps) {
  const prompt = won
    ? playerGoals > 0
      ? `Touchline reporter shoves a fuzzy boom mic under your chin after scoring against ${opponentName}: "Big performance — statement sent to the rest of the league?"`
      : `Post-match tunnel mic outside the home dressing room after beating ${opponentName}: "Three massive points — what did the Gaffer say at half-time?"`
    : drew
      ? `Tunnel reporter catches you wiping mud off your cheek after the draw with ${opponentName}: "Fair share of the spoils, or two points chucked away?"`
      : `Red camera light blinks right in your face after losing to ${opponentName}: "Tough afternoon out there — are the wheels starting to wobble?"`;

  const options: Array<{
    tone: TunnelMicTone;
    title: string;
    subtitle: string;
    hint: string;
    danger?: boolean;
  }> = [
    {
      tone: 'MEDIA_TRAINED',
      title: 'MEDIA TRAINED',
      subtitle: '"Credit to the lads, game of two halves, cold rainy Tuesday next."',
      hint: '+4 Gaffer Trust · +1 Fame · Cools Rival Heat',
    },
    {
      tone: 'CHEEKY',
      title: 'CHEEKY / COCKY',
      subtitle: '"Tell them to check the scoreboard — great touch for a big lad, yeah?"',
      hint: '+7 Fame · +12 Rival Heat · Viral Sunday Back Page',
      danger: !won,
    },
    {
      tone: 'HOODIE',
      title: 'WALK PAST IN HOODIE',
      subtitle: 'Pull the grey club hoodie over your ears and glide past the camera.',
      hint: '+5 Heat · +3 Fame · Ice-cold mystique',
    },
  ];

  return (
    <section className="sketch-card bg-[#f6f2e8] text-[#161513] overflow-hidden animate-reveal-up">
      <div className="px-5 py-3 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-3">
        <div>
          <div className="font-mono text-[9.5px] uppercase tracking-widest opacity-80">
            FULL-TIME TUNNEL MIXED ZONE · LIVE BROADCAST MIC
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight crt-bloom-ink">
            ONE QUESTION BEFORE THE SUNDAY BACK PAGE GOES TO PRINT
          </h2>
        </div>
        <span className="border border-[#f6f2e8] px-2 py-0.5 font-mono text-[10px] font-bold">
          ON AIR ●
        </span>
      </div>

      <div className="p-5 flex flex-col gap-4">
        <p className="font-sans text-sm leading-relaxed border-l-4 border-[#161513] pl-3.5 py-1 bg-[#fdfbf5]">
          {prompt}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {options.map((opt) => (
            <button
              key={opt.tone}
              type="button"
              onClick={() => onSelectTone(opt.tone)}
              className={`text-left p-3.5 flex flex-col justify-between gap-2 transition-transform hover:-translate-y-0.5 ${
                opt.danger ? 'sketch-box-flat border-[#9e1b1b] bg-[#fdfbf5]' : 'sketch-btn bg-[#fdfbf5]'
              }`}
            >
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wide text-[#161513]">
                  ▸ {opt.title}
                </div>
                <p className="font-sans text-xs italic text-[#57534a] mt-1.5 leading-snug">
                  {opt.subtitle}
                </p>
              </div>
              <div className="pt-2 border-t border-[#161513]/20 font-mono text-[10px] font-bold text-[#161513]">
                {opt.hint}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
