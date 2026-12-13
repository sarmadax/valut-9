export const TILE_SIZE = 48;

export const SIMULATION_CONFIG = {
  fixedHz: 60,
  fixedDt: 1 / 60,
  maxStepsPerFrame: 5,
} as const;

export const CAMERA_CONFIG = {
  targetTilesWide: 18,
  targetTilesHigh: 11,
  minZoom: 0.45,
  maxZoom: 2.5,
  followLerp: 8,
} as const;

export const PLAYER_CONFIG = {
  radiusTiles: 0.3,
  interactRangeTiles: 1.35,
  gaits: {
    idle: { speed: 0, noiseRadius: 0, detectionMultiplier: 0.8 },
    sneak: { speed: 1.6, noiseRadius: 0, detectionMultiplier: 0.6 },
    walk: { speed: 3.0, noiseRadius: 2, detectionMultiplier: 1.0 },
    run: { speed: 4.5, noiseRadius: 5, detectionMultiplier: 1.5 },
  },
  stepSoundIntervalWalk: 0.36,
  stepSoundIntervalRun: 0.24,
} as const;

export const DETECTION_CONFIG = {
  pointBlankTiles: 0.6,
  closeRangeTiles: 2.0,
  midRangeTiles: 4.0,
  closeMultiplier: 1.5,
  midMultiplier: 1.0,
  farMultiplier: 0.6,
  decayDelaySeconds: 0.6,
  decayRatePerSecond: 35,
  suspiciousThreshold: 35,
  caughtThreshold: 100,
  shadowRangeMultiplierDefault: 0.5,
  closetTransitionSeconds: 0.4,
  visionConeRayCount: 60,
  visionConeRenderHz: 30,
  alarmBonusRangeTiles: 1,
} as const;

export const GUARD_CONFIG = {
  radiusTiles: 0.32,
  visionRange: 5,
  chiefVisionRange: 6,
  visionFovDeg: 70,
  fillRate: 100,
  chiefFillRate: 120,
  patrolSpeed: 2.0,
  investigateSpeed: 2.3,
  chaseSpeed: 3.6,
  searchSpeed: 2.3,
  returnSpeed: 2.0,
  patrolPauseSeconds: 1.5,
  suspiciousHoldSeconds: 0.8,
  investigateHoldSeconds: 3.0,
  chaseLoseSightSeconds: 2.0,
  chaseRadioSeconds: 2.0,
  searchDurationSeconds: 8.0,
  catchDistanceTiles: 0.6,
  turnTelegraphSeconds: 0.5,
  turnSpeedRadPerSec: Math.PI * 2.5,
} as const;

export const SECURITY_CONFIG = {
  cameraRange: 6,
  cameraFovDeg: 50,
  cameraFillRate: 70,
  laserBlinkWarnSeconds: 0.5,
  terminalLockoutSeconds: 10,
  keypadMaxAttempts: 3,
} as const;

export const ALARM_CONFIG = {
  level2CoolDownSeconds: 8,
  level3CoolDownSeconds: 20,
  lockdownDurationSeconds: 60,
  lockdownFirstLevel: 9,
} as const;

export const TOOLS_CONFIG = {
  decoyRangeTiles: 5,
  decoyNoiseRadius: 5,
  empRadiusTiles: 3,
  empBaseSeconds: 6,
  scannerRadiusTiles: 8,
  scannerBaseSeconds: 5,
  decoyStartCountL07: 3,
  empStartCountL08: 1,
  scannerStartCountL09: 2,
} as const;

export const INTERACTION_CONFIG = {
  doorNoiseRadius: 2,
  vaultErrorNoiseRadius: 6,
  doorAutoCloseDelaySeconds: 1.2,
} as const;

export const ECONOMY_CONFIG = {
  lootPercentOfVault: 0.15,
  ghostStarPercent: 0.15,
  speedStarPercent: 0.15,
  replayPercent: 0.2,
  dailyChallengeReward: 500,
  chapterGateStars: 18,
} as const;

export const DIFFICULTY_CONFIG = {
  easy: {
    detectionRateMultiplier: 0.72,
    guardSpeedMultiplier: 0.88,
    visionRangeMultiplier: 0.88,
    cameraSpeedMultiplier: 0.85,
    rewardMultiplier: 0.9,
  },
  normal: {
    detectionRateMultiplier: 1.0,
    guardSpeedMultiplier: 1.0,
    visionRangeMultiplier: 1.0,
    cameraSpeedMultiplier: 1.0,
    rewardMultiplier: 1.0,
  },
  hard: {
    detectionRateMultiplier: 1.32,
    guardSpeedMultiplier: 1.12,
    visionRangeMultiplier: 1.12,
    cameraSpeedMultiplier: 1.18,
    rewardMultiplier: 1.25,
  },
} as const;

export function getStageDifficultyScale(levelDifficulty: number): {
  fillRateMultiplier: number;
  turnSpeedMultiplier: number;
  patrolPauseMultiplier: number;
} {
  const tier = Math.max(0, Math.min(4, levelDifficulty - 2));
  return {
    fillRateMultiplier: 1 + tier * 0.06,
    turnSpeedMultiplier: 1 + tier * 0.05,
    patrolPauseMultiplier: Math.max(0.8, 1 - tier * 0.05),
  };
}

export const PUZZLE_CONFIG = {
  extendedTimeoutMultiplier: 1.6,
  flowBaseSeconds: 30,
  ringBaseArcDeg: 52,
  ringMinArcDeg: 28,
} as const;

export const PALETTE = {
  backgroundHex: '#0B1220',
  backgroundNum: 0x0b1220,
  surfaceHex: '#151F32',
  surfaceNum: 0x151f32,
  accentHex: '#35E0C2',
  accentNum: 0x35e0c2,
  dangerHex: '#FF4D5E',
  dangerNum: 0xff4d5e,
  warningHex: '#FFB020',
  warningNum: 0xffb020,
  lootHex: '#F2C94C',
  lootNum: 0xf2c94c,
  textHex: '#E8EEF7',
  textNum: 0xe8eef7,
  gridLineNum: 0x1a2842,
  wallNum: 0x1e2c45,
  wallStrokeNum: 0x3b5278,
  shadowZoneNum: 0x060a14,
  redKeyNum: 0xff4d5e,
  blueKeyNum: 0x4da6ff,
  gateNum: 0x9b5de5,
} as const;

export function computeCameraZoom(viewportWidth: number, viewportHeight: number): number {
  if (viewportWidth <= 0 || viewportHeight <= 0) {
    return 1;
  }
  const zoomX = viewportWidth / (CAMERA_CONFIG.targetTilesWide * TILE_SIZE);
  const zoomY = viewportHeight / (CAMERA_CONFIG.targetTilesHigh * TILE_SIZE);
  const zoom = Math.min(zoomX, zoomY);
  return Math.max(CAMERA_CONFIG.minZoom, Math.min(CAMERA_CONFIG.maxZoom, zoom));
}
