import { useEffect, useState } from 'react';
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
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const tickerLines = [
    'ISSUE #01 / 10 PARODY CLUBS / 72 EVENTS / D20 FOOTBALL CAREER DEMO',
    'S1 FIXTURES LIVE / MIDWEEK UCL & UEL ACTIVE / DERBIES & WEATHER TAGS',
    'SCHOLAR CONTRACT REVIEW / 2-BEAT DAYS / HIGH STREET SHOP / GODOT 4 PARITY',
  ];

  return (
    <div className="min-h-screen w-full pitch-backdrop flex flex-col text-[#111111]">
      <div className="w-full bg-[#111111] text-[#F4F3EE] border-b border-[#111111] px-4 sm:px-8 py-1.5 flex items-center justify-between gap-4 text-[10px] font-mono tracking-wider">
        <span className="truncate">{tickerLines[tickerOffset]}</span>
        <span className="shrink-0 hidden sm:inline">VOL. I / NEWSPRINT DEMO</span>
      </div>

      <main className="flex-1 w-full max-w-[1220px] mx-auto px-6 sm:px-10 py-6 sm:py-8 flex flex-col justify-between gap-6">
        <header className="border-b-2 border-[#111111] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-[11px] font-mono text-[#9A9890]">
            <span>EST. 2026 / YOUTH FOOTBALL CAREER RPG</span>
            <span>PRICE: £160/WK SCHOLAR WAGE</span>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1
              className="font-display font-bold uppercase tracking-tight leading-[0.86] text-[#111111]"
              style={{ fontSize: 'clamp(3.8rem, 10vw, 8rem)' }}
            >
              PROJECT
              <br />
              BALLISTICO
            </h1>
            <span className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-2.5 py-1 font-mono text-[10px] font-bold animate-stamp-settle mb-2">
              FINAL DEMO
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <nav className="lg:col-span-6 flex flex-col" aria-label="Main Menu">
            <div className="border-t border-[#111111]">
              <button
                type="button"
                data-start="true"
                onClick={onNewGame}
                className="menu-item-nudge w-full py-4 px-4 border-b border-[#111111] text-left font-display text-4xl font-bold tracking-tight flex items-center justify-between bg-[#F4F3EE] text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
              >
                <span>
                  <span className="menu-arrow mr-2">▸</span>NEW GAME
                </span>
                <span className="font-mono text-[10px] tracking-widest opacity-70">START</span>
              </button>

              <button
                type="button"
                disabled={!hasSave}
                onClick={onLoadGame}
                className="menu-item-nudge w-full py-4 px-4 border-b border-[#111111] text-left font-display text-4xl font-bold tracking-tight flex items-center justify-between bg-[#F4F3EE] text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] disabled:opacity-35 disabled:hover:bg-[#F4F3EE] disabled:hover:text-[#111111] transition-colors"
              >
                <span>
                  <span className="menu-arrow mr-2">▸</span>LOAD GAME
                </span>
                <span className="font-mono text-[10px] tracking-widest opacity-70">
                  {hasSave ? 'SAVE FOUND' : 'EMPTY'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenOptions}
                className="menu-item-nudge w-full py-4 px-4 border-b border-[#111111] text-left font-display text-4xl font-bold tracking-tight flex items-center justify-between bg-[#F4F3EE] text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
              >
                <span>
                  <span className="menu-arrow mr-2">▸</span>OPTIONS
                </span>
                <span className="font-mono text-[10px] tracking-widest opacity-70">SPEED / SFX</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className="menu-item-nudge w-full py-4 px-4 border-b border-[#111111] text-left font-display text-4xl font-bold tracking-tight flex items-center justify-between bg-[#F4F3EE] text-[#111111] hover:bg-[#111111] hover:text-[#F4F3EE] transition-colors"
              >
                <span>
                  <span className="menu-arrow mr-2">▸</span>EXIT
                </span>
                <span className="font-mono text-[10px] tracking-widest opacity-70">FULL TIME</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono text-[#9A9890]">
              <span>ENTER / SPACE TO KICKOFF</span>
              <button
                type="button"
                onClick={onOpenGodotFiles}
                className="text-[#111111] font-bold underline underline-offset-4 hover:opacity-70"
              >
                Godot 4 Files
              </button>
            </div>
          </nav>

          <aside className="lg:col-span-6 flex flex-col justify-center">
            <div className="border border-[#111111] p-4 bg-[#F4F3EE]">
              <PlaceholderArtBox label="FIG. 00 / MATCHDAY PROGRAMME" className="h-56 sm:h-64" />
              <div className="mt-3 pt-3 border-t border-[#111111] grid grid-cols-3 gap-3 text-[10px] font-mono">
                <div>
                  <div className="font-bold text-[#111111]">DAILY LOOP</div>
                  <div className="text-[#9A9890]">Morning / Evening</div>
                </div>
                <div>
                  <div className="font-bold text-[#111111]">ECONOMY</div>
                  <div className="text-[#9A9890]">Payslip / Shop</div>
                </div>
                <div>
                  <div className="font-bold text-[#111111]">DEADLINE</div>
                  <div className="text-[#9A9890]">Contract Review</div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
