import React from 'react';
import {
  Ban,
  Check,
  Coins,
  Dumbbell,
  Snowflake,
  Timer,
  X,
} from 'lucide-react';
import { GameMode, UiThemeId } from '../game/types';
import { getUiThemeStyles } from '../game/uiTheme';

interface ModesModalProps {
  currentMode: GameMode;
  noCoinBestTime: number;
  uiTheme: UiThemeId;
  onSelectMode: (mode: GameMode) => void;
  onClose: () => void;
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const ModesModal: React.FC<ModesModalProps> = ({
  currentMode,
  noCoinBestTime,
  uiTheme,
  onSelectMode,
  onClose,
}) => {
  const t = getUiThemeStyles(uiTheme);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-2xl overflow-hidden ${t.modalShell}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 ${t.modalHeader}`}>
          <div className="flex items-center gap-2.5">
            <Snowflake className={`w-5 h-5 ${t.modalTitle}`} />
            <h2 className={`font-display text-2xl tracking-wide ${t.modalTitle}`}>
              MODOS DE JOGO
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar modos"
            className="p-2 rounded-lg text-white/85 hover:text-white hover:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Cards */}
        <div className="p-6 space-y-3.5">
          <button
            onClick={() => {
              onSelectMode('yes_coin');
              onClose();
            }}
            className={`w-full text-left p-4 rounded-2xl border-2 transition-colors flex items-center justify-between gap-4 cursor-pointer ${
              currentMode === 'yes_coin'
                ? 'bg-emerald-900/90 border-amber-300'
                : `${t.cardSurface} hover:brightness-110`
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display text-xl text-white">YES COIN</div>
                <div className="text-xs text-white/80 mt-0.5">
                  siga no tiktok @flanin0
                </div>
              </div>
            </div>
            {currentMode === 'yes_coin' && (
              <span className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1 shrink-0">
                <Check className="w-3.5 h-3.5" />
                Ativo
              </span>
            )}
          </button>

          <button
            onClick={() => {
              onSelectMode('no_coin');
              onClose();
            }}
            className={`w-full text-left p-4 rounded-2xl border-2 transition-colors flex items-center justify-between gap-4 cursor-pointer ${
              currentMode === 'no_coin'
                ? 'bg-red-900/90 border-amber-300'
                : `${t.cardSurface} hover:brightness-110`
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 border border-amber-300/60">
                <Ban className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display text-xl text-white">NO COIN</div>
                <div className="text-xs text-white/80 mt-0.5">
                  curtiu o jogo, fale sua ideia nos comentários do tiktok
                </div>
                {noCoinBestTime > 0 && (
                  <div className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-emerald-300 mt-1.5">
                    <Timer className="w-3.5 h-3.5" />
                    Melhor tempo: {formatTime(noCoinBestTime)}
                  </div>
                )}
              </div>
            </div>
            {currentMode === 'no_coin' && (
              <span className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 shrink-0">
                <Check className="w-3.5 h-3.5" />
                Ativo
              </span>
            )}
          </button>

          <button
            onClick={() => {
              onSelectMode('training');
              onClose();
            }}
            className={`w-full text-left p-4 rounded-2xl border-2 transition-colors flex items-center justify-between gap-4 cursor-pointer ${
              currentMode === 'training'
                ? 'bg-sky-900/90 border-amber-300'
                : `${t.cardSurface} hover:brightness-110`
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-sky-400 text-slate-950 flex items-center justify-center shrink-0">
                <Dumbbell className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display text-xl text-white">MODO TREINO</div>
                <div className="text-xs text-white/80 mt-0.5">
                  Apenas 3 fileiras de moedas e barreiras brancas (sem trens)
                </div>
              </div>
            </div>
            {currentMode === 'training' && (
              <span className="px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1 shrink-0">
                <Check className="w-3.5 h-3.5" />
                Ativo
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
