import { useEffect } from 'react';
import type { PagerMessage, PagerReplyId } from '../../game/types';

interface PagerDrawerProps {
  open: boolean;
  messages: PagerMessage[];
  onReply: (messageId: string, replyId: PagerReplyId) => void;
  onClose: () => void;
}

const SENDER_BADGE: Record<PagerMessage['sender'], string> = {
  GAFFER: 'GAFFER',
  BUDDY: 'MATE',
  RIVAL: 'RIVAL',
  AGENT: 'AGENT',
  KIT_MAN: 'BOOT ROOM',
  TABLOID: 'FLEET ST.',
  SUNDAY_MATE: 'SUNDAY LG',
};

export function PagerDrawer({ open, messages, onReply, onClose }: PagerDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="90s Pager Inbox"
    >
      <div className="w-full max-w-[460px] h-full bg-[#f6f2e8] border-l-4 border-[#161513] flex flex-col text-[#161513] animate-reveal-up">
        {/* Inverted retro pager LCD header */}
        <div className="px-4 py-3 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-widest opacity-75">
              BALLISTICO-PAGE 94 · MOTOROLA BELT CLIP
            </div>
            <h2 className="font-display text-xl font-bold tracking-tight crt-bloom-ink">
              PAGER INBOX ({messages.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#f6f2e8] px-2.5 py-1 font-mono text-[10px] font-bold hover:bg-[#f6f2e8] hover:text-[#161513]"
          >
            [ESC]
          </button>
        </div>

        {/* Message feed */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {messages.length === 0 ? (
            <div className="sketch-box-flat p-5 text-center font-mono text-xs text-[#57534a]">
              Signal quiet. Expect buzzes from the Gaffer, Kit Man, Agent, and Fleet Street after matchdays.
            </div>
          ) : (
            messages.map((msg) => (
              <article
                key={msg.id}
                className={`sketch-box-flat p-3 bg-[#fdfbf5] flex flex-col gap-2 ${
                  msg.urgent ? 'border-[#9e1b1b]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#161513]/20 pb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        msg.urgent
                          ? 'bg-[#9e1b1b] text-[#f6f2e8] crt-bloom-red'
                          : 'bg-[#161513] text-[#f6f2e8]'
                      }`}
                    >
                      {SENDER_BADGE[msg.sender]}
                    </span>
                    <span className="font-display text-xs font-bold truncate">
                      {msg.senderName}
                    </span>
                  </div>
                  <span className="font-mono text-[9px] text-[#57534a] shrink-0">
                    WK {msg.week}
                  </span>
                </div>

                <div className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#161513]">
                  RE: {msg.subject}
                </div>
                <p className="font-sans text-xs leading-snug text-[#161513]">
                  {msg.body}
                </p>

                {msg.replied ? (
                  <div className="bg-[#ebe3d0] border border-[#161513]/40 px-2.5 py-1.5 font-mono text-[10px]">
                    <span className="font-bold uppercase">SENT [{msg.replied.replace('_', ' ')}]: </span>
                    <span>{msg.replyOutcome}</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    {msg.replies.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onReply(msg.id, opt.id)}
                        className="sketch-btn px-2.5 py-1.5 text-left flex items-center justify-between gap-2"
                      >
                        <span className="font-mono text-[10px] font-bold uppercase">
                          ▸ {opt.label}
                        </span>
                        <span className="font-mono text-[9px] text-[#57534a]">
                          {opt.hint}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
