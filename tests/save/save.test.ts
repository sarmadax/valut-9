import { describe, expect, it } from 'vitest';
import { LocalStorageRepository } from '../../src/save/LocalStorageRepository';
import { migrateSaveData } from '../../src/save/migrations';
import { createDefaultSaveData } from '../../src/save/schema';

class MemoryMockStorage implements Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  public readonly map = new Map<string, string>();
  public throwOnWrite = false;
  public throwOnRead = false;

  getItem(key: string): string | null {
    if (this.throwOnRead) throw new Error('SecurityError');
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.throwOnWrite) throw new Error('QuotaExceededError');
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe('Save Repository, Migrations & Resilience', () => {
  it('saves and loads round-trip data with checksum verification', () => {
    const mock = new MemoryMockStorage();
    const repo = new LocalStorageRepository(mock);
    const data = { ...createDefaultSaveData(), cash: 777 };

    const res = repo.save(data);
    expect(res.ok).toBe(true);
    expect(res.storageBlocked).toBe(false);

    const loaded = repo.load();
    expect(loaded.data.cash).toBe(777);
    expect(loaded.recoveredFromBackup).toBe(false);
  });

  it('recovers automatically from backup slot when primary save is corrupted', () => {
    const mock = new MemoryMockStorage();
    const repo = new LocalStorageRepository(mock);

    repo.save({ ...createDefaultSaveData(), cash: 300 });
    repo.save({ ...createDefaultSaveData(), cash: 900 });

    mock.setItem('vault09_save_primary_v1', '{broken json!!!');

    const loaded = repo.load();
    expect(loaded.recoveredFromBackup).toBe(true);
    expect(loaded.data.cash).toBe(300);
  });

  it('migrates legacy v0 save data cleanly to v1 defaults', () => {
    const migrated = migrateSaveData({
      schemaVersion: 0,
      cash: 450,
      settings: { language: 'en', sfxVolume: 0.4 },
      levels: {
        '1': {
          completed: true,
          stars: { completion: true, ghost: true, speed: false },
        },
      },
    });
    expect(migrated.schemaVersion).toBe(1);
    expect(migrated.cash).toBe(450);
    expect(migrated.settings.language).toBe('en');
    expect(migrated.settings.musicVolume).toBe(0.65);
    expect(migrated.levels['1'].stars.ghost).toBe(true);
  });

  it('handles blocked storage and quota exceptions gracefully without crashing, and rejects tampered export JSON', () => {
    const blocked = new MemoryMockStorage();
    blocked.throwOnRead = true;
    blocked.throwOnWrite = true;
    const repo = new LocalStorageRepository(blocked);

    const loadRes = repo.load();
    expect(loadRes.storageBlocked).toBe(true);
    expect(loadRes.data.schemaVersion).toBe(1);

    const saveRes = repo.save({ ...createDefaultSaveData(), cash: 123 });
    expect(saveRes.storageBlocked).toBe(true);
    expect(saveRes.ok).toBe(false);

    const cleanRepo = new LocalStorageRepository(new MemoryMockStorage());
    const exported = cleanRepo.exportJson({ ...createDefaultSaveData(), cash: 555 });
    const parsed = JSON.parse(exported) as { checksum: string; payload: { cash: number } };
    parsed.payload.cash = 999999;
    expect(() => cleanRepo.importJson(JSON.stringify(parsed))).toThrow(/checksum/i);
  });
});
