import React from 'react';
import { Gift, Megaphone, Sparkles, Ticket, Wrench, X } from 'lucide-react';
import { UPDATE_LOGS, UiThemeId } from '../game/types';
import { getUiThemeStyles } from '../game/uiTheme';

interface UpdatesModalProps {
  uiTheme: UiThemeId;
  onClose: () => void;
}

export const UpdatesModal: React.FC<UpdatesModalProps> = ({ uiTheme, onClose }) => {
  const theme = getUiThemeStyles(uiTheme);

  const getItemIcon = (item: string) => {
    const lower = item.toLowerCase();
    if (lower.includes('lucky')) return <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />;
    if (lower.includes('skin')) return <Gift className="w-4 h-4 text-cyan-300 shrink-0" />;
    if (lower.includes('cod')) return <Ticket className="w-4 h-4 text-emerald-300 shrink-0" />;
    return <Wrench className="w-4 h-4 text-rose-300 shrink-0" />;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl overflow-hidden shadow-2xl ${theme.modalShell}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`flex items-center justify-between px-5 py-4 ${theme.modalHeader}`}>
          <div className="flex items-center gap-2.5">
            <Megaphone className={`w-5 h-5 ${theme.modalTitle}`} />
            <h2 className={`font-display text-2xl tracking-wide ${theme.modalTitle}`}>UPDATES</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar novidades"
            className="w-9 h-9 rounded-xl bg-red-700 hover:bg-red-600 border border-amber-300/70 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {UPDATE_LOGS.map((entry) => (
            <div key={entry.version} className={`rounded-xl p-4 space-y-3.5 ${theme.cardSurface}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-2xl tracking-wide text-amber-300">
                  {entry.version}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold">
                  Novo
                </span>
              </div>

              <ul className="space-y-2">
                {entry.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-950/55 border border-white/10 text-sm font-bold text-white"
                  >
                    {getItemIcon(item)}
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-1 border-t border-white/10 flex items-center justify-between text-xs font-bold text-amber-200">
                <span>{entry.followTag}</span>
                <span className="text-white/60">Flanin Run</span>
              </div>
            </div>
          ))}

          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg tracking-wide cursor-pointer transition-colors"
          >
            FECHAR
          </button>
        </div>
      </div>
    </div>
  );
};
