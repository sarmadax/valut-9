import { EventBus, type CoreEventMap } from '../core/events';
import type { LevelData } from '../core/level/types';
import { CameraSystem } from '../core/systems/CameraSystem';
import { DoorSystem } from '../core/systems/DoorSystem';
import { GuardSystem } from '../core/systems/GuardSystem';
import { LaserSystem } from '../core/systems/LaserSystem';
import { evaluateObserverPerception } from '../core/systems/PerceptionSystem';
import { World } from '../core/world/World';
import { LEVELS } from '../levels';

export interface GhostSolveResult {
  levelId: number;
  solvable: boolean;
  steps: number;
  seconds: number;
}

const STEP_DT = 1 / 3; // Section 5.4: 1/3 second step (~1 tile per step at walk speed 3.0)
const SUBSTEPS = 20;   // 60 Hz internal guard advancement per 1/3s step
const MAX_STEPS = 210; // 70 seconds max planned stealth route (excluding puzzle minigames)

interface SnapshotFrame {
  guards: Array<{ id: string; x: number; y: number; facingRad: number; range: number; fovRad: number }>;
  cameras: Array<{ id: string; x: number; y: number; angleRad: number; range: number; fovRad: number }>;
  lasers: Array<{ id: string; active: boolean; cells: Array<{ x: number; y: number }> }>;
}

function bakeWorldFrames(level: LevelData, stepsCount: number): { world: World; frames: SnapshotFrame[] } {
  const world = new World(level, 1);
  const bus = new EventBus<CoreEventMap>();
  const guardSys = new GuardSystem();
  const camSys = new CameraSystem();
  const laserSys = new LaserSystem();
  const doorSys = new DoorSystem();

  const u1 = camSys.bind(bus);
  const u2 = laserSys.bind(bus);
  const u3 = doorSys.bind(bus);

  // Move player off-map while baking deterministic guard/camera/laser timelines
  world.player.x = -99;
  world.player.y = -99;

  // Per Section 5.4 & Phase 9: exclude Guard 1 in L07 (lured away by Decoy)
  const activeGuards = level.id === 7
    ? world.guards.filter((g) => g.id !== '1')
    : world.guards;

  const frames: SnapshotFrame[] = [];
  const subDt = STEP_DT / SUBSTEPS;

  for (let s = 0; s <= stepsCount; s++) {
    frames.push({
      guards: activeGuards.map((g) => ({
        id: g.id,
        x: g.x,
        y: g.y,
        facingRad: g.facingRad,
        range: g.visionRange,
        fovRad: g.visionFovRad,
      })),
      cameras: world.cameras.map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        angleRad: c.currentAngleRad,
        range: c.range,
        fovRad: c.fovRad,
      })),
      lasers: world.lasers.map((l) => ({
        id: l.id,
        active: l.active,
        cells: l.cells,
      })),
    });

    for (let k = 0; k < SUBSTEPS; k++) {
      world.simTime += subDt;
      doorSys.update(world, subDt, bus);
      guardSys.update(world, subDt, bus);
      camSys.update(world, subDt);
      laserSys.update(world, subDt, bus);
    }
  }

  u1();
  u2();
  u3();
  return { world, frames };
}

export function solveGhostRoute(level: LevelData): GhostSolveResult {
  const { world, frames } = bakeWorldFrames(level, MAX_STEPS);

  const startTx = Math.floor(new World(level, 1).player.x);
  const startTy = Math.floor(new World(level, 1).player.y);
  const exitTx = Math.floor(world.mission.exitX);
  const exitTy = Math.floor(world.mission.exitY);

  const redKey = world.collectibles.find((c) => c.kind === 'key_red');
  const blueKey = world.collectibles.find((c) => c.kind === 'key_blue');
  const noteItem = world.collectibles.find((c) => c.kind === 'note');

  // State mask bits:
  // bit 0: redKey
  // bit 1: blueKey
  // bit 2: noteRead
  // bit 3..6: terminals hacked (up to 4)
  // bit 7: vaultOpened
  const VAULT_BIT = 1 << 7;

  const disabledCamMaskBit = (camIndex: number) => 1 << (8 + camIndex);

  const applyMaskToGrid = (mask: number): void => {
    for (const d of world.doors) {
      if (d.color === 'red') d.open = (mask & 1) !== 0;
      else if (d.color === 'blue') d.open = (mask & 2) !== 0;
      else if (d.color === 'keypad') d.open = (mask & 4) !== 0;
      else if (d.color === 'gate') {
        const openedByTerminal = world.terminals.some(
          (t, ti) => (mask & (1 << (3 + ti))) !== 0 && t.effects.some((e) => e.type === 'openGates'),
        );
        d.open = openedByTerminal;
      }
    }
  };

  const isLaserDisabledByMask = (laserId: string, mask: number): boolean => {
    const laser = world.lasers.find((l) => l.id === laserId);
    if (!laser) return false;
    return world.terminals.some(
      (t, ti) =>
        (mask & (1 << (3 + ti))) !== 0 &&
        t.effects.some((e) => e.type === 'disableLaser' && e.cells === laser.cellsKey),
    );
  };

  const isTileSafe = (tx: number, ty: number, stepIdx: number, mask: number): boolean => {
    const frame = frames[stepIdx];
    const tile = world.grid.getTile(tx, ty);
    const isHidingCloset = tile === 'closet';

    // Active laser hazard check
    for (const l of frame.lasers) {
      if (!l.active || isLaserDisabledByMask(l.id, mask)) continue;
      if (l.cells.some((c) => c.x === tx && c.y === ty)) {
        return false;
      }
    }

    if (isHidingCloset) return true;

    world.player.x = tx + 0.5;
    world.player.y = ty + 0.5;
    world.player.hidingClosetId = null;

    for (const g of frame.guards) {
      const res = evaluateObserverPerception(world, g.x, g.y, g.facingRad, g.fovRad, g.range);
      if (res.seesPlayer) return false;
    }

    for (let ci = 0; ci < frame.cameras.length; ci++) {
      if ((mask & disabledCamMaskBit(ci)) !== 0) continue;
      const c = frame.cameras[ci];
      const res = evaluateObserverPerception(world, c.x, c.y, c.angleRad, c.fovRad, c.range);
      if (res.seesPlayer) return false;
    }

    return true;
  };

  const collectUpdates = (tx: number, ty: number, mask: number): number => {
    let next = mask;
    if (redKey && redKey.tileX === tx && redKey.tileY === ty) next |= 1;
    if (blueKey && blueKey.tileX === tx && blueKey.tileY === ty) next |= 2;
    if (noteItem && noteItem.tileX === tx && noteItem.tileY === ty) next |= 4;

    for (let ti = 0; ti < world.terminals.length; ti++) {
      const t = world.terminals[ti];
      if (Math.abs(t.tileX - tx) + Math.abs(t.tileY - ty) <= 1) {
        next |= 1 << (3 + ti);
        for (const eff of t.effects) {
          if (eff.type === 'disableCamera') {
            const ci = world.cameras.findIndex(
              (c) => c.tileX === eff.at[0] && c.tileY === eff.at[1],
            );
            if (ci >= 0) next |= disabledCamMaskBit(ci);
          }
        }
      }
    }

    if (Math.abs(world.vault.tileX - tx) + Math.abs(world.vault.tileY - ty) <= 1) {
      next |= VAULT_BIT;
    }
    return next;
  };

  interface SearchNode {
    tx: number;
    ty: number;
    mask: number;
  }

  let frontier: SearchNode[] = [{ tx: startTx, ty: startTy, mask: collectUpdates(startTx, startTy, 0) }];
  const visitedAtBestStep = new Map<string, number>();

  const dirs = [
    [0, 0],  // Wait 1/3s
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let step = 0; step < MAX_STEPS; step++) {
    const nextFrontier: SearchNode[] = [];
    const seenThisStep = new Set<string>();

    for (const node of frontier) {
      if ((node.mask & VAULT_BIT) !== 0 && node.tx === exitTx && node.ty === exitTy) {
        return {
          levelId: level.id,
          solvable: true,
          steps: step,
          seconds: Number((step * STEP_DT).toFixed(2)),
        };
      }

      applyMaskToGrid(node.mask);

      for (const [dx, dy] of dirs) {
        const nx = node.tx + dx;
        const ny = node.ty + dy;
        if (!world.grid.inBounds(nx, ny)) continue;
        if (world.grid.isSolid(nx, ny)) continue;

        const nextMask = collectUpdates(nx, ny, node.mask);
        const stateKey = `${nx},${ny},${nextMask}`;
        if (seenThisStep.has(stateKey)) continue;

        applyMaskToGrid(nextMask);
        if (!isTileSafe(nx, ny, step + 1, nextMask)) continue;

        seenThisStep.add(stateKey);
        visitedAtBestStep.set(stateKey, step + 1);
        nextFrontier.push({ tx: nx, ty: ny, mask: nextMask });
      }
    }

    // Cap frontier to prevent combinatorial blowup if many closets/branches exist, prioritizing vault progress
    if (nextFrontier.length > 4000) {
      nextFrontier.sort((a, b) => {
        const score = (n: SearchNode) =>
          ((n.mask & VAULT_BIT) ? 10000 : 0) +
          ((n.mask & 7) * 500) -
          (Math.abs(n.tx - ((n.mask & VAULT_BIT) ? exitTx : world.vault.tileX)) +
            Math.abs(n.ty - ((n.mask & VAULT_BIT) ? exitTy : world.vault.tileY)));
        return score(b) - score(a);
      });
      frontier = nextFrontier.slice(0, 4000);
    } else {
      frontier = nextFrontier;
    }

    if (frontier.length === 0) break;
  }

  return {
    levelId: level.id,
    solvable: false,
    steps: -1,
    seconds: -1,
  };
}

export function solveAllLevels(levels: LevelData[] = LEVELS): GhostSolveResult[] {
  return levels.map((lvl) => solveGhostRoute(lvl));
}

if (typeof process !== 'undefined' && process.argv[1]?.includes('solveLevels')) {
  const results = solveAllLevels(LEVELS);
  let failed = 0;
  for (const r of results) {
    if (!r.solvable) {
      failed += 1;
      console.error(`UNSOLVABLE L${r.levelId}`);
    } else {
      console.log(`SOLVED L${r.levelId} in ${r.seconds}s (${r.steps} steps)`);
    }
  }
  if (failed > 0) {
    process.exit(1);
  }
}
