import { createDefaultSaveData, type SaveDataV1 } from './schema';

export interface LoadResult {
  data: SaveDataV1;
  recoveredFromBackup: boolean;
  storageBlocked: boolean;
}

export interface SaveRepository {
  load(): LoadResult;
  save(data: SaveDataV1): { ok: boolean; storageBlocked: boolean };
  exportJson(data: SaveDataV1): string;
  importJson(jsonText: string): SaveDataV1;
  reset(): SaveDataV1;
}

export class InMemorySaveRepository implements SaveRepository {
  private state: SaveDataV1;

  constructor(initial?: SaveDataV1) {
    this.state = initial ? structuredClone(initial) : createDefaultSaveData();
  }

  public load(): LoadResult {
    return {
      data: structuredClone(this.state),
      recoveredFromBackup: false,
      storageBlocked: false,
    };
  }

  public save(data: SaveDataV1): { ok: boolean; storageBlocked: boolean } {
    this.state = structuredClone(data);
    return { ok: true, storageBlocked: false };
  }

  public exportJson(data: SaveDataV1): string {
    return JSON.stringify(data, null, 2);
  }

  public importJson(jsonText: string): SaveDataV1 {
    const parsed = JSON.parse(jsonText) as SaveDataV1;
    if (!parsed || parsed.schemaVersion !== 1 || typeof parsed.cash !== 'number' || parsed.cash < 0) {
      throw new Error('Invalid imported save data');
    }
    this.state = structuredClone(parsed);
    return structuredClone(this.state);
  }

  public reset(): SaveDataV1 {
    this.state = createDefaultSaveData();
    return structuredClone(this.state);
  }
}
