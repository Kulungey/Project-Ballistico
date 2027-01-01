import type { ContractVerdictResult, SaveData } from '../game/types';
import {
  CAREER_TAG_DEFS,
  getClubById,
  getFameTierInfo,
  getFameValue,
  getHeatZone,
  getHeatZoneMeta,
} from '../game/engine';

interface VerdictScreenProps {
  save: SaveData;
  verdict: ContractVerdictResult;
  onContinueCareer: () => void;
  onNewCareer: () => void;
}

/**
 * End-of-season Contract Review Verdict Screen in strict B&W aged newsprint + biro red only for Release/On Tilt.
 */
export function VerdictScreen({
  save,
  verdict,
  onContinueCareer,
  onNewCareer,
}: VerdictScreenProps) {
  const club = getClubById(save.player.clubId);
  const heat = save.player.heat ?? 0;
  const heatZone = getHeatZone(heat);
  const fame = getFameValue(save.player);
  const fameInfo = getFameTierInfo(fame);
  const heatMeta = getHeatZoneMeta(heat);
  const careerTags = save.player.careerTags ?? [];

  const stampClass =
    verdict.verdict === 'RELEASED' ? 'sketch-stamp sketch-stamp-red' : 'sketch-stamp';

  const sceneCaption =
    verdict.verdict === 'PRO_CONTRACT'
      ? 'FIRST-TEAM LOCKER KEY DROPPED ON THE DESK · CONTRACT FOLDER STAMPED IN INK'
      : verdict.verdict === 'LOAN_EXTENSION'
        ? 'CORRIDOR MEETING WITH THE DIRECTOR OF FOOTBALL · SHORT-TERM EXTENSION ON THE TABLE'
        : 'GREY TRAINING-GROUND GATES · ROUTE 44 BUS IDLING AT THE KERB';

  return (
    <div className="min-h-screen w-full pitch-backdrop px-4 py-6 flex flex-col items-center justify-center">
      <main className="sketch-modal w-full max-w-[820px] text-[#161513] overflow-hidden animate-reveal-up">
        <header className="px-6 py-4 bg-[#161513] text-[#f6f2e8] flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#161513]">
          <div>
            <div className="font-mono text-[10px] text-[#e3dac6]">
              END OF SEASON {Math.max(1, save.player.season - 1)} · BOARDROOM CONTRACT VERDICT
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight leading-none mt-1">
              {verdict.title}
            </h1>
          </div>
          <span className={`${stampClass} text-base animate-stamp-slam bg-[#f6f2e8]`}>
            {verdict.stamp}
          </span>
        </header>

        <div className="p-6 flex flex-col gap-4 bg-[#f6f2e8]">
          <div className="border-2 border-[#161513] bg-[#161513] text-[#f6f2e8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[9.5px] text-[#e3dac6] font-bold tracking-wider">
                DOSSIER FILE · {club.name.toUpperCase()}
              </div>
              <div className="font-display text-2xl font-bold mt-0.5 leading-tight">
                {save.player.name.toUpperCase()} · {verdict.metrics.goals}G {verdict.metrics.assists}A
                {verdict.wageOffer > 0 ? ` · £${verdict.wageOffer}/WK` : ''}
              </div>
              <p className="font-mono text-[10px] text-[#e3dac6]/85 mt-1">{sceneCaption}</p>
            </div>

            <div className="flex flex-wrap sm:flex-col items-end gap-1.5 font-mono text-[9.5px] font-bold shrink-0">
              <span
                className={`px-2 py-0.5 border border-[#f6f2e8] ${
                  heatZone === 'ON_TILT'
                    ? 'bg-[#9e1b1b] text-[#f6f2e8]'
                    : heatZone === 'BALLISTICO'
                      ? 'bg-[#f6f2e8] text-[#161513]'
                      : 'bg-[#161513] text-[#f6f2e8]'
                }`}
              >
                HEAT: {heatMeta.label.toUpperCase()} ({heat >= 0 ? `+${heat}` : heat})
              </span>
              <span className="px-2 py-0.5 border border-[#f6f2e8] bg-[#f6f2e8] text-[#161513]">
                FAME: {fameInfo.label.toUpperCase()} ({fame})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
            <div className="border-2 border-[#161513] bg-[#e3dac6] p-3">
              <div className="text-[10px] font-bold text-[#57534a]">GAFFER TRUST</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.managerTrust}</div>
            </div>
            <div className="border-2 border-[#161513] bg-[#e3dac6] p-3">
              <div className="text-[10px] font-bold text-[#57534a]">COHESION</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.teamCohesion}</div>
            </div>
            <div className="border-2 border-[#161513] bg-[#e3dac6] p-3">
              <div className="text-[10px] font-bold text-[#57534a]">AVG RATING</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.avgRating.toFixed(1)}</div>
            </div>
            <div className="border-2 border-[#161513] bg-[#e3dac6] p-3">
              <div className="text-[10px] font-bold text-[#57534a]">DERBY PTS</div>
              <div className="font-display text-3xl font-bold">{verdict.metrics.derbyPoints}</div>
            </div>
          </div>

          {careerTags.length > 0 && (
            <div className="border-2 border-[#161513] bg-[#e3dac6] px-3.5 py-2.5 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold text-[#57534a]">CAREER TAGS:</span>
              {careerTags.map((tagId) => {
                const def = CAREER_TAG_DEFS[tagId];
                if (!def) return null;
                return (
                  <span
                    key={tagId}
                    title={def.summary}
                    className={`px-2 py-0.5 border border-[#161513] font-mono text-[9.5px] font-bold ${
                      def.tone === 'red'
                        ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#9e1b1b]'
                        : 'bg-[#161513] text-[#f6f2e8]'
                    }`}
                  >
                    {def.label.toUpperCase()}
                  </span>
                );
              })}
            </div>
          )}

          <div className="border-t-2 border-b-2 border-[#161513] py-4 flex flex-col gap-2">
            <p className="text-sm font-medium leading-relaxed">{verdict.summary}</p>
            <p className="text-sm text-[#161513] leading-relaxed italic">{verdict.epilogue}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onNewCareer}
              className="sketch-btn px-5 py-2.5 font-mono text-xs font-bold"
            >
              ▸ START NEW CAREER
            </button>
            {verdict.verdict !== 'RELEASED' && (
              <button
                type="button"
                onClick={onContinueCareer}
                className="sketch-btn-primary px-6 py-2.5 font-mono text-xs font-bold"
              >
                ▸ ENTER DEADLINE DAY TRANSFERS
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
