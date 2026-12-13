import { describe, expect, it } from 'vitest';
import { stepGuardFsm } from '../../src/core/ai/guardFsm';
import {
  adaptGuardPatrol,
  assignFlankPartner,
  buildSmartSearchPoints,
  scanForPlayerOpenedDoors,
} from '../../src/core/ai/smartGuards';
import { GUARD_CONFIG } from '../../src/core/config';
import { EventBus, type CoreEventMap } from '../../src/core/events';
import type { LevelData } from '../../src/core/level/types';
import { GameSimulation } from '../../src/core/simulation';
import { World } from '../../src/core/world/World';
import { createEmptyIntent } from '../../src/input/InputIntent';
import { KeyboardInputAdapter } from '../../src/input/keyboard';

function makeSmartGuardLevel(): LevelData {
  return {
    id: 9,
    name: 'ذكاء الحراس',
    nameEn: 'Smart Guard Ops',
    environment: 'museum',
    difficulty: 4,
    parSeconds: 80,
    vaultValue: 1200,
    vaultStages: ['ring'],
    tiles: [
      '##############',
      '#S...H..1...E#',
      '#..ss#.##....#',
      '#....A.......#',
      '#2........V..#',
      '##############',
    ],
    guards: {
      '1': { path: [[8, 1], [10, 1], [10, 3]], face: 180 },
      '2': { path: [[1, 4], [4, 4]], face: 0 },
    },
    cameras: [],
    lasers: [],
    terminals: [],
  };
}

describe('Smart Guards AI & Unified Keyboard Controls', () => {
  it('builds search points prioritizing nearby closets and shadow cover', () => {
    const world = new World(makeSmartGuardLevel(), 11);
    const guard = world.guards[0];
    guard.lastSeenPlayerX = 5.5;
    guard.lastSeenPlayerY = 1.5;

    const points = buildSmartSearchPoints(world, guard);
    expect(points.length).toBeGreaterThanOrEqual(3);
    // Closet at (5,1) is non-walkable ('closet' tile), so adjacent floor tiles (4,1)/(6,1)/(5,2) should rank high
    const hasAdjacentToCloset = points.some(
      (p) =>
        (Math.abs(p.x - 4.5) < 0.2 && Math.abs(p.y - 1.5) < 0.2) ||
        (Math.abs(p.x - 6.5) < 0.2 && Math.abs(p.y - 1.5) < 0.2),
    );
    const hasShadowTile = points.some((p) => world.grid.isShadow(Math.floor(p.x), Math.floor(p.y)));
    expect(hasAdjacentToCloset).toBe(true);
    expect(hasShadowTile).toBe(true);
  });

  it('adapts guard patrol routes cleanly with bounded waypoint growth and emits guard.adapted', () => {
    const world = new World(makeSmartGuardLevel(), 12);
    const bus = new EventBus<CoreEventMap>();
    const adaptedEvents: Array<CoreEventMap['guard.adapted']> = [];
    bus.on('guard.adapted', (ev) => adaptedEvents.push(ev));

    const guard = world.guards[0];
    const baseLen = guard.basePatrolPath.length;

    const added1 = adaptGuardPatrol(world, guard, 4.5, 3.5, 'hotspot', bus);
    expect(added1).toBe(true);
    expect(guard.patrolAdapted).toBe(true);
    expect(guard.patrolPath.length).toBe(baseLen + 1);
    expect(world.guardMemory.adaptedGuardIds).toContain(guard.id);
    expect(adaptedEvents.length).toBe(1);

    // Second hotspot replaces tail instead of causing unbounded patrol growth, and reverses loop order
    const added2 = adaptGuardPatrol(world, guard, 2.5, 1.5, 'hotspot', bus);
    expect(added2).toBe(true);
    expect(guard.patrolPath.length).toBe(baseLen + 1);
    expect(adaptedEvents.length).toBe(2);
  });

  it('builds decoy skepticism on repeated decoys so guards investigate faster', () => {
    const world = new World(makeSmartGuardLevel(), 13);
    const bus = new EventBus<CoreEventMap>();
    const guard = world.guards[0];

    guard.state = 'Investigate';
    guard.investigateKind = 'decoy';
    guard.investigateX = guard.x;
    guard.investigateY = guard.y;
    guard.currentPath = [];
    guard.stateTimer = 0;

    // First decoy takes full investigateHoldSeconds
    stepGuardFsm(guard, world, GUARD_CONFIG.investigateHoldSeconds * 0.7, 5, bus);
    expect(guard.state).toBe('Investigate');
    stepGuardFsm(guard, world, GUARD_CONFIG.investigateHoldSeconds * 0.4, 5, bus);
    expect(guard.state).toBe('Return');
    expect(guard.decoySkepticism).toBe(1);

    // Second decoy with skepticism=1 completes in <= 0.65x base duration
    guard.state = 'Investigate';
    guard.investigateKind = 'decoy';
    guard.investigateX = guard.x;
    guard.investigateY = guard.y;
    guard.currentPath = [];
    guard.stateTimer = 0;

    stepGuardFsm(guard, world, GUARD_CONFIG.investigateHoldSeconds * 0.66, 5, bus);
    expect(guard.state).toBe('Return');
    expect(guard.decoySkepticism).toBe(2);
  });

  it('detects player-opened doors in guard sightline, flags inspection, and schedules re-latch', () => {
    const world = new World(makeSmartGuardLevel(), 14);
    const bus = new EventBus<CoreEventMap>();
    const doorEvents: Array<CoreEventMap['guard.adapted']> = [];
    bus.on('guard.adapted', (ev) => doorEvents.push(ev));

    const door = world.doors[0];
    door.open = true;
    door.closeTimer = 0;
    world.guardMemory.playerOpenedDoorIds.push(door.id);

    // Position guard 1 looking directly West down toward door (5,3) from (7.5, 3.5)
    const guard = world.guards[0];
    guard.state = 'Patrol';
    guard.x = door.tileX + 2.5;
    guard.y = door.tileY + 0.5;
    guard.facingRad = Math.PI; // Facing West

    scanForPlayerOpenedDoors(world, guard, bus);
    expect(guard.state).toBe('Suspicious');
    expect(guard.investigateKind).toBe('door');
    expect(door.closeTimer).toBeGreaterThanOrEqual(3);
    expect(doorEvents.some((e) => e.kind === 'door')).toBe(true);
  });

  it('dispatches a nearby partner guard to flank/intercept during chase radio', () => {
    const world = new World(makeSmartGuardLevel(), 15);
    const bus = new EventBus<CoreEventMap>();
    const chasing = world.guards[0];
    const partner = world.guards[1];
    chasing.state = 'Chase';
    chasing.lastSeenPlayerX = 4.5;
    chasing.lastSeenPlayerY = 3.5;

    assignFlankPartner(world, chasing, bus);
    expect(partner.state).toBe('Investigate');
    expect(partner.investigateKind).toBe('flank');
    expect(partner.patrolAdapted).toBe(true);
  });

  it('tracks player-opened doors through simulation DoorSystem and alerts guards with clear LOS', () => {
    const sim = new GameSimulation(makeSmartGuardLevel(), 21);
    const door = sim.world.doors[0];
    // Turn Guard 2 away temporarily so door stays unobserved on open frame
    const guard2 = sim.world.guards[1];
    guard2.facingRad = Math.PI;
    guard2.targetFacingRad = Math.PI;
    guard2.patrolPath = [{ x: 1.5, y: 4.5 }];

    sim.world.inventory.redKey = true;
    sim.world.player.x = door.tileX - 0.5;
    sim.world.player.y = door.tileY + 0.5;

    sim.step(1 / 60, { ...createEmptyIntent(), interactPressed: true });
    expect(door.open).toBe(true);
    expect(sim.world.guardMemory.playerOpenedDoorIds).toContain(door.id);

    // Move player aside and turn Guard 2 toward the open door -> Guard 2 spots it and flags inspection
    sim.world.player.x = 1.5;
    sim.world.player.y = 1.5;
    guard2.facingRad = 0;
    guard2.targetFacingRad = 0;
    sim.step(1 / 60, createEmptyIntent());

    expect(guard2.state).toBe('Suspicious');
    expect(guard2.investigateKind).toBe('door');
    expect(door.closeTimer).toBeGreaterThanOrEqual(2.5);
    sim.dispose();
  });

  it('handles 1-6 slot selection, Q tool use, Tab/M map toggle, and preserves Arrows/Space', () => {
    const winListeners: Record<string, Array<(e: unknown) => void>> = {};
    const docListeners: Record<string, Array<(e: unknown) => void>> = {};
    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevDocument = (globalThis as { document?: unknown }).document;

    (globalThis as { window: unknown }).window = {
      addEventListener: (type: string, cb: (e: unknown) => void) => {
        (winListeners[type] ??= []).push(cb);
      },
      removeEventListener: (type: string, cb: (e: unknown) => void) => {
        winListeners[type] = (winListeners[type] ?? []).filter((f) => f !== cb);
      },
    };
    (globalThis as { document: unknown }).document = {
      hidden: false,
      addEventListener: (type: string, cb: (e: unknown) => void) => {
        (docListeners[type] ??= []).push(cb);
      },
      removeEventListener: (type: string, cb: (e: unknown) => void) => {
        docListeners[type] = (docListeners[type] ?? []).filter((f) => f !== cb);
      },
    };

    try {
      const kb = new KeyboardInputAdapter();
      kb.attach();

      const fireKey = (type: 'keydown' | 'keyup', code: string) => {
        let prevented = false;
        const ev = {
          code,
          repeat: false,
          preventDefault: () => {
            prevented = true;
          },
        };
        for (const cb of winListeners[type] ?? []) cb(ev);
        return prevented;
      };

      // Select slot 2 with Digit2, then fire with KeyQ
      fireKey('keydown', 'Digit2');
      fireKey('keyup', 'Digit2');
      fireKey('keydown', 'KeyQ');
      fireKey('keyup', 'KeyQ');
      const tabPrevented = fireKey('keydown', 'Tab');
      fireKey('keyup', 'Tab');
      expect(tabPrevented).toBe(true);

      const intent1 = kb.sampleIntent();
      expect(intent1.equippedSlot).toBe(2);
      expect(intent1.selectedTool).toBe(2);
      expect(intent1.mapTogglePressed).toBe(true);

      // Select slot 5 and preserve Space / ArrowUp / KeyC sneak
      fireKey('keydown', 'Digit5');
      fireKey('keyup', 'Digit5');
      fireKey('keydown', 'KeyC');
      fireKey('keyup', 'KeyC');
      fireKey('keydown', 'Space');
      fireKey('keyup', 'Space');
      fireKey('keydown', 'ArrowUp');

      const intent2 = kb.sampleIntent();
      expect(intent2.equippedSlot).toBe(5);
      expect(intent2.gait).toBe('sneak');
      expect(intent2.interactPressed).toBe(true);
      expect(intent2.moveY).toBe(-1);

      kb.detach();
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
      (globalThis as { document?: unknown }).document = prevDocument;
    }
  });
});
