import { createDefaultSaveData, isSaveDataV1, type SaveDataV1 } from './schema';

export function migrateSaveData(raw: unknown): SaveDataV1 {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid save root object');
  }

  const record = raw as Record<string, unknown>;
  const version = typeof record.schemaVersion === 'number' ? record.schemaVersion : 0;

  if (version === 0) {
    // Legacy v0 format migration -> v1
    const base = createDefaultSaveData();
    const migrated: SaveDataV1 = {
      ...base,
      cash: typeof record.cash === 'number' && record.cash >= 0 ? record.cash : 0,
      levels:
        record.levels && typeof record.levels === 'object'
          ? (record.levels as SaveDataV1['levels'])
          : {},
      achievements:
        record.achievements && typeof record.achievements === 'object'
          ? (record.achievements as SaveDataV1['achievements'])
          : {},
      settings: {
        ...base.settings,
        ...((record.settings as Partial<SaveDataV1['settings']>) ?? {}),
      },
    };
    if (isSaveDataV1(migrated)) {
      return migrated;
    }
    throw new Error('Failed migrating save v0 to v1');
  }

  if (version === 1) {
    const merged: SaveDataV1 = {
      ...createDefaultSaveData(),
      ...(record as Partial<SaveDataV1>),
      upgrades: {
        ...createDefaultSaveData().upgrades,
        ...((record.upgrades as Partial<SaveDataV1['upgrades']>) ?? {}),
      },
      settings: {
        ...createDefaultSaveData().settings,
        ...((record.settings as Partial<SaveDataV1['settings']>) ?? {}),
      },
    };
    if (!isSaveDataV1(merged)) {
      throw new Error('Corrupted save v1 payload');
    }
    return merged;
  }

  throw new Error(`Unsupported save schemaVersion: ${version}`);
}
