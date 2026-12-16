import {
  ALARM_CONFIG,
  DIFFICULTY_CONFIG,
  GUARD_CONFIG,
  PLAYER_CONFIG,
  SECURITY_CONFIG,
  TOOLS_CONFIG,
  getStageDifficultyScale,
} from '../config';
import type { AlarmLevel } from '../events';
import { parseCellRange } from '../level/schema';
import type { LevelData, TerminalEffectSpec, VaultStageType } from '../level/types';
import { degToRad } from '../math/los';
import { SeededRng } from '../rng';
import type { DifficultyMode } from '../../save/schema';
import { Grid, type DoorState, type TileKind } from './Grid';

export type PlayerGait = 'idle' | 'sneak' | 'walk' | 'run';
export type GuardStateName = 'Patrol' | 'Suspicious' | 'Investigate' | 'Chase' | 'Search' | 'Return' | 'Neutralized';
export type MissionOutcome = 'active' | 'victory' | 'caught' | 'lockdown';
export type InvestigateKind = 'none' | 'sight' | 'noise' | 'decoy' | 'door' | 'flank';

export interface SmartGuardIncident {
  x: number;
  y: number;
  kind: 'hotspot' | 'reverse' | 'door' | 'flank' | 'skeptic';
  simTime: number;
}

export interface SmartGuardMemory {
  incidents: SmartGuardIncident[];
  playerOpenedDoorIds: string[];
  decoyLureCount: number;
  adaptedGuardIds: string[];
}

export interface ModifierSet {
  noiseMultiplier: number; // e.g. 0.8 or 0.65 from Silent Boots
  shadowRangeMultiplier: number; // e.g. 0.45 or 0.40 from Night Suit
  ringArcMultiplier: number; // e.g. 1.1 or 1.2 from Nimble Hands
  extraDecoys: number;
  extraEmpSeconds: number;
  extraScannerSeconds: number;
  disableTools: boolean;
  mirrorMap: boolean;
  mandatoryAllLoot: boolean;
  difficulty?: DifficultyMode;
  ghostOnly?: boolean;
  noRunning?: boolean;
  fastGuards?: boolean;
  doubleTools?: boolean;
  akkarMode?: boolean;
}

export const DEFAULT_MODIFIERS: ModifierSet = {
  noiseMultiplier: 1,
  shadowRangeMultiplier: 0.5,
  ringArcMultiplier: 1,
  extraDecoys: 0,
  extraEmpSeconds: 0,
  extraScannerSeconds: 0,
  disableTools: false,
  mirrorMap: false,
  mandatoryAllLoot: false,
  difficulty: 'normal',
  ghostOnly: false,
  noRunning: false,
  fastGuards: false,
  doubleTools: false,
};

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRad: number;
  gait: PlayerGait;
  sneakToggled: boolean;
  radius: number;
  hidingClosetId: string | null;
  closetTimer: number;
  closetTargetId: string | null;
  closetMode: 'none' | 'entering' | 'exiting';
  seenEnteringCloset: boolean;
  stepNoiseAccum: number;
}

export interface ClosetEntity {
  id: string;
  tileX: number;
  tileY: number;
  x: number;
  y: number;
}

export interface CollectibleEntity {
  id: string;
  kind: 'key_red' | 'key_blue' | 'loot' | 'note';
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  collected: boolean;
  value: number;
}

export interface TerminalEntity {
  id: string;
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  hacked: boolean;
  lockoutTimer: number;
  description: string;
  effects: TerminalEffectSpec[];
}

export interface GuardEntity {
  id: string;
  isChief: boolean;
  x: number;
  y: number;
  radius: number;
  facingRad: number;
  targetFacingRad: number;
  turnTelegraphTimer: number;
  state: GuardStateName;
  detectionMeter: number;
  decayDelayTimer: number;
  patrolPath: Array<{ x: number; y: number }>;
  basePatrolPath: Array<{ x: number; y: number }>;
  patrolIndex: number;
  patrolPauseTimer: number;
  currentPath: Array<{ x: number; y: number }>;
  pathIndex: number;
  stateTimer: number;
  investigateX: number;
  investigateY: number;
  investigateKind: InvestigateKind;
  lastSeenPlayerX: number;
  lastSeenPlayerY: number;
  chaseSightLostTimer: number;
  chaseRadioTimer: number;
  radioReported: boolean;
  searchPoints: Array<{ x: number; y: number }>;
  searchIndex: number;
  visionRange: number;
  visionFovRad: number;
  fillRate: number;
  isReinforcement: boolean;
  patrolAdapted: boolean;
  decoySkepticism: number;
  checkedHotspotCount: number;
  neutralized?: boolean;
}

export interface CameraEntity {
  id: string;
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  baseFaceRad: number;
  sweepRad: number;
  period: number;
  currentAngleRad: number;
  detectionMeter: number;
  decayDelayTimer: number;
  disabledTimer: number;
  permanentlyDisabled: boolean;
  range: number;
  fovRad: number;
  fillRate: number;
}

export interface LaserEntity {
  id: string;
  cellsKey: string;
  cells: Array<{ x: number; y: number }>;
  type: 'static' | 'blink';
  onDuration: number;
  offDuration: number;
  phase: number;
  active: boolean;
  warning: boolean;
  disabledTimer: number;
  permanentlyDisabled: boolean;
}

export interface VaultState {
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  stages: VaultStageType[];
  completedStages: number;
  opened: boolean;
  value: number;
}

export interface InventoryState {
  redKey: boolean;
  blueKey: boolean;
  noteRead: boolean;
  keypadCode: string;
  keypadAttempts: number;
  lootCollected: number;
  lootTotal: number;
  tools: {
    decoy: number;
    emp: number;
    scanner: number;
    neutralizer?: number;
    demolition?: number;
  };
  scannerTimer: number;
}

export interface AlarmState {
  level: AlarmLevel;
  highestLevelReached: AlarmLevel;
  cooldownTimer: number;
  lockdownTimer: number;
  lockdownActive: boolean;
  reinforcementSpawned: boolean;
  secondAlarmCount: number;
}

export interface NoiseRipple {
  x: number;
  y: number;
  radius: number;
  age: number;
  maxAge: number;
  source?: string;
}

export interface CheckpointSnapshot {
  x: number;
  y: number;
  redKey: boolean;
  blueKey: boolean;
  noteRead: boolean;
  lootCollectedIds: string[];
  openedDoorIds: string[];
  vaultOpened: boolean;
  vaultCompletedStages: number;
}

export interface MissionState {
  levelId: number;
  elapsedSeconds: number;
  paused: boolean;
  activePuzzle: string | null;
  outcome: MissionOutcome;
  outcomeReason: string;
  failAtX: number;
  failAtY: number;
  exitX: number;
  exitY: number;
  checkpoints: Array<{ x: number; y: number; triggered: boolean }>;
  lastCheckpoint: CheckpointSnapshot | null;
  ranDuringMission: boolean;
}

export class World {
  public readonly level: LevelData;
  public readonly seed: number;
  public readonly rng: SeededRng;
  public readonly modifiers: ModifierSet;
  public readonly grid: Grid;
  public readonly player: PlayerState;
  public readonly closets: ClosetEntity[] = [];
  public readonly doors: DoorState[] = [];
  public readonly collectibles: CollectibleEntity[] = [];
  public readonly terminals: TerminalEntity[] = [];
  public readonly guards: GuardEntity[] = [];
  public readonly cameras: CameraEntity[] = [];
  public readonly lasers: LaserEntity[] = [];
  public readonly noiseRipples: NoiseRipple[] = [];
  public readonly vault: VaultState;
  public readonly inventory: InventoryState;
  public readonly alarm: AlarmState;
  public readonly mission: MissionState;
  public readonly guardMemory: SmartGuardMemory;
  public akkarDemolitionArmed = false;
  public akkarDemolitionCountdown = 0;
  public simTime = 0;

  constructor(level: LevelData, seed: number, modifiers: ModifierSet = DEFAULT_MODIFIERS) {
    this.level = level;
    this.seed = seed;
    this.rng = new SeededRng(seed);
    this.modifiers = modifiers;
    this.guardMemory = {
      incidents: [],
      playerOpenedDoorIds: [],
      decoyLureCount: 0,
      adaptedGuardIds: [],
    };

    const rawTiles = modifiers.mirrorMap
      ? level.tiles.map((row) => row.split('').reverse().join(''))
      : level.tiles;

    const height = rawTiles.length;
    const width = rawTiles[0].length;
    const mirrorX = (x: number) => (modifiers.mirrorMap ? width - 1 - x : x);
    const mirrorAngle = (deg: number) => (modifiers.mirrorMap ? (180 - deg + 360) % 360 : deg);

    const tileKinds: TileKind[] = new Array(width * height).fill('floor');
    let startX = 1.5;
    let startY = 1.5;
    let exitX = 1.5;
    let exitY = 1.5;
    let vaultTileX = 1;
    let vaultTileY = 1;
    let lootCount = 0;

    const guardSpawns = new Map<string, { x: number; y: number }>();

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const ch = rawTiles[y][x];
        const idx = y * width + x;
        if (ch === '#') {
          tileKinds[idx] = 'wall';
        } else if (ch === 's') {
          tileKinds[idx] = 'shadow';
        } else if (ch === 'H') {
          tileKinds[idx] = 'closet';
          this.closets.push({ id: `closet_${x}_${y}`, tileX: x, tileY: y, x: x + 0.5, y: y + 0.5 });
        } else if (ch === 'V') {
          tileKinds[idx] = 'vault';
          vaultTileX = x;
          vaultTileY = y;
        } else if (
          ch === 'C' &&
          ((rawTiles[y][x - 1] === '#' && rawTiles[y][x + 1] === '#') ||
            (rawTiles[y - 1]?.[x] === '#' && rawTiles[y + 1]?.[x] === '#'))
        ) {
          tileKinds[idx] = 'camera_mount';
        } else {
          tileKinds[idx] = 'floor';
        }

        if (ch === 'S') {
          startX = x + 0.5;
          startY = y + 0.5;
        } else if (ch === 'E') {
          exitX = x + 0.5;
          exitY = y + 0.5;
        } else if (ch === 'a') {
          this.collectibles.push({
            id: `key_red_${x}_${y}`,
            kind: 'key_red',
            tileX: x,
            tileY: y,
            x: x + 0.5,
            y: y + 0.5,
            collected: false,
            value: 0,
          });
        } else if (ch === 'b') {
          this.collectibles.push({
            id: `key_blue_${x}_${y}`,
            kind: 'key_blue',
            tileX: x,
            tileY: y,
            x: x + 0.5,
            y: y + 0.5,
            collected: false,
            value: 0,
          });
        } else if (ch === '$') {
          lootCount += 1;
          this.collectibles.push({
            id: `loot_${x}_${y}`,
            kind: 'loot',
            tileX: x,
            tileY: y,
            x: x + 0.5,
            y: y + 0.5,
            collected: false,
            value: 1,
          });
        } else if (ch === 'n') {
          this.collectibles.push({
            id: `note_${x}_${y}`,
            kind: 'note',
            tileX: x,
            tileY: y,
            x: x + 0.5,
            y: y + 0.5,
            collected: false,
            value: 0,
          });
        } else if (ch === 'A' || ch === 'B' || ch === 'P' || ch === 'M') {
          const color = ch === 'A' ? 'red' : ch === 'B' ? 'blue' : ch === 'P' ? 'keypad' : 'gate';
          this.doors.push({
            id: `door_${x}_${y}`,
            tileX: x,
            tileY: y,
            color,
            open: false,
            closeTimer: 0,
          });
        } else if (ch === '1' || ch === '2' || ch === '3' || ch === '4') {
          guardSpawns.set(ch, { x: x + 0.5, y: y + 0.5 });
        }
      }
    }

    this.grid = new Grid(width, height, tileKinds);
    for (const d of this.doors) {
      this.grid.registerDoor(d);
    }

    this.player = {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facingRad: 0,
      gait: 'idle',
      sneakToggled: false,
      radius: PLAYER_CONFIG.radiusTiles,
      hidingClosetId: null,
      closetTimer: 0,
      closetTargetId: null,
      closetMode: 'none',
      seenEnteringCloset: false,
      stepNoiseAccum: 0,
    };

    // Guards
    const diffPreset = DIFFICULTY_CONFIG[modifiers.difficulty ?? 'normal'];
    const stageScale = getStageDifficultyScale(level.difficulty);

    for (const [id, spec] of Object.entries(level.guards)) {
      const spawn = guardSpawns.get(id) ?? { x: 2.5, y: 2.5 };
      const isChief = Boolean(spec.isChief) || (level.id === 10 && id === '4');
      const faceRad = degToRad(mirrorAngle(spec.face));
      const path = spec.path.map(([px, py]) => ({ x: mirrorX(px) + 0.5, y: py + 0.5 }));
      const baseVision = isChief ? GUARD_CONFIG.chiefVisionRange : GUARD_CONFIG.visionRange;
      const baseFill = isChief ? GUARD_CONFIG.chiefFillRate : GUARD_CONFIG.fillRate;

      this.guards.push({
        id,
        isChief,
        x: spawn.x,
        y: spawn.y,
        radius: GUARD_CONFIG.radiusTiles,
        facingRad: faceRad,
        targetFacingRad: faceRad,
        turnTelegraphTimer: 0,
        state: 'Patrol',
        detectionMeter: 0,
        decayDelayTimer: 0,
        patrolPath: path,
        basePatrolPath: path.map((pt) => ({ ...pt })),
        patrolIndex: 0,
        patrolPauseTimer: path.length > 1 ? GUARD_CONFIG.patrolPauseSeconds * 0.5 : 0,
        currentPath: [],
        pathIndex: 0,
        stateTimer: 0,
        investigateX: spawn.x,
        investigateY: spawn.y,
        investigateKind: 'none',
        lastSeenPlayerX: spawn.x,
        lastSeenPlayerY: spawn.y,
        chaseSightLostTimer: 0,
        chaseRadioTimer: 0,
        radioReported: false,
        searchPoints: [],
        searchIndex: 0,
        visionRange: baseVision * diffPreset.visionRangeMultiplier,
        visionFovRad: degToRad(GUARD_CONFIG.visionFovDeg),
        fillRate: baseFill * diffPreset.detectionRateMultiplier * stageScale.fillRateMultiplier,
        isReinforcement: false,
        patrolAdapted: false,
        decoySkepticism: 0,
        checkedHotspotCount: 0,
      });
    }

    // Cameras
    for (let i = 0; i < level.cameras.length; i++) {
      const cam = level.cameras[i];
      const cx = mirrorX(cam.x);
      const faceRad = degToRad(mirrorAngle(cam.face));
      this.cameras.push({
        id: `cam_${i}`,
        tileX: cx,
        tileY: cam.y,
        x: cx + 0.5,
        y: cam.y + 0.5,
        baseFaceRad: faceRad,
        sweepRad: degToRad(cam.sweep),
        period: cam.period,
        currentAngleRad: faceRad,
        detectionMeter: 0,
        decayDelayTimer: 0,
        disabledTimer: 0,
        permanentlyDisabled: false,
        range: SECURITY_CONFIG.cameraRange * diffPreset.visionRangeMultiplier,
        fovRad: degToRad(SECURITY_CONFIG.cameraFovDeg),
        fillRate: SECURITY_CONFIG.cameraFillRate * diffPreset.detectionRateMultiplier * stageScale.fillRateMultiplier,
      });
    }

    // Lasers
    for (let i = 0; i < level.lasers.length; i++) {
      const l = level.lasers[i];
      const cells = parseCellRange(l.cells).map((c) => ({ x: mirrorX(c.x), y: c.y }));
      this.lasers.push({
        id: `laser_${i}`,
        cellsKey: l.cells,
        cells,
        type: l.type,
        onDuration: l.on ?? 2.0,
        offDuration: l.off ?? 2.0,
        phase: l.phase ?? 0,
        active: true,
        warning: false,
        disabledTimer: 0,
        permanentlyDisabled: false,
      });
    }

    // Terminals
    for (let i = 0; i < level.terminals.length; i++) {
      const t = level.terminals[i];
      const tx = mirrorX(t.x);
      const effects = t.effects.map((eff) => {
        if (eff.type === 'disableCamera') {
          return {
            ...eff,
            at: [mirrorX(eff.at[0]), eff.at[1]] as [number, number],
          };
        }
        return eff;
      });
      this.terminals.push({
        id: `term_${i}`,
        tileX: tx,
        tileY: t.y,
        x: tx + 0.5,
        y: t.y + 0.5,
        hacked: false,
        lockoutTimer: 0,
        description: t.description,
        effects,
      });
    }

    this.vault = {
      tileX: vaultTileX,
      tileY: vaultTileY,
      x: vaultTileX + 0.5,
      y: vaultTileY + 0.5,
      stages: [...level.vaultStages],
      completedStages: 0,
      opened: false,
      value: level.vaultValue,
    };

    const codeDigits = Array.from({ length: 4 }, () => String(this.rng.nextInt(1, 9))).join('');
    let decoyCount = modifiers.disableTools
      ? 0
      : (level.id >= 7 ? TOOLS_CONFIG.decoyStartCountL07 + modifiers.extraDecoys : 0);
    let empCount = modifiers.disableTools
      ? 0
      : (level.id >= 8 ? TOOLS_CONFIG.empStartCountL08 : 0);
    let scannerCount = modifiers.disableTools
      ? 0
      : (level.id >= 9 ? TOOLS_CONFIG.scannerStartCountL09 : 0);

    if (modifiers.doubleTools && !modifiers.disableTools) {
      decoyCount = Math.max(2, decoyCount) * 2;
      empCount = Math.max(1, empCount) * 2;
      scannerCount = Math.max(1, scannerCount) * 2;
    }

    this.inventory = {
      redKey: false,
      blueKey: false,
      noteRead: false,
      keypadCode: codeDigits,
      keypadAttempts: 0,
      lootCollected: 0,
      lootTotal: lootCount,
      tools: {
        decoy: decoyCount,
        emp: empCount,
        scanner: scannerCount,
        neutralizer: modifiers.akkarMode ? 15 : 0,
        demolition: modifiers.akkarMode ? 1 : 0,
      },
      scannerTimer: 0,
    };

    this.alarm = {
      level: 0,
      highestLevelReached: 0,
      cooldownTimer: 0,
      lockdownTimer: ALARM_CONFIG.lockdownDurationSeconds,
      lockdownActive: false,
      reinforcementSpawned: false,
      secondAlarmCount: 0,
    };

    const checkpoints: Array<{ x: number; y: number; triggered: boolean }> = [];
    if (level.id === 9) {
      checkpoints.push({ x: mirrorX(4) + 0.5, y: 7.5, triggered: false });
    } else if (level.id === 10) {
      checkpoints.push(
        { x: mirrorX(14) + 0.5, y: 7.5, triggered: false },
        { x: mirrorX(14) + 0.5, y: 13.5, triggered: false },
      );
    } else if (level.id === 14) {
      checkpoints.push({ x: mirrorX(15) + 0.5, y: 9.5, triggered: false });
    } else if (level.id === 15) {
      checkpoints.push({ x: mirrorX(14) + 0.5, y: 9.5, triggered: false });
    } else if (level.id === 16) {
      checkpoints.push({ x: mirrorX(12) + 0.5, y: 9.5, triggered: false });
    }

    this.mission = {
      levelId: level.id,
      elapsedSeconds: 0,
      paused: false,
      activePuzzle: null,
      outcome: 'active',
      outcomeReason: '',
      failAtX: startX,
      failAtY: startY,
      exitX,
      exitY,
      checkpoints,
      lastCheckpoint: null,
      ranDuringMission: false,
    };
  }
}
