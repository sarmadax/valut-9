export type VaultStageType = 'ring' | 'sequence' | 'wiring';

export interface GuardSpec {
  face: number;
  path: Array<[number, number]>;
  note?: string;
  isChief?: boolean;
}

export interface CameraSpec {
  x: number;
  y: number;
  face: number;
  sweep: number;
  period: number;
  note?: string;
}

export interface LaserSpec {
  cells: string;
  type: 'static' | 'blink';
  on?: number;
  off?: number;
  phase?: number;
  note?: string;
}

export type TerminalEffectSpec =
  | { type: 'disableCamera'; at: [number, number]; seconds: number }
  | { type: 'disableLaser'; cells: string }
  | { type: 'openGates' };

export interface TerminalSpec {
  x: number;
  y: number;
  description: string;
  effects: TerminalEffectSpec[];
}

export interface LevelData {
  id: number;
  name: string;
  nameEn: string;
  environment: string;
  difficulty: number;
  parSeconds: number;
  vaultValue: number;
  vaultStages: VaultStageType[];
  tiles: string[];
  guards: Record<string, GuardSpec>;
  cameras: CameraSpec[];
  lasers: LaserSpec[];
  terminals: TerminalSpec[];
}

export interface LevelPack {
  schemaVersion: number;
  levels: LevelData[];
}
