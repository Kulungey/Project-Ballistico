import { useEffect, useState } from 'react';
import { Code2 } from 'lucide-react';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface MainMenuProps {
  hasSave: boolean;
  onNewGame: () => void;
  onLoadGame: () => void;
  onOpenOptions: () => void;
  onExit: () => void;
  onOpenGodotFiles: () => void;
}

export function MainMenu({
  hasSave,
  onNewGame,
  onLoadGame,
  onOpenOptions,
  onExit,
  onOpenGodotFiles,
}: MainMenuProps) {
  const [tickerOffset, setTickerOffset] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setTickerOffset((o) => (o + 1) % 3);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const tickerLines = [
    'ISSUE #01 · ENGLISH PARODY LEAGUE · 10 CLUBS · 34 HAND-INKED EVENTS · D20 CAREER RPG',
    'LATEST: "MISSING SPARE SOCKS SPARK DRESSING-ROOM KARAOKE PACT" · UCL WED / UEL THU NO-SAT RULE',
    'BACK PAGE: EARNABLE TRAITS · YELLOW CARDS & KNOCKS · SQUAD BUDDIES & RIVALS · SUMMER TRANSFERS',
  ];

  return (
    <div className="min-h-screen w-full pitch-backdrop flex flex-col text-[#111111]">
      {/* Thin Top Fanzine Ticker Bar */}
      <div className="w-full bg-[#111111] text-[#F4F3EE] border-b-2 border-[#111111] px-4 sm:px-8 py-2 flex items-center justify-between gap-4 text-[11px] font-mono tracking-wider">
        <span className="truncate">{tickerLines[tickerOffset]}</span>
        <span className="shrink-0 hidden sm:inline">VOL. I · FREE ZINE EDITION</span>
      </div>

      {/* Full-Width Fanzine Cover Spread */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-8 sm:py-10 flex flex-col justify-between gap-8">
        {/* Oversized Stacked Masthead */}
        <header className="border-b-4 border-[#111111] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-xs font-mono text-[#666666]">
            <span>EST. 2026 · MONOCHROME FOOTBALL CAREER RPG</span>
            <span>PRICE: 1× D20 ROLL &amp; YOUR HAMSTRINGS</span>
          </div>
          <h1
            className="font-display font-bold uppercase tracking-tight leading-[0.86] text-[#111111]"
            style={{ fontSize: 'clamp(4rem, 11vw, 8.6rem)' }}
          >
            PROJECT
            <br />
            BALLISTICO
          </h1>
          {/* Lightweight hand-drawn zine scribble rule */}
          <svg viewBox="0 0 680 14" className="mt-3 w-full max-w-[680px] h-3.5" aria-hidden="true">
            <path
              d="M2 8 Q90 2, 180 9 T360 6 T540 9 T678 5"
              fill="none"
              stroke="#111111"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </header>

        {/* Bottom Split: Big Vertical Invert-on-Hover Menu | Taped-Corner Cover Art Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Vertical Stacked Fanzine Menu */}
          <nav className="lg:col-span-6 flex flex-col" aria-label="Main Menu">
            <div className="border-t-2 border-[#111111]">
              <button
                type="button"
                data-start="true"
                onClick={onNewGame}
                className="w-full py-4 sm:py-5 px-4 border-b-2 border-[#111111] text-left font-display text-4xl sm:text-5xl font-bold tracking-tight flex items-center justify-between bg-transparent text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
              >
                <span>▸ NEW GAME</span>
                <span className="font-mono text-xs tracking-widest opacity-70">START</span>
              </button>

              <button
                type="button"
                disabled={!hasSave}
                onClick={onLoadGame}
                className="w-full py-4 sm:py-5 px-4 border-b-2 border-[#111111] text-left font-display text-4xl sm:text-5xl font-bold tracking-tight flex items-center justify-between bg-transparent text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#111111] transition-colors"
              >
                <span>▸ LOAD GAME</span>
                <span className="font-mono text-xs tracking-widest opacity-70">
                  {hasSave ? 'SAVE FOUND' : 'EMPTY'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenOptions}
                className="w-full py-4 sm:py-5 px-4 border-b-2 border-[#111111] text-left font-display text-4xl sm:text-5xl font-bold tracking-tight flex items-center justify-between bg-transparent text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
              >
                <span>▸ OPTIONS</span>
                <span className="font-mono text-xs tracking-widest opacity-70">SPEED / CHAOS</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className="w-full py-4 sm:py-5 px-4 border-b-2 border-[#111111] text-left font-display text-4xl sm:text-5xl font-bold tracking-tight flex items-center justify-between bg-transparent text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
              >
                <span>▸ EXIT</span>
                <span className="font-mono text-xs tracking-widest opacity-70">FULL TIME</span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#666666]">
              <span>ENTER / SPACE TO KICKOFF · 34 EVENTS</span>
              <button
                type="button"
                onClick={onOpenGodotFiles}
                className="inline-flex items-center gap-1.5 text-[#111111] font-bold underline underline-offset-4 hover:opacity-70"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                Godot 4 Files
              </button>
            </div>
          </nav>

          {/* Right: Taped-Corner Flat Cover Placeholder Plate */}
          <aside className="lg:col-span-6 flex flex-col justify-center pt-1">
            <div className="relative zine-card p-5 bg-white">
              {/* Crisp monochrome masking-tape corner strips */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2.5 -left-3 w-12 h-5 bg-[#E5E5E0] border-2 border-[#111111] -rotate-12"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2.5 -right-3 w-12 h-5 bg-[#E5E5E0] border-2 border-[#111111] rotate-12"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2.5 -left-3 w-12 h-5 bg-[#E5E5E0] border-2 border-[#111111] rotate-6"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2.5 -right-3 w-12 h-5 bg-[#E5E5E0] border-2 border-[#111111] -rotate-6"
              />

              <PlaceholderArtBox label="640x480" className="h-60 sm:h-72" />

              <div className="mt-4 pt-3 border-t-2 border-dashed border-[#111111] grid grid-cols-3 gap-3 text-[11px] font-mono">
                <div>
                  <div className="font-bold text-[#111111]">CALENDAR</div>
                  <div className="text-[#666666]">UCL / UEL / EPL</div>
                </div>
                <div>
                  <div className="font-bold text-[#111111]">SYSTEMS</div>
                  <div className="text-[#666666]">Traits · Cards · Rivals</div>
                </div>
                <div>
                  <div className="font-bold text-[#111111]">OFF-SEASON</div>
                  <div className="text-[#666666]">Awards &amp; Transfers</div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
