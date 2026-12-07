import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createBarrierDouble,
  createBarrierHigh,
  createBarrierLow,
  createDogRig,
  createGuardRig,
  createKeyMesh,
  createLetterMesh,
  createMysteryBoxMesh,
  createPowerupMesh,
  createRunnerRig,
  createTrackChunk,
  createTrainCar,
  createTunnelPillarBarrier,
  createWorldAssetCache,
  DogRig,
  GuardRig,
  RunnerRig,
  WorldAssetCache,
} from './models';
import { getPowerupDuration } from './saveData';
import {
  createBrickViaductTexture,
  createContactShadowTexture,
  createTrackBedTexture,
} from './textures';
import {
  DAILY_WORDS,
  GameMapId,
  GameMode,
  GamePhase,
  GraphicsQuality,
  HOVERBOARD_PRESETS,
  HoverboardPreset,
  HudSnapshot,
  MissionItem,
  PlayerSaveData,
  PowerupType,
  RIVAL_LADDER,
  SURFER_CHARACTERS,
} from './types';
import { createWorldCurveUniforms, WorldCurveUniforms } from './worldShader';

const LANE_WIDTH = 2.6;
const LANE_XS = [-LANE_WIDTH, 0, LANE_WIDTH];
const SEGMENT_LENGTH = 36;
const VISIBLE_SEGMENTS_AHEAD = 4;
const TRAIN_HALF_LEN = 7.8;
const TRAIN_ROOF_Y = 3.38;
const RAMP_LEN = 6.4;

type ObstacleKind = 'train_static' | 'train_ramp' | 'train_moving' | 'barrier_low' | 'barrier_high' | 'barrier_mid' | 'barrier_pillar';
type TunnelMode = 'none' | 'tunnel_barrier' | 'tunnel_sidewalk';

interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  lane: number; // 0, 1, 2
  z: number; // world Z (moves toward +Z as player advances, or tracks world distance)
  speedOffset: number; // >0 for oncoming moving trains
  hasRamp: boolean;
  cleared: boolean;
  dodgedCounted: boolean;
  mesh: THREE.Group;
}

type CollectibleKind = 'coin' | 'powerup' | 'key' | 'box' | 'letter';

interface CollectibleEntity {
  id: number;
  kind: CollectibleKind;
  powerupType?: PowerupType;
  letterIndex?: number;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  magnetized: boolean;
  mesh: THREE.Group;
}

interface ParticleSpark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMissionProgress: (metric: MissionItem['metric'], amount: number, isAbsolute?: boolean) => void;
  onRunFinished: (summary: {
    score: number;
    coins: number;
    keys: number;
    boxes: number;
    distance: number;
    crashReason: string;
    gameMode: GameMode;
    noCoinTime: number;
  }) => void;
  onLetterCollected: (letterIndex: number) => void;
  onSecretBoardUnlocked: (boardId: string) => void;
  onConsumeItem: (item: 'hoverboard' | 'headstart' | 'booster' | 'key', amount?: number) => boolean;
}

const _v3 = new THREE.Vector3();

export class SubwayEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound: SoundEngine;
  private saveData: PlayerSaveData;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private maxAniso = 4;

  private curveUniforms: WorldCurveUniforms = createWorldCurveUniforms();
  private curveTargetX = 0.0006;
  private curveTargetY = -0.0002;
  private curveSwitchTimer = 14;

  private trackChunks: { group: THREE.Group; z: number; tunnelMode: TunnelMode }[] = [];
  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private sparks: ParticleSpark[] = [];

  private runner!: RunnerRig;
  private guard!: GuardRig;
  private dog!: DogRig;
  private runnerShadow!: THREE.Mesh;
  private guardShadow!: THREE.Mesh;
  private dogShadow!: THREE.Mesh;

  // Shared resources for spawning (zero-allocation runtime)
  private trackTex!: THREE.Texture;
  private brickTex!: THREE.Texture;
  private worldAssets!: WorldAssetCache;
  private sparkGeo = new THREE.SphereGeometry(0.11, 5, 5);
  private sparkMats = new Map<number, THREE.MeshBasicMaterial>();
  private sparkPool: THREE.Mesh[] = [];

  // Game Loop State
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private nextEntityId = 1;
  private nextSpawnZ = -42;
  private lastPatternWasThreeRows = false;
  private nextThreeRowsDist = 95 + Math.random() * 145;
  private chunksSinceRamp = 1;
  private nextTunnelZoneDist = 92;
  private activeTunnelChunksRemaining = 0;
  private activeTunnelKind: Exclude<TunnelMode, 'none'> = 'tunnel_barrier';
  private nextTunnelPick: Exclude<TunnelMode, 'none'> = 'tunnel_barrier';
  private tunnelTrainSeqIndex = 0;

  // Runner Gameplay State
  private phase: GamePhase = 'menu';
  private gameMode: GameMode = 'yes_coin';
  private noCoinElapsed = 0;
  private noCoinPaused = false;
  private noCoinFailedCoins = 0;
  private lane = 1;
  private prevLane = 1;
  private runnerX = 0;
  private runnerY = 0;
  private runnerVy = 0;
  private isGrounded = true;
  private isOnTrain = false;
  private isOnRamp = false;
  private rampJumpGrace = 0;
  private coyoteTimer = 0;
  private rollTimer = 0;
  private fastFalling = false;
  private doubleJumpAvailable = false;
  private queuedJump = 0;
  private queuedRoll = 0;
  private laneBank = 0;

  private baseSpeed = 16.5;
  private currentSpeed = 16.5;
  private distance = 0;
  private score = 0;
  private runCoins = 0;
  private runKeys = 0;
  private runBoxes = 0;
  private coinCombo = 0;
  private coinComboTimer = 0;
  private lastReportedMissionScore = 0;
  private selectedBoardPreset: HoverboardPreset = HOVERBOARD_PRESETS[0];

  // Guard & Stumble
  private stumbleTimer = 0;
  private stumbleWobble = 0;
  private guardZ = 4.2;
  private guardX = 0;

  // Power-ups & Boosters
  private jetpackTimer = 0;
  private jetpackMax = 9;
  private magnetTimer = 0;
  private magnetMax = 10;
  private multTimer = 0;
  private multMax = 10;
  private sneakersTimer = 0;
  private sneakersMax = 10;
  private pogoTimer = 0;
  private hoverboardTimer = 0;
  private hoverboardCooldown = 0;
  private invincibilityTimer = 0;
  private headstartWindow = 0;
  private headstartBurstTimer = 0;
  private jetpackLandingSafeTimer = 0;
  private boosterWindow = 0;
  private boosterStacksUsed = 0;

  // Revive / Save Me
  private saveMeUsesThisRun = 0;
  private saveMeTimer = 0;
  private crashReason = '';
  private laGoldTriggeredThisRun = false;

  // Camera dynamic smoothing
  private camX = 0;
  private camY = 3.2;
  private camZ = 7.2;
  private camLookX = 0;
  private camLookY = 1.32;
  private camRoll = 0;
  private camFov = 90;
  private camShake = 0;

  // Day / Night climate state (starts at Night, transitions to Day after 400m)
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private starMat!: THREE.PointsMaterial;
  private moonMat!: THREE.MeshBasicMaterial;
  private moonMesh!: THREE.Mesh;
  private nightBlend = 1;
  private currentWeather: 'day' | 'night' = 'night';
  private currentMapId: GameMapId = 'classic';
  private readonly daySky = new THREE.Color(0x6ec6ff);
  private readonly nightSky = new THREE.Color(0x091026);
  private readonly dayFog = new THREE.Color(0x88d4ff);
  private readonly nightFog = new THREE.Color(0x131d3b);
  private readonly dayHemiSky = new THREE.Color(0xdbeafe);
  private readonly nightHemiSky = new THREE.Color(0x38bdf8);
  private readonly dayHemiGround = new THREE.Color(0x78350f);
  private readonly nightHemiGround = new THREE.Color(0x1e1b4b);
  private readonly daySunCol = new THREE.Color(0xfffbeb);
  private readonly nightMoonCol = new THREE.Color(0x93c5fd);

  private hudEmitAccum = 0;

  constructor(
    container: HTMLElement,
    saveData: PlayerSaveData,
    sound: SoundEngine,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.saveData = saveData;
    this.gameMode = saveData.gameMode;
    this.selectedBoardPreset =
      HOVERBOARD_PRESETS.find((b) => b.id === saveData.selectedBoard) || HOVERBOARD_PRESETS[0];
    this.sound = sound;
    this.callbacks = callbacks;

    this.initScene();
    this.initWorldBase();
    this.applyMapTheme(saveData.selectedMap);
    this.initActors();
    this.attachEvents();
    this.emitHud(true);

    this.lastTime = performance.now();
    this.tick();
  }

  public syncSaveData(saveData: PlayerSaveData) {
    this.saveData = saveData;
    if (this.phase === 'menu') {
      this.gameMode = saveData.gameMode;
      this.emitHud(true);
    }
    if (saveData.selectedMap !== this.currentMapId) {
      this.applyMapTheme(saveData.selectedMap);
    }
    const char = SURFER_CHARACTERS.find((c) => c.id === saveData.selectedCharacter) || SURFER_CHARACTERS[0];
    const board = HOVERBOARD_PRESETS.find((b) => b.id === saveData.selectedBoard) || HOVERBOARD_PRESETS[0];
    this.selectedBoardPreset = board;
    this.runner?.applyCosmetics(char, board);
  }

  public applyGraphicsQuality(quality: GraphicsQuality) {
    if (!this.renderer) return;
    const dprCap = quality === 'low' ? 1.0 : quality === 'high' ? 1.75 : 1.35;
    const targetRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap);
    this.renderer.setPixelRatio(targetRatio);

    const shadowsOn = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    if (this.sunLight) {
      this.sunLight.castShadow = shadowsOn;
    }
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
  }

  private detectSoftwareGl(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private initScene() {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6ec6ff);
    this.scene.fog = new THREE.Fog(0x88d4ff, 52, 138);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(90, w / h, 0.2, 180);
    this.camera.position.set(1.8, 2.2, 5.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.35));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    this.container.appendChild(this.renderer.domElement);

    // Mandatory studio environment map for crisp metallic rails, coins, & train trim
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm sunlit key + cool sky/ground hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x78350f, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    this.sunLight.position.set(18, 32, 16);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 512;
      this.sunLight.shadow.mapSize.height = 512;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 80;
      this.sunLight.shadow.camera.left = -20;
      this.sunLight.shadow.camera.right = 20;
      this.sunLight.shadow.camera.top = 22;
      this.sunLight.shadow.camera.bottom = -22;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    // Night Starfield & Moon (fades in smoothly when entering Night zone)
    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 210;
      starPositions[i * 3 + 1] = 18 + Math.random() * 58;
      starPositions[i * 3 + 2] = -30 - Math.random() * 110;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 0.55,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(stars);

    this.moonMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.moonMesh = new THREE.Mesh(new THREE.CircleGeometry(4.8, 20), this.moonMat);
    this.moonMesh.position.set(-28, 36, -120);
    this.scene.add(this.moonMesh);

    this.applyClimateVisuals(1);
    this.applyGraphicsQuality(this.saveData.settings.graphicsQuality);

    this.trackTex = createTrackBedTexture(this.maxAniso);
    this.brickTex = createBrickViaductTexture(this.maxAniso);
    this.worldAssets = createWorldAssetCache(
      this.maxAniso,
      this.curveUniforms,
      this.trackTex,
      this.brickTex,
    );
  }

  private initWorldBase() {
    for (let i = -1; i <= VISIBLE_SEGMENTS_AHEAD; i++) {
      const z = -i * SEGMENT_LENGTH;
      const chunk = createTrackChunk(SEGMENT_LENGTH, this.worldAssets, i + 10);
      chunk.position.z = z;
      this.scene.add(chunk);
      this.trackChunks.push({ group: chunk, z, tunnelMode: 'none' });
    }
  }

  private initActors() {
    const char = SURFER_CHARACTERS.find((c) => c.id === this.saveData.selectedCharacter) || SURFER_CHARACTERS[0];
    const board = HOVERBOARD_PRESETS.find((b) => b.id === this.saveData.selectedBoard) || HOVERBOARD_PRESETS[0];

    this.runner = createRunnerRig(char, board, this.curveUniforms);
    this.scene.add(this.runner.group);

    this.guard = createGuardRig(this.curveUniforms);
    this.guard.group.position.set(-0.6, 0, 4.2);
    this.scene.add(this.guard.group);

    this.dog = createDogRig(this.curveUniforms);
    this.dog.group.position.set(0.75, 0, 3.8);
    this.scene.add(this.dog.group);

    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });

    this.runnerShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), shadowMat);
    this.runnerShadow.rotation.x = -Math.PI / 2;
    this.runnerShadow.position.y = 0.04;
    this.scene.add(this.runnerShadow);

    this.guardShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shadowMat);
    this.guardShadow.rotation.x = -Math.PI / 2;
    this.guardShadow.position.y = 0.04;
    this.scene.add(this.guardShadow);

    this.dogShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), shadowMat);
    this.dogShadow.rotation.x = -Math.PI / 2;
    this.dogShadow.position.y = 0.04;
    this.scene.add(this.dogShadow);

    // Pre-warm spark materials & mesh pool so first activation allocates nothing
    const prewarmSparkMat = this.getSparkMaterial(0x38bdf8);
    this.getSparkMaterial(0xfacc15);
    this.getSparkMaterial(0xef4444);
    this.getSparkMaterial(0x4ade80);
    this.getSparkMaterial(0xa855f7);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(this.sparkGeo, prewarmSparkMat);
      m.visible = false;
      this.sparkPool.push(m);
    }

    if (!this.isSoftwareGl) {
      // Temporarily reveal hoverboard, La Gold diamonds, jetpack, magnet, super boots & spark
      // so WebGL compiles all their shaders during startup instead of mid-run!
      const prewarmSpark = this.sparkPool[0];
      prewarmSpark.visible = true;
      prewarmSpark.position.set(0, 1, 0);
      this.scene.add(prewarmSpark);
      this.runner.setPrewarmVisible(true);
      this.renderer.compile(this.scene, this.camera);
      this.runner.setPrewarmVisible(false);
      prewarmSpark.visible = false;
      this.scene.remove(prewarmSpark);
    }
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private attachEvents() {
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  // ==================== PUBLIC CONTROLS ====================

  public startNewRun() {
    this.sound.unlock();
    this.clearDynamicEntities();

    this.phase = 'playing';
    this.gameMode = this.saveData.gameMode;
    this.noCoinElapsed = 0;
    this.noCoinPaused = false;
    this.noCoinFailedCoins = 0;
    this.lane = 1;
    this.prevLane = 1;
    this.runnerX = 0;
    this.runnerY = 0;
    this.runnerVy = 0;
    this.isGrounded = true;
    this.isOnTrain = false;
    this.isOnRamp = false;
    this.rampJumpGrace = 0;
    this.coyoteTimer = 0;
    this.rollTimer = 0;
    this.fastFalling = false;
    this.queuedJump = 0;
    this.queuedRoll = 0;
    this.laneBank = 0;

    this.baseSpeed = 12.5;
    this.currentSpeed = 12.5;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.runKeys = 0;
    this.runBoxes = 0;
    this.coinCombo = 0;
    this.lastReportedMissionScore = 0;

    this.stumbleTimer = 5.5; // Guard chases behind at start, then falls back!
    this.stumbleWobble = 0;
    this.guardZ = 3.2;
    this.guardX = 0;

    this.jetpackTimer = 0;
    this.magnetTimer = 0;
    this.multTimer = 0;
    this.sneakersTimer = 0;
    this.pogoTimer = 0;
    this.hoverboardTimer = 0;
    this.hoverboardCooldown = 0;
    this.invincibilityTimer = 0;
    this.headstartWindow = 4.5;
    this.headstartBurstTimer = 0;
    this.jetpackLandingSafeTimer = 0;
    this.boosterWindow = 4.5;
    this.boosterStacksUsed = 0;
    this.saveMeUsesThisRun = 0;
    this.saveMeTimer = 0;
    this.crashReason = '';
    this.laGoldTriggeredThisRun = false;
    this.nightBlend = 1;
    this.currentWeather = 'night';
    this.applyClimateVisuals(1);

    this.resetChunksToOpenAir();

    this.camX = 0;
    this.camY = 3.25;
    this.camZ = 7.4;
    this.camLookX = 0;
    this.camLookY = 1.32;
    this.camRoll = 0;
    this.camShake = 0;

    this.nextSpawnZ = -38;
    this.prepopulateTrack();

    this.sound.playWhistle();
    this.sound.startMusic(true);
    this.emitHud(true);
  }

  public returnToMenu() {
    this.clearDynamicEntities();
    this.resetChunksToOpenAir();
    this.phase = 'menu';
    this.gameMode = this.saveData.gameMode;
    this.noCoinElapsed = 0;
    this.noCoinPaused = false;
    this.noCoinFailedCoins = 0;
    this.lane = 1;
    this.runnerX = 0;
    this.runnerY = 0;
    this.runnerVy = 0;
    this.rollTimer = 0;
    this.jetpackTimer = 0;
    this.jetpackLandingSafeTimer = 0;
    this.hoverboardTimer = 0;
    this.magnetTimer = 0;
    this.sneakersTimer = 0;
    this.multTimer = 0;
    this.nightBlend = 1;
    this.currentWeather = 'night';
    this.applyClimateVisuals(1);
    this.sound.stopMusic();
    this.emitHud(true);
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.sound.stopMusic();
      this.emitHud(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.sound.startMusic();
      this.emitHud(true);
    }
  }

  public moveLane(dir: -1 | 1) {
    if (this.phase !== 'playing') return;
    const next = Math.max(0, Math.min(2, this.lane + dir));
    if (next === this.lane) return;
    this.prevLane = this.lane;
    this.lane = next;
    this.laneBank = -dir * 0.38;
    this.sound.playLaneSwitch();
  }

  public jump() {
    if (this.phase !== 'playing') return;
    if (this.jetpackTimer > 0) return;

    const hasDoubleJump = this.hoverboardTimer > 0 && this.selectedBoardPreset.perk === 'double_jump';

    if (this.isGrounded || this.coyoteTimer > 0) {
      this.executeJump(false);
    } else if (hasDoubleJump && this.doubleJumpAvailable) {
      this.doubleJumpAvailable = false;
      this.executeJump(true);
    } else {
      // Input buffer for crisp jump right on touchdown
      this.queuedJump = 0.25;
    }
  }

  private executeJump(isDouble: boolean) {
    const superActive = this.sneakersTimer > 0;
    const rampBoost = this.isOnRamp
      ? Math.min(7.5, this.currentSpeed * (TRAIN_ROOF_Y / RAMP_LEN) * 0.65)
      : 0;
    if (this.isOnRamp) {
      this.rampJumpGrace = 0.24;
    }
    this.runnerVy = (superActive ? 19.6 : isDouble ? 13.8 : 14.4) + rampBoost;
    this.isGrounded = false;
    this.isOnRamp = false;
    this.coyoteTimer = 0;
    this.rollTimer = 0;
    this.fastFalling = false;
    this.queuedJump = 0;
    this.doubleJumpAvailable = !isDouble;
    this.sound.playJump(superActive);
    this.callbacks.onMissionProgress('jumps', 1);
  }

  public roll() {
    if (this.phase !== 'playing') return;
    if (this.jetpackTimer > 0) return;

    if (!this.isGrounded) {
      // Fast-fall slam + roll on landing!
      this.runnerVy = Math.min(this.runnerVy, -27);
      this.fastFalling = true;
      this.queuedRoll = 0.45;
    } else {
      this.startRoll();
    }
  }

  private startRoll() {
    this.rollTimer = 0.68;
    this.queuedRoll = 0;
    this.sound.playRoll();
    this.callbacks.onMissionProgress('rolls', 1);
  }

  public activateHoverboard() {
    if (this.phase !== 'playing') return;
    if (this.hoverboardTimer > 0 || this.hoverboardCooldown > 0 || this.jetpackTimer > 0) return;
    if (!this.callbacks.onConsumeItem('hoverboard', 1)) return;

    this.hoverboardTimer = 30;
    this.runner.hoverboard.rotation.z = this.laneBank * 0.5;
    this.sound.playBoardActivate();
    this.spawnBurstSparks(this.runnerX, this.runnerY + 0.3, 0, 0x38bdf8, 10);
    this.callbacks.onMissionProgress('boards_used', 1);
    this.emitHud(true);
  }

  public activateHeadstart() {
    if (this.phase !== 'playing' || this.headstartWindow <= 0 || this.jetpackTimer > 0) return;
    if (!this.callbacks.onConsumeItem('headstart', 1)) return;

    this.headstartWindow = 0;
    this.headstartBurstTimer = 4.2;
    this.jetpackMax = 4.2;
    this.jetpackTimer = 4.2;
    this.invincibilityTimer = 5.5;
    this.clearObstaclesWithin(26);
    this.sound.playPowerup();
    this.spawnAerialCoinLines(36);
    this.emitHud(true);
  }

  public activateScoreBooster() {
    if (this.phase !== 'playing' || this.boosterWindow <= 0 || this.boosterStacksUsed >= 3) return;
    if (!this.callbacks.onConsumeItem('booster', 1)) return;

    this.boosterStacksUsed += 1;
    this.sound.playPowerup();
    this.spawnBurstSparks(this.runnerX, this.runnerY + 1.2, 0, 0x38bdf8, 10);
    this.emitHud(true);
  }

  public reviveWithKeys() {
    if (this.phase !== 'crash_prompt') return;
    const cost = Math.pow(2, this.saveMeUsesThisRun);
    if (!this.callbacks.onConsumeItem('key', cost)) return;

    this.saveMeUsesThisRun += 1;
    this.phase = 'playing';
    this.invincibilityTimer = 2.8;
    this.stumbleTimer = 0;
    this.runnerY = 0;
    this.runnerVy = 0;
    this.isGrounded = true;
    this.clearObstaclesWithin(28);
    this.spawnBurstSparks(this.runnerX, 1.2, 0, 0x38bdf8, 18);
    this.sound.playPowerup();
    this.sound.startMusic();
    this.emitHud(true);
  }

  public declineSaveMe() {
    if (this.phase !== 'crash_prompt') return;
    this.finishGameOver();
  }

  // ==================== WORLD GENERATION ====================

  private resetChunksToOpenAir() {
    for (let i = 0; i < this.trackChunks.length; i++) {
      const c = this.trackChunks[i];
      c.z = -(i - 1) * SEGMENT_LENGTH;
      c.group.position.z = c.z;
      c.tunnelMode = 'none';
      this.syncChunkVisuals(c);
    }
    this.nextTunnelZoneDist = 92;
    this.activeTunnelChunksRemaining = 0;
    this.nextTunnelPick = 'tunnel_barrier';
    this.tunnelTrainSeqIndex = 0;
  }

  private syncChunkVisuals(chunk: { group: THREE.Group; tunnelMode: TunnelMode }) {
    const openAir = chunk.group.userData.openAirGroup as THREE.Group | undefined;
    const tunBar = chunk.group.userData.tunnelBarrierGroup as THREE.Group | undefined;
    const tunSide = chunk.group.userData.tunnelSidewalkGroup as THREE.Group | undefined;
    const scenery = chunk.group.userData.scenery as Record<GameMapId, THREE.Group> | undefined;

    const isOpen = chunk.tunnelMode === 'none';
    if (openAir) openAir.visible = isOpen;
    if (tunBar) tunBar.visible = chunk.tunnelMode === 'tunnel_barrier';
    if (tunSide) tunSide.visible = chunk.tunnelMode === 'tunnel_sidewalk';
    if (scenery) {
      scenery.classic.visible = isOpen && this.currentMapId === 'classic';
      scenery.desert.visible = isOpen && this.currentMapId === 'desert';
      scenery.cybernetic.visible = isOpen && this.currentMapId === 'cybernetic';
      scenery.christmas.visible = isOpen && this.currentMapId === 'christmas';
    }
  }

  private getChunkModeAtZ(z: number): TunnelMode {
    for (const c of this.trackChunks) {
      if (Math.abs(z - c.z) <= SEGMENT_LENGTH * 0.52) {
        return c.tunnelMode;
      }
    }
    return 'none';
  }

  private isJetpackLandingZone(zStart: number): boolean {
    if (this.jetpackLandingSafeTimer > 0) return true;
    if (this.jetpackTimer <= 0) return false;
    const flyMult = this.headstartBurstTimer > 0 ? 2.2 : 1.72;
    const remDist = this.jetpackTimer * (this.baseSpeed * flyMult);
    const aheadDist = Math.max(0, -zStart);
    return aheadDist >= Math.max(0, remDist - 26) && aheadDist <= remDist + 38;
  }

  private hasRampTrainNear(zMin: number, zMax: number): boolean {
    for (const obs of this.obstacles) {
      if (obs.cleared || !obs.hasRamp) continue;
      if (obs.z >= zMin && obs.z <= zMax) return true;
    }
    return false;
  }

  private hasMovingTrainNear(zMin: number, zMax: number): boolean {
    for (const obs of this.obstacles) {
      if (obs.cleared || obs.speedOffset <= 0) continue;
      if (obs.z >= zMin && obs.z <= zMax) return true;
    }
    return false;
  }

  private clearDynamicEntities() {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const c of this.collectibles) this.scene.remove(c.mesh);
    for (const s of this.sparks) this.scene.remove(s.mesh);
    this.obstacles = [];
    this.collectibles = [];
    this.sparks = [];
    this.lastPatternWasThreeRows = false;
    this.nextThreeRowsDist = 95 + Math.random() * 145;
    this.chunksSinceRamp = 1;
  }

  private prepopulateTrack() {
    while (this.nextSpawnZ > -145) {
      this.spawnNextPattern();
    }
  }

  private spawnNextPattern() {
    const zStart = this.nextSpawnZ;
    const spawnedDist = this.distance + Math.max(0, -zStart);
    const diff = Math.min(1, spawnedDist / 700);
    const patternRoll = Math.random();
    const variants = ['blue_yellow', 'green_orange', 'red_white', 'graffiti'] as const;
    const pickVariant = () => variants[Math.floor(Math.random() * variants.length)];
    const nearbyMoving = this.hasMovingTrainNear(zStart - 45, zStart + 45);
    const nearbyRamp = this.hasRampTrainNear(zStart - 45, zStart + 45);
    const canSpawnRamp = this.chunksSinceRamp >= 2 && !nearbyMoving;

    // Training Mode: ONLY 3-row coins ("3 fileiras") + white barriers, zero trains!
    if (this.gameMode === 'training') {
      const kinds: ('barrier_low' | 'barrier_high' | 'barrier_mid')[] = [
        'barrier_low',
        'barrier_high',
        'barrier_mid',
      ];
      if (!this.lastPatternWasThreeRows) {
        for (let l = 0; l < 3; l++) {
          this.spawnCoinLine(l, 0.75, zStart - 6, 5, 1.45);
        }
        this.lastPatternWasThreeRows = true;
        this.nextSpawnZ = zStart - 26;
      } else {
        const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
        const barCount = Math.random() < 0.65 ? 2 : 1;
        for (let b = 0; b < barCount; b++) {
          const lane = lanes[b];
          const k = kinds[Math.floor(Math.random() * kinds.length)];
          this.spawnBarrier(lane, zStart - 7 - b * 4, k);
        }
        this.lastPatternWasThreeRows = false;
        this.nextSpawnZ = zStart - 24;
      }
      return;
    }

    // Tunnel Zones ("Tunel com barreira" & "Tunel sem barreira")
    const chunkMode = this.getChunkModeAtZ(zStart - 8);
    const isLandingClear = this.isJetpackLandingZone(zStart);

    if (chunkMode === 'tunnel_sidewalk') {
      // Tunnel WITHOUT Barrier: coins ONLY on the left & right elevated sidewalks (0 & 2), NONE in center (1)!
      this.tunnelTrainSeqIndex = 0;
      this.lastPatternWasThreeRows = false;
      this.chunksSinceRamp += 1;
      this.spawnCoinLine(0, 1.02, zStart - 2, 6, 2.5);
      this.spawnCoinLine(2, 1.02, zStart - 2, 6, 2.5);
      if (Math.random() < 0.35) {
        this.maybeSpawnSpecialItem(Math.random() < 0.5 ? 0 : 2, 1.25, zStart - 17);
      }
      this.nextSpawnZ = zStart - 20;
      return;
    }

    if (chunkMode === 'tunnel_barrier') {
      // Tunnel WITH Barrier: central divider pillars on center lane (1) + alternating train sequence Left -> Right -> Left -> Right -> Left!
      this.lastPatternWasThreeRows = false;
      this.chunksSinceRamp += 1;
      const seq: (0 | 2)[] = [0, 2, 0, 2, 0];
      const trainLane = seq[this.tunnelTrainSeqIndex % seq.length];
      const openLane = trainLane === 0 ? 2 : 0;
      this.tunnelTrainSeqIndex += 1;

      this.spawnTunnelPillar(1, zStart - 11);
      if (!isLandingClear) {
        this.spawnTrain(trainLane, zStart - 11, pickVariant(), false, 0);
      }
      this.spawnCoinLine(openLane, 0.75, zStart - 3, 6, 2.4);
      this.nextSpawnZ = zStart - 21.5;
      return;
    }

    this.tunnelTrainSeqIndex = 0;

    // Jetpack Landing Safe Zone: ALWAYS drop onto a train-free stretch!
    if (isLandingClear) {
      this.lastPatternWasThreeRows = false;
      this.chunksSinceRamp += 1;
      const freeLane = Math.floor(Math.random() * 3);
      this.spawnCoinLine(freeLane, 0.75, zStart - 2, 6, 2.2);
      const otherLanes = [0, 1, 2].filter((l) => l !== freeLane);
      if (Math.random() < 0.5) {
        this.spawnBarrier(otherLanes[0], zStart - 10, 'barrier_low');
      }
      this.nextSpawnZ = zStart - 24;
      return;
    }

    // Randomized "3 fileiras" checkpoint per run (changes every run, never spams, zero trains in corridor)
    if (spawnedDist >= this.nextThreeRowsDist && !this.lastPatternWasThreeRows) {
      const threeRowZ = zStart - 8;
      for (let l = 0; l < 3; l++) {
        this.spawnCoinLine(l, 0.75, threeRowZ - 6, 5, 1.45);
      }
      this.maybeSpawnPowerup(Math.floor(Math.random() * 3), 1.0, threeRowZ - 19);
      const spacingSlack = (1 - diff) * 9;
      this.nextSpawnZ = threeRowZ - (38 + spacingSlack * 0.5);
      this.lastPatternWasThreeRows = true;
      this.nextThreeRowsDist = spawnedDist + 170 + Math.random() * 170;
      this.chunksSinceRamp += 1;
      return;
    }

    // Easy opening stretch (< 130m): randomized trains (if ramp spawns, NO moving train!)
    if (spawnedDist < 130) {
      const wasThreeRows = this.lastPatternWasThreeRows;
      this.lastPatternWasThreeRows = false;
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const freeLane = lanes[0];
      const trainLane = lanes[1];
      const extraLane = lanes[2];

      this.spawnCoinLine(freeLane, 0.75, zStart, 6, 2.3);
      if (wasThreeRows || Math.random() < 0.25) {
        this.spawnBarrier(trainLane, zStart - 6, Math.random() < 0.5 ? 'barrier_low' : 'barrier_high');
        this.chunksSinceRamp += 1;
      } else {
        const useRamp = canSpawnRamp && Math.random() < 0.3;
        const movingSpeed = !useRamp && !nearbyRamp && spawnedDist > 50 && Math.random() < 0.35 ? 4.5 + Math.random() * 2.5 : 0;
        const trainZ = zStart - (movingSpeed > 0 ? 18 : 9 + Math.random() * 5);
        this.spawnTrain(trainLane, trainZ, pickVariant(), useRamp, movingSpeed);
        if (useRamp) {
          this.chunksSinceRamp = 0;
          for (let i = 0; i < 4; i++) {
            this.spawnCoin(trainLane, TRAIN_ROOF_Y + 0.85, trainZ + 4 - i * 2.2);
          }
        } else {
          this.chunksSinceRamp += 1;
        }
        if (spawnedDist > 65 && Math.random() < 0.35) {
          this.spawnBarrier(extraLane, zStart - 10, 'barrier_low');
        }
      }
      this.maybeSpawnPowerup(freeLane, 1.0, zStart - 16);
      this.nextSpawnZ = zStart - 38;
      return;
    }

    const spacingSlack = (1 - diff) * 9;
    const forceBarrierAfterThreeRows = this.lastPatternWasThreeRows;

    if (forceBarrierAfterThreeRows) {
      // Safe barrier-only buffer right after "3 fileiras" so no oncoming train enters the 3-row corridor
      this.lastPatternWasThreeRows = false;
      this.chunksSinceRamp += 1;
      const kinds: ('barrier_low' | 'barrier_high' | 'barrier_mid')[] = ['barrier_low', 'barrier_high', 'barrier_mid'];
      const clearLane = Math.floor(Math.random() * 3);
      for (let l = 0; l < 3; l++) {
        if (l !== clearLane) {
          const k = kinds[Math.floor(Math.random() * kinds.length)];
          this.spawnBarrier(l, zStart - 6, k);
          this.spawnCoin(l, k === 'barrier_low' ? 2.35 : 0.75, zStart - 6);
        } else {
          this.spawnCoinLine(l, 0.75, zStart - 2, 4, 2.1);
          this.maybeSpawnSpecialItem(l, 0.95, zStart - 12);
        }
      }
      this.nextSpawnZ = zStart - (28 + spacingSlack);
      return;
    }

    this.lastPatternWasThreeRows = false;

    if (patternRoll < 0.34 || (patternRoll >= 0.86 && !canSpawnRamp)) {
      // Pattern A: Random 1-2 Train Mix — if useRamp is true, NO moving train spawns in this pattern!
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const laneA = lanes[0];
      const laneB = lanes[1];
      const openLane = lanes[2];

      const twoTrains = Math.random() < 0.48 + diff * 0.32;
      const useRamp = canSpawnRamp && Math.random() < 0.28;
      const moveA = !useRamp && !nearbyRamp && Math.random() < 0.32;
      const zA = zStart - (moveA ? 18 + Math.random() * 6 : 8 + Math.random() * 6);
      const speedA = moveA ? 4.8 + diff * 7.2 + Math.random() * 2.5 : 0;

      this.spawnTrain(laneA, zA, pickVariant(), useRamp, speedA);
      if (useRamp) {
        this.chunksSinceRamp = 0;
        for (let i = 0; i < 5; i++) {
          this.spawnCoin(laneA, 0.75 + (i / 4) * 2.9, zA + 13 - i * 1.1);
        }
        for (let i = 0; i < 5; i++) {
          this.spawnCoin(laneA, TRAIN_ROOF_Y + 0.85, zA + 5 - i * 2.2);
        }
        this.maybeSpawnSpecialItem(laneA, TRAIN_ROOF_Y + 1.0, zA - 6);
      } else {
        this.chunksSinceRamp += 1;
      }

      if (twoTrains) {
        // Strict rule: if a ramp spawned anywhere in this pattern or nearby, NO moving train!
        const moveB = !useRamp && !nearbyRamp && !moveA && Math.random() < 0.28;
        const zB = zStart - (moveB ? 19 + Math.random() * 7 : 9 + Math.random() * 8);
        const speedB = moveB ? 5.2 + diff * 7.0 : 0;
        this.spawnTrain(laneB, zB, pickVariant(), false, speedB);
      } else {
        this.spawnCoinLine(laneB, 0.75, zStart, 4, 2.2);
      }

      if (diff > 0.32 && Math.random() < 0.45) {
        this.spawnBarrier(openLane, zStart - 8, Math.random() < 0.5 ? 'barrier_low' : 'barrier_high');
      }
      this.spawnCoinLine(openLane, 0.75, zStart + 1, 5, 2.1);
      this.maybeSpawnPowerup(openLane, 1.0, zStart - 16);

      this.nextSpawnZ = zStart - (30 + spacingSlack);
    } else if (patternRoll < 0.62) {
      // Pattern B: If a ramp spawns, NEVER spawn a moving train in the same stretch!
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const laneA = lanes[0];
      const laneB = lanes[1];
      const freeLane = lanes[2];

      const spawnMoving = !nearbyRamp && Math.random() < 0.62;
      if (spawnMoving) {
        const trainSpeed = 5.2 + Math.random() * 3.5 + diff * 7.5;
        this.spawnTrain(laneA, zStart - (18 + Math.random() * 7), pickVariant(), false, trainSpeed);
        if (Math.random() < 0.72) {
          this.spawnTrain(laneB, zStart - (8 + Math.random() * 7), pickVariant(), false, 0);
        } else {
          this.spawnBarrier(laneB, zStart - 8, Math.random() < 0.5 ? 'barrier_low' : 'barrier_mid');
        }
        this.chunksSinceRamp += 1;
      } else {
        const useRamp = canSpawnRamp && Math.random() < 0.55;
        this.spawnTrain(laneA, zStart - (9 + Math.random() * 5), pickVariant(), useRamp, 0);
        if (useRamp) {
          this.chunksSinceRamp = 0;
        } else {
          this.chunksSinceRamp += 1;
        }
        this.spawnBarrier(laneB, zStart - 8, Math.random() < 0.5 ? 'barrier_low' : 'barrier_mid');
      }

      this.spawnCoinLine(freeLane, 0.75, zStart, 6, 2.3);
      if (diff > 0.42 && Math.random() < 0.5) {
        this.spawnBarrier(freeLane, zStart - 16, Math.random() < 0.5 ? 'barrier_low' : 'barrier_high');
      }
      this.maybeSpawnPowerup(freeLane, 1.0, zStart - 21);

      this.nextSpawnZ = zStart - (32 + spacingSlack);
    } else if (patternRoll < 0.86) {
      // Pattern C: Train + Hurdle Gauntlet Mix
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const trainLane = lanes[0];
      const hurdleLaneA = lanes[1];
      const hurdleLaneB = lanes[2];
      const kinds: ('barrier_low' | 'barrier_high' | 'barrier_mid')[] = ['barrier_low', 'barrier_high', 'barrier_mid'];

      const isMoving = !nearbyRamp && diff > 0.16 && Math.random() < 0.42;
      const useRamp = !isMoving && canSpawnRamp && Math.random() < 0.22;
      const trainZ = zStart - (isMoving ? 19 + Math.random() * 6 : 8 + Math.random() * 8);
      const speed = isMoving ? 5.0 + diff * 7.2 : 0;
      this.spawnTrain(trainLane, trainZ, pickVariant(), useRamp, speed);
      if (useRamp) {
        this.chunksSinceRamp = 0;
      } else {
        this.chunksSinceRamp += 1;
      }

      const kA = kinds[Math.floor(Math.random() * kinds.length)];
      this.spawnBarrier(hurdleLaneA, zStart - 4, kA);
      this.spawnCoin(hurdleLaneA, kA === 'barrier_low' ? 2.35 : 0.75, zStart - 4);

      if (Math.random() < 0.55) {
        const kB = kinds[Math.floor(Math.random() * kinds.length)];
        this.spawnBarrier(hurdleLaneB, zStart - 13, kB);
        this.spawnCoin(hurdleLaneB, kB === 'barrier_low' ? 2.35 : 0.75, zStart - 13);
      } else {
        this.spawnCoinLine(hurdleLaneB, 0.75, zStart - 2, 5, 2.1);
        this.maybeSpawnSpecialItem(hurdleLaneB, 0.95, zStart - 16);
      }

      this.nextSpawnZ = zStart - (29 + spacingSlack);
    } else {
      // Pattern D: Triple-Lane Train Yard (stationary + 1 ramp, zero moving trains)
      this.chunksSinceRamp = 0;
      const rampLane = Math.floor(Math.random() * 3);

      for (let l = 0; l < 3; l++) {
        this.spawnTrain(l, zStart - 11, pickVariant(), l === rampLane, 0);
      }
      const secondRoofLane = (rampLane + (Math.random() < 0.5 ? 1 : 2)) % 3;
      this.spawnTrain(secondRoofLane, zStart - 29, pickVariant(), false, 0);

      for (let i = 0; i < 4; i++) {
        this.spawnCoin(rampLane, TRAIN_ROOF_Y + 0.85, zStart - 5 - i * 2.2);
      }
      this.spawnCoin(secondRoofLane, TRAIN_ROOF_Y + 2.4, zStart - 20);
      for (let i = 0; i < 5; i++) {
        this.spawnCoin(secondRoofLane, TRAIN_ROOF_Y + 0.85, zStart - 23 - i * 2.2);
      }
      this.maybeSpawnPowerup(secondRoofLane, TRAIN_ROOF_Y + 1.05, zStart - 35);

      this.nextSpawnZ = zStart - (42 + spacingSlack * 0.5);
    }
  }

  private canMoveTrainInLane(lane: number, spawnZ: number): boolean {
    if (this.hasRampTrainNear(spawnZ - 48, spawnZ + 48)) {
      return false;
    }
    for (const obs of this.obstacles) {
      if (obs.cleared || obs.lane !== lane) continue;
      if (!obs.kind.startsWith('train_')) continue;
      // Moving trains advance (+Z) faster than stationary/ramped trains ahead of them;
      // disallow moving trains behind ramped trains or close stationary trains in the same lane.
      if (obs.z >= spawnZ - 4 && (obs.hasRamp || obs.speedOffset === 0)) {
        return false;
      }
    }
    return true;
  }

  private spawnTrain(
    lane: number,
    z: number,
    variant: 'blue_yellow' | 'green_orange' | 'red_white' | 'graffiti',
    hasRamp: boolean,
    speedOffset: number,
  ) {
    // Hard guard: moving train NEVER spawns alongside/near a ramp train, and never shares a ramp
    const safeRamp = speedOffset > 0 || this.hasMovingTrainNear(z - 45, z + 45) ? false : hasRamp;
    let safeSpeed = safeRamp ? 0 : speedOffset;
    if (safeSpeed > 0 && !this.canMoveTrainInLane(lane, z)) {
      safeSpeed = 0;
    }

    const mesh = createTrainCar(variant, safeRamp, this.worldAssets);
    mesh.position.set(LANE_XS[lane], 0, z);
    this.scene.add(mesh);

    this.obstacles.push({
      id: this.nextEntityId++,
      kind: safeSpeed > 0 ? 'train_moving' : safeRamp ? 'train_ramp' : 'train_static',
      lane,
      z,
      speedOffset: safeSpeed,
      hasRamp: safeRamp,
      cleared: false,
      dodgedCounted: false,
      mesh,
    });
  }

  private spawnTunnelPillar(lane: number, z: number) {
    const mesh = createTunnelPillarBarrier(this.worldAssets);
    mesh.position.set(LANE_XS[lane], 0, z);
    this.scene.add(mesh);

    this.obstacles.push({
      id: this.nextEntityId++,
      kind: 'barrier_pillar',
      lane,
      z,
      speedOffset: 0,
      hasRamp: false,
      cleared: false,
      dodgedCounted: false,
      mesh,
    });
  }

  private spawnBarrier(lane: number, z: number, kind: 'barrier_low' | 'barrier_high' | 'barrier_mid') {
    const mesh =
      kind === 'barrier_low'
        ? createBarrierLow(this.worldAssets)
        : kind === 'barrier_high'
        ? createBarrierHigh(this.worldAssets)
        : createBarrierDouble(this.worldAssets);
    mesh.position.set(LANE_XS[lane], 0, z);
    this.scene.add(mesh);

    this.obstacles.push({
      id: this.nextEntityId++,
      kind,
      lane,
      z,
      speedOffset: 0,
      hasRamp: false,
      cleared: false,
      dodgedCounted: false,
      mesh,
    });
  }

  private spawnCoin(lane: number, y: number, z: number) {
    const mesh = this.worldAssets.coinTemplate.clone();
    const x = LANE_XS[lane];
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      id: this.nextEntityId++,
      kind: 'coin',
      lane,
      x,
      y,
      z,
      collected: false,
      magnetized: false,
      mesh,
    });
  }

  private spawnCoinLine(lane: number, y: number, zStart: number, count: number, spacing: number) {
    for (let i = 0; i < count; i++) {
      this.spawnCoin(lane, y, zStart - i * spacing);
    }
  }

  private spawnAerialCoinLines(count: number) {
    let curLane = Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      if (i % 6 === 0) curLane = Math.floor(Math.random() * 3);
      this.spawnCoin(curLane, 7.2, -16 - i * 2.4);
    }
  }

  private maybeSpawnPowerup(lane: number, y: number, z: number) {
    if (Math.random() > 0.42) return;
    const types: PowerupType[] = ['jetpack', 'magnet', 'multiplier', 'sneakers', 'pogo'];
    const pType = types[Math.floor(Math.random() * types.length)];
    const mesh = this.worldAssets.powerupTemplates[pType].clone();
    const x = LANE_XS[lane];
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    this.collectibles.push({
      id: this.nextEntityId++,
      kind: 'powerup',
      powerupType: pType,
      lane,
      x,
      y,
      z,
      collected: false,
      magnetized: false,
      mesh,
    });
  }

  private maybeSpawnSpecialItem(lane: number, y: number, z: number) {
    const r = Math.random();
    if (r < 0.14) {
      const mesh = this.worldAssets.keyTemplate.clone();
      const x = LANE_XS[lane];
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.collectibles.push({
        id: this.nextEntityId++,
        kind: 'key',
        lane,
        x,
        y,
        z,
        collected: false,
        magnetized: false,
        mesh,
      });
    } else if (r < 0.28) {
      const mesh = this.worldAssets.boxTemplate.clone();
      const x = LANE_XS[lane];
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.collectibles.push({
        id: this.nextEntityId++,
        kind: 'box',
        lane,
        x,
        y,
        z,
        collected: false,
        magnetized: false,
        mesh,
      });
    } else if (r < 0.48) {
      const missingIndices = this.saveData.wordCollected
        .map((got, idx) => (got ? -1 : idx))
        .filter((idx) => idx >= 0);
      if (missingIndices.length > 0) {
        const word = DAILY_WORDS[this.saveData.dailyWordIndex % DAILY_WORDS.length];
        const letterIdx = missingIndices[Math.floor(Math.random() * missingIndices.length)];
        const letterChar = word[letterIdx];
        let tpl = this.worldAssets.letterTemplates.get(letterChar);
        if (!tpl) {
          tpl = createLetterMesh(letterChar, this.curveUniforms);
          this.worldAssets.letterTemplates.set(letterChar, tpl);
        }
        const mesh = tpl.clone();
        const x = LANE_XS[lane];
        mesh.position.set(x, y, z);
        this.scene.add(mesh);
        this.collectibles.push({
          id: this.nextEntityId++,
          kind: 'letter',
          letterIndex: letterIdx,
          lane,
          x,
          y,
          z,
          collected: false,
          magnetized: false,
          mesh,
        });
      }
    }
  }

  // ==================== SPARKS & CLEAR ====================

  private getSparkMaterial(color: number): THREE.MeshBasicMaterial {
    let mat = this.sparkMats.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.sparkMats.set(color, mat);
    }
    return mat;
  }

  private spawnBurstSparks(x: number, y: number, z: number, color: number, count: number) {
    const mat = this.getSparkMaterial(color);
    for (let i = 0; i < count; i++) {
      const mesh = this.sparkPool.pop() || new THREE.Mesh(this.sparkGeo, mat);
      mesh.material = mat;
      mesh.visible = true;
      mesh.scale.setScalar(1);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 3 + Math.random() * 6;
      this.sparks.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 2 + Math.random() * 5.5,
        vz: Math.sin(angle) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  private clearObstaclesWithin(maxDistZ: number) {
    for (const obs of this.obstacles) {
      if (obs.z > -maxDistZ && obs.z < 12) {
        obs.cleared = true;
        obs.mesh.visible = false;
      }
    }
  }

  private clearTrainsWithin(maxDistZ: number) {
    for (const obs of this.obstacles) {
      if (obs.kind.startsWith('train_') && obs.z > -maxDistZ && obs.z < 12) {
        obs.cleared = true;
        obs.mesh.visible = false;
      }
    }
  }

  // ==================== MAIN TICK ====================

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.phase === 'menu') {
      this.updateMenuShowcase(dt);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt);
    } else if (this.phase === 'crash_prompt') {
      this.saveMeTimer -= dt;
      if (this.saveMeTimer <= 0) {
        this.finishGameOver();
      }
      this.updateSparks(dt);
      this.emitHud(false);
    } else if (this.phase === 'gameover') {
      this.updateSparks(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateMenuShowcase(dt: number) {
    // Runner idles confidently facing down the tracks with gentle bob & arm sway
    this.runner.group.position.set(0, 0, 0);
    this.runner.bodyPivot.rotation.set(0, 0, 0);
    this.runner.bodyPivot.position.y = Math.sin(this.elapsed * 3.2) * 0.04;
    if (this.saveData.selectedCharacter === 'fresh') {
      this.runner.leftArm.rotation.x = -0.15;
      this.runner.leftArm.rotation.z = -1.42;
    } else {
      this.runner.leftArm.rotation.x = Math.sin(this.elapsed * 2.2) * 0.14;
      this.runner.leftArm.rotation.z = 0;
    }
    this.runner.rightArm.rotation.x = -Math.sin(this.elapsed * 2.2) * 0.14;
    this.runner.rightArm.rotation.z = 0;
    this.runner.leftLeg.rotation.x = 0;
    this.runner.rightLeg.rotation.x = 0;
    this.runner.hoverboard.visible = false;
    this.runner.jetpack.visible = false;
    this.runner.magnetHalo.visible = false;
    this.runner.superShoeL.visible = false;
    this.runner.superShoeR.visible = false;

    this.runner.capeGroup.rotation.x = 0.14 + Math.sin(this.elapsed * 2.4) * 0.05;
    this.runner.capeLower.rotation.x = 0.08 + Math.sin(this.elapsed * 3.1 - 0.8) * 0.07;
    if (this.saveData.selectedCharacter === 'flanbot') {
      this.runner.setRainbowPhase(this.elapsed * 0.85);
    }

    this.guard.group.position.set(-1.35, 0, 1.9);
    this.guard.group.rotation.y = -0.3;
    this.dog.group.position.set(1.25, 0, 1.4);
    this.dog.group.rotation.y = 0.25;
    this.dog.tail.rotation.z = Math.sin(this.elapsed * 12) * 0.45;

    this.runnerShadow.position.set(0, 0.04, 0);
    this.guardShadow.position.set(-1.35, 0.04, 1.9);
    this.dogShadow.position.set(1.25, 0.04, 1.4);

    // Gentle orbit-like hero camera angle in menu with wide FOV
    const targetCamX = 1.95 + Math.sin(this.elapsed * 0.45) * 0.35;
    const targetCamY = 2.05;
    const targetCamZ = 5.15;
    this.camX = THREE.MathUtils.damp(this.camX, targetCamX, 5, dt);
    this.camY = THREE.MathUtils.damp(this.camY, targetCamY, 5, dt);
    this.camZ = THREE.MathUtils.damp(this.camZ, targetCamZ, 5, dt);
    this.camFov = THREE.MathUtils.damp(this.camFov, 86, 5, dt);
    this.camera.fov = this.camFov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(this.camX, this.camY, this.camZ);
    this.camera.lookAt(0, 1.15, -4);
  }

  private updatePlaying(dt: number) {
    // 1. Dynamic world curvature drift
    this.curveSwitchTimer -= dt;
    if (this.curveSwitchTimer <= 0) {
      this.curveSwitchTimer = 15 + Math.random() * 10;
      this.curveTargetX = (Math.random() - 0.5) * 0.0022;
      this.curveTargetY = -0.00015 + (Math.random() - 0.5) * 0.0005;
    }
    this.curveUniforms.uCurveX.value = THREE.MathUtils.damp(
      this.curveUniforms.uCurveX.value,
      this.curveTargetX,
      0.35,
      dt,
    );
    this.curveUniforms.uCurveY.value = THREE.MathUtils.damp(
      this.curveUniforms.uCurveY.value,
      this.curveTargetY,
      0.35,
      dt,
    );

    // 2. Speed progression (starts easy and steadily speeds up)
    this.baseSpeed = Math.min(36.0, 12.5 + this.distance * 0.0115);
    let speedMult = 1.0;
    if (this.hoverboardTimer > 0 && this.selectedBoardPreset.perk === 'speed') speedMult = 1.18;
    if (this.jetpackTimer > 0) speedMult = this.headstartBurstTimer > 0 ? 2.2 : 1.72;
    this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, this.baseSpeed * speedMult, 6, dt);

    const dz = this.currentSpeed * dt;
    this.distance += dz;
    if (this.gameMode === 'no_coin' && !this.noCoinPaused) {
      this.noCoinElapsed += dt;
    }

    if (this.headstartWindow > 0) this.headstartWindow = Math.max(0, this.headstartWindow - dt);
    if (this.boosterWindow > 0) this.boosterWindow = Math.max(0, this.boosterWindow - dt);
    if (this.headstartBurstTimer > 0) this.headstartBurstTimer = Math.max(0, this.headstartBurstTimer - dt);
    if (this.jetpackLandingSafeTimer > 0) this.jetpackLandingSafeTimer = Math.max(0, this.jetpackLandingSafeTimer - dt);
    if (this.jetpackTimer > 0) {
      this.jetpackTimer = Math.max(0, this.jetpackTimer - dt);
      if (this.jetpackTimer === 0) {
        this.jetpackLandingSafeTimer = 1.6;
        this.clearTrainsWithin(36);
      }
    }
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.multTimer > 0) this.multTimer = Math.max(0, this.multTimer - dt);
    if (this.sneakersTimer > 0) this.sneakersTimer = Math.max(0, this.sneakersTimer - dt);
    if (this.pogoTimer > 0) this.pogoTimer = Math.max(0, this.pogoTimer - dt);
    if (this.hoverboardTimer > 0) this.hoverboardTimer = Math.max(0, this.hoverboardTimer - dt);
    if (this.hoverboardCooldown > 0) this.hoverboardCooldown = Math.max(0, this.hoverboardCooldown - dt);
    if (this.invincibilityTimer > 0) this.invincibilityTimer = Math.max(0, this.invincibilityTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.stumbleWobble > 0) this.stumbleWobble = Math.max(0, this.stumbleWobble - dt);
    if (this.coinComboTimer > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) this.coinCombo = 0;
    }

    const effMult = this.getEffectiveMultiplier();
    this.score += dz * 1.15 * effMult;
    if (this.score - this.lastReportedMissionScore >= 150) {
      this.lastReportedMissionScore = Math.floor(this.score);
      this.callbacks.onMissionProgress('score_single', this.lastReportedMissionScore, true);
    }
    if (
      !this.laGoldTriggeredThisRun &&
      this.score >= 100000 &&
      !this.saveData.unlockedBoards.includes('la_gold')
    ) {
      this.laGoldTriggeredThisRun = true;
      this.callbacks.onSecretBoardUnlocked('la_gold');
    }

    // 2b. Night / Day Zone Cycle (starts Night 0-400m, transitions to Day 400-800m, etc.)
    const zoneIndex = Math.floor(this.distance / 400);
    const isNightZone = zoneIndex % 2 === 0;
    const nextWeather: 'day' | 'night' = isNightZone ? 'night' : 'day';
    if (nextWeather !== this.currentWeather) {
      this.currentWeather = nextWeather;
      this.emitHud(true);
    }
    this.nightBlend = THREE.MathUtils.damp(this.nightBlend, isNightZone ? 1 : 0, 1.1, dt);
    this.applyClimateVisuals(this.nightBlend);

    // 3. Scroll & recycle track chunks (assigning Tunnel Zones cleanly in sync with scenery)
    for (const chunk of this.trackChunks) {
      chunk.z += dz;
      if (chunk.z > SEGMENT_LENGTH) {
        chunk.z -= this.trackChunks.length * SEGMENT_LENGTH;
        if (this.gameMode !== 'training' && this.jetpackTimer <= 0) {
          if (this.activeTunnelChunksRemaining > 0) {
            chunk.tunnelMode = this.activeTunnelKind;
            this.activeTunnelChunksRemaining -= 1;
          } else if (this.distance >= this.nextTunnelZoneDist) {
            this.activeTunnelKind = this.nextTunnelPick;
            chunk.tunnelMode = this.activeTunnelKind;
            this.activeTunnelChunksRemaining = this.activeTunnelKind === 'tunnel_barrier' ? 2 : 1;
            this.nextTunnelPick =
              this.activeTunnelKind === 'tunnel_barrier' ? 'tunnel_sidewalk' : 'tunnel_barrier';
            this.nextTunnelZoneDist = this.distance + 175;
          } else {
            chunk.tunnelMode = 'none';
          }
        } else {
          chunk.tunnelMode = 'none';
        }
        this.syncChunkVisuals(chunk);
      }
      chunk.group.position.z = chunk.z;
    }

    // 4. Advance & recycle obstacles
    this.nextSpawnZ += dz;
    while (this.nextSpawnZ > -145) {
      this.spawnNextPattern();
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      let nextZ = obs.z + dz + obs.speedOffset * dt;

      // Never allow a moving train to overtake or overlap any train (especially ramped trains) ahead in the same lane
      if (obs.speedOffset > 0 && !obs.cleared) {
        for (const other of this.obstacles) {
          if (other === obs || other.cleared || other.lane !== obs.lane) continue;
          if (!other.kind.startsWith('train_')) continue;
          if (other.z > obs.z) {
            const safeDist = TRAIN_HALF_LEN * 2 + (other.hasRamp ? RAMP_LEN : 0) + 4.0;
            const maxAllowedZ = other.z - safeDist;
            if (nextZ >= maxAllowedZ) {
              nextZ = Math.min(nextZ, maxAllowedZ);
              obs.speedOffset = 0;
              obs.kind = 'train_static';
            }
          }
        }
      }

      obs.z = nextZ;
      obs.mesh.position.z = obs.z;

      if (!obs.dodgedCounted && obs.z > 2.2) {
        obs.dodgedCounted = true;
        if (obs.kind.startsWith('train_')) {
          this.callbacks.onMissionProgress('trains_dodged', 1);
        }
      }

      if (obs.z > 26) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // 5. Runner horizontal & vertical physics (ultra-fluid lane damping + coupled lean)
    const targetX = LANE_XS[this.lane];
    this.runnerX = THREE.MathUtils.damp(this.runnerX, targetX, 24, dt);
    const velLean = THREE.MathUtils.clamp((targetX - this.runnerX) * -0.15, -0.36, 0.36);
    this.laneBank = THREE.MathUtils.damp(this.laneBank, velLean, 22, dt);

    if (this.queuedJump > 0) this.queuedJump -= dt;
    if (this.queuedRoll > 0) this.queuedRoll -= dt;
    if (this.rampJumpGrace > 0) this.rampJumpGrace = Math.max(0, this.rampJumpGrace - dt);
    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.rollTimer > 0) this.rollTimer = Math.max(0, this.rollTimer - dt);

    // Determine ground/ramp/train roof support height at runner's current (x, z=0)
    const { supportY, onRamp } = this.computeSupportHeight(this.runnerX);

    if (this.jetpackTimer > 0) {
      // Smoothly ascend to jetpack cruise height
      this.runnerY = THREE.MathUtils.damp(this.runnerY, 7.2, 6.5, dt);
      this.runnerVy = 0;
      this.isGrounded = false;
      this.isOnTrain = false;
      this.isOnRamp = false;
    } else {
      this.runnerVy -= 35 * dt;
      this.runnerY += this.runnerVy * dt;
      this.isOnTrain = supportY > 0.2;

      if (this.runnerY <= supportY) {
        this.runnerY = supportY;
        this.runnerVy = 0;
        this.isGrounded = true;
        this.isOnRamp = onRamp;
        this.coyoteTimer = this.isOnTrain ? 0.2 : 0.12;
        this.fastFalling = false;
        this.doubleJumpAvailable = true;

        if (this.queuedJump > 0) {
          this.executeJump(false);
        } else if (this.queuedRoll > 0) {
          this.startRoll();
        }
      } else {
        this.isGrounded = false;
        this.isOnRamp = false;
      }
    }

    // 6. Collision detection with obstacles
    if (this.jetpackTimer <= 0 && this.invincibilityTimer <= 0) {
      this.checkObstacleCollisions();
      if (this.phase !== 'playing') return;
    }

    // 7. Collectibles update (spinning, magnet pull, pickup)
    this.updateCollectibles(dt, dz);

    // 8. Animate Runner, Guard, Dog, and Contact Shadows
    this.animateActors(dt);

    // 9. Update particle sparks
    this.updateSparks(dt);

    // 10. Ultra-steady chase camera (damped position, damped lookAt, minimal roll & soft impact)
    const targetCamX = this.runnerX * 0.62;
    const targetCamY = this.runnerY + (this.jetpackTimer > 0 ? 3.15 : 3.25);
    const targetCamZ = this.jetpackTimer > 0 ? 8.6 : 7.4;
    const targetFov = this.jetpackTimer > 0 ? 94 : 90;

    this.camX = THREE.MathUtils.damp(this.camX, targetCamX, 10, dt);
    this.camY = THREE.MathUtils.damp(this.camY, targetCamY, 7.5, dt);
    this.camZ = THREE.MathUtils.damp(this.camZ, targetCamZ, 8, dt);
    this.camLookX = THREE.MathUtils.damp(this.camLookX, this.runnerX * 0.45, 10, dt);
    this.camLookY = THREE.MathUtils.damp(this.camLookY, this.runnerY + 1.32, 7.5, dt);
    this.camRoll = THREE.MathUtils.damp(this.camRoll, this.laneBank * 0.06, 10, dt);
    this.camFov = THREE.MathUtils.damp(this.camFov, targetFov, 5, dt);

    let shakeX = 0;
    let shakeY = 0;
    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 3.2);
      shakeX = Math.sin(this.elapsed * 26) * this.camShake * 0.07;
      shakeY = Math.cos(this.elapsed * 32) * this.camShake * 0.05;
    }

    if (Math.abs(this.camera.fov - this.camFov) > 0.02) {
      this.camera.fov = this.camFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(this.camX + shakeX, this.camY + shakeY, this.camZ);
    this.camera.lookAt(this.camLookX, this.camLookY, -9);
    this.camera.rotation.z = this.camRoll;

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.095) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private computeSupportHeight(rx: number): { supportY: number; onRamp: boolean } {
    let highest = 0;
    let onRamp = false;

    // Elevated left & right sidewalks in Tunnel Without Barrier
    if (this.getChunkModeAtZ(0) === 'tunnel_sidewalk' && Math.abs(rx) > 1.35) {
      highest = 0.26;
    }

    for (const obs of this.obstacles) {
      if (obs.cleared) continue;
      if (!obs.kind.startsWith('train_')) continue;
      const laneX = LANE_XS[obs.lane];
      if (Math.abs(rx - laneX) > 1.18) continue;

      // On main train roof?
      if (obs.z >= -TRAIN_HALF_LEN - 0.35 && obs.z <= TRAIN_HALF_LEN + 0.35) {
        if (this.runnerY >= TRAIN_ROOF_Y - 0.72) {
          highest = Math.max(highest, TRAIN_ROOF_Y);
          onRamp = false;
        }
      }
      // On boarding ramp (between +TRAIN_HALF_LEN and +TRAIN_HALF_LEN + RAMP_LEN)?
      if (obs.hasRamp && this.rampJumpGrace <= 0) {
        const rampFrontZ = obs.z + TRAIN_HALF_LEN + RAMP_LEN;
        const rampTopZ = obs.z + TRAIN_HALF_LEN;
        if (0 <= rampFrontZ && 0 >= rampTopZ) {
          const t = THREE.MathUtils.clamp((rampFrontZ - 0) / RAMP_LEN, 0, 1);
          const rampY = t * TRAIN_ROOF_Y;
          if (this.runnerY >= rampY - 0.85 && rampY > highest) {
            highest = rampY;
            onRamp = true;
          }
        }
      }
    }
    return { supportY: highest, onRamp };
  }

  private checkObstacleCollisions() {
    const isRolling = this.rollTimer > 0;
    const playerBottom = this.runnerY + 0.08;
    const playerTop = this.runnerY + (isRolling ? 0.82 : 1.72);

    for (const obs of this.obstacles) {
      if (obs.cleared) continue;
      const laneX = LANE_XS[obs.lane];
      const dx = Math.abs(this.runnerX - laneX);

      if (obs.kind.startsWith('train_')) {
        // Train horizontal & depth bounds
        if (dx > 1.02) continue;
        const zFront = obs.z + TRAIN_HALF_LEN;
        const zBack = obs.z - TRAIN_HALF_LEN;
        if (0 > zFront + 0.35 || 0 < zBack - 0.35) continue;

        // Safely riding on top of roof
        if (playerBottom >= TRAIN_ROOF_Y - 0.55) continue;

        // Check if player just side-switched into the train side -> Stumble instead of instant crash!
        const justSwitchedIn = this.prevLane !== this.lane && Math.abs(this.runnerX - laneX) > 0.42 && obs.z < TRAIN_HALF_LEN - 0.8;
        if (justSwitchedIn) {
          this.triggerStumble();
          return;
        }

        this.handleFrontalCrash('Bateu em um trem!');
        return;
      } else if (obs.kind === 'barrier_pillar') {
        if (dx > 0.72 || Math.abs(obs.z) > 0.78) continue;
        this.handleFrontalCrash('Bateu na pilastra do túnel!');
        return;
      } else if (obs.kind === 'barrier_low') {
        if (dx > 0.95 || Math.abs(obs.z) > 0.48) continue;
        if (playerBottom >= 1.05) continue; // jumped cleanly over!
        this.handleFrontalCrash('Tropeçou na barreira!');
        return;
      } else if (obs.kind === 'barrier_high') {
        if (dx > 0.98 || Math.abs(obs.z) > 0.48) continue;
        if (playerTop <= 1.32 || playerBottom >= 2.55) continue; // rolled under or jumped over!
        this.handleFrontalCrash('Bateu na placa alta!');
        return;
      } else if (obs.kind === 'barrier_mid') {
        if (dx > 0.95 || Math.abs(obs.z) > 0.48) continue;
        if (playerTop <= 1.06 || playerBottom >= 1.65) continue; // rolled under OR jumped over!
        this.handleFrontalCrash('Bateu na barreira dupla!');
        return;
      }
    }
  }

  private triggerStumble() {
    this.lane = this.prevLane;
    this.runnerX = LANE_XS[this.lane];
    this.stumbleWobble = 0.45;
    this.camShake = 0.35;
    this.sound.playStumble();

    if (this.stumbleTimer > 0) {
      // Santa was ALREADY right behind you — caught!
      this.handleFrontalCrash('O Papai Noel alcançou você!');
    } else {
      this.stumbleTimer = 5.5;
      this.sound.playWhistle();
    }
  }

  private handleFrontalCrash(reason: string) {
    // Hoverboard Shield saves you!
    if (this.hoverboardTimer > 0) {
      this.hoverboardTimer = 0;
      this.hoverboardCooldown = 3.2;
      this.invincibilityTimer = 2.2;
      this.camShake = 0.45;
      this.clearObstaclesWithin(22);
      this.spawnBurstSparks(this.runnerX, this.runnerY + 0.6, 0, 0xfacc15, 22);
      this.sound.playBoardBreak();
      this.emitHud(true);
      return;
    }

    this.sound.playCrash();
    this.sound.stopMusic();
    this.camShake = 0.55;
    this.crashReason = reason;
    this.spawnBurstSparks(this.runnerX, this.runnerY + 1.0, 0, 0xef4444, 16);

    const keyCost = Math.pow(2, this.saveMeUsesThisRun);
    if (this.saveData.totalKeys >= keyCost) {
      this.phase = 'crash_prompt';
      this.saveMeTimer = 5.0;
      this.emitHud(true);
    } else {
      this.finishGameOver();
    }
  }

  private finishGameOver() {
    this.phase = 'gameover';
    this.sound.stopMusic();
    this.callbacks.onMissionProgress('score_single', Math.floor(this.score), true);
    this.callbacks.onRunFinished({
      score: Math.floor(this.score),
      coins: this.runCoins,
      keys: this.runKeys,
      boxes: this.runBoxes,
      distance: Math.floor(this.distance),
      crashReason: this.crashReason,
      gameMode: this.gameMode,
      noCoinTime: this.gameMode === 'no_coin' ? this.noCoinElapsed : 0,
    });
    this.emitHud(true);
  }

  private updateCollectibles(dt: number, dz: number) {
    const runnerCenterY = this.runnerY + (this.rollTimer > 0 ? 0.55 : 0.95);

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      const prevZ = item.z;
      item.z += dz;

      // Only the Magnet power-up pulls coins across lanes
      if (item.kind === 'coin' && this.magnetTimer > 0 && item.z > -20 && item.z < 2.5) {
        item.magnetized = true;
      }

      if (item.magnetized) {
        item.x = THREE.MathUtils.damp(item.x, this.runnerX, 16, dt);
        item.y = THREE.MathUtils.damp(item.y, runnerCenterY, 16, dt);
        item.z = THREE.MathUtils.damp(item.z, 0, 16, dt);
      }

      item.mesh.position.set(item.x, item.y + Math.sin(this.elapsed * 4 + item.id) * 0.08, item.z);
      item.mesh.rotation.y += dt * (item.kind === 'coin' ? 3.8 : 2.6);

      // Pickup distance check
      const dx = Math.abs(item.x - this.runnerX);
      const dy = Math.abs(item.y - runnerCenterY);
      const distZ = Math.abs(item.z);
      const pickupRadius = item.kind === 'coin' ? 1.05 : 1.15;

      // Super Boots: when jumping/passing directly over a coin in your lane, the boot catches it underneath (disabled in No Coin so jumping over 3 rows stays clean)
      const crossedZ = prevZ <= 1.25 && item.z >= -1.25;
      const bootOverheadGrab =
        this.gameMode !== 'no_coin' &&
        this.sneakersTimer > 0 &&
        item.kind === 'coin' &&
        dx < 1.25 &&
        (distZ < 1.25 || crossedZ) &&
        this.runnerY >= item.y - 0.7 &&
        this.runnerY - item.y <= 7.5;

      if (!item.collected && ((dx < pickupRadius && dy < 1.15 && distZ < 1.15) || bootOverheadGrab)) {
        item.collected = true;
        this.handlePickup(item);
        this.scene.remove(item.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (item.z > 14) {
        this.scene.remove(item.mesh);
        this.collectibles.splice(i, 1);
      }
    }
  }

  private handlePickup(item: CollectibleEntity) {
    if (item.kind === 'coin') {
      const coinVal = this.saveData.doubleCoins ? 2 : 1;
      this.runCoins += coinVal;
      this.coinCombo += 1;
      this.coinComboTimer = 0.5;
      this.score += 10 * coinVal * this.getEffectiveMultiplier();
      this.sound.playCoin(this.coinCombo);
      this.spawnBurstSparks(item.x, item.y, 0, 0xfacc15, 5);
      this.callbacks.onMissionProgress('coins', coinVal);
      if (this.gameMode === 'no_coin') {
        this.noCoinFailedCoins += 1;
        if (!this.noCoinPaused) {
          this.noCoinPaused = true;
          this.sound.playStumble();
          this.emitHud(true);
        }
      }
    } else if (item.kind === 'key') {
      this.runKeys += 1;
      this.sound.playKeyOrBox();
      this.spawnBurstSparks(item.x, item.y, 0, 0x38bdf8, 12);
    } else if (item.kind === 'box') {
      this.runBoxes += 1;
      this.sound.playKeyOrBox();
      this.spawnBurstSparks(item.x, item.y, 0, 0xa855f7, 14);
    } else if (item.kind === 'letter' && item.letterIndex !== undefined) {
      this.sound.playKeyOrBox();
      this.spawnBurstSparks(item.x, item.y, 0, 0xfacc15, 14);
      this.callbacks.onLetterCollected(item.letterIndex);
    } else if (item.kind === 'powerup' && item.powerupType) {
      this.sound.playPowerup();
      this.callbacks.onMissionProgress('powerups', 1);
      this.spawnBurstSparks(item.x, item.y, 0, 0x4ade80, 14);
      const up = this.saveData.upgrades;
      if (item.powerupType === 'jetpack') {
        this.jetpackMax = getPowerupDuration(8.5, up.jetpack);
        this.jetpackTimer = this.jetpackMax;
        this.spawnAerialCoinLines(38);
      } else if (item.powerupType === 'magnet') {
        this.magnetMax = getPowerupDuration(9.5, up.magnet);
        this.magnetTimer = this.magnetMax;
      } else if (item.powerupType === 'multiplier') {
        this.multMax = getPowerupDuration(9.5, up.multiplier);
        this.multTimer = this.multMax;
      } else if (item.powerupType === 'sneakers') {
        this.sneakersMax = getPowerupDuration(9.5, up.sneakers);
        this.sneakersTimer = this.sneakersMax;
      } else if (item.powerupType === 'pogo') {
        this.runnerVy = 21.5;
        this.isGrounded = false;
        this.pogoTimer = 1.6;
        // Spawn arc of bonus coins in the sky!
        for (let i = 1; i <= 7; i++) {
          const arcY = 2.6 + Math.sin((i / 8) * Math.PI) * 5.2;
          this.spawnCoin(this.lane, arcY, -i * 2.6);
        }
      }
    }
  }

  private animateActors(dt: number) {
    const runFreq = this.currentSpeed * 0.72;
    const stride = Math.sin(this.elapsed * runFreq);

    this.runner.group.position.set(this.runnerX, this.runnerY, 0);
    this.runner.group.rotation.z = this.laneBank + (this.stumbleWobble > 0 ? Math.sin(this.elapsed * 40) * 0.16 : 0);

    // Toggle power-up visual attachments
    const onBoard = this.hoverboardTimer > 0 && this.jetpackTimer <= 0;
    const onJetpack = this.jetpackTimer > 0;
    this.runner.hoverboard.visible = onBoard;
    this.runner.jetpack.visible = onJetpack;
    this.runner.magnetHalo.visible = this.magnetTimer > 0;
    this.runner.magnetHalo.rotation.y += dt * 4.5;
    this.runner.superShoeL.visible = this.sneakersTimer > 0;
    this.runner.superShoeR.visible = this.sneakersTimer > 0;

    // Smoothly damped pose transitions for ultra-fluid movement
    const poseDamp = 24;
    let targetBodyY = 0;
    let targetPitch = 0;
    let targetYaw = 0;
    let targetArmLX = 0;
    let targetArmLZ = 0;
    let targetArmRX = 0;
    let targetArmRZ = 0;
    let targetLegLX = 0;
    let targetLegRX = 0;

    if (onJetpack) {
      targetPitch = -0.35;
      targetArmLX = -0.35;
      targetArmRX = -0.35;
      targetLegLX = 0.25;
      targetLegRX = 0.15;
      const flicker = 0.85 + Math.random() * 0.55;
      this.runner.flameL.scale.set(1, flicker, 1);
      this.runner.flameR.scale.set(1, flicker, 1);
    } else if (this.rollTimer > 0) {
      targetBodyY = 0.45;
      this.runner.bodyPivot.rotation.x = -((0.68 - this.rollTimer) / 0.68) * Math.PI * 2;
      targetArmLX = -1.2;
      targetArmRX = -1.2;
      targetLegLX = -1.1;
      targetLegRX = -1.1;
    } else if (onBoard) {
      const lowOffset = this.selectedBoardPreset.perk === 'low_rider' ? -0.06 : 0;
      targetBodyY = 0.12 + lowOffset + Math.sin(this.elapsed * 6) * 0.03;
      targetYaw = Math.PI / 3.2;
      this.runner.hoverboard.rotation.z = THREE.MathUtils.damp(this.runner.hoverboard.rotation.z, this.laneBank * 0.5, poseDamp, dt);
      targetArmLZ = -0.45;
      targetArmRZ = 0.45;
      targetLegLX = 0.15;
      targetLegRX = -0.15;
    } else if (!this.isGrounded) {
      targetPitch = -0.12;
      if (this.saveData.selectedCharacter === 'fresh') {
        targetArmLX = -0.15;
        targetArmLZ = -1.42;
      } else {
        targetArmLX = -0.9;
      }
      targetArmRX = 0.55;
      targetLegLX = 0.48;
      targetLegRX = -0.52;
    } else {
      targetBodyY = Math.abs(stride) * 0.085;
      targetPitch = 0.14;
      if (this.saveData.selectedCharacter === 'fresh') {
        targetArmLX = -0.15 + stride * 0.08;
        targetArmLZ = -1.42;
      } else {
        targetArmLX = -stride * 0.98;
      }
      targetArmRX = stride * 0.98;
      targetLegLX = stride * 0.98;
      targetLegRX = -stride * 0.98;
    }

    this.runner.bodyPivot.position.y = THREE.MathUtils.damp(this.runner.bodyPivot.position.y, targetBodyY, poseDamp, dt);
    if (this.rollTimer <= 0) {
      this.runner.bodyPivot.rotation.x = THREE.MathUtils.damp(this.runner.bodyPivot.rotation.x, targetPitch, poseDamp, dt);
    }
    this.runner.bodyPivot.rotation.y = THREE.MathUtils.damp(this.runner.bodyPivot.rotation.y, targetYaw, poseDamp, dt);
    this.runner.leftArm.rotation.x = THREE.MathUtils.damp(this.runner.leftArm.rotation.x, targetArmLX, poseDamp, dt);
    this.runner.leftArm.rotation.z = THREE.MathUtils.damp(this.runner.leftArm.rotation.z, targetArmLZ, poseDamp, dt);
    this.runner.rightArm.rotation.x = THREE.MathUtils.damp(this.runner.rightArm.rotation.x, targetArmRX, poseDamp, dt);
    this.runner.rightArm.rotation.z = THREE.MathUtils.damp(this.runner.rightArm.rotation.z, targetArmRZ, poseDamp, dt);
    this.runner.leftLeg.rotation.x = THREE.MathUtils.damp(this.runner.leftLeg.rotation.x, targetLegLX, poseDamp, dt);
    this.runner.rightLeg.rotation.x = THREE.MathUtils.damp(this.runner.rightLeg.rotation.x, targetLegRX, poseDamp, dt);

    // Invincibility blink feedback
    this.runner.group.visible = this.invincibilityTimer > 0 ? Math.floor(this.elapsed * 20) % 2 === 0 : true;

    // Flanbot rainbow color cycling as he walks/runs
    if (this.saveData.selectedCharacter === 'flanbot') {
      this.runner.setRainbowPhase(this.elapsed * 0.7 + this.distance * 0.045);
    }

    // Superhero black cape billowing animation!
    if (this.rollTimer > 0) {
      this.runner.capeGroup.rotation.x = 0.22;
      this.runner.capeLower.rotation.x = 0.15;
    } else {
      const airLift = !this.isGrounded ? 0.24 : 0;
      const baseBillow = 0.54 + Math.max(0, this.currentSpeed - 16) * 0.022 + airLift;
      this.runner.capeGroup.rotation.x = baseBillow + Math.sin(this.elapsed * 15) * 0.12;
      this.runner.capeLower.rotation.x = 0.2 + Math.sin(this.elapsed * 15 - 1.1) * 0.24;
    }

    // Guard & Dog chase positioning!
    const targetGuardZ = this.stumbleTimer > 0 ? 2.5 : 8.5;
    this.guardZ = THREE.MathUtils.damp(this.guardZ, targetGuardZ, 4, dt);
    this.guardX = THREE.MathUtils.damp(this.guardX, this.runnerX, 8, dt);

    const guardVisible = this.guardZ < 7.8;
    this.guard.group.visible = guardVisible;
    this.dog.group.visible = guardVisible;
    this.guardShadow.visible = guardVisible;
    this.dogShadow.visible = guardVisible;

    if (guardVisible) {
      this.guard.group.position.set(this.guardX - 0.35, Math.abs(stride) * 0.06, this.guardZ);
      this.guard.leftArm.rotation.x = -stride * 0.75;
      this.guard.rightArm.rotation.x = stride * 0.75 - 0.35;
      this.guard.leftLeg.rotation.x = stride * 0.75;
      this.guard.rightLeg.rotation.x = -stride * 0.75;

      this.dog.group.position.set(this.guardX + 0.55, Math.abs(Math.sin(this.elapsed * 16)) * 0.14, this.guardZ - 0.35);
      this.dog.tail.rotation.z = Math.sin(this.elapsed * 18) * 0.45;
      this.dog.legs.forEach((leg, idx) => {
        leg.rotation.x = Math.sin(this.elapsed * 18 + (idx < 2 ? 0 : Math.PI)) * 0.65;
      });
    }

    // Grounded contact shadows
    const groundAtRunner = this.computeSupportHeight(this.runnerX).supportY;
    const heightAboveGround = Math.max(0, this.runnerY - groundAtRunner);
    const shadowScale = Math.max(0.4, 1 - heightAboveGround * 0.09);
    this.runnerShadow.position.set(this.runnerX, groundAtRunner + 0.04, 0);
    this.runnerShadow.scale.setScalar(shadowScale);
    this.guardShadow.position.set(this.guardX - 0.35, 0.04, this.guardZ);
    this.dogShadow.position.set(this.guardX + 0.55, 0.04, this.guardZ - 0.35);
  }

  private updateSparks(dt: number) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.visible = false;
        if (this.sparkPool.length < 120) {
          this.sparkPool.push(s.mesh);
        }
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 12 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.scale.setScalar(s.life / s.maxLife);
    }
  }

  private getEffectiveMultiplier(): number {
    const startMult = this.saveData.quadPoints ? 4 : 1;
    const base = this.saveData.baseMultiplier * startMult + this.boosterStacksUsed * 5;
    return this.multTimer > 0 ? base * 2 : base;
  }

  private emitHud(force: boolean) {
    if (!force && this.disposed) return;
    const wordTarget = DAILY_WORDS[this.saveData.dailyWordIndex % DAILY_WORDS.length];
    const nextRival =
      RIVAL_LADDER.find((r) => r.score > this.score) || {
        name: 'Recorde',
        score: Math.max(this.saveData.highScore, Math.floor(this.score) + 1000),
      };

    const startMult = this.saveData.quadPoints ? 4 : 1;
    this.callbacks.onHudUpdate({
      phase: this.phase,
      gameMode: this.gameMode,
      noCoinElapsed: this.noCoinElapsed,
      noCoinPaused: this.noCoinPaused,
      noCoinFailedCoins: this.noCoinFailedCoins,
      score: Math.floor(this.score),
      runCoins: this.runCoins,
      runKeys: this.runKeys,
      runBoxes: this.runBoxes,
      effectiveMultiplier: this.getEffectiveMultiplier(),
      baseMultiplier: this.saveData.baseMultiplier * startMult + this.boosterStacksUsed * 5,
      speedKmh: Math.round(this.currentSpeed * 3.1),
      distanceMeters: Math.floor(this.distance),
      stumbleWarning: this.stumbleTimer > 0 && this.distance > 18,
      isOnTrain: this.isOnTrain,
      isJetpack: this.jetpackTimer > 0,
      canUseHeadstart: this.phase === 'playing' && this.headstartWindow > 0 && this.jetpackTimer <= 0 && this.saveData.headstartsCount > 0,
      canUseBooster: this.phase === 'playing' && this.boosterWindow > 0 && this.boosterStacksUsed < 3 && this.saveData.boostersCount > 0,
      boosterStacksUsed: this.boosterStacksUsed,
      activePowerups: {
        jetpack: this.jetpackTimer > 0 ? this.jetpackTimer / this.jetpackMax : 0,
        magnet: this.magnetTimer > 0 ? this.magnetTimer / this.magnetMax : 0,
        multiplier: this.multTimer > 0 ? this.multTimer / this.multMax : 0,
        sneakers: this.sneakersTimer > 0 ? this.sneakersTimer / this.sneakersMax : 0,
        hoverboard: this.hoverboardTimer > 0 ? this.hoverboardTimer / 30 : 0,
        hoverboardCooldown: this.hoverboardCooldown,
      },
      wordProgress: [...this.saveData.wordCollected],
      wordTarget,
      saveMeCost: Math.pow(2, this.saveMeUsesThisRun),
      saveMeTimer: Math.max(0, this.saveMeTimer),
      crashReason: this.crashReason,
      nextRivalScore: Math.max(0, Math.floor(nextRival.score - this.score)),
      nextRivalName: nextRival.name,
      weather: this.currentWeather,
    });
  }

  public applyMapTheme(mapId: GameMapId) {
    this.currentMapId = mapId;
    if (!this.worldAssets) return;

    if (mapId === 'cybernetic') {
      this.daySky.setHex(0x1e1b4b);
      this.nightSky.setHex(0x050214);
      this.dayFog.setHex(0x4c1d95);
      this.nightFog.setHex(0x160a3a);
      this.dayHemiSky.setHex(0x22d3ee);
      this.nightHemiSky.setHex(0xc026d3);
      this.dayHemiGround.setHex(0x1e1b4b);
      this.nightHemiGround.setHex(0x09051f);
      this.daySunCol.setHex(0x67e8f9);
      this.nightMoonCol.setHex(0xe879f9);

      this.worldAssets.trackBedMat.color.setHex(0x312e81);
      this.worldAssets.outerGroundMat.color.setHex(0x0f0729);
      this.worldAssets.railMat.color.setHex(0x22d3ee);
      this.worldAssets.railMat.emissive.setHex(0x0891b2);
      this.worldAssets.railMat.emissiveIntensity = 0.55;
      this.worldAssets.brickMat.color.setHex(0x4338ca);
      this.worldAssets.copingMat.color.setHex(0xd946ef);
      this.worldAssets.bushMat.color.setHex(0x06b6d4);
      this.worldAssets.recessMat.color.setHex(0x1e1b4b);
      this.worldAssets.gantryMat.color.setHex(0x312e81);
      this.worldAssets.sigRedMat.color.setHex(0xf43f5e);
      this.worldAssets.sigGreenMat.color.setHex(0x22d3ee);
      this.worldAssets.blackRoofMat.color.setHex(0x38bdf8);
      this.worldAssets.whiteRoofMat.color.setHex(0x1e1b4b);
      this.worldAssets.buildingMats.forEach((m, i) => {
        m.color.setHex(i % 2 === 0 ? 0x67e8f9 : 0xe879f9);
        m.emissive.setHex(i % 2 === 0 ? 0x0e7490 : 0x701a75);
        m.emissiveIntensity = 0.25;
      });
    } else if (mapId === 'christmas') {
      this.daySky.setHex(0x7dd3fc);
      this.nightSky.setHex(0x081b33);
      this.dayFog.setHex(0xbae6fd);
      this.nightFog.setHex(0x0f294a);
      this.dayHemiSky.setHex(0xf0f9ff);
      this.nightHemiSky.setHex(0x7dd3fc);
      this.dayHemiGround.setHex(0x991b1b);
      this.nightHemiGround.setHex(0x064e3b);
      this.daySunCol.setHex(0xffffff);
      this.nightMoonCol.setHex(0xdbeafe);

      this.worldAssets.trackBedMat.color.setHex(0xf1f5f9);
      this.worldAssets.outerGroundMat.color.setHex(0xf8fafc);
      this.worldAssets.railMat.color.setHex(0xe0f2fe);
      this.worldAssets.railMat.emissive.setHex(0x000000);
      this.worldAssets.railMat.emissiveIntensity = 0;
      this.worldAssets.brickMat.color.setHex(0xdc2626);
      this.worldAssets.copingMat.color.setHex(0xf8fafc);
      this.worldAssets.bushMat.color.setHex(0x16a34a);
      this.worldAssets.recessMat.color.setHex(0x7f1d1d);
      this.worldAssets.gantryMat.color.setHex(0x15803d);
      this.worldAssets.sigRedMat.color.setHex(0xef4444);
      this.worldAssets.sigGreenMat.color.setHex(0x22c55e);
      this.worldAssets.blackRoofMat.color.setHex(0xf8fafc);
      this.worldAssets.whiteRoofMat.color.setHex(0xb91c1c);
      this.worldAssets.buildingMats.forEach((m, i) => {
        m.color.setHex(i % 2 === 0 ? 0xfecaca : 0xbbf7d0);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      });
    } else if (mapId === 'desert') {
      this.daySky.setHex(0x38bdf8);
      this.nightSky.setHex(0x1c1026);
      this.dayFog.setHex(0xfde68a);
      this.nightFog.setHex(0x451a03);
      this.dayHemiSky.setHex(0xfef3c7);
      this.nightHemiSky.setHex(0xf59e0b);
      this.dayHemiGround.setHex(0xb45309);
      this.nightHemiGround.setHex(0x451a03);
      this.daySunCol.setHex(0xfef08a);
      this.nightMoonCol.setHex(0xfde68a);

      this.worldAssets.trackBedMat.color.setHex(0xfbbf24);
      this.worldAssets.outerGroundMat.color.setHex(0xd97706);
      this.worldAssets.railMat.color.setHex(0xfde047);
      this.worldAssets.railMat.emissive.setHex(0x000000);
      this.worldAssets.railMat.emissiveIntensity = 0;
      this.worldAssets.brickMat.color.setHex(0xd97706);
      this.worldAssets.copingMat.color.setHex(0xfbbf24);
      this.worldAssets.bushMat.color.setHex(0xf59e0b);
      this.worldAssets.recessMat.color.setHex(0x92400e);
      this.worldAssets.gantryMat.color.setHex(0x92400e);
      this.worldAssets.sigRedMat.color.setHex(0xf97316);
      this.worldAssets.sigGreenMat.color.setHex(0x22c55e);
      this.worldAssets.blackRoofMat.color.setHex(0xfde68a);
      this.worldAssets.whiteRoofMat.color.setHex(0x9a3412);
      this.worldAssets.buildingMats.forEach((m) => {
        m.color.setHex(0xfde68a);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      });
    } else {
      // Classic (current original look)
      this.daySky.setHex(0x6ec6ff);
      this.nightSky.setHex(0x091026);
      this.dayFog.setHex(0x88d4ff);
      this.nightFog.setHex(0x131d3b);
      this.dayHemiSky.setHex(0xdbeafe);
      this.nightHemiSky.setHex(0x38bdf8);
      this.dayHemiGround.setHex(0x78350f);
      this.nightHemiGround.setHex(0x1e1b4b);
      this.daySunCol.setHex(0xfffbeb);
      this.nightMoonCol.setHex(0x93c5fd);

      this.worldAssets.trackBedMat.color.setHex(0xffffff);
      this.worldAssets.outerGroundMat.color.setHex(0x475569);
      this.worldAssets.railMat.color.setHex(0xcbd5e1);
      this.worldAssets.railMat.emissive.setHex(0x000000);
      this.worldAssets.railMat.emissiveIntensity = 0;
      this.worldAssets.brickMat.color.setHex(0xffffff);
      this.worldAssets.copingMat.color.setHex(0x9a3412);
      this.worldAssets.bushMat.color.setHex(0x65a30d);
      this.worldAssets.recessMat.color.setHex(0x451a03);
      this.worldAssets.gantryMat.color.setHex(0x334155);
      this.worldAssets.sigRedMat.color.setHex(0xef4444);
      this.worldAssets.sigGreenMat.color.setHex(0x22c55e);
      this.worldAssets.blackRoofMat.color.setHex(0xe2e8f0);
      this.worldAssets.whiteRoofMat.color.setHex(0x0f172a);
      this.worldAssets.buildingMats.forEach((m) => {
        m.color.setHex(0xffffff);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      });
    }

    // Toggle bespoke 3D scenery per map across all recycled track chunks (respecting active tunnels)
    for (const chunk of this.trackChunks) {
      this.syncChunkVisuals(chunk);
    }

    this.applyClimateVisuals(this.nightBlend);
  }

  private applyClimateVisuals(t: number) {
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.daySky).lerp(this.nightSky, t);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(this.dayFog).lerp(this.nightFog, t);
    }
    if (this.hemiLight) {
      this.hemiLight.color.copy(this.dayHemiSky).lerp(this.nightHemiSky, t);
      this.hemiLight.groundColor.copy(this.dayHemiGround).lerp(this.nightHemiGround, t);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.5, t);
    }
    if (this.sunLight) {
      this.sunLight.color.copy(this.daySunCol).lerp(this.nightMoonCol, t);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.45, 0.65, t);
    }
    if (this.starMat) {
      this.starMat.opacity = t * 0.92;
    }
    if (this.moonMat) {
      this.moonMat.opacity = t * 0.95;
    }
    if (this.renderer) {
      this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 0.94, t);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.sound.stopMusic();
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
