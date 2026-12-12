import { describe, expect, it } from 'vitest';
import { createEmptyIntent } from '../../src/input/InputIntent';
import { findTilePathAStar } from '../../src/core/ai/astar';
import { stepGuardFsm } from '../../src/core/ai/guardFsm';
import { GUARD_CONFIG, SECURITY_CONFIG, TOOLS_CONFIG } from '../../src/core/config';
import { EventBus, type CoreEventMap } from '../../src/core/events';
import type { LevelData } from '../../src/core/level/types';
import { GameSimulation } from '../../src/core/simulation';
import { computeCameraAngleAt } from '../../src/core/systems/CameraSystem';
import { DoorSystem } from '../../src/core/systems/DoorSystem';
import { evaluateBlinkLaserState } from '../../src/core/systems/LaserSystem';
import { World } from '../../src/core/world/World';
import { getLevelById, LEVELS } from '../../src/levels';

function makeSecurityLevel(): LevelData {
  return {
    id: 8,
    name: 'أمن',
    nameEn: 'Security',
    environment: 'lab',
    difficulty: 3,
    parSeconds: 60,
    vaultValue: 1000,
    vaultStages: ['sequence', 'wiring'],
    tiles: [
      '############',
      '#S..A..C..1#',
      '#...####...#',
      '#..T.......#',
      '#V....P...E#',
      '############',
    ],
    guards: {
      '1': { path: [[10, 1], [10, 2]], face: 0 },
    },
    cameras: [{ x: 7, y: 1, face: 180, sweep: 60, period: 4 }],
    lasers: [{ cells: 'x=5..6,y=3', type: 'blink', on: 2, off: 2, phase: 0 }],
    terminals: [
      {
        x: 3,
        y: 3,
        description: 'T1',
        effects: [
          { type: 'disableCamera', at: [7, 1], seconds: 8 },
          { type: 'disableLaser', cells: 'x=5..6,y=3' },
        ],
      },
    ],
  };
}

describe('Guards, A*, Cameras, Lasers, Doors & Tools', () => {
  it('computes shortest A* tile path and returns empty when unreachable', () => {
    const lvl = makeSecurityLevel();
    const world = new World(lvl, 1);

    const path = findTilePathAStar(world.grid, 1, 1, 2, 4);
    expect(path.length).toBeGreaterThan(2);
    expect(path[path.length - 1]).toEqual({ x: 2.5, y: 4.5 });

    const impossible = findTilePathAStar(world.grid, 1, 1, 5, 2);
    expect(impossible).toEqual([]);
  });

  it('transitions Guard FSM through Patrol -> Suspicious -> Investigate -> Return and Chase -> Search -> Return', () => {
    const world = new World(makeSecurityLevel(), 1);
    const g = world.guards[0];
    expect(g.state).toBe('Patrol');

    g.detectionMeter = 40;
    g.lastSeenPlayerX = 8;
    g.lastSeenPlayerY = 3;
    const r1 = stepGuardFsm(g, world, 0.1, 5);
    expect(r1.nextState).toBe('Suspicious');

    stepGuardFsm(g, world, GUARD_CONFIG.suspiciousHoldSeconds, 5);
    expect(g.state).toBe('Investigate');

    g.x = g.investigateX;
    g.y = g.investigateY;
    stepGuardFsm(g, world, GUARD_CONFIG.investigateHoldSeconds, 5);
    expect(g.state).toBe('Return');

    g.detectionMeter = 100;
    stepGuardFsm(g, world, 1 / 60, 3);
    expect(g.state).toBe('Chase');

    // Sight lost -> PerceptionSystem decays detectionMeter below threshold over 2s
    g.decayDelayTimer = 0;
    g.detectionMeter = 20;
    for (let i = 0; i < Math.ceil((GUARD_CONFIG.chaseLoseSightSeconds + 0.1) * 60); i++) {
      stepGuardFsm(g, world, 1 / 60, 3);
    }
    expect(g.state).toBe('Search');

    g.detectionMeter = 0;
    for (let i = 0; i < Math.ceil((GUARD_CONFIG.searchDurationSeconds + 0.1) * 60); i++) {
      stepGuardFsm(g, world, 1 / 60, 5);
    }
    expect(g.state).toBe('Return');
  });

  it('produces identical deterministic patrols on L02/L03 and stays stable over 10 minutes headless simulation', () => {
    const l2 = getLevelById(2)!;
    const simA = new GameSimulation(l2, 42);
    const simB = new GameSimulation(l2, 42);
    for (let i = 0; i < 600; i++) {
      simA.step(1 / 60);
      simB.step(1 / 60);
    }
    expect(simA.world.guards[0].x).toBe(simB.world.guards[0].x);
    expect(simA.world.guards[0].y).toBe(simB.world.guards[0].y);
    expect(simA.world.guards[0].facingRad).toBe(simB.world.guards[0].facingRad);

    for (const id of [3, 10]) {
      const sim = new GameSimulation(LEVELS.find((l) => l.id === id)!, 99);
      for (let i = 0; i < 60 * 600; i++) {
        sim.step(1 / 60);
      }
      for (const g of sim.world.guards) {
        expect(Number.isFinite(g.x) && Number.isFinite(g.y)).toBe(true);
        expect(g.x).toBeGreaterThan(0);
        expect(g.x).toBeLessThan(sim.world.grid.width);
      }
    }
  });

  it('evaluates camera sweep formula, blink laser states, terminals, doors & tools', () => {
    expect(computeCameraAngleAt(0, Math.PI / 3, 4, 0)).toBeCloseTo(0, 5);
    expect(computeCameraAngleAt(0, Math.PI / 3, 4, 1)).toBeCloseTo(Math.PI / 3, 5);

    expect(evaluateBlinkLaserState(2, 2, 0, 0.5)).toEqual({ active: true, warning: false });
    expect(evaluateBlinkLaserState(2, 2, 0, 2.5)).toEqual({ active: false, warning: false });
    expect(evaluateBlinkLaserState(2, 2, 0, 3.7)).toEqual({ active: false, warning: true });

    const sim = new GameSimulation(makeSecurityLevel(), 7);
    const termId = sim.world.terminals[0].id;
    sim.submitTerminalSuccess(termId);
    sim.step(1 / 60);
    expect(sim.world.cameras[0].disabledTimer).toBeCloseTo(8, 1);
    expect(sim.world.lasers[0].permanentlyDisabled).toBe(true);
    for (let i = 0; i < 60 * 9; i++) sim.step(1 / 60);
    expect(sim.world.cameras[0].disabledTimer).toBe(0);

    const simFail = new GameSimulation(makeSecurityLevel(), 7);
    const termFailId = simFail.world.terminals[0].id;
    simFail.submitTerminalFail(termFailId);
    simFail.step(1 / 60);
    expect(simFail.world.terminals[0].lockoutTimer).toBeCloseTo(SECURITY_CONFIG.terminalLockoutSeconds, 1);

    const w = new World(makeSecurityLevel(), 1);
    const bus = new EventBus<CoreEventMap>();
    const doorSys = new DoorSystem();
    const unsub = doorSys.bind(bus);
    const door = w.doors[0];
    door.open = true;
    door.closeTimer = 0.05;
    w.player.x = door.tileX + 0.5;
    w.player.y = door.tileY + 0.5;
    doorSys.update(w, 0.1, bus);
    expect(door.open).toBe(true);
    unsub();

    const simPad = new GameSimulation(makeSecurityLevel(), 7);
    const padDoor = simPad.world.doors.find((d) => d.color === 'keypad')!;
    simPad.submitKeypadCode(padDoor.id, '0000');
    simPad.submitKeypadCode(padDoor.id, '0000');
    simPad.submitKeypadCode(padDoor.id, '0000');
    simPad.step(1 / 60);
    expect(simPad.world.alarm.level).toBe(3);

    const empSim = new GameSimulation(makeSecurityLevel(), 7);
    empSim.world.player.x = 6.5;
    empSim.world.player.y = 1.5;
    empSim.world.inventory.tools.emp = 1;
    empSim.world.inventory.tools.scanner = 1;
    empSim.step(1 / 60, { ...createEmptyIntent(), selectedTool: 2 });
    empSim.step(1 / 60, { ...createEmptyIntent(), selectedTool: 3 });
    expect(empSim.world.cameras[0].disabledTimer).toBeCloseTo(TOOLS_CONFIG.empBaseSeconds, 1);
    expect(empSim.world.inventory.scannerTimer).toBeCloseTo(TOOLS_CONFIG.scannerBaseSeconds, 1);
  });
});
