import { validateLevelData } from './schema';
import type { LevelData } from './types';

export function loadLevel(raw: unknown): LevelData {
  return validateLevelData(raw);
}
