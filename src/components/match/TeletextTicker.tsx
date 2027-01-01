import { useEffect, useState } from 'react';

interface TeletextTickerProps {
  fromMinute: number;
  toMinute: number;
  homeCode: string;
  awayCode: string;
  homeGoals: number;
  awayGoals: number;
  weather: string;
  instant?: boolean;
  onTickSfx?: () => void;
  onComplete: () => void;
}

const ATMOSPHERE_LINES = [
  'Ball pings across a greasy midfield — heavy boots flying into every fifty-fifty.',
  'Gaffer pacing the edge of the technical area with both hands jammed into his coat.',
  'Away end bounces through the mist; linesman keeps his flag tucked tightly down.',
  'Crowd holds its breath as the tempo spikes — space opening in the channel!',
  'Studs scraping chalk on the touchline — fourth official checks his stopwatch.',
  'Floodlights hum over the grass; one crisp touch could blow this fixture wide open.',
];

export function TeletextTicker({
  fromMinute,
  toMinute,
  homeCode,
  awayCode,
  homeGoals,
  awayGoals,
  weather,
  instant = false,
  onTickSfx,
  onComplete,
}: TeletextTickerProps) {
  const [step, setStep] = useState(0);
  const mid1 = Math.max(fromMinute + 1, Math.round(fromMinute + (toMinute - fromMinute) * 0.35));
  const mid2 = Math.max(mid1 + 1, Math.round(fromMinute + (toMinute - fromMinute) * 0.72));

  const lines = [
    `${fromMinute}' — TELETEXT P302 LIVE · ${homeCode} ${homeGoals}-${awayGoals} ${awayCode} (${weather})`,
    `${mid1}' — ${ATMOSPHERE_LINES[(fromMinute + toMinute) % ATMOSPHERE_LINES.length]}`,
    `${mid2}' — ${ATMOSPHERE_LINES[(fromMinute + toMinute + 2) % ATMOSPHERE_LINES.length]}`,
    `${toMinute}' — BREAKING ACTION! BALL AT YOUR FEET — TACTICAL CHALKBOARD INCOMING...`,
  ];

  useEffect(() => {
    if (instant) {
      const t = window.setTimeout(onComplete, 120);
      return () => window.clearTimeout(t);
    }

    onTickSfx?.();
    const timers: number[] = [];
    timers.push(
      window.setTimeout(() => {
        setStep(1);
        onTickSfx?.();
      }, 520),
    );
    timers.push(
      window.setTimeout(() => {
        setStep(2);
        onTickSfx?.();
      }, 1120),
    );
    timers.push(
      window.setTimeout(() => {
        setStep(3);
        onTickSfx?.();
      }, 1680),
    );
    timers.push(window.setTimeout(onComplete, 2150));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromMinute, toMinute, instant]);

  const liveMinute = step === 0 ? fromMinute : step === 1 ? mid1 : step === 2 ? mid2 : toMinute;

  return (
    <div className="sketch-box bg-[#161513] text-[#f6f2e8] p-4 flex flex-col gap-3 crt-bloom-chalk animate-reveal-up">
      <div className="flex items-center justify-between border-b border-[#f6f2e8]/30 pb-2 font-mono text-[10px]">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-[#f6f2e8] animate-live-dot" />
          <span className="font-bold tracking-widest crt-bloom-ink">
            CEEFAX / TELETEXT PAGE 302 · LIVE VIDIPRINTER
          </span>
        </div>
        <span className="font-bold tabular-nums text-xs crt-bloom-ink">
          {homeCode} {homeGoals} – {awayGoals} {awayCode} · {liveMinute}&apos;
        </span>
      </div>

      <div className="font-mono text-xs flex flex-col gap-1.5 min-h-[82px]">
        {lines.slice(0, step + 1).map((line, i) => (
          <div
            key={i}
            className={`${
              i === step ? 'font-bold crt-bloom-ink' : 'opacity-70'
            } leading-snug`}
          >
            &gt; {line}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[#f6f2e8]/20">
        <span className="font-mono text-[9.5px] opacity-70 uppercase">
          ADVANCING CLOCK TO {toMinute}&apos; KEY MOMENT...
        </span>
        <button
          type="button"
          onClick={onComplete}
          className="border border-[#f6f2e8] px-3 py-1 font-mono text-[10px] font-bold hover:bg-[#f6f2e8] hover:text-[#161513]"
        >
          SKIP TO ACTION →
        </button>
      </div>
    </div>
  );
}
