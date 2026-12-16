import type { AlarmLevel } from '../core/events';
import type { NearestInteractable } from '../core/systems/InteractionSystem';
import type { DoorState, TileKind } from '../core/world/Grid';
import type { GuardStateName, MissionOutcome, PlayerGait } from '../core/world/World';
import type { ToolSlot } from '../input/InputIntent';
import type { DifficultyMode } from '../save/schema';

export interface ActivePuzzleDescriptor {
  kind: 'keypad' | 'flow' | 'ring' | 'sequence' | 'wiring';
  targetId: string;
  stageIndex?: number;
  totalStages?: number;
}

export interface MinimapSnapshot {
  width: number;
  height: number;
  tiles: TileKind[];
  exitX: number;
  exitY: number;
  vaultX: number;
  vaultY: number;
  doors: ReadonlyArray<DoorState>;
  guards: ReadonlyArray<{ id: string; x: number; y: number; state: GuardStateName }>;
  cameras: ReadonlyArray<{ id: string; x: number; y: number; disabled: boolean }>;
  collectibles: ReadonlyArray<{
    id: string;
    kind: 'key_red' | 'key_blue' | 'loot' | 'note';
    x: number;
    y: number;
    collected: boolean;
  }>;
}

export interface HudSnapshot {
  levelId: number;
  difficulty: DifficultyMode;
  elapsedSeconds: number;
  parSeconds: number;
  paused: boolean;
  alarmLevel: AlarmLevel;
  highestAlarmReached: AlarmLevel;
  lockdownRemaining: number;
  maxDetectionMeter: number;
  adaptedGuardCount: number;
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
  akkarMode?: boolean;
  guardsTotal?: number;
  guardsNeutralized?: number;
  demolitionCountdown?: number;
  demolitionArmed?: boolean;
  equippedToolSlot: ToolSlot;
  decoyAimArmed: boolean;
  scannerTimer: number;
  vaultOpened: boolean;
  vaultCompletedStages: number;
  vaultTotalStages: number;
  hasCheckpoint: boolean;
  mandatoryAllLoot: boolean;
  nearestInteractable: NearestInteractable | null;
  activePuzzle: ActivePuzzleDescriptor | null;
  outcome: MissionOutcome;
  outcomeReason: string;
  failAtX: number;
  failAtY: number;
  playerX: number;
  playerY: number;
  gait: PlayerGait;
  hiding: boolean;
  noticeKey: string | null;
  minimap: MinimapSnapshot;
}
