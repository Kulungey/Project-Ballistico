import { useEffect, useState } from 'react';
import type { CrtMode } from '../game/types';
import { playPaperTick, playPencilTap, playStampThud } from '../game/sound';

interface MainMenuProps {
  hasSave: boolean;
  savedSummary: string | null;
  crtMode: CrtMode;
  crtBloom: boolean;
  sfxEnabled: boolean;
  onCycleCrt: () => void;
  onStartCareer: () => void;
  onContinue: () => void;
  onOptions: () => void;
  onExit: () => void;
  onOpenGodotFiles: () => void;
}

const BROADCAST_TICKERS = [
  'TELETEXT P302 // LATE-NIGHT FOOTBALL ZINE // EST. 1994',
  'CEEFX P312 // FULL-TIME VIDIPRINTER // FLOODLIGHTS ON AT 19:45',
  'MATCHDAY ISSUE NO. 01 // CHALKBOARD TACTICS // TERRACE EDITION',
];

export function MainMenu({
  hasSave,
  savedSummary,
  crtMode,
  crtBloom,
  sfxEnabled,
  onCycleCrt,
  onStartCareer,
  onContinue,
  onOptions,
  onExit,
  onOpenGodotFiles,
}: MainMenuProps) {
  const [tickerIdx, setTickerIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTickerIdx((n) => (n + 1) % BROADCAST_TICKERS.length), 4600);
    return () => window.clearInterval(id);
  }, []);

  const crtLabel = crtMode === 'off' ? 'OFF' : crtMode === 'light' ? 'LIGHT' : 'LATE-NIGHT';
  const bloomTag = crtMode !== 'off' && crtBloom ? ' + BLOOM' : '';

  return (
    <div className="min-h-screen w-full paper-grain flex flex-col justify-between p-3 sm:p-5">
      {/* Top Broadcast Strip */}
      <header className="max-w-5xl w-full mx-auto border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em] crt-surface">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block w-2 h-2 bg-[#f6f2e8] anim-ticker-blink shrink-0" />
          <span className="font-bold truncate">{BROADCAST_TICKERS[tickerIdx]}</span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playPaperTick(sfxEnabled);
              onCycleCrt();
            }}
            className="border border-[#f6f2e8]/60 px-2 py-0.5 hover:bg-[#f6f2e8] hover:text-[#161513] transition-colors cursor-pointer"
            title="Cycle CRT Scanline Mode"
          >
            [CRT: {crtLabel}{bloomTag}]
          </button>
          <span className="hidden sm:inline opacity-70">VOL. 01 · PRINT EDITION</span>
        </div>
      </header>

      {/* Main Broadsheet Cover */}
      <main className="max-w-5xl w-full mx-auto my-3 zine-card p-5 sm:p-6 relative overflow-hidden">
        <div className="h-2.5 -mx-5 sm:-mx-6 -mt-5 sm:-mt-6 mb-4 halftone-dots border-b-2 border-[#161513]" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Masthead + Menu Stack */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex items-center justify-between border-b-2 border-[#161513] pb-1.5 mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#57534a]">
              <span>THE FOOTBALL CAREER ZINE</span>
              <span>AGE 18 → 36 · D20 DRAMA</span>
            </div>

            <div className="relative">
              <h1 className="font-zine text-5xl sm:text-6xl lg:text-[66px] leading-[0.88] font-bold tracking-tight text-[#161513] crt-bloom-title">
                PROJECT
                <br />
                BALLISTICO
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                <span className="zine-stamp-ink text-xs crt-surface">BACK-PAGE EDITION</span>
                <span className="font-serif italic text-sm text-[#2e2c28]">
                  &ldquo;Keep it steady or call your shot under floodlights.&rdquo;
                </span>
              </div>
            </div>

            <div className="mt-3.5 p-2.5 border-2 border-[#161513] bg-[#ede6d6] font-mono text-[11px] leading-snug text-[#2e2c28]">
              <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                <span><strong>MON–FRI:</strong> Sharpness, City, Barber, Pub &amp; Pager</span>
                <span><strong>SAT:</strong> Tunnel Walkout, Teletext &amp; D20 Moments</span>
                <span><strong>SUN:</strong> Back Page, Scrapbook &amp; Terrace Chants</span>
              </div>
            </div>

            {/* Menu Stack with tactile inverted phosphor hover & click SFX */}
            <nav aria-label="Main Menu" className="mt-4 flex flex-col gap-2 max-w-md">
              <button
                type="button"
                onClick={() => {
                  playStampThud(sfxEnabled);
                  onStartCareer();
                }}
                onMouseEnter={() => playPencilTap(sfxEnabled)}
                className="group w-full text-left px-4 py-2.5 zine-btn-ink crt-surface flex items-center justify-between cursor-pointer"
              >
                <span className="font-zine text-lg sm:text-xl tracking-wider">01 · START CAREER</span>
                <span className="font-mono text-[10px] tracking-widest opacity-80 group-hover:translate-x-1 transition-transform">
                  NEW DOSSIER →
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!hasSave) return;
                  playStampThud(sfxEnabled);
                  onContinue();
                }}
                onMouseEnter={() => hasSave && playPencilTap(sfxEnabled)}
                disabled={!hasSave}
                className="group w-full text-left px-4 py-2 zine-btn flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="font-zine text-lg sm:text-xl tracking-wider leading-none">02 · CONTINUE</div>
                  {savedSummary ? (
                    <div className="font-mono text-[10px] mt-0.5 opacity-75 normal-case tracking-normal">
                      {savedSummary}
                    </div>
                  ) : (
                    <div className="font-mono text-[10px] mt-0.5 opacity-60 normal-case tracking-normal">
                      No career dossier saved yet
                    </div>
                  )}
                </div>
                <span className="font-mono text-[10px] tracking-widest opacity-70 group-hover:translate-x-1 transition-transform">
                  {hasSave ? 'RESUME →' : 'LOCKED'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playPaperTick(sfxEnabled);
                  onOptions();
                }}
                onMouseEnter={() => playPencilTap(sfxEnabled)}
                className="group w-full text-left px-4 py-2 zine-btn flex items-center justify-between cursor-pointer"
              >
                <span className="font-zine text-base sm:text-lg tracking-wider">03 · OPTIONS</span>
                <span className="font-mono text-[10px] tracking-widest opacity-70 group-hover:translate-x-1 transition-transform">
                  CRT · BLOOM · SFX
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playPaperTick(sfxEnabled);
                  onExit();
                }}
                onMouseEnter={() => playPencilTap(sfxEnabled)}
                className="group w-full text-left px-4 py-2 border-2 border-[#161513] bg-[#ede6d6] text-[#161513] hover:bg-[#161513] hover:text-[#f6f2e8] font-mono transition-colors flex items-center justify-between cursor-pointer"
              >
                <span className="font-zine text-base sm:text-lg tracking-wider">04 · BACK COVER</span>
                <span className="font-mono text-[10px] tracking-widest opacity-70 group-hover:translate-x-1 transition-transform">
                  CLOSE PROGRAMME →
                </span>
              </button>
            </nav>
          </div>

          {/* Right: Chalkboard Pitch Diagram + Matchday Stamp */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] p-2.5 relative crt-surface crt-bloom-chalk">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-[#ede6d6] pb-1.5 mb-1.5 border-b border-[#f6f2e8]/25">
                <span>FIG. 00 // MATCHDAY PROGRAMME</span>
                <span>CHALKBOARD</span>
              </div>

              <svg
                viewBox="0 0 320 210"
                className="w-full h-44 sm:h-48 block"
                role="img"
                aria-label="Hand-drawn tactical football chalkboard diagram"
              >
                <rect x="8" y="8" width="304" height="194" fill="none" stroke="#f6f2e8" strokeWidth="2" />
                <line x1="160" y1="8" x2="160" y2="202" stroke="#f6f2e8" strokeWidth="1.5" strokeDasharray="4 4" />
                <circle cx="160" cy="105" r="28" fill="none" stroke="#f6f2e8" strokeWidth="1.6" />
                <circle cx="160" cy="105" r="2.8" fill="#f6f2e8" />
                <rect x="8" y="54" width="44" height="102" fill="none" stroke="#f6f2e8" strokeWidth="1.5" />
                <rect x="268" y="54" width="44" height="102" fill="none" stroke="#f6f2e8" strokeWidth="1.5" />
                <rect x="8" y="82" width="14" height="46" fill="none" stroke="#f6f2e8" strokeWidth="1.3" />
                <rect x="298" y="82" width="14" height="46" fill="none" stroke="#f6f2e8" strokeWidth="1.3" />

                {/* Curved Ballistico Chalk Arc */}
                <path
                  d="M 86 146 Q 156 54 252 72"
                  fill="none"
                  stroke="#f6f2e8"
                  strokeWidth="2.4"
                  strokeDasharray="6 5"
                />
                <polygon points="256,72 246,66 247,77" fill="#f6f2e8" />

                {/* X & O tactical chalk markers */}
                <g stroke="#f6f2e8" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="78" y1="138" x2="92" y2="152" />
                  <line x1="92" y1="138" x2="78" y2="152" />
                  <line x1="184" y1="126" x2="198" y2="140" />
                  <line x1="198" y1="126" x2="184" y2="140" />
                </g>
                <circle cx="222" cy="96" r="7" fill="none" stroke="#f6f2e8" strokeWidth="2" />
                <circle cx="136" cy="84" r="7" fill="none" stroke="#f6f2e8" strokeWidth="2" />

                {/* Ball icon at target corner */}
                <circle cx="268" cy="70" r="6.5" fill="#f6f2e8" />
                <polygon points="268,66 271,69 270,73 266,73 265,69" fill="#161513" />

                <text
                  x="16"
                  y="192"
                  fill="#f6f2e8"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                  letterSpacing="1.6"
                >
                  GO BALLISTICO (+1 ROLL)
                </text>
              </svg>
            </div>

            {/* Bottom Zine Editorial Box */}
            <div className="border-2 border-[#161513] bg-[#ede6d6] p-3 font-mono text-[10px] leading-relaxed">
              <div className="flex items-center justify-between border-b border-[#161513] pb-1 mb-1.5 font-bold uppercase tracking-wider">
                <span>PRESS BOX NOTE</span>
                <span className="ink-red font-bold">● LATE EDITION</span>
              </div>
              <p className="text-[#2e2c28]">
                Every week builds toward Saturday under the lights: sharpen your boots, navigate
                dressing-room fines, answer the pager, and earn your own terrace chant.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534a]">
        <span>PROJECT BALLISTICO · AGED PAPER &amp; CRT EDITION</span>
        <button
          type="button"
          onClick={() => {
            playPaperTick(sfxEnabled);
            onOpenGodotFiles();
          }}
          className="underline hover:text-[#161513] cursor-pointer"
        >
          VIEW FROZEN GODOT SPEC ARCHIVE
        </button>
      </footer>
    </div>
  );
}
