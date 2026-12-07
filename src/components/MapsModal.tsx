import React from 'react';
import { Check, Cpu, Map as MapIcon, Snowflake, Sun, Trees, X } from 'lucide-react';
import { GAME_MAPS, GameMapId, UiThemeId } from '../game/types';
import { getUiThemeStyles } from '../game/uiTheme';

interface MapsModalProps {
  selectedMap: GameMapId;
  uiTheme: UiThemeId;
  onSelectMap: (mapId: GameMapId) => void;
  onClose: () => void;
}

export const MapsModal: React.FC<MapsModalProps> = ({
  selectedMap,
  uiTheme,
  onSelectMap,
  onClose,
}) => {
  const t = getUiThemeStyles(uiTheme);

  const getMapIcon = (id: GameMapId) => {
    switch (id) {
      case 'cybernetic':
        return <Cpu className="w-6 h-6 text-cyan-300" />;
      case 'christmas':
        return <Snowflake className="w-6 h-6 text-red-300" />;
      case 'desert':
        return <Sun className="w-6 h-6 text-amber-300" />;
      default:
        return <Trees className="w-6 h-6 text-sky-300" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden ${t.modalShell}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 shrink-0 ${t.modalHeader}`}>
          <div className="flex items-center gap-2.5">
            <MapIcon className={`w-5 h-5 ${t.modalTitle}`} />
            <h2 className={`font-display text-2xl tracking-wide ${t.modalTitle}`}>
              MAPAS DO JOGO
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar mapas"
            className="p-2 rounded-lg text-white/85 hover:text-white hover:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <p className="text-xs sm:text-sm text-white/85 font-semibold text-center">
            Todos os 4 mapas são gratuitos! Escolha o cenário da sua corrida:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {GAME_MAPS.map((map) => {
              const active = selectedMap === map.id;
              return (
                <button
                  key={map.id}
                  onClick={() => {
                    onSelectMap(map.id);
                    onClose();
                  }}
                  className={`relative rounded-2xl p-4 border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    active
                      ? 'bg-emerald-900/90 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                      : `${t.cardSurface} hover:brightness-110`
                  }`}
                >
                  {/* Visual Swatch Banner */}
                  <div
                    className="w-full h-16 rounded-xl border border-white/15 flex items-center justify-between px-4 relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${map.skyColor} 0%, ${map.groundColor} 100%)`,
                    }}
                  >
                    <div className="flex items-center gap-3 z-10">
                      <div className="w-10 h-10 rounded-xl bg-black/50 border border-white/25 flex items-center justify-center">
                        {getMapIcon(map.id)}
                      </div>
                      <div>
                        <div className="font-display text-xl text-white tracking-wide leading-none">
                          {map.name}
                        </div>
                        <span
                          className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase text-slate-950"
                          style={{ backgroundColor: map.accentColor }}
                        >
                          Grátis · {map.badge}
                        </span>
                      </div>
                    </div>

                    {active && (
                      <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg z-10">
                        <Check className="w-5 h-5 stroke-[3]" />
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-white/80 leading-relaxed">
                    {map.subtitle}
                  </p>

                  <div
                    className={`w-full py-2 rounded-xl text-center font-display text-sm tracking-wide ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-black/35 text-white border border-white/15'
                    }`}
                  >
                    {active ? 'MAPA SELECIONADO' : 'USAR ESTE MAPA'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
