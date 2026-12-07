import {
  DAILY_WORDS,
  MissionItem,
  PlayerSaveData,
} from './types';

const STORAGE_KEY = 'subway_dash_3d_save_v1';

const MISSION_POOLS: Omit<MissionItem, 'progress' | 'completed' | 'rewardCoins' | 'claimed'>[][] = [
  [
    { id: 'm1_coins', title: 'Colete 80 moedas', metric: 'coins', target: 80 },
    { id: 'm1_jumps', title: 'Salte 15 vezes', metric: 'jumps', target: 15 },
    { id: 'm1_rolls', title: 'Role 10 vezes', metric: 'rolls', target: 10 },
  ],
  [
    { id: 'm2_score', title: 'Faça 2.500 pontos em 1 corrida', metric: 'score_single', target: 2500 },
    { id: 'm2_boards', title: 'Use 2 pranchas Hoverboard', metric: 'boards_used', target: 2 },
    { id: 'm2_trains', title: 'Desvie de 12 trens', metric: 'trains_dodged', target: 12 },
  ],
  [
    { id: 'm3_coins', title: 'Colete 250 moedas', metric: 'coins', target: 250 },
    { id: 'm3_pu', title: 'Pegue 5 power-ups', metric: 'powerups', target: 5 },
    { id: 'm3_jumps', title: 'Salte 35 vezes', metric: 'jumps', target: 35 },
  ],
  [
    { id: 'm4_score', title: 'Faça 8.000 pontos em 1 corrida', metric: 'score_single', target: 8000 },
    { id: 'm4_rolls', title: 'Role 25 vezes', metric: 'rolls', target: 25 },
    { id: 'm4_trains', title: 'Desvie de 25 trens', metric: 'trains_dodged', target: 25 },
  ],
];

function randomMissionReward(): number {
  return 150 + Math.floor(Math.random() * 31) * 5; // 150..300 coins
}

export function buildMissionSet(setIdx: number): MissionItem[] {
  const pool = MISSION_POOLS[setIdx % MISSION_POOLS.length];
  const scale = 1 + Math.floor(setIdx / MISSION_POOLS.length) * 0.4;
  return pool.map((m) => ({
    ...m,
    target: Math.round(m.target * scale),
    progress: 0,
    completed: false,
    rewardCoins: randomMissionReward(),
    claimed: false,
  }));
}

export function getDefaultSaveData(): PlayerSaveData {
  return {
    highScore: 0,
    totalCoins: 350,
    totalKeys: 5,
    hoverboardsCount: 8,
    headstartsCount: 3,
    boostersCount: 3,
    mysteryBoxesCount: 1,
    yutaniTokensCount: 0,
    luckyUntil: 0,
    unlockedCharacters: ['jake'],
    selectedCharacter: 'jake',
    unlockedBoards: ['classic'],
    selectedBoard: 'classic',
    upgrades: {
      jetpack: 0,
      sneakers: 0,
      magnet: 0,
      multiplier: 0,
    },
    baseMultiplier: 1,
    missionSetIndex: 0,
    missions: buildMissionSet(0),
    dailyWordIndex: 0,
    wordCollected: DAILY_WORDS[0].map(() => false),
    muted: false,
    doubleCoins: false,
    quadPoints: false,
    gameMode: 'yes_coin',
    selectedMap: 'classic',
    noCoinBestTime: 0,
    redeemedCodes: [],
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      musicTrack: 'jingle_bells',
      graphicsQuality: 'medium',
      swipeSensitivity: 'normal',
      showSpeedometer: true,
      keyOverlay: 'off',
      uiTheme: 'christmas',
    },
  };
}

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const def = getDefaultSaveData();
    const loadedMissions =
      Array.isArray(parsed.missions) && parsed.missions.length === 3
        ? parsed.missions.map((m) => ({
            ...m,
            rewardCoins:
              typeof m.rewardCoins === 'number' && m.rewardCoins >= 150 && m.rewardCoins <= 300
                ? m.rewardCoins
                : randomMissionReward(),
            claimed: Boolean(m.claimed),
          }))
        : def.missions;

    return {
      ...def,
      ...parsed,
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
      settings: {
        ...def.settings,
        ...(parsed.settings || {}),
        musicTrack:
          parsed.settings?.musicTrack === 'merry_christmas' ||
          parsed.settings?.musicTrack === 'deck_the_halls'
            ? parsed.settings.musicTrack
            : 'jingle_bells',
        keyOverlay:
          parsed.settings?.keyOverlay === 'pc' ||
          parsed.settings?.keyOverlay === 'mobile'
            ? parsed.settings.keyOverlay
            : 'off',
        uiTheme:
          parsed.settings?.uiTheme === 'transparent' ||
          parsed.settings?.uiTheme === 'rainbow' ||
          parsed.settings?.uiTheme === 'basic'
            ? parsed.settings.uiTheme
            : 'christmas',
      },
      doubleCoins: Boolean(parsed.doubleCoins),
      quadPoints: Boolean(parsed.quadPoints),
      gameMode:
        parsed.gameMode === 'no_coin'
          ? 'no_coin'
          : parsed.gameMode === 'training'
          ? 'training'
          : 'yes_coin',
      selectedMap:
        parsed.selectedMap === 'cybernetic' ||
        parsed.selectedMap === 'christmas' ||
        parsed.selectedMap === 'desert'
          ? parsed.selectedMap
          : 'classic',
      noCoinBestTime: typeof parsed.noCoinBestTime === 'number' ? parsed.noCoinBestTime : 0,
      redeemedCodes: Array.isArray(parsed.redeemedCodes)
        ? parsed.redeemedCodes.filter((c): c is string => typeof c === 'string')
        : [],
      yutaniTokensCount:
        typeof parsed.yutaniTokensCount === 'number' && parsed.yutaniTokensCount >= 0
          ? parsed.yutaniTokensCount
          : 0,
      luckyUntil:
        typeof parsed.luckyUntil === 'number' && parsed.luckyUntil > 0
          ? parsed.luckyUntil
          : 0,
      missions: loadedMissions,
      wordCollected:
        Array.isArray(parsed.wordCollected) && parsed.wordCollected.length === 4
          ? parsed.wordCollected
          : def.wordCollected,
    };
  } catch {
    return getDefaultSaveData();
  }
}

export function persistSaveData(data: PlayerSaveData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function getUpgradeCost(level: number): number {
  const costs = [500, 1200, 2400, 4200, 6500];
  return costs[Math.min(level, costs.length - 1)];
}

export function getPowerupDuration(baseSeconds: number, upgradeLevel: number): number {
  return baseSeconds + upgradeLevel * 2.5;
}
