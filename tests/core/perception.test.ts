import { describe, expect, it } from 'vitest';
import { createEmptyIntent } from '../../src/input/InputIntent';
import { DETECTION_CONFIG } from '../../src/core/config';
import { EventBus, type CoreEventMap } from '../../src/core/events';
import type { LevelData } from '../../src/core/level/types';
import { GameSimulation } from '../../src/core/simulation';
import { AlarmSystem } from '../../src/core/systems/AlarmSystem';
import { computeNoiseReachableTiles } from '../../src/core/systems/NoiseSystem';
import { evaluateObserverPerception, PerceptionSystem } from '../../src/core/systems/PerceptionSystem';
import { DEFAULT_MODIFIERS, World } from '../../src/core/world/World';

function makeStealthLevel(tiles: string[], id = 9): LevelData {
  return {
    id,
    name: 'اختبار تسلل',
    nameEn: 'Stealth Test',
    environment: 'vault',
    difficulty: 2,
    parSeconds: 45,
    vaultValue: 500,
    vaultStages: ['ring'],
    tiles,
    guards: {
      '1': { path: [[6, 2]], face: 180 },
    },
    cameras: [],
    lasers: [],
    terminals: [],
  };
}

describe('Perception, Noise & Alarm Systems', () => {
  it('detects inside cone, rejects outside cone/range, respects opaque walls and doors, and halves range in shadow', () => {
    const lvl = makeStealthLevel([
      '##########',
      '#S.......#',
      '#..A.s1..#',
      '#..s.....#',
      '#V..H...E#',
      '##########',
    ]);
    const world = new World(lvl, 1);
    const guard = world.guards[0]; // at (6.5, 2.5), facing Math.PI (West)

    // 1. Inside cone & clear LOS
    world.player.x = 4.5;
    world.player.y = 2.5;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(true);

    // 2. Blocked by closed door 'A' at tile (3,2)
    world.player.x = 2.2;
    world.player.y = 2.5;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(false);

    // Open door A -> now seen
    world.doors[0].open = true;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(true);

    // 3. Outside FOV (behind guard) & > pointBlank
    world.player.x = 8.0;
    world.player.y = 2.5;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(false);

    // 4. Point-blank (< 0.6 tiles) behind guard still sees player
    world.player.x = 6.9;
    world.player.y = 2.5;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(true);

    // 5. Shadow zone at (3,3) halves effective range (5 * 0.5 = 2.5); dist from (6.5,2.5) to (3.5,3.5) is ~3.16 > 2.5
    world.player.x = 3.5;
    world.player.y = 3.5;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(false);

    // Shadow zone at (5,2) at dist 1.5 <= 2.5 is still detected
    world.player.x = 5.5;
    world.player.y = 2.5;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(true);

    // 6. Hiding in closet makes unseen unless seenEnteringCloset is true
    world.player.hidingClosetId = world.closets[0].id;
    world.player.seenEnteringCloset = false;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(false);

    world.player.seenEnteringCloset = true;
    expect(evaluateObserverPerception(world, guard.x, guard.y, guard.facingRad, guard.visionFovRad, 5).seesPlayer).toBe(true);
  });

  it('fills meter by distance/gait and decays only after 0.6s delay', () => {
    const lvl = makeStealthLevel([
      '##########',
      '#S.......#',
      '#.....1..#',
      '#V......E#',
      '##########',
    ]);
    const world = new World(lvl, 1);
    const bus = new EventBus<CoreEventMap>();
    const perc = new PerceptionSystem();

    world.player.x = 4.5;
    world.player.y = 2.5;
    world.player.gait = 'walk';

    perc.update(world, 0.25, bus);
    expect(world.guards[0].detectionMeter).toBeCloseTo(100 * 1.5 * 1.0 * 0.25, 2);

    const meterAtBreak = world.guards[0].detectionMeter;
    world.player.x = 8.5;
    for (let i = 0; i < 30; i++) perc.update(world, 1 / 60, bus); // 0.5s < 0.6s delay
    expect(world.guards[0].detectionMeter).toBeCloseTo(meterAtBreak, 4);

    // 0.1s remaining delay + 1.0s decay at 35/s across 60 Hz frames
    for (let i = 0; i < 66; i++) perc.update(world, 1 / 60, bus);
    expect(world.guards[0].detectionMeter).toBeCloseTo(
      Math.max(0, meterAtBreak - DETECTION_CONFIG.decayRatePerSecond * 1.0),
      1,
    );
  });

  it('blocks noise through solid walls via BFS and respects Silent Boots', () => {
    const lvl = makeStealthLevel([
      '#######',
      '#S.#..#',
      '#..#..#',
      '#V...E#',
      '#######',
    ]);
    const world = new World(lvl, 1);
    const reach = computeNoiseReachableTiles(world.grid, 1, 1, 4);
    expect(reach.has(1 * world.grid.width + 4)).toBe(false);
    expect(reach.has(3 * world.grid.width + 2)).toBe(true);

    const sim = new GameSimulation(lvl, 1, { ...DEFAULT_MODIFIERS, noiseMultiplier: 0.6 });
    const emitted: number[] = [];
    sim.bus.on('noise.emitted', (e) => emitted.push(e.radius));
    for (let i = 0; i < 30; i++) {
      sim.step(1 / 60, { ...createEmptyIntent(), moveX: 0, moveY: 1, gait: 'run' });
    }
    expect(emitted[0]).toBeCloseTo(5 * 0.6, 4);
  });

  it('escalates alarm 0->1->2->3->4 lockdown (closes M gates & spawns reinforcement), cools down, and freezes while paused', () => {
    const lvl = makeStealthLevel([
      '##########',
      '#S.M.....#',
      '#........#',
      '#V......E#',
      '##########',
    ], 9);
    const world = new World(lvl, 1);
    world.doors[0].open = true;

    const bus = new EventBus<CoreEventMap>();
    const alarmSys = new AlarmSystem();
    const unsub = alarmSys.bind(bus);

    bus.emit('alarm.raised', { level: 2, prevLevel: 0, source: 't1', x: 2, y: 2 });
    alarmSys.update(world, 0.1, bus);
    expect(world.alarm.level).toBe(2);

    bus.emit('alarm.raised', { level: 3, prevLevel: 2, source: 't2', x: 2, y: 2 });
    alarmSys.update(world, 0.1, bus);
    expect(world.alarm.level).toBe(3);

    bus.emit('alarm.raised', { level: 3, prevLevel: 3, source: 't3', x: 2, y: 2 });
    alarmSys.update(world, 0.1, bus);
    expect(world.alarm.level).toBe(4);
    expect(world.alarm.lockdownActive).toBe(true);
    expect(world.doors[0].open).toBe(false);
    expect(world.guards.some((g) => g.isReinforcement)).toBe(true);

    const sim = new GameSimulation(lvl, 1);
    sim.setPaused(true);
    sim.step(5.0, createEmptyIntent());
    expect(sim.world.mission.elapsedSeconds).toBe(0);

    const w2 = new World(lvl, 1);
    const b2 = new EventBus<CoreEventMap>();
    const a2 = new AlarmSystem();
    const u2 = a2.bind(b2);
    b2.emit('alarm.raised', { level: 3, prevLevel: 0, source: 'test', x: 2, y: 2 });
    a2.update(w2, 0.1, b2);
    expect(w2.alarm.level).toBe(3);
    for (let i = 0; i < 21; i++) a2.update(w2, 1.0, b2);
    expect(w2.alarm.level).toBe(2);
    // While guard is investigating, Level 2 steps down to Level 1; once returned to Patrol, Level 1 clears to 0
    for (let i = 0; i < 9; i++) a2.update(w2, 1.0, b2);
    expect(w2.alarm.level).toBe(1);
    w2.guards.forEach((g) => {
      g.state = 'Patrol';
    });
    a2.update(w2, 0.1, b2);
    expect(w2.alarm.level).toBe(0);

    unsub();
    u2();
  });
});
