/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { KeyOverlay } from './components/KeyOverlay';
import { LoadingScreen } from './components/LoadingScreen';
import { MapsModal } from './components/MapsModal';
import { ModesModal } from './components/ModesModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { UpdatesModal } from './components/UpdatesModal';
import { SoundEngine } from './game/audio';
import { SubwayEngine } from './game/engine';
import {
  buildMissionSet,
  getUpgradeCost,
  loadSaveData,
  persistSaveData,
} from './game/saveData';
import {
  AlienBoxResult,
  CodeRedeemResult,
  DAILY_WORDS,
  GameMapId,
  GameMode,
  GameSettings,
  HOVERBOARD_PRESETS,
  HudSnapshot,
  KeyOverlayDirection,
  MissionItem,
  MYSTERY_ROULETTE_SLICES,
  PlayerSaveData,
  RouletteSpinResult,
  SURFER_CHARACTERS,
  UpgradeLevels,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  gameMode: 'yes_coin',
  noCoinElapsed: 0,
  noCoinPaused: false,
  noCoinFailedCoins: 0,
  score: 0,
  runCoins: 0,
  runKeys: 0,
  runBoxes: 0,
  effectiveMultiplier: 1,
  baseMultiplier: 1,
  speedKmh: 52,
  distanceMeters: 0,
  stumbleWarning: false,
  isOnTrain: false,
  isJetpack: false,
  canUseHeadstart: false,
  canUseBooster: false,
  boosterStacksUsed: 0,
  activePowerups: {
    jetpack: 0,
    magnet: 0,
    multiplier: 0,
    sneakers: 0,
    hoverboard: 0,
    hoverboardCooldown: 0,
  },
  wordProgress: [false, false, false, false],
  wordTarget: DAILY_WORDS[0],
  saveMeCost: 1,
  saveMeTimer: 0,
  crashReason: '',
  nextRivalScore: 2500,
  nextRivalName: 'Ana',
  weather: 'night',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SubwayEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const [saveData, setSaveData] = useState<PlayerSaveData>(() => loadSaveData());
  const saveRef = useRef<PlayerSaveData>(saveData);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingRunId, setLoadingRunId] = useState(0);
  const [shopTab, setShopTab] = useState<'characters' | 'boards' | 'upgrades' | 'missions' | 'codes' | null>(null);
  const [modesOpen, setModesOpen] = useState(false);
  const [mapsOpen, setMapsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wordBanner, setWordBanner] = useState<string | null>(null);
  const [activeOverlayKeys, setActiveOverlayKeys] = useState<Record<KeyOverlayDirection, boolean>>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const overlayPulseTimersRef = useRef<Partial<Record<KeyOverlayDirection, number>>>({});
  const prevWeatherRef = useRef<'day' | 'night'>('night');

  const handleLoadingComplete = useCallback(() => {
    setIsLoading(false);
  }, []);

  const setOverlayKeyActive = useCallback((dir: KeyOverlayDirection, active: boolean) => {
    setActiveOverlayKeys((prev) => (prev[dir] === active ? prev : { ...prev, [dir]: active }));
  }, []);

  const pulseOverlayDirection = useCallback(
    (dir: KeyOverlayDirection, durationMs = 240) => {
      const existing = overlayPulseTimersRef.current[dir];
      if (existing !== undefined) {
        window.clearTimeout(existing);
      }
      setOverlayKeyActive(dir, true);
      overlayPulseTimersRef.current[dir] = window.setTimeout(() => {
        delete overlayPulseTimersRef.current[dir];
        setOverlayKeyActive(dir, false);
      }, durationMs);
    },
    [setOverlayKeyActive],
  );

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setLoadingRunId((id) => id + 1);
        setIsLoading(true);
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const persistTimerRef = useRef<number | null>(null);

  const flushSave = useCallback((data: PlayerSaveData) => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    persistSaveData(data);
  }, []);

  const updateSave = useCallback((updater: (prev: PlayerSaveData) => PlayerSaveData, immediatePersist = false) => {
    setSaveData((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      saveRef.current = next;
      engineRef.current?.syncSaveData(next);
      if (immediatePersist) {
        flushSave(next);
      } else if (persistTimerRef.current === null) {
        persistTimerRef.current = window.setTimeout(() => {
          persistTimerRef.current = null;
          persistSaveData(saveRef.current);
        }, 250);
      }
      return next;
    });
  }, [flushSave]);

  useEffect(() => {
    const onPageHide = () => flushSave(saveRef.current);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      flushSave(saveRef.current);
    };
  }, [flushSave]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const sound = new SoundEngine();
    sound.setMuted(saveRef.current.muted);
    sound.setSfxEnabled(saveRef.current.settings.sfxEnabled);
    sound.setMusicEnabled(saveRef.current.settings.musicEnabled);
    sound.setMusicTrack(saveRef.current.settings.musicTrack);
    soundRef.current = sound;

    const engine = new SubwayEngine(container, saveRef.current, sound, {
      onHudUpdate: (snapshot) => {
        if (snapshot.phase === 'playing' && snapshot.weather !== prevWeatherRef.current) {
          prevWeatherRef.current = snapshot.weather;
          if (snapshot.distanceMeters > 50) {
            setWordBanner(
              snapshot.weather === 'night'
                ? 'Clima Noturno · Noite Estrelada nos Trilhos'
                : 'Clima Diurno · Amanheceu na Cidade',
            );
            window.setTimeout(() => setWordBanner(null), 2800);
          }
        } else if (snapshot.phase === 'menu') {
          prevWeatherRef.current = 'night';
        }
        setHud(snapshot);
      },
      onMissionProgress: (metric: MissionItem['metric'], amount: number, isAbsolute = false) => {
        updateSave((prev) => {
          let changed = false;
          const updatedMissions = prev.missions.map((m) => {
            if (m.completed || m.metric !== metric) return m;
            const nextProg = isAbsolute ? Math.max(m.progress, amount) : m.progress + amount;
            if (nextProg === m.progress) return m;
            changed = true;
            const completed = nextProg >= m.target;
            return { ...m, progress: Math.min(nextProg, m.target), completed };
          });

          if (!changed) return prev;
          return { ...prev, missions: updatedMissions };
        });
      },
      onRunFinished: (summary) => {
        updateSave((prev) => {
          const unlockedLaGold =
            summary.score >= 100000 && !prev.unlockedBoards.includes('la_gold');
          if (unlockedLaGold) {
            setWordBanner('PRANCHA SECRETA DESBLOQUEADA: LA GOLD! 💎');
            window.setTimeout(() => setWordBanner(null), 4000);
          }
          return {
            ...prev,
            highScore: Math.max(prev.highScore, summary.score),
            noCoinBestTime:
              summary.gameMode === 'no_coin'
                ? Math.max(prev.noCoinBestTime, summary.noCoinTime)
                : prev.noCoinBestTime,
            totalCoins: prev.totalCoins + summary.coins,
            totalKeys: prev.totalKeys + summary.keys,
            mysteryBoxesCount: prev.mysteryBoxesCount + summary.boxes,
            unlockedBoards: unlockedLaGold
              ? [...prev.unlockedBoards, 'la_gold']
              : prev.unlockedBoards,
            selectedBoard: unlockedLaGold ? 'la_gold' : prev.selectedBoard,
          };
        }, true);
      },
      onSecretBoardUnlocked: (boardId) => {
        updateSave((prev) => {
          if (prev.unlockedBoards.includes(boardId)) return prev;
          setWordBanner('PRANCHA SECRETA DESBLOQUEADA: LA GOLD! 💎');
          window.setTimeout(() => setWordBanner(null), 4000);
          soundRef.current?.playKeyOrBox();
          return {
            ...prev,
            unlockedBoards: [...prev.unlockedBoards, boardId],
            selectedBoard: boardId,
          };
        });
      },
      onLetterCollected: (letterIndex) => {
        updateSave((prev) => {
          const nextWord = [...prev.wordCollected];
          nextWord[letterIndex] = true;
          const finished = nextWord.every(Boolean);
          if (finished) {
            const nextDaily = (prev.dailyWordIndex + 1) % DAILY_WORDS.length;
            setWordBanner('Palavra Diária Completa! +300 Moedas e 1 Caixa Misteriosa');
            window.setTimeout(() => setWordBanner(null), 3500);
            return {
              ...prev,
              totalCoins: prev.totalCoins + 300,
              mysteryBoxesCount: prev.mysteryBoxesCount + 1,
              dailyWordIndex: nextDaily,
              wordCollected: DAILY_WORDS[nextDaily].map(() => false),
            };
          }
          return { ...prev, wordCollected: nextWord };
        });
      },
      onConsumeItem: (item, amount = 1) => {
        const cur = saveRef.current;
        if (item === 'hoverboard') {
          if (cur.hoverboardsCount < amount) return false;
          updateSave((prev) => ({ ...prev, hoverboardsCount: prev.hoverboardsCount - amount }));
          return true;
        }
        if (item === 'headstart') {
          if (cur.headstartsCount < amount) return false;
          updateSave((prev) => ({ ...prev, headstartsCount: prev.headstartsCount - amount }));
          return true;
        }
        if (item === 'booster') {
          if (cur.boostersCount < amount) return false;
          updateSave((prev) => ({ ...prev, boostersCount: prev.boostersCount - amount }));
          return true;
        }
        if (item === 'key') {
          if (cur.totalKeys < amount) return false;
          updateSave((prev) => ({ ...prev, totalKeys: prev.totalKeys - amount }));
          return true;
        }
        return false;
      },
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  // Keyboard Controls + Streamer Key Overlay Hold Detection
  useEffect(() => {
    const mapCodeToDir = (code: string): KeyOverlayDirection | null => {
      if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
      if (code === 'ArrowRight' || code === 'KeyD') return 'right';
      if (code === 'ArrowUp' || code === 'KeyW') return 'up';
      if (code === 'ArrowDown' || code === 'KeyS') return 'down';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isLoading) return;
      if (shopTab !== null || settingsOpen || modesOpen || mapsOpen || updatesOpen) {
        if (e.code === 'Escape') {
          setShopTab(null);
          setSettingsOpen(false);
          setModesOpen(false);
          setMapsOpen(false);
          setUpdatesOpen(false);
        }
        return;
      }

      const dir = mapCodeToDir(e.code);
      if (dir) {
        setOverlayKeyActive(dir, true);
      }

      if (e.repeat) return;
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.moveLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.moveLane(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (hud.phase === 'menu' || hud.phase === 'gameover') {
          engine.startNewRun();
        } else {
          engine.jump();
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.roll();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (hud.phase === 'menu' || hud.phase === 'gameover') {
          engine.startNewRun();
        } else if (hud.phase === 'playing') {
          engine.activateHoverboard();
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        engine.togglePause();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapCodeToDir(e.code);
      if (dir) {
        setOverlayKeyActive(dir, false);
      }
    };

    const onBlur = () => {
      setActiveOverlayKeys({ up: false, down: false, left: false, right: false });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [hud.phase, isLoading, shopTab, settingsOpen, modesOpen, mapsOpen, updatesOpen, setOverlayKeyActive]);

  // Touch & Mouse Swipe Gestures + Menu Tap-to-Start + 3-Tap Hoverboard Activation
  const swipeStartRef = useRef<{ x: number; y: number; handled: boolean; phaseAtDown: string } | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLoading || shopTab !== null || settingsOpen || modesOpen || mapsOpen || updatesOpen) return;
    if (hud.phase !== 'menu' && hud.phase !== 'playing') return;
    if ((e.target as HTMLElement).closest('button')) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY, handled: false, phaseAtDown: hud.phase };
  };

  const triggerSwipeDirection = (dx: number, dy: number) => {
    tapTimestampsRef.current = [];
    if (Math.abs(dx) > Math.abs(dy)) {
      const dir: KeyOverlayDirection = dx > 0 ? 'right' : 'left';
      pulseOverlayDirection(dir);
      engineRef.current?.moveLane(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      pulseOverlayDirection('up');
      engineRef.current?.jump();
    } else {
      pulseOverlayDirection('down');
      engineRef.current?.roll();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    if (!start || start.handled || hud.phase !== 'playing') return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = saveRef.current.settings.swipeSensitivity === 'fast' ? 14 : 20;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
    start.handled = true;
    triggerSwipeDirection(dx, dy);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.handled || isLoading || shopTab !== null || settingsOpen || modesOpen || mapsOpen || updatesOpen) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);

    // Tap anywhere on screen in Menu starts the run (just like Subway Surfers)
    if (start.phaseAtDown === 'menu' && hud.phase === 'menu') {
      if (dist < 28) {
        engineRef.current?.startNewRun();
      }
      return;
    }

    if (hud.phase !== 'playing') return;

    const flickThreshold = saveRef.current.settings.swipeSensitivity === 'fast' ? 13 : 18;
    if (dist >= flickThreshold) {
      triggerSwipeDirection(dx, dy);
      return;
    }

    const now = performance.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 750);
    recent.push(now);
    if (recent.length >= 3) {
      engineRef.current?.activateHoverboard();
      tapTimestampsRef.current = [];
    } else {
      tapTimestampsRef.current = recent;
    }
  };

  // Shop Handlers
  const handleSelectCharacter = (id: string) => {
    updateSave((prev) => ({ ...prev, selectedCharacter: id }));
  };

  const handleBuyCharacter = (id: string) => {
    const char = SURFER_CHARACTERS.find((c) => c.id === id);
    if (!char) return;
    updateSave((prev) => {
      if (prev.totalCoins < char.price || prev.unlockedCharacters.includes(id)) return prev;
      return {
        ...prev,
        totalCoins: prev.totalCoins - char.price,
        unlockedCharacters: [...prev.unlockedCharacters, id],
        selectedCharacter: id,
      };
    });
  };

  const handleSelectBoard = (id: string) => {
    updateSave((prev) => ({ ...prev, selectedBoard: id }));
  };

  const handleBuyBoard = (id: string) => {
    const board = HOVERBOARD_PRESETS.find((b) => b.id === id);
    if (!board) return;
    updateSave((prev) => {
      if (prev.totalCoins < board.price || prev.unlockedBoards.includes(id)) return prev;
      return {
        ...prev,
        totalCoins: prev.totalCoins - board.price,
        unlockedBoards: [...prev.unlockedBoards, id],
        selectedBoard: id,
      };
    });
  };

  const handleBuyUpgrade = (key: keyof UpgradeLevels) => {
    updateSave((prev) => {
      const curLvl = prev.upgrades[key];
      if (curLvl >= 5) return prev;
      const cost = getUpgradeCost(curLvl);
      if (prev.totalCoins < cost) return prev;
      return {
        ...prev,
        totalCoins: prev.totalCoins - cost,
        upgrades: { ...prev.upgrades, [key]: curLvl + 1 },
      };
    });
  };

  const handleBuyDoubleCoins = () => {
    updateSave((prev) => {
      if (prev.doubleCoins || prev.totalCoins < 5000) return prev;
      soundRef.current?.playKeyOrBox();
      return {
        ...prev,
        totalCoins: prev.totalCoins - 5000,
        doubleCoins: true,
      };
    }, true);
  };

  const handleBuyQuadPoints = () => {
    updateSave((prev) => {
      if (prev.quadPoints || prev.totalCoins < 6900) return prev;
      soundRef.current?.playKeyOrBox();
      return {
        ...prev,
        totalCoins: prev.totalCoins - 6900,
        quadPoints: true,
      };
    }, true);
  };

  const handleOpenAlienBox = useCallback((): AlienBoxResult | null => {
    const usingToken = saveRef.current.yutaniTokensCount > 0;
    if (!usingToken && saveRef.current.totalCoins < 670) return null;

    const isLucky = Date.now() < (saveRef.current.luckyUntil || 0);
    const winChance = isLucky ? 0.13 : 0.03;
    const wonYutani = Math.random() < winChance;
    const alreadyHasYutani = saveRef.current.unlockedCharacters.includes('yutani');

    const deductCost = (prev: PlayerSaveData, bonusCoins: number) => {
      if (usingToken && prev.yutaniTokensCount > 0) {
        return {
          ...prev,
          yutaniTokensCount: prev.yutaniTokensCount - 1,
          totalCoins: prev.totalCoins + bonusCoins,
        };
      }
      if (prev.totalCoins < 670) return null;
      return {
        ...prev,
        totalCoins: prev.totalCoins - 670 + bonusCoins,
      };
    };

    if (wonYutani) {
      soundRef.current?.playKeyOrBox();
      if (alreadyHasYutani) {
        updateSave((prev) => deductCost(prev, 1000) ?? prev);
        return {
          unlockedYutani: false,
          coinsAwarded: 1000,
          label: 'Token Yutani 👽 · +1.000 Moedas',
          detail: 'Você já tem a Yutani e ganhou +1.000 moedas bônus!',
        };
      }
      updateSave((prev) => {
        const paid = deductCost(prev, 0);
        if (!paid) return prev;
        return {
          ...paid,
          unlockedCharacters: [...paid.unlockedCharacters, 'yutani'],
          selectedCharacter: 'yutani',
        };
      });
      return {
        unlockedYutani: true,
        coinsAwarded: 0,
        label: 'TOKEN YUTANI 👽 DESBLOQUEADO!',
        detail: 'A Yutani entrou para sua equipe e já foi equipada!',
      };
    }

    soundRef.current?.playCoin(3);
    updateSave((prev) => deductCost(prev, 200) ?? prev);
    return {
      unlockedYutani: false,
      coinsAwarded: 200,
      label: '+200 Moedas',
      detail: `Você tirou 200 moedas na Caixa Alien 👽 (${isLucky ? '87%' : '97%'})!`,
    };
  }, [updateSave]);

  const handleBuyConsumable = (kind: 'hoverboard' | 'headstart' | 'booster' | 'box') => {
    const costs = { hoverboard: 300, headstart: 400, booster: 500, box: 500 };
    const cost = costs[kind];
    updateSave((prev) => {
      if (prev.totalCoins < cost) return prev;
      return {
        ...prev,
        totalCoins: prev.totalCoins - cost,
        hoverboardsCount: prev.hoverboardsCount + (kind === 'hoverboard' ? 1 : 0),
        headstartsCount: prev.headstartsCount + (kind === 'headstart' ? 1 : 0),
        boostersCount: prev.boostersCount + (kind === 'booster' ? 1 : 0),
        mysteryBoxesCount: prev.mysteryBoxesCount + (kind === 'box' ? 1 : 0),
      };
    });
  };

  const handleStartMysteryRoulette = useCallback((): RouletteSpinResult | null => {
    if (saveRef.current.mysteryBoxesCount <= 0) return null;

    const isLucky = Date.now() < (saveRef.current.luckyUntil || 0);
    const boostedFlanbotProb = 0.005 + (isLucky ? 0.1 : 0);
    const coinSliceProb = (1 - boostedFlanbotProb) / 4;

    const r = Math.random();
    let acc = 0;
    let sliceIndex = MYSTERY_ROULETTE_SLICES.length - 1;
    for (let i = 0; i < MYSTERY_ROULETTE_SLICES.length; i++) {
      const slice = MYSTERY_ROULETTE_SLICES[i];
      acc += slice.kind === 'character' ? boostedFlanbotProb : coinSliceProb;
      if (r < acc) {
        sliceIndex = i;
        break;
      }
    }

    const slice = MYSTERY_ROULETTE_SLICES[sliceIndex];
    const alreadyHasFlanbot = saveRef.current.unlockedCharacters.includes('flanbot');

    updateSave((prev) => {
      if (prev.mysteryBoxesCount <= 0) return prev;
      return { ...prev, mysteryBoxesCount: prev.mysteryBoxesCount - 1 };
    });

    if (slice.kind === 'character') {
      if (alreadyHasFlanbot) {
        return {
          sliceIndex,
          kind: 'character',
          coinsAwarded: 1500,
          unlockedFlanbot: false,
          label: 'Flanbot · +1.500 Moedas',
          detail: 'Você já desbloqueou o Flanbot e ganhou 1.500 moedas bônus!',
        };
      }
      return {
        sliceIndex,
        kind: 'character',
        coinsAwarded: 0,
        unlockedFlanbot: true,
        label: 'FLANBOT DESBLOQUEADO!',
        detail: 'O robô boombox arco-íris entrou para sua equipe e já está equipado!',
      };
    }

    return {
      sliceIndex,
      kind: 'coins',
      coinsAwarded: slice.coins,
      unlockedFlanbot: false,
      label: `+${slice.coins.toLocaleString('pt-BR')} Moedas`,
      detail: 'Moedas douradas da roleta adicionadas ao seu saldo!',
    };
  }, [updateSave]);

  const handleClaimRoulettePrize = useCallback(
    (result: RouletteSpinResult) => {
      updateSave((prev) => {
        const nextCoins = prev.totalCoins + result.coinsAwarded;
        if (result.unlockedFlanbot && !prev.unlockedCharacters.includes('flanbot')) {
          return {
            ...prev,
            totalCoins: nextCoins,
            unlockedCharacters: [...prev.unlockedCharacters, 'flanbot'],
            selectedCharacter: 'flanbot',
          };
        }
        return { ...prev, totalCoins: nextCoins };
      });
      soundRef.current?.playKeyOrBox();
    },
    [updateSave],
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      let claimedReward = 0;
      updateSave((prev) => {
        const target = prev.missions.find((m) => m.id === missionId);
        if (!target || !target.completed || target.claimed) return prev;

        claimedReward = target.rewardCoins;
        const updatedMissions = prev.missions.map((m) =>
          m.id === missionId ? { ...m, claimed: true } : m,
        );
        const allClaimed = updatedMissions.every((m) => m.completed && m.claimed);

        if (allClaimed) {
          const nextSetIdx = prev.missionSetIndex + 1;
          const nextMult = Math.min(30, prev.baseMultiplier + 1);
          return {
            ...prev,
            totalCoins: prev.totalCoins + claimedReward,
            baseMultiplier: nextMult,
            missionSetIndex: nextSetIdx,
            missions: buildMissionSet(nextSetIdx),
          };
        }

        return {
          ...prev,
          totalCoins: prev.totalCoins + claimedReward,
          missions: updatedMissions,
        };
      }, true);

      if (claimedReward > 0) {
        soundRef.current?.playKeyOrBox();
      }
    },
    [updateSave],
  );

  const handleRedeemCode = useCallback(
    (rawCode: string): CodeRedeemResult => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        return {
          success: false,
          code,
          message: 'Digite um código para resgatar.',
        };
      }

      const ADMIN_CODES: Record<
        string,
        {
          coins: number;
          keys: number;
          boards: number;
          boxes?: number;
          yutaniTokens?: number;
          boardId?: string;
        }
      > = {
        MOD1: { coins: 100000, keys: 100000, boards: 0 },
        NATAL2026: { coins: 5000, keys: 5000, boards: 0 },
        WFLANIN: { coins: 0, keys: 0, boards: 25 },
        INICIANTENEW: { coins: 2000, keys: 2000, boards: 5 },
        '01012012KH': { coins: 1000000, keys: 1000000, boards: 1000000 },
        WYLKER: { coins: 67000, keys: 0, boards: 0 },
        DAVI: { coins: 0, keys: 67000, boards: 0 },
        SAYMON: { coins: 0, keys: 0, boards: 67000 },
        ABACATE: { coins: 0, keys: 0, boards: 0, boardId: 'la_gold' },
        GOTCHA: { coins: 37000, keys: 0, boards: 0 },
        DANTE: { coins: 50000, keys: 0, boards: 0 },
        UPDATE1: { coins: 0, keys: 0, boards: 0, yutaniTokens: 10, boxes: 10 },
        SUPORTMOB: { coins: 0, keys: 0, boards: 0 },
      };

      const reward = ADMIN_CODES[code];
      if (!reward) {
        return {
          success: false,
          code,
          message: 'Código inválido ou não reconhecido.',
        };
      }

      if (saveRef.current.redeemedCodes.includes(code)) {
        return {
          success: false,
          alreadyUsed: true,
          code,
          message: 'Este código já foi resgatado e não pode ser usado mais de uma vez.',
        };
      }

      const LUCKY_DURATION_MS = 15 * 60 * 1000;

      updateSave(
        (prev) => {
          if (prev.redeemedCodes.includes(code)) return prev;
          const nextUnlockedBoards =
            reward.boardId && !prev.unlockedBoards.includes(reward.boardId)
              ? [...prev.unlockedBoards, reward.boardId]
              : prev.unlockedBoards;
          const now = Date.now();
          const luckyBase = Math.max(prev.luckyUntil || 0, now);
          return {
            ...prev,
            totalCoins: prev.totalCoins + reward.coins,
            totalKeys: prev.totalKeys + reward.keys,
            hoverboardsCount: prev.hoverboardsCount + reward.boards,
            mysteryBoxesCount: prev.mysteryBoxesCount + (reward.boxes || 0),
            yutaniTokensCount: (prev.yutaniTokensCount || 0) + (reward.yutaniTokens || 0),
            luckyUntil: luckyBase + LUCKY_DURATION_MS,
            unlockedBoards: nextUnlockedBoards,
            selectedBoard: reward.boardId ? reward.boardId : prev.selectedBoard,
            redeemedCodes: [...prev.redeemedCodes, code],
          };
        },
        true,
      );
      soundRef.current?.playKeyOrBox();

      const rewards: string[] = [];
      if (reward.coins > 0) rewards.push(`+${reward.coins.toLocaleString('pt-BR')} Moedas`);
      if (reward.keys > 0) rewards.push(`+${reward.keys.toLocaleString('pt-BR')} Chaves`);
      if (reward.boards > 0) rewards.push(`+${reward.boards.toLocaleString('pt-BR')} Pranchas`);
      if (reward.yutaniTokens && reward.yutaniTokens > 0) {
        rewards.push(`+${reward.yutaniTokens} Token Yutani 👽`);
      }
      if (reward.boxes && reward.boxes > 0) {
        rewards.push(`+${reward.boxes} Giros Boombot`);
      }
      if (reward.boardId === 'la_gold') rewards.push('Prancha La Gold 💎');
      rewards.push('4x Lucky (+10% · 15 min)');

      return {
        success: true,
        code,
        message: `Código ${code} resgatado com sucesso!`,
        rewards,
        yutaniTokens: reward.yutaniTokens,
        luckyMinutes: 15,
      };
    },
    [updateSave],
  );

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
      window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void>;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement;
      if (!fsEl) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      }
    } catch {
      // Ignore fullscreen permission errors inside restricted iframes
    }
  }, []);

  const handleToggleMute = () => {
    updateSave((prev) => {
      const nextMuted = !prev.muted;
      soundRef.current?.setMuted(nextMuted);
      if (!nextMuted && hud.phase === 'playing') {
        soundRef.current?.startMusic();
      }
      return { ...prev, muted: nextMuted };
    });
  };

  const handleSelectMode = (mode: GameMode) => {
    updateSave((prev) => ({ ...prev, gameMode: mode }));
  };

  const handleSelectMap = (mapId: GameMapId) => {
    updateSave((prev) => ({ ...prev, selectedMap: mapId }), true);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    updateSave((prev) => {
      const nextSettings: GameSettings = { ...prev.settings, ...patch };
      soundRef.current?.setSfxEnabled(nextSettings.sfxEnabled);
      soundRef.current?.setMusicEnabled(nextSettings.musicEnabled);
      if (patch.musicTrack) {
        soundRef.current?.setMusicTrack(patch.musicTrack);
        if (nextSettings.musicEnabled && !prev.muted && hud.phase !== 'playing') {
          soundRef.current?.previewTrack(patch.musicTrack);
        }
      }
      if (nextSettings.musicEnabled && !prev.muted && hud.phase === 'playing') {
        soundRef.current?.startMusic();
      }
      if (patch.graphicsQuality) {
        engineRef.current?.applyGraphicsQuality(patch.graphicsQuality);
      }
      return { ...prev, settings: nextSettings };
    });
  };

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-slate-950 touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Daily Word / Climate Toast */}
      {wordBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-5 py-2.5 rounded-xl bg-red-800 border-2 border-amber-300 text-white font-bold text-sm shadow-xl">
          {wordBanner}
        </div>
      )}

      {/* Semantic HUD Overlay */}
      <GameHud
        hud={hud}
        saveData={saveData}
        isFullscreen={isFullscreen}
        onStartRun={() => engineRef.current?.startNewRun()}
        onJump={() => {
          pulseOverlayDirection('up');
          engineRef.current?.jump();
        }}
        onPauseToggle={() => engineRef.current?.togglePause()}
        onReturnMenu={() => engineRef.current?.returnToMenu()}
        onActivateBoard={() => engineRef.current?.activateHoverboard()}
        onActivateHeadstart={() => engineRef.current?.activateHeadstart()}
        onActivateBooster={() => engineRef.current?.activateScoreBooster()}
        onReviveWithKeys={() => engineRef.current?.reviveWithKeys()}
        onDeclineSaveMe={() => engineRef.current?.declineSaveMe()}
        onToggleMute={handleToggleMute}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenModes={() => setModesOpen(true)}
        onOpenMaps={() => setMapsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenUpdates={() => setUpdatesOpen(true)}
        onOpenShop={(tab = 'characters') => setShopTab(tab)}
      />

      {/* Streamer Key Overlay (PC WASD / Mobile Directional Arrows) */}
      {!isLoading && saveData.settings.keyOverlay !== 'off' && hud.phase === 'playing' && (
        <KeyOverlay
          mode={saveData.settings.keyOverlay}
          activeDirs={activeOverlayKeys}
        />
      )}

      {/* My Shop Modal */}
      {shopTab !== null && (
        <ShopModal
          saveData={saveData}
          initialTab={shopTab}
          onClose={() => setShopTab(null)}
          onSelectCharacter={handleSelectCharacter}
          onBuyCharacter={handleBuyCharacter}
          onSelectBoard={handleSelectBoard}
          onBuyBoard={handleBuyBoard}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyDoubleCoins={handleBuyDoubleCoins}
          onBuyQuadPoints={handleBuyQuadPoints}
          onBuyConsumable={handleBuyConsumable}
          onOpenAlienBox={handleOpenAlienBox}
          onStartMysteryRoulette={handleStartMysteryRoulette}
          onClaimRoulettePrize={handleClaimRoulettePrize}
          onClaimMission={handleClaimMission}
          onRedeemCode={handleRedeemCode}
        />
      )}

      {/* Modos Modal (Yes Coin, No Coin & Modo Treino) */}
      {modesOpen && (
        <ModesModal
          currentMode={saveData.gameMode}
          noCoinBestTime={saveData.noCoinBestTime}
          uiTheme={saveData.settings.uiTheme}
          onSelectMode={handleSelectMode}
          onClose={() => setModesOpen(false)}
        />
      )}

      {/* Mapas Modal (4 Free Maps) */}
      {mapsOpen && (
        <MapsModal
          selectedMap={saveData.selectedMap}
          uiTheme={saveData.settings.uiTheme}
          onSelectMap={handleSelectMap}
          onClose={() => setMapsOpen(false)}
        />
      )}

      {/* Start Menu Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={saveData.settings}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onUpdate={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Updates 0.3 Modal */}
      {updatesOpen && (
        <UpdatesModal
          uiTheme={saveData.settings.uiTheme}
          onClose={() => setUpdatesOpen(false)}
        />
      )}

      {/* Black Startup Loading Screen (0-100% white bar + random subtitle) */}
      {isLoading && <LoadingScreen key={loadingRunId} onComplete={handleLoadingComplete} />}
    </div>
  );
}
