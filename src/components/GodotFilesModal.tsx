import { Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GODOT_FOLDER_TREE, GODOT_PROJECT_FILES } from '../game/godotBundle';

interface GodotFilesModalProps {
  open: boolean;
  onClose: () => void;
}

export function GodotFilesModal({ open, onClose }: GodotFilesModalProps) {
  const [activePath, setActivePath] = useState(GODOT_PROJECT_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeFile =
    GODOT_PROJECT_FILES.find((f) => f.path === activePath) ?? GODOT_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      setCopiedPath(null);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="godot-modal-title"
    >
      <div className="sketch-modal w-full max-w-[1080px] max-h-[88vh] flex flex-col overflow-hidden text-[#161513]">
        <div className="px-6 py-4 bg-[#161513] text-[#f6f2e8] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="godot-modal-title" className="font-display text-2xl font-bold tracking-tight">
              GODOT 4.X PROJECT FILES
            </h2>
            <p className="text-xs font-mono text-[#e3dac6]">
              Frozen Godot 4 reference bundle — 20 clubs, items, news wire, economy &amp; events.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Godot 4 files modal"
            className="p-1.5 text-[#f6f2e8] hover:opacity-70"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r-2 border-[#161513] bg-[#e3dac6] p-4 flex flex-col gap-4 overflow-y-auto">
            <div>
              <h3 className="text-[10px] font-mono font-bold text-[#57534a] mb-1.5">FOLDER TREE</h3>
              <pre className="border border-[#161513] bg-[#161513] p-3 text-[11px] leading-relaxed font-mono text-[#f6f2e8] overflow-x-auto">
                {GODOT_FOLDER_TREE}
              </pre>
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="text-[10px] font-mono font-bold text-[#57534a] mb-1">FILES</h3>
              {GODOT_PROJECT_FILES.map((file) => {
                const selected = file.path === activeFile.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setActivePath(file.path)}
                    className={`w-full text-left border px-3 py-1.5 text-xs font-mono transition-colors ${
                      selected
                        ? 'border-[#161513] bg-[#161513] text-[#f6f2e8] font-semibold'
                        : 'border-transparent text-[#161513] hover:border-[#161513] hover:bg-[#f6f2e8]'
                    }`}
                  >
                    {file.path}
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="md:col-span-8 flex flex-col min-h-0 bg-[#f6f2e8]">
            <div className="px-4 py-3 border-b-2 border-[#161513] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="font-mono text-sm font-bold text-[#161513]">
                  {activeFile.path}
                </div>
                <div className="text-xs text-[#57534a] truncate">{activeFile.description}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="sketch-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  {copiedPath === activeFile.path ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="sketch-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download
                </button>
              </div>
            </div>

            <pre className="flex-1 min-h-0 overflow-auto bg-[#f6f2e8] p-4 text-xs leading-relaxed font-mono text-[#161513]">
              {activeFile.content}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
