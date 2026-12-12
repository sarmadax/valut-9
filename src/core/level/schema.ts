import type { LevelData, VaultStageType } from './types';

const VALID_TILES = new Set([
  '#', '.', 's', 'H', 'S', 'E', 'V', '$',
  'a', 'A', 'b', 'B', 'n', 'P', 'T', 'M',
  ':', 'C', '1', '2', '3', '4',
]);

const VALID_STAGES = new Set<VaultStageType>(['ring', 'sequence', 'wiring']);

export class LevelValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LevelValidationError';
  }
}

export function parseCellRange(cellsExpr: string): Array<{ x: number; y: number }> {
  // Supports "x=11,y=1..6", "x=11..12,y=7..11", "x=19,y=4", "x=25,y=7"
  const parts = cellsExpr.split(',');
  if (parts.length !== 2) {
    throw new LevelValidationError(`Invalid laser cells expression: "${cellsExpr}"`);
  }

  const parseAxis = (part: string, expectedPrefix: string): [number, number] => {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${expectedPrefix}=`)) {
      throw new LevelValidationError(`Expected "${expectedPrefix}=" in "${cellsExpr}"`);
    }
    const rangeStr = trimmed.slice(expectedPrefix.length + 1);
    if (rangeStr.includes('..')) {
      const [aStr, bStr] = rangeStr.split('..');
      const a = Number(aStr);
      const b = Number(bStr);
      if (!Number.isInteger(a) || !Number.isInteger(b) || b < a) {
        throw new LevelValidationError(`Invalid numeric range in "${cellsExpr}"`);
      }
      return [a, b];
    }
    const val = Number(rangeStr);
    if (!Number.isInteger(val)) {
      throw new LevelValidationError(`Invalid coordinate in "${cellsExpr}"`);
    }
    return [val, val];
  };

  const [xMin, xMax] = parseAxis(parts[0], 'x');
  const [yMin, yMax] = parseAxis(parts[1], 'y');

  const coords: Array<{ x: number; y: number }> = [];
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      coords.push({ x, y });
    }
  }
  return coords;
}

export function validateLevelData(raw: unknown): LevelData {
  if (!raw || typeof raw !== 'object') {
    throw new LevelValidationError('Level payload must be an object');
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'number' || !Number.isInteger(obj.id) || obj.id < 1) {
    throw new LevelValidationError('Level missing valid integer "id"');
  }
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    throw new LevelValidationError(`Level ${obj.id} missing "name"`);
  }
  if (typeof obj.nameEn !== 'string' || !obj.nameEn.trim()) {
    throw new LevelValidationError(`Level ${obj.id} missing "nameEn"`);
  }
  if (typeof obj.parSeconds !== 'number' || obj.parSeconds <= 0) {
    throw new LevelValidationError(`Level ${obj.id} invalid "parSeconds"`);
  }
  if (typeof obj.vaultValue !== 'number' || obj.vaultValue <= 0) {
    throw new LevelValidationError(`Level ${obj.id} invalid "vaultValue"`);
  }
  if (!Array.isArray(obj.vaultStages) || obj.vaultStages.length === 0) {
    throw new LevelValidationError(`Level ${obj.id} must have at least one vaultStage`);
  }
  for (const st of obj.vaultStages) {
    if (typeof st !== 'string' || !VALID_STAGES.has(st as VaultStageType)) {
      throw new LevelValidationError(`Level ${obj.id} has invalid vaultStage "${String(st)}"`);
    }
  }

  if (!Array.isArray(obj.tiles) || obj.tiles.length < 3) {
    throw new LevelValidationError(`Level ${obj.id} missing valid "tiles" array`);
  }
  const height = obj.tiles.length;
  const width = typeof obj.tiles[0] === 'string' ? obj.tiles[0].length : 0;
  if (width < 3) {
    throw new LevelValidationError(`Level ${obj.id} tiles width must be >= 3`);
  }

  let hasStart = false;
  let hasExit = false;
  let hasVault = false;

  for (let y = 0; y < height; y++) {
    const row = obj.tiles[y];
    if (typeof row !== 'string' || row.length !== width) {
      throw new LevelValidationError(`Level ${obj.id} row ${y} has inconsistent width`);
    }
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      if (!VALID_TILES.has(ch)) {
        throw new LevelValidationError(`Level ${obj.id} invalid tile "${ch}" at (${x},${y})`);
      }
      if (ch === 'S') hasStart = true;
      if (ch === 'E') hasExit = true;
      if (ch === 'V') hasVault = true;
    }
  }

  if (!hasStart) throw new LevelValidationError(`Level ${obj.id} missing player start "S"`);
  if (!hasExit) throw new LevelValidationError(`Level ${obj.id} missing escape exit "E"`);
  if (!hasVault) throw new LevelValidationError(`Level ${obj.id} missing vault "V"`);

  if (!obj.guards || typeof obj.guards !== 'object') {
    throw new LevelValidationError(`Level ${obj.id} missing "guards" map`);
  }
  if (!Array.isArray(obj.cameras)) {
    throw new LevelValidationError(`Level ${obj.id} missing "cameras" array`);
  }
  if (!Array.isArray(obj.lasers)) {
    throw new LevelValidationError(`Level ${obj.id} missing "lasers" array`);
  }
  if (!Array.isArray(obj.terminals)) {
    throw new LevelValidationError(`Level ${obj.id} missing "terminals" array`);
  }

  // Validate laser ranges stay inside map bounds
  for (const laser of obj.lasers as Array<{ cells?: unknown }>) {
    if (typeof laser?.cells !== 'string') {
      throw new LevelValidationError(`Level ${obj.id} has laser without cells expression`);
    }
    const coords = parseCellRange(laser.cells);
    for (const c of coords) {
      if (c.x < 0 || c.x >= width || c.y < 0 || c.y >= height) {
        throw new LevelValidationError(`Level ${obj.id} laser cell (${c.x},${c.y}) out of bounds`);
      }
    }
  }

  return raw as LevelData;
}
