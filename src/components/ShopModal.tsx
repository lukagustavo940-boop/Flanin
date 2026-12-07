import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Flame,
  Gift,
  KeyRound,
  Magnet,
  Rocket,
  RotateCw,
  Shield,
  Snowflake,
  Sparkles,
  Star,
  Target,
  Ticket,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  getUpgradeCost,
} from '../game/saveData';
import {
  AlienBoxResult,
  CodeRedeemResult,
  HOVERBOARD_PRESETS,
  MYSTERY_ROULETTE_SLICES,
  PlayerSaveData,
  RouletteSpinResult,
  SURFER_CHARACTERS,
  UpgradeLevels,
} from '../game/types';
import { getUiThemeStyles } from '../game/uiTheme';

interface ShopModalProps {
  saveData: PlayerSaveData;
  initialTab?: 'characters' | 'boards' | 'upgrades' | 'missions' | 'codes';
  onClose: () => void;
  onSelectCharacter: (id: string) => void;
  onBuyCharacter: (id: string) => void;
  onSelectBoard: (id: string) => void;
  onBuyBoard: (id: string) => void;
  onBuyUpgrade: (key: keyof UpgradeLevels) => void;
  onBuyDoubleCoins: () => void;
  onBuyQuadPoints: () => void;
  onBuyConsumable: (kind: 'hoverboard' | 'headstart' | 'booster' | 'box') => void;
  onOpenAlienBox: () => AlienBoxResult | null;
  onStartMysteryRoulette: () => RouletteSpinResult | null;
  onClaimRoulettePrize: (result: RouletteSpinResult) => void;
  onClaimMission: (missionId: string) => void;
  onRedeemCode: (code: string) => CodeRedeemResult;
}

function polarToCartesian(radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: radius * Math.cos(rad),
    y: radius * Math.sin(rad),
  };
}

function buildSlicePath(radius: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(radius, endAngle);
  const end = polarToCartesian(radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M 0 0 L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  saveData,
  initialTab = 'characters',
  onClose,
  onSelectCharacter,
  onBuyCharacter,
  onSelectBoard,
  onBuyBoard,
  onBuyUpgrade,
  onBuyDoubleCoins,
  onBuyQuadPoints,
  onBuyConsumable,
  onOpenAlienBox,
  onStartMysteryRoulette,
  onClaimRoulettePrize,
  onClaimMission,
  onRedeemCode,
}) => {
  const [tab, setTab] = useState<'characters' | 'boards' | 'upgrades' | 'missions' | 'codes'>(initialTab);
  const theme = getUiThemeStyles(saveData.settings.uiTheme);
  const readyMissionsCount = saveData.missions.filter((m) => m.completed && !m.claimed).length;
  const [wheelAngle, setWheelAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [boxReward, setBoxReward] = useState<RouletteSpinResult | null>(null);
  const [alienResult, setAlienResult] = useState<AlienBoxResult | null>(null);
  const [isOpeningAlien, setIsOpeningAlien] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeResult, setCodeResult] = useState<CodeRedeemResult | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const luckyMsRemaining = Math.max(0, (saveData.luckyUntil || 0) - nowMs);
  const isLuckyActive = luckyMsRemaining > 0;
  const luckyMinutes = Math.floor(Math.ceil(luckyMsRemaining / 1000) / 60);
  const luckySeconds = Math.ceil(luckyMsRemaining / 1000) % 60;
  const luckyTimerLabel = `${String(luckyMinutes).padStart(2, '0')}:${String(luckySeconds).padStart(2, '0')}`;
  const yutaniChanceLabel = isLuckyActive ? '13%' : '3%';
  const yutaniCoinChanceLabel = isLuckyActive ? '87%' : '97%';
  const boombotChanceLabel = isLuckyActive ? '10,5%' : '0,5%';
  const boombotCoinChanceLabel = isLuckyActive ? '89,5%' : '99,5%';

  useEffect(() => {
    if ((saveData.luckyUntil || 0) <= Date.now()) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [saveData.luckyUntil]);

  const pendingResultRef = useRef<RouletteSpinResult | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const alienTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
      if (alienTimerRef.current !== null) {
        window.clearTimeout(alienTimerRef.current);
      }
      if (pendingResultRef.current) {
        onClaimRoulettePrize(pendingResultRef.current);
        pendingResultRef.current = null;
      }
    };
  }, [onClaimRoulettePrize]);

  const upgradeItems: {
    key: keyof UpgradeLevels;
    name: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      key: 'multiplier',
      name: 'Upgrade de Pontos (2x)',
      desc: 'Estende o multiplicador 2x de pontos durante a corrida',
      icon: <Star className="w-5 h-5 text-sky-400" />,
      accent: 'bg-sky-500',
    },
    {
      key: 'magnet',
      name: 'Upgrade de Ímã',
      desc: 'Puxa todas as moedas das três faixas por mais tempo',
      icon: <Magnet className="w-5 h-5 text-red-400" />,
      accent: 'bg-red-500',
    },
    {
      key: 'sneakers',
      name: 'Botas c/ Ímã na Sola',
      desc: 'Ao pular passando por cima das moedas na faixa, a sola coleta automaticamente',
      icon: <Zap className="w-5 h-5 text-amber-400" />,
      accent: 'bg-amber-500',
    },
    {
      key: 'jetpack',
      name: 'Jetpack',
      desc: 'Mais tempo voando acima dos trens coletando moedas',
      icon: <Rocket className="w-5 h-5 text-rose-400" />,
      accent: 'bg-rose-500',
    },
  ];

  const handleSpinRoulette = () => {
    if (isSpinning || saveData.mysteryBoxesCount <= 0) return;
    const res = onStartMysteryRoulette();
    if (!res) return;

    setBoxReward(null);
    setIsSpinning(true);
    pendingResultRef.current = res;

    let startAngle = 0;
    for (let i = 0; i < res.sliceIndex; i++) {
      startAngle += MYSTERY_ROULETTE_SLICES[i].visualAngle;
    }
    const sliceAngle = MYSTERY_ROULETTE_SLICES[res.sliceIndex].visualAngle;
    const sliceCenter = startAngle + sliceAngle / 2;
    const maxJitter = Math.max(4, sliceAngle * 0.25);
    const jitter = (Math.random() - 0.5) * maxJitter * 2;
    const desiredMod = (((360 - sliceCenter + jitter) % 360) + 360) % 360;
    const currentMod = ((wheelAngle % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const nextAngle = wheelAngle + 5 * 360 + deltaMod;
    setWheelAngle(nextAngle);

    spinTimerRef.current = window.setTimeout(() => {
      spinTimerRef.current = null;
      const claimed = pendingResultRef.current;
      pendingResultRef.current = null;
      if (claimed) {
        onClaimRoulettePrize(claimed);
        setBoxReward(claimed);
      }
      setIsSpinning(false);
    }, 3100);
  };

  const canOpenAlienBox = saveData.yutaniTokensCount > 0 || saveData.totalCoins >= 670;

  const handleTriggerAlienBox = () => {
    if (isOpeningAlien || !canOpenAlienBox) return;
    setAlienResult(null);
    setIsOpeningAlien(true);

    alienTimerRef.current = window.setTimeout(() => {
      alienTimerRef.current = null;
      const res = onOpenAlienBox();
      setAlienResult(res);
      setIsOpeningAlien(false);
    }, 650);
  };

  // Secret board "La Gold" never appears in the shop until unlocked by 100k run score!
  const visibleBoards = HOVERBOARD_PRESETS.filter(
    (b) => !b.secret || saveData.unlockedBoards.includes(b.id),
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl overflow-hidden ${theme.modalShell}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between gap-3 px-4 sm:px-6 py-4 shrink-0 ${theme.modalHeader}`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-2 shrink-0">
              <Snowflake className={`w-5 h-5 shrink-0 ${theme.modalTitle}`} />
              <h2 className={`font-display text-2xl tracking-wide ${theme.modalTitle}`}>MY SHOP</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm font-mono-num">
              <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Coins className="w-4 h-4 shrink-0" />
                {saveData.totalCoins.toLocaleString('pt-BR')}
              </span>
              <span className="flex items-center gap-1.5 text-sky-200 font-bold">
                <KeyRound className="w-4 h-4 shrink-0" />
                {saveData.totalKeys.toLocaleString('pt-BR')}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Fechar loja"
            title="Fechar loja"
            className="w-10 h-10 shrink-0 rounded-xl bg-red-700 hover:bg-red-600 border-2 border-amber-300/80 text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className={`flex items-center gap-2 px-6 py-3 border-b overflow-x-auto ${theme.cardSurface}`}>
          <button
            onClick={() => setTab('characters')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'characters'
                ? 'bg-amber-400 text-slate-950'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            <User className="w-4 h-4" />
            Skins
          </button>
          <button
            onClick={() => setTab('boards')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'boards'
                ? 'bg-red-500 text-white'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            <Shield className="w-4 h-4" />
            Pranchas
          </button>
          <button
            onClick={() => setTab('upgrades')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'upgrades'
                ? 'bg-emerald-400 text-slate-950'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Upgrades & Acessórios
          </button>
          <button
            onClick={() => setTab('missions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'missions'
                ? 'bg-amber-300 text-slate-950'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Missões (x{saveData.baseMultiplier})</span>
            {readyMissionsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[11px] font-mono-num font-black leading-none">
                {readyMissionsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('codes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === 'codes'
                ? 'bg-red-500 text-white'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            <Ticket className="w-4 h-4" />
            Códigos
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'characters' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SURFER_CHARACTERS.map((char) => {
                const unlocked = saveData.unlockedCharacters.includes(char.id);
                const selected = saveData.selectedCharacter === char.id;
                const canAfford = saveData.totalCoins >= char.price;
                const isFlanbot = char.id === 'flanbot';
                const isYutaniBox = char.unlockSource === 'yutani_box';

                return (
                  <div
                    key={char.id}
                    className={`flex items-center justify-between gap-4 p-4 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-slate-800 border-amber-400'
                        : 'bg-slate-950/60 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-12 h-12 rounded-xl shrink-0 border-2 border-white/20 flex items-center justify-center font-display text-lg text-slate-950 shadow-inner"
                        style={{
                          background: isFlanbot
                            ? 'linear-gradient(135deg, #f43f5e, #facc15, #22c55e, #38bdf8, #a855f7)'
                            : `linear-gradient(135deg, ${char.hoodieColor} 55%, ${char.hoodieAccent} 100%)`,
                        }}
                      >
                        {char.backTag.slice(0, 3)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{char.name}</div>
                        <div className="text-xs text-slate-400 truncate">{char.tagline}</div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        onClick={() => onSelectCharacter(char.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-emerald-500 text-slate-950 flex items-center gap-1'
                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Equipado
                          </>
                        ) : (
                          'Selecionar'
                        )}
                      </button>
                    ) : isYutaniBox ? (
                      <button
                        onClick={() => setTab('upgrades')}
                        className="px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors cursor-pointer"
                      >
                        <span>👽</span>
                        {saveData.yutaniTokensCount > 0
                          ? `Tokens (${saveData.yutaniTokensCount})`
                          : `Caixa (${yutaniChanceLabel})`}
                      </button>
                    ) : char.mysteryOnly ? (
                      <button
                        onClick={() => setTab('upgrades')}
                        className="px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 bg-purple-500 hover:bg-purple-400 text-white transition-colors cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        Roleta ({boombotChanceLabel})
                      </button>
                    ) : (
                      <button
                        disabled={!canAfford}
                        onClick={() => onBuyCharacter(char.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                        {char.price}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'boards' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <div>
                  <div className="font-bold text-white">Estoque de Pranchas Hoverboard</div>
                  <div className="text-xs text-slate-400">
                    Toque 3 vezes na tela ou aperte Espaço na corrida para ativar escudo contra colisões (30s)
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num text-lg font-bold text-sky-300">
                    {saveData.hoverboardsCount.toLocaleString('pt-BR')}x
                  </span>
                  <button
                    disabled={saveData.totalCoins < 300}
                    onClick={() => onBuyConsumable('hoverboard')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      saveData.totalCoins >= 300
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    Comprar 1 (300)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleBoards.map((board) => {
                  const unlocked = saveData.unlockedBoards.includes(board.id);
                  const selected = saveData.selectedBoard === board.id;
                  const canAfford = saveData.totalCoins >= board.price;
                  const isLaGold = board.id === 'la_gold';

                  return (
                    <div
                      key={board.id}
                      className={`flex items-center justify-between gap-4 p-4 rounded-xl border ${
                        isLaGold
                          ? 'bg-amber-950/60 border-amber-300'
                          : selected
                          ? 'bg-slate-800 border-sky-400'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-12 h-7 rounded-full shrink-0 border-2 border-white/40 shadow"
                          style={{
                            background: isLaGold
                              ? 'linear-gradient(90deg, #facc15, #fef08a, #bae6fd, #facc15)'
                              : `linear-gradient(90deg, ${board.primaryColor}, ${board.secondaryColor})`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate flex items-center gap-1.5">
                            <span>{board.name}</span>
                            {isLaGold && <span className="text-xs text-sky-300">💎</span>}
                          </div>
                          <div className="text-xs text-slate-400 truncate">{board.desc}</div>
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          onClick={() => onSelectBoard(board.id)}
                          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                            selected
                              ? 'bg-emerald-500 text-slate-950 flex items-center gap-1'
                              : 'bg-slate-700 hover:bg-slate-600 text-white'
                          }`}
                        >
                          {selected ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Ativa
                            </>
                          ) : (
                            'Equipar'
                          )}
                        </button>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => onBuyBoard(board.id)}
                          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {board.price}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="space-y-5">
              {isLuckyActive && (
                <div className="p-3.5 rounded-2xl bg-amber-400/20 border-2 border-amber-300 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-amber-200 text-xs sm:text-sm font-bold">
                    <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
                    <span>
                      4x LUCKY ATIVO: +10% de chance na Roleta Boombot ({boombotChanceLabel}) e na Caixa Yutani ({yutaniChanceLabel})!
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-mono-num text-xs font-black">
                    {luckyTimerLabel}
                  </span>
                </div>
              )}
              {/* Dobro Coin Permanent Shop Item (5000 coins) */}
              <div className="p-4 rounded-2xl bg-amber-950/60 border-2 border-amber-400/80 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-display text-xl shadow">
                    2x
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg text-amber-300">DOBRO COIN</div>
                    <div className="text-xs text-amber-100/85">
                      Cada moeda pega na pista vale 2 moedas e o dobro de pontos de moeda para sempre!
                    </div>
                  </div>
                </div>
                {saveData.doubleCoins ? (
                  <span className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1 shrink-0">
                    <Check className="w-4 h-4" />
                    Adquirido
                  </span>
                ) : (
                  <button
                    disabled={saveData.totalCoins < 5000}
                    onClick={onBuyDoubleCoins}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      saveData.totalCoins >= 5000
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    5.000
                  </button>
                )}
              </div>

              {/* Pontos 4x Permanent Start Multiplier (6900 coins) */}
              <div className="p-4 rounded-2xl bg-sky-950/60 border-2 border-sky-400/80 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-sky-400 text-slate-950 flex items-center justify-center shrink-0 font-display text-xl shadow">
                    4x
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg text-sky-300">PONTOS 4x</div>
                    <div className="text-xs text-sky-100/85">
                      Comece e reinicie todas as corridas já com 4x nos pontos desde o início!
                    </div>
                  </div>
                </div>
                {saveData.quadPoints ? (
                  <span className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1 shrink-0">
                    <Check className="w-4 h-4" />
                    Adquirido
                  </span>
                ) : (
                  <button
                    disabled={saveData.totalCoins < 6900}
                    onClick={onBuyQuadPoints}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      saveData.totalCoins >= 6900
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    6.900
                  </button>
                )}
              </div>

              {/* Yutani Alien Box (670 coins or 1 Token Yutani: 3% + 10% w/ 4x Lucky) */}
              <div className="p-5 rounded-2xl bg-slate-950/85 border-2 border-cyan-400/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-cyan-950 border-2 border-cyan-400 flex items-center justify-center text-3xl shrink-0 shadow-lg ${
                      isOpeningAlien ? 'animate-bounce' : ''
                    }`}
                  >
                    👽
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-cyan-300 tracking-wide">
                        CAIXA ALIEN DA YUTANI
                      </h3>
                      {saveData.yutaniTokensCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-amber-400/25 border border-amber-300/60 text-amber-200 text-[11px] font-bold font-mono-num">
                          {saveData.yutaniTokensCount} {saveData.yutaniTokensCount === 1 ? 'Token' : 'Tokens'}
                        </span>
                      )}
                      {saveData.unlockedCharacters.includes('yutani') && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                          Yutani Desbloqueada
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-cyan-300">{yutaniChanceLabel} de chance</strong>{isLuckyActive ? ' (4x Lucky +10%)' : ''} de vir o <strong className="text-white">Token Yutani 👽</strong> e desbloquear a personagem, e <strong className="text-amber-300">{yutaniCoinChanceLabel}</strong> de vir <strong className="text-white">200 moedas</strong>.
                    </p>
                    {alienResult && (
                      <div className="mt-2 p-2.5 rounded-lg bg-cyan-950/90 border border-cyan-400 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-xs text-amber-300">{alienResult.label}</div>
                          <div className="text-[11px] text-slate-200">{alienResult.detail}</div>
                        </div>
                        <button
                          onClick={() => setAlienResult(null)}
                          className="px-2.5 py-1 rounded bg-cyan-500 text-slate-950 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          OK
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  disabled={isOpeningAlien || !canOpenAlienBox}
                  onClick={handleTriggerAlienBox}
                  className={`px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    !isOpeningAlien && canOpenAlienBox
                      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  {isOpeningAlien
                    ? 'Abrindo...'
                    : saveData.yutaniTokensCount > 0
                    ? `Abrir (1 Token · ${saveData.yutaniTokensCount})`
                    : 'Abrir Caixa (670)'}
                </button>
              </div>

              {/* Mystery Box Roulette Section (Flanbot 0.5%) */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-purple-500/40 flex flex-col md:flex-row items-center gap-6">
                {/* Interactive 5-Slice Wheel */}
                <div className="relative w-56 h-56 shrink-0 flex items-center justify-center">
                  {/* Top Pointer Triangle */}
                  <div
                    className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-md"
                  />

                  <div
                    className="w-52 h-52 rounded-full border-4 border-white/25 shadow-2xl overflow-hidden"
                    style={{
                      transform: `rotate(${wheelAngle}deg)`,
                      transition: 'transform 3.1s cubic-bezier(0.12, 0.86, 0.18, 1)',
                    }}
                  >
                    <svg viewBox="-120 -120 240 240" className="w-full h-full">
                      <defs>
                        <linearGradient id="flanbotRainbowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#f43f5e" />
                          <stop offset="35%" stopColor="#facc15" />
                          <stop offset="70%" stopColor="#22c55e" />
                          <stop offset="100%" stopColor="#38bdf8" />
                        </linearGradient>
                      </defs>
                      {(() => {
                        let cursor = 0;
                        return MYSTERY_ROULETTE_SLICES.map((slice) => {
                          const start = cursor;
                          const end = start + slice.visualAngle;
                          const mid = start + slice.visualAngle / 2;
                          cursor = end;
                          const textPos = polarToCartesian(slice.id === 'flanbot' ? 80 : 74, mid);
                          const fill = slice.id === 'flanbot' ? 'url(#flanbotRainbowGrad)' : slice.color;
                          return (
                            <g key={slice.id}>
                              <path
                                d={buildSlicePath(118, start, end)}
                                fill={fill}
                                stroke="#0f172a"
                                strokeWidth="2.5"
                              />
                              <text
                                x={textPos.x}
                                y={textPos.y}
                                fill={slice.id === 'flanbot' ? '#090d16' : '#ffffff'}
                                fontSize={slice.id === 'flanbot' ? '10.5' : '15'}
                                fontWeight="900"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${mid}, ${textPos.x}, ${textPos.y})`}
                              >
                                {slice.shortLabel}
                              </text>
                            </g>
                          );
                        });
                      })()}
                      <circle cx="0" cy="0" r="22" fill="#0f172a" stroke="#facc15" strokeWidth="3" />
                      <text
                        x="0"
                        y="1"
                        fill="#facc15"
                        fontSize="11"
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        BOT
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Roulette Info & Controls */}
                <div className="flex-1 w-full space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Gift className="w-5 h-5 text-purple-400" />
                      <h3 className="font-display text-xl text-white tracking-wide">
                        ROLETA DA CAIXA MISTERIOSA
                      </h3>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-purple-300">
                      {saveData.mysteryBoxesCount} {saveData.mysteryBoxesCount === 1 ? 'Caixa' : 'Caixas'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Gire a roleta com suas Caixas Misteriosas: <strong className="text-amber-300">{boombotChanceLabel} de chance</strong>{isLuckyActive ? ' (4x Lucky +10%)' : ''} de ganhar o robô arco-íris <strong className="text-white">Flanbot</strong> e <strong className="text-sky-300">{boombotCoinChanceLabel}</strong> em prêmios de <strong className="text-white">100, 200, 500 ou 1.000 moedas</strong>.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      disabled={isSpinning || saveData.mysteryBoxesCount <= 0}
                      onClick={handleSpinRoulette}
                      className={`flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        !isSpinning && saveData.mysteryBoxesCount > 0
                          ? 'bg-purple-500 hover:bg-purple-400 text-white'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                      {isSpinning ? 'Girando...' : 'Girar Roleta (1 Caixa)'}
                    </button>

                    <button
                      disabled={isSpinning || saveData.totalCoins < 500}
                      onClick={() => onBuyConsumable('box')}
                      className={`py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                        !isSpinning && saveData.totalCoins >= 500
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      Comprar Caixa (500)
                    </button>
                  </div>

                  {boxReward && (
                    <div className="p-3.5 rounded-xl bg-purple-950/90 border border-purple-400 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-display text-lg text-amber-300 leading-tight">
                          {boxReward.label}
                        </div>
                        <div className="text-xs text-slate-200 mt-0.5">{boxReward.detail}</div>
                      </div>
                      <button
                        onClick={() => setBoxReward(null)}
                        className="px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Run Consumables (Acessórios de Ajuda) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-bold text-white text-sm">
                      <Flame className="w-4 h-4 text-orange-400" />
                      Vantagem Inicial ({saveData.headstartsCount})
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Dispara no foguete nos primeiros segundos da corrida
                    </p>
                  </div>
                  <button
                    disabled={saveData.totalCoins < 400}
                    onClick={() => onBuyConsumable('headstart')}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      saveData.totalCoins >= 400
                        ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    Comprar (400)
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-bold text-white text-sm">
                      <Star className="w-4 h-4 text-sky-400" />
                      Impulso +5x ({saveData.boostersCount})
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Soma +5 ao multiplicador de pontos durante a partida
                    </p>
                  </div>
                  <button
                    disabled={saveData.totalCoins < 500}
                    onClick={() => onBuyConsumable('booster')}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      saveData.totalCoins >= 500
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    Comprar (500)
                  </button>
                </div>
              </div>

              {/* Upgrades de Pontos, Ímãs & Poderes */}
              <div className="space-y-3">
                {upgradeItems.map((up) => {
                  const lvl = saveData.upgrades[up.key];
                  const maxed = lvl >= 5;
                  const cost = getUpgradeCost(lvl);
                  const canAfford = saveData.totalCoins >= cost;

                  return (
                    <div
                      key={up.key}
                      className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                          {up.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-sm">{up.name}</div>
                          <div className="text-xs text-slate-400 truncate">{up.desc}</div>
                          <div className="flex items-center gap-1.5 mt-2">
                            {[0, 1, 2, 3, 4].map((step) => (
                              <div
                                key={step}
                                className={`h-2 w-7 rounded-sm ${
                                  step < lvl ? up.accent : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {maxed ? (
                        <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold whitespace-nowrap">
                          Nível Máximo
                        </span>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => onBuyUpgrade(up.key)}
                          className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {cost}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'missions' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-white">
                    Conjunto de Missões #{saveData.missionSetIndex + 1}
                  </div>
                  <div className="text-xs text-slate-400">
                    Complete e resgate todas as 3 missões (150 a 300 moedas cada) para subir seu multiplicador permanente até x30
                  </div>
                </div>
                <div className="font-display text-3xl text-amber-400 shrink-0">
                  x{saveData.baseMultiplier}
                </div>
              </div>

              <div className="space-y-3">
                {saveData.missions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                  const canClaim = m.completed && !m.claimed;
                  return (
                    <div
                      key={m.id}
                      className={`p-4 rounded-xl border space-y-2.5 ${
                        canClaim
                          ? 'bg-emerald-950/75 border-amber-400'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white">{m.title}</div>
                          <div className="flex items-center gap-2 mt-0.5 text-xs">
                            <span className="flex items-center gap-1 text-amber-300 font-bold font-mono-num">
                              <Coins className="w-3.5 h-3.5" />
                              +{m.rewardCoins} Moedas
                            </span>
                            <span className="text-slate-400 font-mono-num">
                              · {m.completed ? 'Meta atingida' : `${m.progress} / ${m.target}`}
                            </span>
                          </div>
                        </div>

                        {m.claimed ? (
                          <span className="px-3.5 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Resgatada
                          </span>
                        ) : canClaim ? (
                          <button
                            onClick={() => onClaimMission(m.id)}
                            className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors"
                          >
                            <Coins className="w-3.5 h-3.5" />
                            Resgatar +{m.rewardCoins}
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs font-mono-num font-bold whitespace-nowrap shrink-0">
                            {m.progress} / {m.target}
                          </span>
                        )}
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            m.claimed
                              ? 'bg-emerald-500'
                              : m.completed
                              ? 'bg-amber-300'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'codes' && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-slate-950/75 border-2 border-amber-400/70 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-red-800 border border-amber-300/60 flex items-center justify-center text-amber-300 shrink-0">
                    <Ticket className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl text-amber-300 tracking-wide">
                      RESGATAR CÓDIGO
                    </h3>
                    <p className="text-xs text-emerald-200/85">
                      Insira um código enviado pelo administrador. Cada código só pode ser resgatado uma vez e ativa 15 min de 4x Lucky (+10% na roleta Boombot e Caixa Yutani).
                    </p>
                  </div>
                </div>

                {isLuckyActive && (
                  <div className="p-3 rounded-xl bg-amber-400/20 border border-amber-300/70 flex items-center justify-between gap-2 text-xs font-bold text-amber-200">
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      4x Lucky Ativo (+10% Yutani e Roleta Boombot)
                    </span>
                    <span className="font-mono-num text-amber-300">{luckyTimerLabel}</span>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = onRedeemCode(codeInput);
                    setCodeResult(res);
                    if (res.success) {
                      setCodeInput('');
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Digite o código aqui..."
                    autoComplete="off"
                    className="flex-1 px-4 py-3 rounded-xl bg-emerald-950 border-2 border-emerald-700 focus:border-amber-300 outline-none text-white font-mono-num font-bold tracking-wider placeholder:text-emerald-400/50 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg tracking-wide cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    RESGATAR
                  </button>
                </form>

                {codeResult && (
                  <div
                    className={`p-4 rounded-xl border-2 space-y-2 ${
                      codeResult.success
                        ? 'bg-emerald-900/90 border-emerald-400 text-white'
                        : 'bg-red-950/90 border-red-400 text-red-100'
                    }`}
                  >
                    <div className="font-bold text-sm flex items-center gap-2">
                      {codeResult.success ? (
                        <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-red-300 shrink-0" />
                      )}
                      <span>{codeResult.message}</span>
                    </div>
                    {codeResult.success && codeResult.rewards && codeResult.rewards.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {codeResult.rewards.map((rewardText) => (
                          <span
                            key={rewardText}
                            className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold font-mono-num"
                          >
                            {rewardText}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
