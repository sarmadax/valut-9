import { SeededRng } from '../core/rng';
import { DEFAULT_MODIFIERS, type ModifierSet } from '../core/world/World';
import type { SaveDataV1 } from '../save/schema';
import { isLevelUnlocked } from './unlocks';

export type DailyModifierKind =
  | 'mirror'
  | 'no_tools'
  | 'no_recon'
  | 'mandatory_loot'
  | 'ghost_protocol'
  | 'high_alert';

export interface DailyChallengeSpec {
  dateKey: string;
  seed: number;
  levelId: number;
  modifierKind: DailyModifierKind;
  modifiers: ModifierSet;
  allowRecon: boolean;
  alreadyClaimed: boolean;
}

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hashDateKeyToSeed(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

const DAILY_MODIFIER_KINDS: DailyModifierKind[] = [
  'mirror',
  'no_tools',
  'no_recon',
  'mandatory_loot',
  'ghost_protocol',
  'high_alert',
];

export function buildDailyChallenge(
  dateKey: string,
  save: SaveDataV1,
  availableLevelIds: number[],
): DailyChallengeSpec {
  const seed = hashDateKeyToSeed(dateKey);
  const rng = new SeededRng(seed);

  const unlockedIds = availableLevelIds.filter((id) => isLevelUnlocked(save, id).unlocked);
  const pool = unlockedIds.length > 0 ? unlockedIds : [availableLevelIds[0] ?? 1];
  const levelId = pool[rng.nextInt(0, pool.length - 1)];
  const modifierKind = DAILY_MODIFIER_KINDS[rng.nextInt(0, DAILY_MODIFIER_KINDS.length - 1)];

  // Fixed standardized loadout without upgrades per Section 6.5
  const modifiers: ModifierSet = {
    ...DEFAULT_MODIFIERS,
    mirrorMap: modifierKind === 'mirror',
    disableTools: modifierKind === 'no_tools',
    mandatoryAllLoot: modifierKind === 'mandatory_loot',
    ghostOnly: modifierKind === 'ghost_protocol',
    fastGuards: modifierKind === 'high_alert',
  };

  return {
    dateKey,
    seed,
    levelId,
    modifierKind,
    modifiers,
    allowRecon: modifierKind !== 'no_recon',
    alreadyClaimed: save.dailyCompletedDates.includes(dateKey),
  };
}
