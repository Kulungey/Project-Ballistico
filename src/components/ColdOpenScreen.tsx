import { useCallback, useEffect, useState } from 'react';
import {
  SCHOLAR_BASE_WAGE,
  SCHOLAR_BUS_KIT,
  SCHOLAR_DIGS_RENT,
  getAttributeModifier,
  getClubById,
} from '../game/engine';
import { playCritFanfare, playStampThud } from '../game/sound';
import type { SaveData, StatDeltas } from '../game/types';
import { AnimatedDieBox } from './DiceRollWidget';

interface ColdOpenScreenProps {
  save: SaveData;
  sfxEnabled?: boolean;
  onComplete: (deltas: StatDeltas, note: string) => void;
}

function ZineSketchPlate({ caption, variant }: { caption: string; variant: 'pitch' | 'desk' | 'gate' }) {
  return (
    <div className="relative h-32 w-full border-2 border-[#161513] bg-[#e3dac6] overflow-hidden flex items-center justify-center">
      <svg
        viewBox="0 0 420 120"
        className="w-full h-full stroke-[#161513] fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {variant === 'pitch' && (
          <>
            <path d="M18 96 Q210 86 402 96" strokeDasharray="6 4" opacity={0.5} />
            <rect x="132" y="24" width="156" height="68" />
            <path d="M132 58 L288 58 M210 24 L210 92" strokeDasharray="4 4" opacity={0.6} />
            <circle cx="210" cy="58" r="18" />
            <path d="M44 36 L68 58 M48 24 L62 36 M350 30 L372 52 M366 20 L384 38" opacity={0.35} />
            <circle cx="256" cy="48" r="6" fill="#161513" />
            <path d="M210 74 Q236 68 250 54" strokeDasharray="4 3" />
          </>
        )}
        {variant === 'desk' && (
          <>
            <rect x="112" y="18" width="196" height="84" fill="#f6f2e8" />
            <line x1="128" y1="36" x2="292" y2="36" strokeWidth={2.5} />
            <line x1="128" y1="52" x2="262" y2="52" opacity={0.6} />
            <line x1="128" y1="64" x2="282" y2="64" opacity={0.6} />
            <path d="M132 86 Q160 74 185 84 T236 80" strokeWidth={2.2} />
            <circle cx="348" cy="70" r="18" fill="#f6f2e8" />
            <path d="M366 64 C378 64 378 78 366 78" />
            <path d="M342 44 Q346 34 342 26 M354 44 Q358 34 354 26" opacity={0.45} />
          </>
        )}
        {variant === 'gate' && (
          <>
            <rect x="52" y="20" width="32" height="82" fill="#f6f2e8" />
            <rect x="336" y="20" width="32" height="82" fill="#f6f2e8" />
            <path d="M84 32 L336 32 M84 96 L336 96" />
            <path d="M120 32 L120 96 M156 32 L156 96 M192 32 L192 96 M228 32 L228 96 M264 32 L264 96 M300 32 L300 96" opacity={0.65} />
            <path d="M22 102 L398 102" strokeWidth={2.5} />
          </>
        )}
      </svg>
      <span className="absolute top-1.5 left-2 bg-[#f6f2e8] border border-[#161513] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase">
        {caption}
      </span>
    </div>
  );
}

export function ColdOpenScreen({ save, sfxEnabled = false, onComplete }: ColdOpenScreenProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [rolling, setRolling] = useState(false);
  const [trialResult, setTrialResult] = useState<{
    roll: number;
    total: number;
    dc: number;
    stamp: string;
    headline: string;
    deltas: StatDeltas;
    note: string;
  } | null>(null);
  const club = getClubById(save.player.clubId);
  const buddy = save.player.buddy;
  const surname = save.player.name.trim().split(/\s+/).pop()?.toUpperCase() || 'TRIALIST';
  const grossWage = save.player.weeklyWage || SCHOLAR_BASE_WAGE;
  const netWage = grossWage - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT;

  const runTrialRoll = useCallback(
    (mode: 'composure' | 'graft') => {
      const statVal = mode === 'composure' ? save.player.stats.passing : save.player.stats.stamina;
      const mod = getAttributeModifier(statVal) + 1;
      const roll = Math.floor(Math.random() * 20) + 1;
      const dc = 10;
      const total = roll + mod;
      const clean = roll === 20 || total >= dc;
      const stamp = roll === 20 ? 'NAT 20!' : clean ? 'CLEAN' : 'SCUFFED';

      setRolling(true);
      setTrialResult({
        roll,
        total,
        dc,
        stamp,
        headline: clean
          ? `${surname} STUNS ${club.code} TRIAL IN DRIZZLE`
          : `${surname} SCRAPS THROUGH WET ${club.code} TRIAL`,
        deltas: clean
          ? mode === 'composure'
            ? { form: 3, morale: 2, cohesion: 2 }
            : { stamina: 2, approval: 3, cohesion: 3 }
          : { stamina: 1, morale: -1, approval: 1 },
        note: clean
          ? mode === 'composure'
            ? 'Two clean touches through the mist. The coach underlines your name twice.'
            : 'Chased every loose bounce flat out. Earned an immediate nod from the dugout.'
          : 'Heavy bounce under your studs, but you kept running and earned a scholar sheet.',
      });
      window.setTimeout(() => {
        setRolling(false);
        if (roll === 20 || total >= dc + 5) playCritFanfare(sfxEnabled);
        else playStampThud(sfxEnabled);
      }, 420);
    },
    [save.player.stats.passing, save.player.stats.stamina, surname, club.code, sfxEnabled],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' && step === 0 && !trialResult) {
        runTrialRoll('composure');
      } else if (e.key === '2' && step === 0 && !trialResult) {
        runTrialRoll('graft');
      } else if ((e.key === 'Enter' || e.key === ' ') && !rolling && (step > 0 || trialResult)) {
        e.preventDefault();
        if (step === 0 && trialResult) setStep(1);
        else if (step === 1) setStep(2);
        else if (step === 2) onComplete(trialResult?.deltas ?? {}, trialResult?.note ?? 'Trial complete.');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, trialResult, rolling, runTrialRoll, onComplete]);

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 py-6 flex flex-col items-center justify-center">
      <main className="sketch-modal w-full max-w-[720px] text-[#161513] overflow-hidden animate-reveal-up">
        <header className="px-5 py-3 bg-[#161513] text-[#f6f2e8] flex items-center justify-between font-mono text-[11px]">
          <span>FIRST MORNING / {club.name.toUpperCase()}</span>
          <span>CARD {step + 1} / 3</span>
        </header>

        {step === 0 && (
          <div className="p-6 flex flex-col gap-4 bg-[#f6f2e8]">
            <ZineSketchPlate caption="FIG. 01 / DAMP TRIAL PITCH" variant="pitch" />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                TRIAL ROLL IN THE DRIZZLE
              </h1>
              <p className="text-sm text-[#161513] mt-1 leading-relaxed">
                White mist sits behind Pitch Three. One real D20 trial check sets your first press headline.
              </p>
            </div>

            {!trialResult ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => runTrialRoll('composure')}
                  className="sketch-btn p-3.5 text-left"
                >
                  <div className="font-mono text-[10px] text-[#57534a]">[1] D20 TECHNIQUE / DC 10</div>
                  <div className="text-sm font-semibold mt-0.5">Kill the high ball cleanly</div>
                  <div className="font-mono text-[10px] text-[#161513] mt-1">
                    MOD {getAttributeModifier(save.player.stats.passing) + 1 >= 0 ? `+${getAttributeModifier(save.player.stats.passing) + 1}` : getAttributeModifier(save.player.stats.passing) + 1} / +3 FORM
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => runTrialRoll('graft')}
                  className="sketch-btn p-3.5 text-left"
                >
                  <div className="font-mono text-[10px] text-[#57534a]">[2] D20 FITNESS / DC 10</div>
                  <div className="text-sm font-semibold mt-0.5">Press every second ball flat out</div>
                  <div className="font-mono text-[10px] text-[#161513] mt-1">
                    MOD {getAttributeModifier(save.player.stats.stamina) + 1 >= 0 ? `+${getAttributeModifier(save.player.stats.stamina) + 1}` : getAttributeModifier(save.player.stats.stamina) + 1} / +3 TRUST
                  </div>
                </button>
              </div>
            ) : (
              <div className="border-2 border-[#161513] bg-[#e3dac6] p-4 flex flex-col gap-2.5 animate-stamp-settle">
                <AnimatedDieBox
                  finalRoll={trialResult.roll}
                  rolling={rolling}
                  stampLabel={trialResult.stamp}
                  sfxEnabled={sfxEnabled}
                />
                {!rolling && (
                  <>
                    <div className="border-t border-[#161513] pt-2 font-mono text-[11px] font-bold">
                      FIRST WIRE HEADLINE: &ldquo;{trialResult.headline}&rdquo;
                    </div>
                    <p className="text-sm">{trialResult.note}</p>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="sketch-btn-primary px-5 py-2 font-mono text-xs font-bold"
                      >
                        ▸ SIGN SCHOLAR FORM
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="p-6 flex flex-col gap-4 bg-[#f6f2e8]">
            <ZineSketchPlate caption="FIG. 02 / OFFICE DESK" variant="desk" />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                SIGNING THE SCHOLAR FORM
              </h1>
              <p className="text-sm mt-1">
                A plain carbon sheet beside a chipped mug. UK U18 card rules apply: £0 purchase floor, -£25 emergency fine buffer only.
              </p>
            </div>

            <div className="border-2 border-[#161513] bg-[#e3dac6] p-4 font-mono text-xs tabular-nums flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span>GROSS WEEKLY WAGE (YEAR 1 SCHOLAR)</span>
                <span className="font-bold">+£{grossWage}</span>
              </div>
              <div className="flex justify-between text-[#57534a]">
                <span>DEDUCTION: DIGS / RENT</span>
                <span>-£{SCHOLAR_DIGS_RENT}</span>
              </div>
              <div className="flex justify-between text-[#57534a]">
                <span>DEDUCTION: BUS PASS &amp; KIT KITTY</span>
                <span>-£{SCHOLAR_BUS_KIT}</span>
              </div>
              <div className="border-t-2 border-[#161513] pt-1.5 mt-1 flex justify-between font-bold text-sm">
                <span>NET POCKET CASH</span>
                <span>£{netWage}/WK</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="sketch-stamp text-[10px]">
                CONTRACT ACTIVE
              </span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="sketch-btn-primary px-5 py-2 font-mono text-xs font-bold"
              >
                ▸ STEP OUTSIDE
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="p-6 flex flex-col gap-4 bg-[#f6f2e8]">
            <ZineSketchPlate caption="FIG. 03 / TRAINING GATE" variant="gate" />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                OUTSIDE THE GATE
              </h1>
              <p className="text-sm mt-1 leading-relaxed">
                {buddy ? buddy.name : 'Your teammate'} leans against the damp brick pillar
                with a plastic boot bag over one shoulder. He checks the sky once and nods.
              </p>
            </div>

            {buddy && (
              <div className="border-2 border-[#161513] bg-[#e3dac6] p-4 font-mono text-xs flex flex-col gap-1">
                <div className="font-bold text-[#161513]">
                  {buddy.name.toUpperCase()} — {buddy.role.toUpperCase()}
                </div>
                <div className="text-[#161513]">{buddy.quirk}</div>
                <div className="text-[10px] text-[#57534a] pt-1">
                  TRUST 55/100 / AT 70+ RIDE-OR-DIE (+1 LINK-UP, 0% LOANS, SKIP COVER-UP)
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() =>
                  onComplete(trialResult?.deltas ?? {}, trialResult?.note ?? 'Signed scholar terms.')
                }
                className="sketch-btn-primary px-6 py-2.5 font-mono text-xs font-bold"
              >
                ▸ ENTER WEEK 1 TODAY
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
