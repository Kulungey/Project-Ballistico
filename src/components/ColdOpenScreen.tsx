import { useEffect, useState } from 'react';
import {
  SCHOLAR_BASE_WAGE,
  SCHOLAR_BUS_KIT,
  SCHOLAR_DIGS_RENT,
  getClubById,
} from '../game/engine';
import type { SaveData, StatDeltas } from '../game/types';
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface ColdOpenScreenProps {
  save: SaveData;
  onComplete: (deltas: StatDeltas, note: string) => void;
}

export function ColdOpenScreen({ save, onComplete }: ColdOpenScreenProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [trialResult, setTrialResult] = useState<{ label: string; deltas: StatDeltas; note: string } | null>(null);
  const club = getClubById(save.player.clubId);
  const buddy = save.player.buddy;
  const netWage = SCHOLAR_BASE_WAGE - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' && step === 0 && !trialResult) {
        setTrialResult({
          label: 'SHARP FIRST TOUCH',
          deltas: { form: 3, morale: 2, cohesion: 2 },
          note: 'Two clean passes through the drizzle set an earnest early tone.',
        });
      } else if (e.key === '2' && step === 0 && !trialResult) {
        setTrialResult({
          label: 'HEAD-DOWN WORK RATE',
          deltas: { stamina: 2, approval: 2, cohesion: 3 },
          note: 'You chased every lost bounce. The gaffer ticked your name once in biro.',
        });
      } else if ((e.key === 'Enter' || e.key === ' ') && (step > 0 || trialResult)) {
        e.preventDefault();
        if (step === 0 && trialResult) setStep(1);
        else if (step === 1) setStep(2);
        else if (step === 2) onComplete(trialResult?.deltas ?? {}, trialResult?.note ?? 'Trial complete.');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, trialResult, onComplete]);

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 py-6 flex flex-col items-center justify-center">
      <main className="zine-modal w-full max-w-[720px] text-[#111111] overflow-hidden animate-reveal-up">
        <header className="px-5 py-3 bg-[#111111] text-[#F4F3EE] flex items-center justify-between font-mono text-[11px]">
          <span>FIRST MORNING / {club.name.toUpperCase()}</span>
          <span>CARD {step + 1} / 3</span>
        </header>

        {step === 0 && (
          <div className="p-6 flex flex-col gap-4 bg-[#F4F3EE]">
            <PlaceholderArtBox label="FIG. 01 / DAMP TRIAL PITCH" className="h-36" />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                TRIAL MORNING ON A DAMP PITCH
              </h1>
              <p className="text-sm text-[#111111] mt-1 leading-relaxed">
                White mist sits low behind the cage while the youth coach holds a wet clipboard.
                One touch decides the mood you carry into the building.
              </p>
            </div>

            {!trialResult ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setTrialResult({
                      label: 'SHARP FIRST TOUCH',
                      deltas: { form: 3, morale: 2, cohesion: 2 },
                      note: 'Two clean passes through the drizzle set an earnest early tone.',
                    })
                  }
                  className="zine-btn p-3.5 text-left"
                >
                  <div className="font-mono text-[10px] text-[#9A9890]">[1] COMPOSURE</div>
                  <div className="text-sm font-semibold mt-0.5">Kill the high ball cleanly</div>
                  <div className="font-mono text-[10px] text-[#111111] mt-1">+3 FORM / +2 MORALE</div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTrialResult({
                      label: 'HEAD-DOWN WORK RATE',
                      deltas: { stamina: 2, approval: 2, cohesion: 3 },
                      note: 'You chased every lost bounce. The gaffer ticked your name once in biro.',
                    })
                  }
                  className="zine-btn p-3.5 text-left"
                >
                  <div className="font-mono text-[10px] text-[#9A9890]">[2] GRAFT</div>
                  <div className="text-sm font-semibold mt-0.5">Press every second ball flat out</div>
                  <div className="font-mono text-[10px] text-[#111111] mt-1">+2 TRUST / +3 COHESION</div>
                </button>
              </div>
            ) : (
              <div className="zine-inset p-4 flex flex-col gap-2 animate-stamp-settle">
                <div className="inline-block w-fit border border-[#111111] bg-[#111111] text-[#F4F3EE] px-2 py-0.5 font-mono text-[10px] font-bold">
                  {trialResult.label}
                </div>
                <p className="text-sm">{trialResult.note}</p>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="zine-btn-ink px-5 py-2 font-mono text-xs font-bold"
                  >
                    ▸ SIGN SCHOLAR FORM
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="p-6 flex flex-col gap-4 bg-[#F4F3EE]">
            <PlaceholderArtBox label="FIG. 02 / OFFICE DESK" className="h-32" />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                SIGNING THE SCHOLAR FORM
              </h1>
              <p className="text-sm mt-1">
                A plain carbon sheet beside a chipped mug. The secretary stamps the corner once
                and underlines the weekly deductions in neat red ink.
              </p>
            </div>

            <div className="border border-[#111111] bg-[#E6E4DC] p-4 font-mono text-xs tabular-nums flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span>GROSS WEEKLY WAGE (YEAR 1 SCHOLAR)</span>
                <span className="font-bold">+£{SCHOLAR_BASE_WAGE}</span>
              </div>
              <div className="flex justify-between text-[#111111]">
                <span>DEDUCTION: DIGS / RENT</span>
                <span>-£{SCHOLAR_DIGS_RENT}</span>
              </div>
              <div className="flex justify-between text-[#111111]">
                <span>DEDUCTION: BUS PASS &amp; KIT KITTY</span>
                <span>-£{SCHOLAR_BUS_KIT}</span>
              </div>
              <div className="border-t border-[#111111] pt-1.5 mt-1 flex justify-between font-bold text-sm">
                <span>NET POCKET CASH</span>
                <span>£{netWage}/WK</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="border border-[#111111] bg-[#111111] text-[#F4F3EE] px-2.5 py-1 font-mono text-[10px] font-bold animate-stamp-settle">
                STAMPED / CONTRACT ACTIVE
              </span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="zine-btn-ink px-5 py-2 font-mono text-xs font-bold"
              >
                ▸ STEP OUTSIDE
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="p-6 flex flex-col gap-4 bg-[#F4F3EE]">
            <PlaceholderArtBox label="FIG. 03 / TRAINING GATE" className="h-32" />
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
              <div className="zine-inset p-4 font-mono text-xs flex flex-col gap-1">
                <div className="font-bold text-[#111111]">
                  {buddy.name.toUpperCase()} — {buddy.role.toUpperCase()}
                </div>
                <div className="text-[#111111]">{buddy.quirk}</div>
                <div className="text-[10px] text-[#9A9890] pt-1">
                  AFFINITY 55/100 / AT 70+ GRANTS +1 LINK-UP &amp; 1-TIME SKIP COVER-UP
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() =>
                  onComplete(trialResult?.deltas ?? {}, trialResult?.note ?? 'Signed scholar terms.')
                }
                className="zine-btn-ink px-6 py-2.5 font-mono text-xs font-bold"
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
