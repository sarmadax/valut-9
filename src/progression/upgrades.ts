import { DEFAULT_MODIFIERS, type ModifierSet } from '../core/world/World';
import upgradesData from '../data/upgrades.json';
import type { SaveDataV1, UpgradeId } from '../save/schema';
import { spendCash } from './wallet';

export interface UpgradeTierSpec {
  cost: number;
  effectValue: number;
}

export interface UpgradeSpec {
  id: UpgradeId;
  maxLevel: number;
  levels: UpgradeTierSpec[];
}

export const UPGRADES: UpgradeSpec[] = upgradesData as UpgradeSpec[];

export function getUpgradeSpec(id: UpgradeId): UpgradeSpec | undefined {
  return UPGRADES.find((u) => u.id === id);
}

export function getNextUpgradeCost(save: SaveDataV1, id: UpgradeId): number | null {
  const spec = getUpgradeSpec(id);
  if (!spec) return null;
  const current = save.upgrades[id] ?? 0;
  if (current >= spec.maxLevel) return null;
  return spec.levels[current].cost;
}

export function purchaseUpgrade(
  save: SaveDataV1,
  id: UpgradeId,
): { ok: boolean; reason?: 'maxed' | 'insufficient_funds' | 'unknown'; save: SaveDataV1 } {
  const spec = getUpgradeSpec(id);
  if (!spec) return { ok: false, reason: 'unknown', save };

  const current = save.upgrades[id] ?? 0;
  if (current >= spec.maxLevel) {
    return { ok: false, reason: 'maxed', save };
  }

  const cost = spec.levels[current].cost;
  const spent = spendCash(save, cost);
  if (!spent.ok) {
    return { ok: false, reason: 'insufficient_funds', save };
  }

  return {
    ok: true,
    save: {
      ...spent.save,
      upgrades: {
        ...spent.save.upgrades,
        [id]: current + 1,
      },
    },
  };
}

export function buildModifiersFromSave(save: SaveDataV1): ModifierSet {
  const mods: ModifierSet = { ...DEFAULT_MODIFIERS };

  const bootsLevel = save.upgrades.silent_boots ?? 0;
  if (bootsLevel > 0) {
    mods.noiseMultiplier = getUpgradeSpec('silent_boots')!.levels[bootsLevel - 1].effectValue;
  }

  const suitLevel = save.upgrades.night_suit ?? 0;
  if (suitLevel > 0) {
    mods.shadowRangeMultiplier = getUpgradeSpec('night_suit')!.levels[suitLevel - 1].effectValue;
  }

  const handsLevel = save.upgrades.nimble_hands ?? 0;
  if (handsLevel > 0) {
    mods.ringArcMultiplier = getUpgradeSpec('nimble_hands')!.levels[handsLevel - 1].effectValue;
  }

  const decoyLevel = save.upgrades.decoy_pocket ?? 0;
  if (decoyLevel > 0) {
    mods.extraDecoys = getUpgradeSpec('decoy_pocket')!.levels[decoyLevel - 1].effectValue;
  }

  const empLevel = save.upgrades.emp_cell ?? 0;
  if (empLevel > 0) {
    mods.extraEmpSeconds = getUpgradeSpec('emp_cell')!.levels[empLevel - 1].effectValue;
  }

  const scannerLevel = save.upgrades.scanner_lens ?? 0;
  if (scannerLevel > 0) {
    mods.extraScannerSeconds = getUpgradeSpec('scanner_lens')!.levels[scannerLevel - 1].effectValue;
  }

  return mods;
}
