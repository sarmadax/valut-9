import { describe, expect, it } from 'vitest';
import { createEmptyIntent } from '../../src/input/InputIntent';
import { PLAYER_CONFIG, SIMULATION_CONFIG } from '../../src/core/config';
import { EventBus, type CoreEventMap } from '../../src/core/events';
import type { LevelData } from '../../src/core/level/types';
import { GameSimulation } from '../../src/core/simulation';
import { CollisionSystem, resolveCircleGridCollision } from '../../src/core/systems/CollisionSystem';
import { PlayerSystem } from '../../src/core/systems/PlayerSystem';
import { World } from '../../src/core/world/World';

function makeBoxLevel(tiles: string[]): LevelData {
  return {
    id: 99,
    name: 'اختبار',
    nameEn: 'Test',
    environment: 'vault',
    difficulty: 1,
    parSeconds: 30,
    vaultValue: 100,
    vaultStages: ['ring'],
    tiles,
    guards: {},
    cameras: [],
    lasers: [],
    terminals: [],
  };
}

describe('Movement & Collision', () => {
  it('moves at exact gait speeds and normalizes diagonals', () => {
    const lvl = makeBoxLevel([
      '##########',
      '#S.......#',
      '#........#',
      '#........#',
      '#...V...E#',
      '##########',
    ]);
    const world = new World(lvl, 1);
    const bus = new EventBus<CoreEventMap>();
    const playerSys = new PlayerSystem();

    const startX = world.player.x;
    playerSys.update(
      world,
      { ...createEmptyIntent(), moveX: 1, moveY: 0, gait: 'walk' },
      1.0,
      bus,
    );
    expect(world.player.x - startX).toBeCloseTo(PLAYER_CONFIG.gaits.walk.speed, 4);

    // Diagonal movement (1, 1) has magnitude 1.0 * speed, not sqrt(2) * speed
    const worldDiag = new World(lvl, 1);
    const ox = worldDiag.player.x;
    const oy = worldDiag.player.y;
    playerSys.update(
      worldDiag,
      { ...createEmptyIntent(), moveX: 1, moveY: 1, gait: 'run' },
      1.0,
      bus,
    );
    const movedDist = Math.hypot(worldDiag.player.x - ox, worldDiag.player.y - oy);
    expect(movedDist).toBeCloseTo(PLAYER_CONFIG.gaits.run.speed, 4);

    // Sneak speed and zero noise
    const worldSneak = new World(lvl, 1);
    const sx = worldSneak.player.x;
    const noises: number[] = [];
    bus.on('noise.emitted', (e) => noises.push(e.radius));
    for (let i = 0; i < 60; i++) {
      playerSys.update(
        worldSneak,
        { ...createEmptyIntent(), moveX: 1, moveY: 0, gait: 'sneak' },
        SIMULATION_CONFIG.fixedDt,
        bus,
      );
    }
    expect(worldSneak.player.x - sx).toBeCloseTo(PLAYER_CONFIG.gaits.sneak.speed, 3);
    expect(noises.length).toBe(0);
  });

  it('prevents passing through all 4 wall directions and slides cleanly around corners', () => {
    const lvl = makeBoxLevel([
      '#######',
      '#.....#',
      '#..#..#',
      '#..S..#',
      '#.....#',
      '#V...E#',
      '#######',
    ]);
    const r = PLAYER_CONFIG.radiusTiles;
    const world = new World(lvl, 1);

    // North outer wall at y in [0,1] -> min center y = 1 + r
    const resN = resolveCircleGridCollision(3.5, 0.9, r, world.grid);
    expect(resN.y).toBeGreaterThanOrEqual(1 + r - 1e-4);

    // South outer wall at y in [6,7] -> max center y = 6 - r
    const resS = resolveCircleGridCollision(3.5, 6.1, r, world.grid);
    expect(resS.y).toBeLessThanOrEqual(6 - r + 1e-4);

    // West outer wall at x in [0,1] -> min center x = 1 + r
    const resW = resolveCircleGridCollision(0.9, 3.5, r, world.grid);
    expect(resW.x).toBeGreaterThanOrEqual(1 + r - 1e-4);

    // East outer wall at x in [6,7] -> max center x = 6 - r
    const resE = resolveCircleGridCollision(6.1, 3.5, r, world.grid);
    expect(resE.x).toBeLessThanOrEqual(6 - r + 1e-4);

    // Corner push against center pillar at tile (3,2)
    const resCorner = resolveCircleGridCollision(3.05, 2.05, r, world.grid);
    const closestX = Math.max(3, Math.min(resCorner.x, 4));
    const closestY = Math.max(2, Math.min(resCorner.y, 3));
    expect(Math.hypot(resCorner.x - closestX, resCorner.y - closestY)).toBeGreaterThanOrEqual(r - 1e-4);
  });

  it('allows smooth passage through a 1-tile corridor and stays invariant across 30/60/144 Hz', () => {
    const lvl = makeBoxLevel([
      '############',
      '#S........E#',
      '#V##########',
    ]);

    const runAtFps = (fps: number, durationSec: number) => {
      const sim = new GameSimulation(lvl, 1);
      const dt = 1 / fps;
      const frames = Math.round(durationSec * fps);
      for (let f = 0; f < frames; f++) {
        sim.setIntent({ ...createEmptyIntent(), moveX: 1, moveY: 0, gait: 'walk' });
        sim.advanceFrame(dt);
      }
      return sim.world.player.x;
    };

    const x30 = runAtFps(30, 1.0);
    const x60 = runAtFps(60, 1.0);
    const x144 = runAtFps(144, 1.0);

    expect(x60).toBeCloseTo(1.5 + PLAYER_CONFIG.gaits.walk.speed, 1);
    expect(Math.abs(x30 - x60)).toBeLessThan(0.15);
    expect(Math.abs(x144 - x60)).toBeLessThan(0.15);

    const colSys = new CollisionSystem();
    const w = new World(lvl, 1);
    colSys.update(w);
    expect(w.player.y).toBeCloseTo(1.5, 4);
  });
});
