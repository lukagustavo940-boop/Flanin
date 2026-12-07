import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Coins,
  Dumbbell,
  Flame,
  Gift,
  KeyRound,
  Layers,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  Minimize2,
  Moon,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Target,
  Timer,
  TreePine,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GAME_MAPS, HudSnapshot, PlayerSaveData } from '../game/types';
import { getUiThemeStyles } from '../game/uiTheme';

interface GameHudProps {
  hud: HudSnapshot;
  saveData: PlayerSaveData;
  isFullscreen: boolean;
  onStartRun: () => void;
  onJump: () => void;
  onPauseToggle: () => void;
  onReturnMenu: () => void;
  onActivateBoard: () => void;
  onActivateHeadstart: () => void;
  onActivateBooster: () => void;
  onReviveWithKeys: () => void;
  onDeclineSaveMe: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenModes: () => void;
  onOpenMaps: () => void;
  onOpenSettings: () => void;
  onOpenUpdates: () => void;
  onOpenShop: (tab?: 'characters' | 'boards' | 'upgrades' | 'missions') => void;
}

function formatStopwatch(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function formatLuckyTimer(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  saveData,
  isFullscreen,
  onStartRun,
  onJump,
  onPauseToggle,
  onReturnMenu,
  onActivateBoard,
  onActivateHeadstart,
  onActivateBooster,
  onReviveWithKeys,
  onDeclineSaveMe,
  onToggleMute,
  onToggleFullscreen,
  onOpenModes,
  onOpenMaps,
  onOpenSettings,
  onOpenUpdates,
  onOpenShop,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const luckyMsRemaining = Math.max(0, (saveData.luckyUntil || 0) - nowMs);
  const isLuckyActive = luckyMsRemaining > 0;

  useEffect(() => {
    if ((saveData.luckyUntil || 0) <= Date.now()) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [saveData.luckyUntil]);

  const formattedScore = String(hud.score).padStart(6, '0');
  const isNoCoin = saveData.gameMode === 'no_coin';
  const isTraining = saveData.gameMode === 'training';
  const activeMap = GAME_MAPS.find((m) => m.id === saveData.selectedMap) || GAME_MAPS[0];
  const theme = getUiThemeStyles(saveData.settings.uiTheme);
  const readyMissionCount = saveData.missions.filter((m) => m.completed && !m.claimed).length;

  if (hud.phase === 'menu') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
        {/* Top Row: Sound + Settings + Missions (left) & Economy (right) */}
        <div className="flex items-start justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleMute}
              aria-label={saveData.muted ? 'Ativar som' : 'Silenciar som'}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer shadow-lg ${theme.primaryBtn}`}
            >
              {saveData.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer shadow-lg ${theme.hudPill}`}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              onClick={onOpenSettings}
              aria-label="Configurações"
              className={`h-11 px-3.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-lg text-sm font-bold whitespace-nowrap ${theme.hudPill}`}
            >
              <Settings className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Configurações</span>
            </button>
            <button
              onClick={() => onOpenShop('missions')}
              className={`h-11 px-3.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-lg text-sm font-bold whitespace-nowrap ${theme.hudPill}`}
            >
              <Target className="w-4 h-4 text-red-400" />
              <span>Missões · x{saveData.baseMultiplier}</span>
              {readyMissionCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[10px] font-bold">
                  {readyMissionCount}
                </span>
              )}
            </button>
            <button
              onClick={onOpenUpdates}
              aria-label="Novidades e Updates"
              className={`h-11 px-3.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-lg text-sm font-bold whitespace-nowrap ${theme.hudPill}`}
            >
              <Megaphone className="w-4 h-4 text-amber-300" />
              <span>Updates</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                0.3
              </span>
            </button>
            {isLuckyActive && (
              <div className="h-11 px-3 rounded-xl bg-amber-400/95 border-2 border-white text-slate-950 flex items-center gap-1.5 shadow-lg text-xs font-black font-mono-num whitespace-nowrap">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>4x LUCKY {formatLuckyTimer(luckyMsRemaining)}</span>
              </div>
            )}
          </div>

          <div className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-2.5 shadow-lg font-mono-num text-sm ${theme.hudPill}`}>
            <span className="flex items-center gap-1.5 text-amber-300 font-bold">
              <Coins className="w-4 h-4" />
              {saveData.totalCoins.toLocaleString('pt-BR')}
            </span>
            <span className="text-white/30">/</span>
            <span className="flex items-center gap-1.5 text-sky-200 font-bold">
              <KeyRound className="w-4 h-4" />
              {saveData.totalKeys.toLocaleString('pt-BR')}
            </span>
            <span className="text-white/30">/</span>
            <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
              <Shield className="w-4 h-4" />
              {saveData.hoverboardsCount.toLocaleString('pt-BR')}
            </span>
          </div>
        </div>

        {/* Center Title Anchor (non-blocking transparent area so tapping anywhere on screen starts!) */}
        <div className="flex flex-col items-center text-center mt-2">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-lg text-amber-200 text-xs font-bold shadow-md mb-2 ${theme.hudSubPill}`}>
            <TreePine className="w-3.5 h-3.5 text-emerald-300" />
            <span>Edição Especial de Natal</span>
            <Snowflake className="w-3.5 h-3.5 text-sky-200" />
          </div>

          <h1 className="font-display text-5xl sm:text-7xl tracking-wider text-amber-300 arcade-stroke hud-text-shadow leading-none">
            FLANIN RUN
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold text-white hud-text-shadow">
            <span className="flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" />
              Recorde: {saveData.highScore.toLocaleString('pt-BR')}
            </span>
            {saveData.noCoinBestTime > 0 && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1 text-emerald-300">
                  <Timer className="w-4 h-4" />
                  No Coin: {formatStopwatch(saveData.noCoinBestTime)}
                </span>
              </>
            )}
            <span>·</span>
            <span>Palavra: {hud.wordTarget.map((l, i) => (hud.wordProgress[i] ? l : '_')).join(' ')}</span>
          </div>
        </div>

        {/* Bottom Action Bar (Transparent tap area above — no opaque "Toque na tela para correr" box!) */}
        <div className="flex flex-col items-center gap-3 pb-2">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onOpenShop('characters')}
              className={`px-6 py-3 rounded-xl text-base font-display tracking-wide flex items-center gap-2.5 cursor-pointer whitespace-nowrap shadow-xl ${theme.primaryBtn}`}
            >
              <ShoppingBag className="w-5 h-5 text-amber-300" />
              <span>MY SHOP</span>
              {saveData.mysteryBoxesCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-xs font-bold font-mono-num">
                  {saveData.mysteryBoxesCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenMaps}
              className={`px-5 py-3 rounded-xl text-base font-display tracking-wide flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-xl transition-colors ${theme.accentBtn}`}
            >
              <MapIcon className="w-5 h-5 text-amber-300" />
              <span>MAPAS · {activeMap.name.toUpperCase()}</span>
            </button>

            <button
              onClick={onOpenModes}
              className={`px-6 py-3 rounded-xl text-base font-display tracking-wide flex items-center gap-2.5 cursor-pointer whitespace-nowrap shadow-xl transition-colors ${
                isNoCoin
                  ? 'bg-red-700 hover:bg-red-600 border-2 border-white text-white'
                  : isTraining
                  ? 'bg-sky-700 hover:bg-sky-600 border-2 border-amber-300 text-white'
                  : theme.secondaryBtn
              }`}
            >
              <Layers className="w-5 h-5 text-amber-300" />
              <span>
                MODOS · {isNoCoin ? 'NO COIN' : isTraining ? 'TREINO' : 'YES COIN'}
              </span>
            </button>
          </div>

          <div className="text-xs text-white/95 font-semibold hud-text-shadow text-center">
            {isNoCoin
              ? 'curtiu o jogo, fale sua ideia nos comentários do tiktok'
              : isTraining
              ? 'Modo Treino · 3 fileiras e barreiras brancas'
              : 'siga no tiktok @flanin0'}
          </div>
        </div>
      </div>
    );
  }

  // Active Playing / Paused / Crash Prompt / Game Over HUD (Christmas Theme)
  const powerupBars = [
    { key: 'jetpack', label: 'Jetpack', val: hud.activePowerups.jetpack, color: 'bg-red-500', icon: <Rocket className="w-3.5 h-3.5" /> },
    { key: 'sneakers', label: 'Super Tênis', val: hud.activePowerups.sneakers, color: 'bg-amber-400', icon: <Zap className="w-3.5 h-3.5" /> },
    { key: 'magnet', label: 'Ímã', val: hud.activePowerups.magnet, color: 'bg-rose-500', icon: <Magnet className="w-3.5 h-3.5" /> },
    { key: 'multiplier', label: '2x Pontos', val: hud.activePowerups.multiplier, color: 'bg-sky-300', icon: <Star className="w-3.5 h-3.5" /> },
    { key: 'hoverboard', label: 'Prancha', val: hud.activePowerups.hoverboard, color: 'bg-emerald-400', icon: <Shield className="w-3.5 h-3.5" /> },
  ].filter((p) => p.val > 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar: Pause + Mute + No Coin Stopwatch (left) & Score / Coins / Rival (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              onClick={onPauseToggle}
              aria-label="Pausar jogo"
              className="w-11 h-11 rounded-xl bg-red-700 hover:bg-red-600 border-2 border-amber-200 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Pause className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={onToggleMute}
              aria-label={saveData.muted ? 'Ativar som' : 'Silenciar som'}
              className="w-11 h-11 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 border-2 border-amber-300/70 text-amber-100 flex items-center justify-center shadow-lg cursor-pointer"
            >
              {saveData.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              className="w-11 h-11 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 border-2 border-amber-300/70 text-amber-100 flex items-center justify-center shadow-lg cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>

            {/* Training Mode indicator */}
            {hud.gameMode === 'training' && (
              <div className={`h-11 px-3.5 rounded-xl flex items-center gap-2 shadow-lg font-bold text-xs uppercase ${theme.hudPill}`}>
                <Dumbbell className="w-4 h-4 text-sky-300" />
                <span>Treino</span>
              </div>
            )}

            {/* No Coin Mode Stopwatch right beside the Pause menu */}
            {hud.gameMode === 'no_coin' && (
              <div
                className={`h-11 px-3.5 rounded-xl border-2 flex items-center gap-2 shadow-lg font-mono-num ${
                  hud.noCoinPaused
                    ? 'bg-red-900/95 border-red-300 text-white'
                    : 'bg-emerald-950/95 border-amber-300 text-amber-200'
                }`}
              >
                <Timer className={`w-4 h-4 shrink-0 ${hud.noCoinPaused ? 'text-red-200' : 'text-emerald-300'}`} />
                <span className="text-base font-extrabold tracking-tight">
                  {formatStopwatch(hud.noCoinElapsed)}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    hud.noCoinPaused ? 'bg-red-700 text-amber-200' : 'bg-emerald-800 text-emerald-200'
                  }`}
                >
                  {hud.noCoinPaused ? 'Pausado (Moeda!)' : 'No Coin'}
                </span>
              </div>
            )}
          </div>

          {/* Daily Word Hunt Letters & Active Climate */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              {hud.wordTarget.map((letter, idx) => (
                <div
                  key={idx}
                  className={`w-7 h-7 rounded-md flex items-center justify-center font-display text-sm border-2 ${
                    hud.wordProgress[idx]
                      ? 'bg-amber-400 border-white text-slate-950'
                      : 'bg-emerald-950/85 border-emerald-700 text-emerald-200'
                  }`}
                >
                  {letter}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 px-2.5 h-7 rounded-md bg-emerald-950/85 border border-amber-300/40 text-xs font-bold text-white">
              {hud.weather === 'night' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-sky-300" />
                  <span>Noite</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span>Dia</span>
                </>
              )}
              {saveData.settings.showSpeedometer && (
                <>
                  <span className="text-emerald-600">·</span>
                  <span className="font-mono-num">{hud.distanceMeters}m</span>
                  <span className="text-emerald-600">·</span>
                  <span className="font-mono-num text-amber-200">{hud.speedKmh} km/h</span>
                </>
              )}
            </div>
          </div>

          {/* Santa Danger Alert */}
          {hud.stumbleWarning && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700/95 border border-amber-300 text-white text-xs font-bold shadow-lg">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
              Papai Noel na cola! Não tropece!
            </div>
          )}
        </div>

        {/* Top-Right Score & Coins (Christmas Styled) */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2.5 bg-emerald-950/90 border-2 border-amber-300/65 rounded-xl px-3.5 py-2 shadow-lg">
            <div className="flex items-center gap-1 text-amber-300 font-display text-xl sm:text-2xl">
              <Star className="w-5 h-5 fill-amber-300 text-amber-300" />
              <span>x{hud.effectiveMultiplier}</span>
            </div>
            <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-white tracking-wider">
              {formattedScore}
            </div>
          </div>

          <div className="flex items-center gap-3 bg-red-950/90 border border-amber-300/50 rounded-xl px-3 py-1.5 shadow font-mono-num text-sm font-bold">
            <span className="flex items-center gap-1.5 text-amber-300">
              <Coins className="w-4 h-4" />
              {hud.runCoins}
            </span>
            <span className="text-red-700">·</span>
            <span className="flex items-center gap-1 text-sky-200">
              <KeyRound className="w-3.5 h-3.5" />
              {saveData.totalKeys + hud.runKeys}
            </span>
          </div>

          {/* Next Rival Marker */}
          <div className="bg-emerald-950/90 border border-emerald-700 rounded-xl px-3 py-1.5 text-right shadow">
            <div className="text-[11px] font-bold text-amber-300">Próximo: {hud.nextRivalName}</div>
            <div className="font-mono-num text-xs font-bold text-white">
              Faltam {hud.nextRivalScore.toLocaleString('pt-BR')}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Headstart/Booster + Active Powerup Bars (left) & Hoverboard Trigger (right) */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          {/* Active Power-Up Progress Bars */}
          <div className="flex flex-col gap-1.5 w-44">
            {powerupBars.map((p) => (
              <div
                key={p.key}
                className="flex items-center gap-2 bg-emerald-950/90 border border-amber-300/40 rounded-lg px-2.5 py-1.5"
              >
                <span className="text-amber-200 shrink-0">{p.icon}</span>
                <div className="flex-1">
                  <div className="text-[11px] font-bold text-white leading-none mb-1">{p.label}</div>
                  <div className="h-1.5 w-full rounded-full bg-emerald-900 overflow-hidden">
                    <div className={`h-full ${p.color}`} style={{ width: `${Math.round(p.val * 100)}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Early-Run Score Booster & Headstart Buttons */}
          <div className="pointer-events-auto flex items-center gap-2.5">
            {hud.canUseBooster && (
              <button
                onClick={onActivateBooster}
                className="w-14 h-14 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-2 border-amber-200 shadow-xl flex flex-col items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
                title="Ativar Impulso +5x"
              >
                <Star className="w-5 h-5 fill-amber-300 text-amber-300" />
                <span className="text-[11px] font-display leading-none mt-0.5">+5 ({saveData.boostersCount})</span>
              </button>
            )}
            {hud.canUseHeadstart && (
              <button
                onClick={onActivateHeadstart}
                className="w-14 h-14 rounded-xl bg-red-600 hover:bg-red-500 border-2 border-amber-200 shadow-xl flex flex-col items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
                title="Ativar Vantagem Inicial"
              >
                <Flame className="w-5 h-5 fill-amber-300 text-amber-300" />
                <span className="text-[10px] font-bold leading-none mt-0.5">{saveData.headstartsCount}x</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom-Right Train Jump + Hoverboard Buttons */}
        {hud.phase === 'playing' && (
          <div className="pointer-events-auto flex flex-col items-end gap-2.5">
            {hud.isOnTrain && (
              <button
                onClick={onJump}
                className="px-4 py-3 rounded-2xl border-2 border-white bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xl flex items-center gap-2 font-bold text-sm active:scale-95 transition-transform cursor-pointer"
              >
                <ArrowUp className="w-5 h-5" />
                <span className="whitespace-nowrap">Pular no Trem</span>
              </button>
            )}

            <button
              disabled={saveData.hoverboardsCount <= 0 || hud.activePowerups.hoverboard > 0 || hud.activePowerups.hoverboardCooldown > 0}
              onClick={onActivateBoard}
              className={`px-4 py-3 rounded-2xl border-2 shadow-xl flex items-center gap-2 font-bold text-sm transition-all cursor-pointer ${
                hud.activePowerups.hoverboard > 0
                  ? 'bg-emerald-500 border-white text-slate-950'
                  : hud.activePowerups.hoverboardCooldown > 0
                  ? 'bg-emerald-950/90 border-emerald-800 text-emerald-400 cursor-not-allowed'
                  : saveData.hoverboardsCount > 0
                  ? 'bg-red-700 hover:bg-red-600 border-amber-200 text-white active:scale-95'
                  : 'bg-emerald-950/90 border-emerald-800 text-emerald-500 cursor-not-allowed'
              }`}
            >
              <Shield className="w-5 h-5 text-amber-300" />
              <span className="whitespace-nowrap">
                {hud.activePowerups.hoverboard > 0
                  ? 'Prancha Ativa'
                  : hud.activePowerups.hoverboardCooldown > 0
                  ? `Recarga ${hud.activePowerups.hoverboardCooldown.toFixed(1)}s`
                  : `Prancha (${saveData.hoverboardsCount})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Pause Modal (Christmas Styled) */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-emerald-950 border-2 border-red-500 p-6 text-center space-y-5 shadow-2xl">
            <div className="flex items-center justify-center gap-2 text-amber-300">
              <Snowflake className="w-5 h-5" />
              <h2 className="font-display text-3xl">Pause</h2>
              <Snowflake className="w-5 h-5" />
            </div>

            <div className="p-3 rounded-xl bg-emerald-900/70 border border-emerald-700 text-sm text-emerald-100 font-mono-num space-y-1">
              <div>
                Pontuação: <strong className="text-white">{hud.score.toLocaleString('pt-BR')}</strong> · Moedas:{' '}
                <strong className="text-amber-300">{hud.runCoins}</strong>
              </div>
              {hud.gameMode === 'no_coin' && (
                <div className={hud.noCoinPaused ? 'text-red-300 font-bold' : 'text-emerald-300 font-bold'}>
                  No Coin: {formatStopwatch(hud.noCoinElapsed)} {hud.noCoinPaused ? '(Pausado por moeda)' : '(Ativo)'}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={onPauseToggle}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Continuar Corrida
              </button>
              <button
                onClick={onStartRun}
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Reiniciar
              </button>
              <button
                onClick={onReturnMenu}
                className="w-full py-3 rounded-xl bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 text-white font-bold cursor-pointer"
              >
                Voltar ao Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Me! Key Revive Countdown (Christmas Styled) */}
      {hud.phase === 'crash_prompt' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-red-950 border-2 border-amber-300 p-6 text-center space-y-5 shadow-2xl">
            <div className="flex items-center justify-center gap-2 font-display text-3xl text-amber-300">
              <Gift className="w-6 h-6" />
              <span>ME SALVA!</span>
            </div>
            <p className="text-sm text-amber-100">{hud.crashReason}</p>
            <div className="font-mono-num text-4xl font-extrabold text-white">
              {Math.ceil(hud.saveMeTimer)}s
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={onReviveWithKeys}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display text-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-5 h-5" />
                REVIVER ({hud.saveMeCost} {hud.saveMeCost === 1 ? 'Chave' : 'Chaves'})
              </button>
              <button
                onClick={onDeclineSaveMe}
                className="w-full py-2.5 rounded-xl bg-red-900 hover:bg-red-800 text-amber-100 text-sm font-bold cursor-pointer"
              >
                Encerrar Corrida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Summary (Christmas Styled) */}
      {hud.phase === 'gameover' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="w-full max-w-md rounded-2xl bg-emerald-950 border-2 border-red-500 p-6 space-y-5 shadow-2xl text-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-300">
                <Snowflake className="w-3.5 h-3.5" />
                <span>{hud.crashReason || 'Fim da Corrida'}</span>
              </div>
              <h2 className="font-display text-4xl text-amber-300 mt-1">FIM DE JOGO</h2>
            </div>

            <div className="p-4 rounded-xl bg-red-950/80 border border-amber-400/50 space-y-2">
              <div className="text-xs text-amber-200">Pontuação Final</div>
              <div className="font-mono-num text-4xl font-extrabold text-white">
                {hud.score.toLocaleString('pt-BR')}
              </div>

              {hud.gameMode === 'no_coin' && (
                <div className="text-xs font-mono-num font-bold text-emerald-300 flex items-center justify-center gap-1.5">
                  <Timer className="w-3.5 h-3.5" />
                  <span>
                    Cronômetro No Coin: {formatStopwatch(hud.noCoinElapsed)}
                    {hud.noCoinPaused ? ' (Pausado ao tocar moeda)' : ' (Sem moedas!)'}
                  </span>
                </div>
              )}

              {hud.score >= saveData.highScore && hud.score > 0 && (
                <div className="text-xs font-bold text-emerald-300 flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  Novo Recorde Pessoal!
                </div>
              )}

              <div className="pt-2 border-t border-red-800/80 flex items-center justify-around text-sm font-mono-num">
                <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <Coins className="w-4 h-4" /> +{hud.runCoins}
                </span>
                <span className="flex items-center gap-1.5 text-sky-200 font-bold">
                  <KeyRound className="w-4 h-4" /> +{hud.runKeys}
                </span>
                <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                  <Gift className="w-4 h-4" /> +{hud.runBoxes}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onReturnMenu}
                className="flex-1 py-3 rounded-xl bg-red-900 hover:bg-red-800 border border-amber-300/40 text-white font-bold cursor-pointer"
              >
                Menu & Loja
              </button>
              <button
                onClick={onStartRun}
                className="flex-[1.4] py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display text-xl cursor-pointer"
              >
                CORRER DE NOVO
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
