import { migrateSaveData } from './migrations';
import type { LoadResult, SaveRepository } from './SaveRepository';
import { computeSaveChecksum, createDefaultSaveData, type SaveDataV1 } from './schema';

const PRIMARY_KEY = 'vault09_save_primary_v1';
const BACKUP_KEY = 'vault09_save_backup_v1';

interface WrappedSaveEnvelope {
  checksum: string;
  payload: unknown;
}

export class LocalStorageRepository implements SaveRepository {
  private memoryFallback: SaveDataV1 = createDefaultSaveData();
  private readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;

  constructor(customStorage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
    if (customStorage !== undefined) {
      this.storage = customStorage;
    } else if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      this.storage = window.localStorage;
    } else {
      this.storage = null;
    }
  }

  public load(): LoadResult {
    if (!this.storage) {
      return {
        data: structuredClone(this.memoryFallback),
        recoveredFromBackup: false,
        storageBlocked: true,
      };
    }

    let primaryRaw: string | null;
    let backupRaw: string | null;
    try {
      primaryRaw = this.storage.getItem(PRIMARY_KEY);
      backupRaw = this.storage.getItem(BACKUP_KEY);
    } catch {
      return {
        data: structuredClone(this.memoryFallback),
        recoveredFromBackup: false,
        storageBlocked: true,
      };
    }

    let hadCorruptPrimary = false;
    if (primaryRaw) {
      try {
        const parsed = this.parseEnvelope(primaryRaw);
        this.memoryFallback = structuredClone(parsed);
        return { data: parsed, recoveredFromBackup: false, storageBlocked: false };
      } catch {
        // Primary corrupted; fall through to backup slot
        hadCorruptPrimary = true;
      }
    }

    if (backupRaw) {
      try {
        const recovered = this.parseEnvelope(backupRaw);
        this.memoryFallback = structuredClone(recovered);
        return { data: recovered, recoveredFromBackup: true, storageBlocked: false };
      } catch {
        // Both primary and backup corrupted; fall through to fresh save
        const fresh = createDefaultSaveData();
        this.memoryFallback = structuredClone(fresh);
        return { data: fresh, recoveredFromBackup: hadCorruptPrimary, storageBlocked: false };
      }
    }

    const fresh = createDefaultSaveData();
    this.memoryFallback = structuredClone(fresh);
    return {
      data: fresh,
      recoveredFromBackup: hadCorruptPrimary,
      storageBlocked: false,
    };
  }

  public save(data: SaveDataV1): { ok: boolean; storageBlocked: boolean } {
    const validated = migrateSaveData(data);
    this.memoryFallback = structuredClone(validated);

    if (!this.storage) {
      return { ok: false, storageBlocked: true };
    }

    const serializedPayload = JSON.stringify(validated);
    const envelope: WrappedSaveEnvelope = {
      checksum: computeSaveChecksum(serializedPayload),
      payload: validated,
    };
    const text = JSON.stringify(envelope);

    try {
      const existingPrimary = this.storage.getItem(PRIMARY_KEY);
      if (existingPrimary) {
        try {
          // Only promote existing primary to backup if primary itself parses cleanly
          this.parseEnvelope(existingPrimary);
          this.storage.setItem(BACKUP_KEY, existingPrimary);
        } catch {
          // Preserve previous valid backup when primary is invalid
          this.memoryFallback = structuredClone(validated);
        }
      }
      this.storage.setItem(PRIMARY_KEY, text);
      return { ok: true, storageBlocked: false };
    } catch {
      return { ok: false, storageBlocked: true };
    }
  }

  public exportJson(data: SaveDataV1): string {
    const payload = JSON.stringify(data);
    const envelope: WrappedSaveEnvelope = {
      checksum: computeSaveChecksum(payload),
      payload: data,
    };
    return JSON.stringify(envelope, null, 2);
  }

  public importJson(jsonText: string): SaveDataV1 {
    const raw = JSON.parse(jsonText) as unknown;
    let candidate: SaveDataV1;
    if (
      raw &&
      typeof raw === 'object' &&
      'checksum' in raw &&
      'payload' in raw
    ) {
      candidate = this.parseEnvelope(jsonText);
    } else {
      candidate = migrateSaveData(raw);
    }
    this.save(candidate);
    return candidate;
  }

  public reset(): SaveDataV1 {
    const fresh = createDefaultSaveData();
    this.memoryFallback = structuredClone(fresh);
    if (this.storage) {
      try {
        this.storage.removeItem(PRIMARY_KEY);
        this.storage.removeItem(BACKUP_KEY);
      } catch {
        return fresh;
      }
    }
    return fresh;
  }

  private parseEnvelope(text: string): SaveDataV1 {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid save JSON');
    }
    if ('checksum' in parsed && 'payload' in parsed) {
      const env = parsed as WrappedSaveEnvelope;
      const payloadJson = JSON.stringify(env.payload);
      if (computeSaveChecksum(payloadJson) !== env.checksum) {
        throw new Error('Save checksum mismatch');
      }
      return migrateSaveData(env.payload);
    }
    return migrateSaveData(parsed);
  }
}
