export type GamePhase = 'menu' | 'playing' | 'paused' | 'crash_prompt' | 'gameover';

export type GameMode = 'yes_coin' | 'no_coin' | 'training';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type SwipeSensitivity = 'normal' | 'fast';
export type ChristmasTrackId = 'jingle_bells' | 'merry_christmas' | 'deck_the_halls';
export type KeyOverlayMode = 'off' | 'pc' | 'mobile';
export type KeyOverlayDirection = 'up' | 'down' | 'left' | 'right';
export type GameMapId = 'classic' | 'cybernetic' | 'christmas' | 'desert';
export type UiThemeId = 'christmas' | 'transparent' | 'rainbow' | 'basic';

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  musicTrack: ChristmasTrackId;
  graphicsQuality: GraphicsQuality;
  swipeSensitivity: SwipeSensitivity;
  showSpeedometer: boolean;
  keyOverlay: KeyOverlayMode;
  uiTheme: UiThemeId;
}

export type PowerupType = 'jetpack' | 'magnet' | 'multiplier' | 'sneakers' | 'pogo';

export interface SurferCharacter {
  id: string;
  name: string;
  tagline: string;
  price: number; // 0 = unlocked by default or mysteryOnly
  mysteryOnly?: boolean;
  unlockSource?: 'flanbot_roulette' | 'yutani_box';
  hoodieColor: string;
  hoodieAccent: string;
  capColor: string;
  pantsColor: string;
  shoeColor: string;
  skinColor: string;
  backTag: string;
}

export interface RouletteSlice {
  id: string;
  kind: 'character' | 'coins';
  label: string;
  shortLabel: string;
  probability: number; // 0..1
  visualAngle: number; // degrees on wheel (sum = 360)
  coins: number;
  color: string;
  characterId?: string;
}

export interface RouletteSpinResult {
  sliceIndex: number;
  kind: 'character' | 'coins';
  coinsAwarded: number;
  unlockedFlanbot: boolean;
  label: string;
  detail: string;
}

export interface AlienBoxResult {
  unlockedYutani: boolean;
  coinsAwarded: number;
  label: string;
  detail: string;
}

export interface CodeRedeemResult {
  success: boolean;
  alreadyUsed?: boolean;
  code: string;
  message: string;
  rewards?: string[];
  yutaniTokens?: number;
  luckyMinutes?: number;
}

export interface HoverboardPreset {
  id: string;
  name: string;
  desc: string;
  price: number;
  secret?: boolean;
  primaryColor: string;
  secondaryColor: string;
  trailColor: string;
  perk: 'classic' | 'speed' | 'low_rider' | 'double_jump' | 'gold';
}

export interface UpgradeLevels {
  jetpack: number; // 0..5
  sneakers: number; // 0..5
  magnet: number; // 0..5
  multiplier: number; // 0..5
}

export interface MissionItem {
  id: string;
  title: string;
  metric: 'coins' | 'jumps' | 'rolls' | 'trains_dodged' | 'boards_used' | 'score_single' | 'powerups';
  target: number;
  progress: number;
  completed: boolean;
  rewardCoins: number;
  claimed: boolean;
}

export interface ActivePowerupsSnapshot {
  jetpack: number; // 0..1 remaining fraction
  magnet: number;
  multiplier: number;
  sneakers: number;
  hoverboard: number;
  hoverboardCooldown: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  gameMode: GameMode;
  noCoinElapsed: number;
  noCoinPaused: boolean;
  noCoinFailedCoins: number;
  score: number;
  runCoins: number;
  runKeys: number;
  runBoxes: number;
  effectiveMultiplier: number;
  baseMultiplier: number;
  speedKmh: number;
  distanceMeters: number;
  stumbleWarning: boolean;
  isOnTrain: boolean;
  isJetpack: boolean;
  canUseHeadstart: boolean;
  canUseBooster: boolean;
  boosterStacksUsed: number;
  activePowerups: ActivePowerupsSnapshot;
  wordProgress: boolean[]; // S U R F
  wordTarget: string[];
  saveMeCost: number;
  saveMeTimer: number; // 0..5 seconds
  crashReason: string;
  nextRivalScore: number;
  nextRivalName: string;
  weather: 'day' | 'night';
}

export interface PlayerSaveData {
  highScore: number;
  totalCoins: number;
  totalKeys: number;
  hoverboardsCount: number;
  headstartsCount: number;
  boostersCount: number;
  mysteryBoxesCount: number;
  yutaniTokensCount: number;
  luckyUntil: number;
  unlockedCharacters: string[];
  selectedCharacter: string;
  unlockedBoards: string[];
  selectedBoard: string;
  upgrades: UpgradeLevels;
  baseMultiplier: number; // 1..30
  missionSetIndex: number;
  missions: MissionItem[];
  dailyWordIndex: number;
  wordCollected: boolean[];
  muted: boolean;
  doubleCoins: boolean;
  quadPoints: boolean;
  gameMode: GameMode;
  selectedMap: GameMapId;
  noCoinBestTime: number;
  redeemedCodes: string[];
  settings: GameSettings;
}

export const SURFER_CHARACTERS: SurferCharacter[] = [
  {
    id: 'jake',
    name: 'Jake',
    tagline: 'Grafiteiro clássico dos trilhos',
    price: 0,
    hoodieColor: '#ffffff',
    hoodieAccent: '#111827',
    capColor: '#dc2626',
    pantsColor: '#090d16',
    shoeColor: '#ef4444',
    skinColor: '#f5cba7',
    backTag: 'SURF',
  },
  {
    id: 'tricky',
    name: 'Tricky',
    tagline: 'Touca vermelha, óculos pretos, jeans largo e tênis verde',
    price: 300,
    hoodieColor: '#f8fafc',
    hoodieAccent: '#dc2626',
    capColor: '#dc2626',
    pantsColor: '#7dd3fc',
    shoeColor: '#84cc16',
    skinColor: '#f0b27a',
    backTag: 'TRICK',
  },
  {
    id: 'fresh',
    name: 'Fresh',
    tagline: 'Regata verde, black power, óculos e boombox no ombro',
    price: 800,
    hoodieColor: '#65a30d',
    hoodieAccent: '#ef4444',
    capColor: '#3b1c0a',
    pantsColor: '#dc2626',
    shoeColor: '#0ea5e9',
    skinColor: '#9a4f25',
    backTag: 'BEAT',
  },
  {
    id: 'shake',
    name: 'Shake',
    tagline: 'Sultão árabe · Keffiyeh, óculos dourados e relógio de ouro',
    price: 1200,
    hoodieColor: '#111827',
    hoodieAccent: '#eab308',
    capColor: '#2b1215',
    pantsColor: '#111827',
    shoeColor: '#f59e0b',
    skinColor: '#9a5b32',
    backTag: 'KING',
  },
  {
    id: 'yutani',
    name: 'Yutani',
    tagline: 'Engenheira alien · Caixa Alien 👽 (3% · 670 moedas)',
    price: 670,
    mysteryOnly: true,
    unlockSource: 'yutani_box',
    hoodieColor: '#06b6d4',
    hoodieAccent: '#a855f7',
    capColor: '#7e22ce',
    pantsColor: '#0f172a',
    shoeColor: '#22d3ee',
    skinColor: '#f5cba7',
    backTag: 'TECH',
  },
  {
    id: 'flanbot',
    name: 'Flanbot',
    tagline: 'Robô boombox arco-íris · Exclusivo da Roleta (0,5%)',
    price: 0,
    mysteryOnly: true,
    unlockSource: 'flanbot_roulette',
    hoodieColor: '#facc15',
    hoodieAccent: '#ec4899',
    capColor: '#38bdf8',
    pantsColor: '#22c55e',
    shoeColor: '#f97316',
    skinColor: '#eab308',
    backTag: 'BOT',
  },
  {
    id: 'rukia',
    name: 'Rukia',
    tagline: 'Vestido com babado, faixa branca e espada prata',
    price: 1400,
    hoodieColor: '#0f172a',
    hoodieAccent: '#f8fafc',
    capColor: '#090d16',
    pantsColor: '#0f172a',
    shoeColor: '#e2e8f0',
    skinColor: '#f8d5bd',
    backTag: 'SOUL',
  },
  {
    id: 'gojo',
    name: 'Gojo',
    tagline: 'Cabelo branco espetado, faixa preta e gola alta',
    price: 1600,
    hoodieColor: '#111827',
    hoodieAccent: '#312e81',
    capColor: '#f8fafc',
    pantsColor: '#0f172a',
    shoeColor: '#1e293b',
    skinColor: '#f7d4bc',
    backTag: 'LIMIT',
  },
];

// 0.5% Flanbot + 99.5% Coins (100, 200, 500, 1000 = 24.875% each)
export const MYSTERY_ROULETTE_SLICES: RouletteSlice[] = [
  {
    id: 'flanbot',
    kind: 'character',
    label: 'Flanbot (0,5%)',
    shortLabel: 'BOT',
    probability: 0.005,
    visualAngle: 24,
    coins: 0,
    color: '#f59e0b',
    characterId: 'flanbot',
  },
  {
    id: 'coins_100',
    kind: 'coins',
    label: '100 Moedas',
    shortLabel: '100',
    probability: 0.24875,
    visualAngle: 84,
    coins: 100,
    color: '#0284c7',
  },
  {
    id: 'coins_200',
    kind: 'coins',
    label: '200 Moedas',
    shortLabel: '200',
    probability: 0.24875,
    visualAngle: 84,
    coins: 200,
    color: '#10b981',
  },
  {
    id: 'coins_500',
    kind: 'coins',
    label: '500 Moedas',
    shortLabel: '500',
    probability: 0.24875,
    visualAngle: 84,
    coins: 500,
    color: '#8b5cf6',
  },
  {
    id: 'coins_1000',
    kind: 'coins',
    label: '1.000 Moedas',
    shortLabel: '1000',
    probability: 0.24875,
    visualAngle: 84,
    coins: 1000,
    color: '#e11d48',
  },
];

export const HOVERBOARD_PRESETS: HoverboardPreset[] = [
  {
    id: 'classic',
    name: 'Prancha Clássica',
    desc: 'Proteção padrão contra colisões por 30s',
    price: 0,
    primaryColor: '#ef4444',
    secondaryColor: '#facc15',
    trailColor: '#38bdf8',
    perk: 'classic',
  },
  {
    id: 'freestyler',
    name: 'Freestyler Azul',
    desc: 'Pulo Duplo ativo enquanto surfa na prancha',
    price: 600,
    primaryColor: '#0284c7',
    secondaryColor: '#38bdf8',
    trailColor: '#22d3ee',
    perk: 'double_jump',
  },
  {
    id: 'flame',
    name: 'Broller Chama',
    desc: 'Velocidade extra e rastro de fogo intenso',
    price: 950,
    primaryColor: '#ea580c',
    secondaryColor: '#fde047',
    trailColor: '#fb923c',
    perk: 'speed',
  },
  {
    id: 'monster',
    name: 'Lowrider Neon',
    desc: 'Deslize rebaixado com rastro esmeralda',
    price: 1400,
    primaryColor: '#10b981',
    secondaryColor: '#a3e635',
    trailColor: '#4ade80',
    perk: 'low_rider',
  },
  {
    id: 'la_gold',
    name: 'La Gold',
    desc: 'Secreta · Ouro brilhante com diamantes (100.000 pts na run)',
    price: 0,
    secret: true,
    primaryColor: '#facc15',
    secondaryColor: '#e0f2fe',
    trailColor: '#fde047',
    perk: 'gold',
  },
];

export const DAILY_WORDS: string[][] = [
  ['S', 'U', 'R', 'F'],
  ['T', 'R', 'E', 'M'],
  ['J', 'A', 'K', 'E'],
  ['R', 'U', 'S', 'H'],
];

export const RIVAL_LADDER = [
  { name: 'Ana', score: 2500 },
  { name: 'Lucas', score: 5216 },
  { name: 'Pedro', score: 12500 },
  { name: 'Marina', score: 28000 },
  { name: 'Campeão', score: 65000 },
];

export const CHRISTMAS_TRACKS: { id: ChristmasTrackId; name: string; subtitle: string }[] = [
  { id: 'jingle_bells', name: 'Jingle Bells', subtitle: 'Clássica de sinos natalinos' },
  { id: 'merry_christmas', name: 'We Wish You a Merry Christmas', subtitle: 'Valsa natalina alegre' },
  { id: 'deck_the_halls', name: 'Deck the Halls', subtitle: 'Fa la la acelerada de Natal' },
];

export interface GameMapPreset {
  id: GameMapId;
  name: string;
  subtitle: string;
  badge: string;
  accentColor: string;
  skyColor: string;
  groundColor: string;
}

export const GAME_MAPS: GameMapPreset[] = [
  {
    id: 'classic',
    name: 'Clássico',
    subtitle: 'Trilhos urbanos originais do Flanin Run',
    badge: 'Padrão',
    accentColor: '#38bdf8',
    skyColor: '#0f172a',
    groundColor: '#475569',
  },
  {
    id: 'cybernetic',
    name: 'Cibernético',
    subtitle: 'Trilhos neon, cidade futurista ciano e magenta',
    badge: 'Grátis',
    accentColor: '#22d3ee',
    skyColor: '#090324',
    groundColor: '#1e1b4b',
  },
  {
    id: 'christmas',
    name: 'Natalino',
    subtitle: 'Neve nos trilhos, vila natalina vermelha e verde',
    badge: 'Grátis',
    accentColor: '#f87171',
    skyColor: '#0c2340',
    groundColor: '#e2e8f0',
  },
  {
    id: 'desert',
    name: 'Deserto',
    subtitle: 'Pirâmides egípcias, camelos e dunas douradas (sem prédios)',
    badge: 'Grátis',
    accentColor: '#fbbf24',
    skyColor: '#b45309',
    groundColor: '#d97706',
  },
];

export const UI_THEMES: { id: UiThemeId; name: string; desc: string }[] = [
  { id: 'christmas', name: 'Natal', desc: 'Visual natalino atual' },
  { id: 'transparent', name: 'Transparente', desc: 'Menus translúcidos leves' },
  { id: 'rainbow', name: 'Rainbow', desc: 'Cores arco-íris vibrantes' },
  { id: 'basic', name: 'Basic', desc: 'Simples e limpo' },
];

export interface UpdateLogEntry {
  version: string;
  items: string[];
  followTag: string;
}

export const UPDATE_LOGS: UpdateLogEntry[] = [
  {
    version: 'Update 0.3',
    items: [
      'New sistem lucky',
      '2 skins',
      'New cods',
      'Bugfix',
    ],
    followTag: 'Follow @d4ntew5.am',
  },
];


