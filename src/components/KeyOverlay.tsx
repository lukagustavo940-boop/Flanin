import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { KeyOverlayDirection, KeyOverlayMode } from '../game/types';

interface KeyOverlayProps {
  mode: Exclude<KeyOverlayMode, 'off'>;
  activeDirs: Record<KeyOverlayDirection, boolean>;
}

export const KeyOverlay: React.FC<KeyOverlayProps> = ({ mode, activeDirs }) => {
  const renderKey = (dir: KeyOverlayDirection) => {
    const isActive = activeDirs[dir];
    const pcLabel: Record<KeyOverlayDirection, string> = {
      up: 'W',
      left: 'A',
      down: 'S',
      right: 'D',
    };

    const mobileIcon: Record<KeyOverlayDirection, React.ReactNode> = {
      up: <ArrowUp className="w-5 h-5 stroke-[3]" />,
      left: <ArrowLeft className="w-5 h-5 stroke-[3]" />,
      down: <ArrowDown className="w-5 h-5 stroke-[3]" />,
      right: <ArrowRight className="w-5 h-5 stroke-[3]" />,
    };

    return (
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center font-display text-lg transition-all duration-75 select-none border-2 ${
          isActive
            ? 'bg-amber-400 border-white text-slate-950 scale-95 shadow-[0_0_14px_rgba(251,191,36,0.9)]'
            : 'bg-neutral-200/90 border-neutral-400/90 text-neutral-800 shadow-[inset_0_-3px_0_rgba(0,0,0,0.22)]'
        }`}
      >
        {mode === 'pc' ? (
          <span className="leading-none font-extrabold">{pcLabel[dir]}</span>
        ) : (
          mobileIcon[dir]
        )}
      </div>
    );
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 select-none opacity-95"
    >
      {/* Top key (W / Up) centered in T-cluster */}
      <div className="p-1 rounded-2xl bg-neutral-900/85 border border-neutral-600/80 shadow-xl flex flex-col items-center gap-1">
        <div className="flex justify-center">{renderKey('up')}</div>
        <div className="flex items-center gap-1">
          {renderKey('left')}
          {renderKey('down')}
          {renderKey('right')}
        </div>
      </div>
    </div>
  );
};
