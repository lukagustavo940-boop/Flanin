import React from 'react';
import {
  Gauge,
  Keyboard,
  Maximize2,
  Minimize2,
  Music,
  Palette,
  Sliders,
  Snowflake,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  CHRISTMAS_TRACKS,
  GameSettings,
  GraphicsQuality,
  KeyOverlayMode,
  SwipeSensitivity,
  UI_THEMES,
} from '../game/types';
import { getUiThemeStyles } from '../game/uiTheme';

interface SettingsModalProps {
  settings: GameSettings;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  isFullscreen,
  onToggleFullscreen,
  onUpdate,
  onClose,
}) => {
  const graphicsOptions: { id: GraphicsQuality; label: string; desc: string }[] = [
    { id: 'low', label: 'Leve', desc: 'Sem sombras · máximo FPS' },
    { id: 'medium', label: 'Médio', desc: 'Equilibrado e fluido' },
    { id: 'high', label: 'Alto', desc: 'Resolução nítida' },
  ];

  const sensitivityOptions: { id: SwipeSensitivity; label: string }[] = [
    { id: 'normal', label: 'Normal' },
    { id: 'fast', label: 'Rápida' },
  ];

  const overlayOptions: { id: KeyOverlayMode; label: string; desc: string }[] = [
    { id: 'off', label: 'Desligado', desc: 'Sem overlay' },
    { id: 'pc', label: 'PC (WASD)', desc: 'Teclas W A S D' },
    { id: 'mobile', label: 'Mobile (Setas)', desc: 'Setas direcionais' },
  ];

  const t = getUiThemeStyles(settings.uiTheme);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl overflow-hidden ${t.modalShell}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 shrink-0 ${t.modalHeader}`}>
          <div className="flex items-center gap-2.5">
            <Snowflake className={`w-5 h-5 ${t.modalTitle}`} />
            <h2 className={`font-display text-2xl tracking-wide ${t.modalTitle}`}>
              CONFIGURAÇÕES
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-2 rounded-lg text-white/85 hover:text-white hover:bg-black/25 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Sound Effects Toggle */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-800 flex items-center justify-center text-amber-300 shrink-0">
                <Volume2 className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-white text-sm">Efeitos Sonoros</div>
                <div className="text-xs text-emerald-200/80">Moedas, saltos, prancha e apito do guarda</div>
              </div>
            </div>
            <button
              onClick={() => onUpdate({ sfxEnabled: !settings.sfxEnabled })}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                settings.sfxEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.sfxEnabled ? 'Ligado' : 'Desligado'}
            </button>
          </div>

          {/* Christmas Music Toggle & Track Selector */}
          <div className="p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-800 flex items-center justify-center text-amber-300 shrink-0">
                  <Music className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-white text-sm">Trilhas de Natal</div>
                  <div className="text-xs text-emerald-200/80">Escolha sua música natalina (domínio público)</div>
                </div>
              </div>
              <button
                onClick={() => onUpdate({ musicEnabled: !settings.musicEnabled })}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  settings.musicEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {settings.musicEnabled ? 'Ligada' : 'Desligada'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {CHRISTMAS_TRACKS.map((track) => {
                const active = settings.musicTrack === track.id;
                return (
                  <button
                    key={track.id}
                    onClick={() => onUpdate({ musicTrack: track.id })}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400 border-white text-slate-950 font-bold'
                        : 'bg-emerald-950/80 border-emerald-700 text-emerald-100 hover:bg-emerald-800'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{track.name}</div>
                    <div className={`text-[10px] mt-0.5 leading-tight ${active ? 'text-slate-800' : 'text-emerald-300/75'}`}>
                      {track.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <div className="font-bold text-white text-sm">Qualidade Gráfica</div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {graphicsOptions.map((opt) => {
                const active = settings.graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onUpdate({ graphicsQuality: opt.id })}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400 border-white text-slate-950 font-bold'
                        : 'bg-emerald-950/80 border-emerald-700 text-emerald-100 hover:bg-emerald-800'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-slate-800' : 'text-emerald-300/75'}`}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Swipe Sensitivity */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-800 flex items-center justify-center text-amber-300 shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-white text-sm">Sensibilidade do Deslize</div>
                <div className="text-xs text-emerald-200/80">Resposta dos comandos de toque</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {sensitivityOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onUpdate({ swipeSensitivity: opt.id })}
                  className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    settings.swipeSensitivity === opt.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-emerald-950 text-emerald-200 hover:bg-emerald-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Speedometer & Distance Toggle */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-800 flex items-center justify-center text-amber-300 shrink-0">
                <Gauge className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-white text-sm">Distância & Velocidade</div>
                <div className="text-xs text-emerald-200/80">Exibe metros e km/h no HUD da corrida</div>
              </div>
            </div>
            <button
              onClick={() => onUpdate({ showSpeedometer: !settings.showSpeedometer })}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                settings.showSpeedometer
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.showSpeedometer ? 'Mostrar' : 'Ocultar'}
            </button>
          </div>

          {/* UI Themes (Transparente / Rainbow / Natal / Basic) */}
          <div className={`p-3.5 rounded-xl space-y-2.5 ${t.cardSurface}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-800/80 flex items-center justify-center text-amber-300 shrink-0">
                <Palette className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-white text-sm">Tema da Interface</div>
                <div className="text-xs text-white/75">
                  Personalize o visual dos menus e botões
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {UI_THEMES.map((themeOpt) => {
                const active = settings.uiTheme === themeOpt.id;
                return (
                  <button
                    key={themeOpt.id}
                    onClick={() => onUpdate({ uiTheme: themeOpt.id })}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400 border-white text-slate-950 font-bold'
                        : 'bg-black/25 border-white/15 text-white hover:bg-black/40'
                    }`}
                  >
                    <div className="text-xs font-bold">{themeOpt.name}</div>
                    <div className={`text-[10px] mt-0.5 leading-tight ${active ? 'text-slate-800' : 'text-white/65'}`}>
                      {themeOpt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Streamer Key Overlays (PC WASD / Mobile Setas) */}
          <div className="p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-800 flex items-center justify-center text-amber-300 shrink-0">
                <Keyboard className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-white text-sm">Overlays de Teclas (Streamers)</div>
                <div className="text-xs text-emerald-200/80">
                  Mostra onde você aperta ou arrasta na tela durante a live
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {overlayOptions.map((opt) => {
                const active = settings.keyOverlay === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onUpdate({ keyOverlay: opt.id })}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400 border-white text-slate-950 font-bold'
                        : 'bg-emerald-950/80 border-emerald-700 text-emerald-100 hover:bg-emerald-800'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-slate-800' : 'text-emerald-300/75'}`}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fullscreen Toggle */}
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-emerald-900/70 border border-emerald-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-800 flex items-center justify-center text-amber-300 shrink-0">
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </div>
              <div>
                <div className="font-bold text-white text-sm">Tela Cheia</div>
                <div className="text-xs text-emerald-200/80">Expandir o jogo para ocupar toda a tela</div>
              </div>
            </div>
            <button
              onClick={onToggleFullscreen}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                isFullscreen
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-emerald-950 border border-emerald-700 text-emerald-100 hover:bg-emerald-800'
              }`}
            >
              {isFullscreen ? 'Sair' : 'Ativar'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-emerald-900/50 border-t border-emerald-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 border border-amber-300 text-white font-display text-lg tracking-wide cursor-pointer"
          >
            PRONTO
          </button>
        </div>
      </div>
    </div>
  );
};
