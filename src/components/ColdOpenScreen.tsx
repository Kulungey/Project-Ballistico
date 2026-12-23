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
import { PlaceholderArtBox } from './PlaceholderArtBox';

interface ColdOpenScreenProps {
  save: SaveData;
  sfxEnabled?: boolean;
  onComplete: (deltas: StatDeltas, note: string) => void;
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
  const netWage = SCHOLAR_BASE_WAGE - SCHOLAR_DIGS_RENT - SCHOLAR_BUS_KIT;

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
                TRIAL ROLL IN THE DRIZZLE
              </h1>
              <p className="text-sm text-[#111111] mt-1 leading-relaxed">
                White mist sits behind Pitch Three. One real D20 trial check sets your first press headline.
              </p>
            </div>

            {!trialResult ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => runTrialRoll('composure')}
                  className="zine-btn p-3.5 text-left"
                >
                  <div className="font-mono text-[10px] text-[#9A9890]">[1] D20 TECHNIQUE / DC 10</div>
                  <div className="text-sm font-semibold mt-0.5">Kill the high ball cleanly</div>
                  <div className="font-mono text-[10px] text-[#111111] mt-1">
                    MOD {getAttributeModifier(save.player.stats.passing) + 1 >= 0 ? `+${getAttributeModifier(save.player.stats.passing) + 1}` : getAttributeModifier(save.player.stats.passing) + 1} / +3 FORM
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => runTrialRoll('graft')}
                  className="zine-btn p-3.5 text-left"
                >
                  <div className="font-mono text-[10px] text-[#9A9890]">[2] D20 FITNESS / DC 10</div>
                  <div className="text-sm font-semibold mt-0.5">Press every second ball flat out</div>
                  <div className="font-mono text-[10px] text-[#111111] mt-1">
                    MOD {getAttributeModifier(save.player.stats.stamina) + 1 >= 0 ? `+${getAttributeModifier(save.player.stats.stamina) + 1}` : getAttributeModifier(save.player.stats.stamina) + 1} / +3 TRUST
                  </div>
                </button>
              </div>
            ) : (
              <div className="zine-inset p-4 flex flex-col gap-2.5 animate-stamp-settle">
                <AnimatedDieBox
                  finalRoll={trialResult.roll}
                  rolling={rolling}
                  stampLabel={trialResult.stamp}
                  sfxEnabled={sfxEnabled}
                />
                {!rolling && (
                  <>
                    <div className="border-t border-[#111111] pt-2 font-mono text-[11px] font-bold">
                      FIRST WIRE HEADLINE: &ldquo;{trialResult.headline}&rdquo;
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
                  </>
                )}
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
                A plain carbon sheet beside a chipped mug. UK U18 card rules apply: £0 purchase floor, -£25 emergency fine buffer only.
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
