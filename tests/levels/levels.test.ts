import { describe, expect, it } from 'vitest';
import { appReducer, createInitialAppState } from '../../src/app/appMachine';
import { ASSET_MANIFEST } from '../../src/assets/manifest';
import type { LevelData } from '../../src/core/level/types';
import { getDictionary } from '../../src/i18n';
import { LEVELS } from '../../src/levels';
import { solveAllLevels } from '../../src/tools/solveLevels';
import { validateAllLevels, validateSingleLevel } from '../../src/tools/validateLevels';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe('Levels Validation, Ghost Solver, Assets, AppMachine & I18n', () => {
  it('validates all levels without errors', () => {
    const reports = validateAllLevels(LEVELS);
    expect(reports).toHaveLength(LEVELS.length);
    expect(LEVELS.length).toBeGreaterThanOrEqual(16);
    for (const r of reports) {
      expect(r.valid, `Level ${r.levelId} errors: ${r.errors.join('; ')}`).toBe(true);
    }
  });

  it('proves all levels have a solvable stealth route without getting spotted', () => {
    const results = solveAllLevels(LEVELS);
    expect(results).toHaveLength(LEVELS.length);
    for (const r of results) {
      expect(r.solvable, `Level ${r.levelId} could not be solved cleanly`).toBe(true);
    }
  });

  it('rejects broken level fixtures with clear error messages', () => {
    const missingWall: LevelData = {
      id: 90,
      name: 'مكسور',
      nameEn: 'Broken',
      environment: 'vault',
      difficulty: 1,
      parSeconds: 30,
      vaultValue: 100,
      vaultStages: ['ring'],
      tiles: [
        '.....',
        '#S..#',
        '#V.E#',
        '#####',
      ],
      guards: {},
      cameras: [],
      lasers: [],
      terminals: [],
    };
    const rWall = validateSingleLevel(missingWall);
    expect(rWall.valid).toBe(false);
    expect(rWall.errors[0]).toMatch(/Perimeter/i);

    const unreachableVault: LevelData = {
      ...missingWall,
      tiles: [
        '#######',
        '#S...E#',
        '#######',
        '#V....#',
        '#######',
      ],
    };
    const rVault = validateSingleLevel(unreachableVault);
    expect(rVault.valid).toBe(false);
    expect(rVault.errors.some((e) => e.includes('Vault') && e.includes('unreachable'))).toBe(true);

    const skippableKey: LevelData = {
      ...missingWall,
      tiles: [
        '#######',
        '#S.A.V#',
        '#....E#',
        '#..a..#',
        '#######',
      ],
    };
    const rKey = validateSingleLevel(skippableKey);
    expect(rKey.valid).toBe(false);
    expect(rKey.errors.some((e) => e.includes('without unlocking red door'))).toBe(true);
  });

  it('keeps asset manifest populated and Arabic/English dictionaries synchronized', () => {
    expect(ASSET_MANIFEST.length).toBeGreaterThanOrEqual(10);
    const arKeys = flattenKeys(getDictionary('ar') as unknown as Record<string, unknown>);
    const enKeys = flattenKeys(getDictionary('en') as unknown as Record<string, unknown>);
    expect(arKeys).toEqual(enKeys);
  });

  it('transitions app state machine cleanly across screens', () => {
    let s = createInitialAppState(100);
    expect(s.screen).toBe('MainMenu');
    s = appReducer(s, { type: 'OPEN_LEVEL_SELECT' });
    expect(s.screen).toBe('LevelSelect');
    s = appReducer(s, { type: 'OPEN_BRIEFING', levelId: 2, seed: 200 });
    expect(s.screen).toBe('Briefing');
    s = appReducer(s, { type: 'START_GAMEPLAY', seed: 201 });
    expect(s.screen).toBe('Gameplay');
    s = appReducer(s, { type: 'PAUSE_GAME' });
    expect(s.screen).toBe('Pause');
    s = appReducer(s, { type: 'OPEN_SETTINGS', from: 'Pause' });
    expect(s.screen).toBe('Settings');
    s = appReducer(s, { type: 'BACK_FROM_SETTINGS' });
    expect(s.screen).toBe('Pause');
    s = appReducer(s, { type: 'RESUME_GAME' });
    expect(s.screen).toBe('Gameplay');
    s = appReducer(s, { type: 'MISSION_FAILED' });
    expect(s.screen).toBe('Failed');
    s = appReducer(s, { type: 'RETRY_CHECKPOINT' });
    expect(s.screen).toBe('Gameplay');
  });
});
