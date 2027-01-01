import { formatDisplayLabel, formatSigned } from '../../game/engine';
import type { Fixture, MatchTicketStub } from '../../game/types';

interface MatchTicketStackProps {
  stubs: MatchTicketStub[];
  nextFixture: Fixture | null;
  opponentName: string | null;
  daysUntilMatch: number;
  anchorBadge?: { label: string; tone: 'gold' | 'red' | 'ink' } | null;
}

/**
 * Saturday's Match Ticket: displays weekday stubs physically snapped onto the upcoming match.
 * Styled as perforated B&W newsprint ticket stubs.
 */
export function MatchTicketStack({
  stubs,
  nextFixture,
  opponentName,
  daysUntilMatch,
  anchorBadge,
}: MatchTicketStackProps) {
  const netBonus = stubs.reduce((sum, s) => sum + s.bonus, 0);

  return (
    <div className="border-2 border-[#161513] bg-[#f6f2e8] flex flex-col">
      <div className="px-2.5 py-1.5 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-2 font-mono text-[9.5px] font-bold">
        <span className="truncate">
          SATURDAY MATCH TICKET · {opponentName ? opponentName.toUpperCase() : 'NEXT FIXTURE'}
        </span>
        <span className="shrink-0 tabular-nums">
          {daysUntilMatch === 0 ? 'KICKOFF TODAY' : `IN ${daysUntilMatch}D`}
        </span>
      </div>

      <div className="px-2.5 py-1.5 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[9px]">
          <span className="text-[#57534a]">
            {nextFixture
              ? `${nextFixture.competition} · ${nextFixture.weather ?? 'DRY'} · ${nextFixture.kickoff}`
              : 'Season wrap-up'}
          </span>
          <div className="flex items-center gap-1">
            {anchorBadge && (
              <span
                className={`px-1.5 py-0.5 font-bold border border-[#161513] text-[8.5px] ${
                  anchorBadge.tone === 'red'
                    ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#9e1b1b]'
                    : 'bg-[#161513] text-[#f6f2e8]'
                }`}
              >
                {anchorBadge.label}
              </span>
            )}
            <span
              className={`px-1.5 py-0.5 font-bold border border-[#161513] tabular-nums ${
                netBonus > 0
                  ? 'bg-[#161513] text-[#f6f2e8]'
                  : netBonus < 0
                    ? 'bg-[#9e1b1b] text-[#f6f2e8] border-[#9e1b1b]'
                    : 'bg-[#e3dac6] text-[#161513]'
              }`}
            >
              NET {formatSigned(netBonus)}
            </span>
          </div>
        </div>

        {stubs.length === 0 ? (
          <div className="border border-dashed border-[#161513]/45 bg-[#e3dac6]/60 px-2 py-1.5 font-mono text-[9.5px] text-[#57534a]">
            Ticket blank — nail Focus Drill, win a Rival Duel, or hit the City to snap Match Day modifiers.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {stubs.map((stub) => {
              const cls =
                stub.tone === 'red'
                  ? 'ticket-stub ticket-stub-red'
                  : stub.tone === 'gold'
                    ? 'ticket-stub bg-[#161513] text-[#f6f2e8]'
                    : 'ticket-stub';
              const statWord = stub.stat === 'all' ? 'ALL' : formatDisplayLabel(stub.stat).toUpperCase();
              return (
                <div
                  key={stub.id}
                  title={`${stub.source}: ${stub.detail}`}
                  className={`${cls} px-2 py-1 font-mono text-[9px] font-bold flex items-center gap-1.5 animate-stub-fly`}
                >
                  <span className="tabular-nums">{formatSigned(stub.bonus)}</span>
                  <span>{stub.label}</span>
                  <span className="opacity-70 text-[8px]">[{statWord}]</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
