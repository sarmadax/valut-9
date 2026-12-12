import { validateLevelData } from '../core/level/schema';
import type { LevelData } from '../core/level/types';
import { World } from '../core/world/World';
import { LEVELS } from '../levels';

export interface LevelValidationReport {
  levelId: number;
  valid: boolean;
  errors: string[];
}

function bfsReachableTiles(
  world: World,
  options: {
    ignoreDoors?: Set<string>; // 'red' | 'blue' | 'keypad' | 'gate'
    ignoreStaticLasers?: boolean;
  } = {},
): Set<string> {
  const startTx = Math.floor(world.player.x);
  const startTy = Math.floor(world.player.y);
  const visited = new Set<string>();
  const queue: Array<{ x: number; y: number }> = [{ x: startTx, y: startTy }];
  visited.add(`${startTx},${startTy}`);

  const staticLaserCells = new Set<string>();
  if (!options.ignoreStaticLasers) {
    for (const l of world.lasers) {
      if (l.type === 'static' && !l.permanentlyDisabled) {
        for (const c of l.cells) {
          staticLaserCells.add(`${c.x},${c.y}`);
        }
      }
    }
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (!world.grid.inBounds(nx, ny) || visited.has(key)) continue;

      const tile = world.grid.getTile(nx, ny);
      if (tile === 'wall' || tile === 'camera_mount') continue;

      // Vault tile itself is solid to walk into, but reachable if adjacent (we mark it visited without expanding past it)
      if (tile === 'vault') {
        visited.add(key);
        continue;
      }

      const door = world.grid.getDoorAt(nx, ny);
      if (door && !door.open) {
        if (!options.ignoreDoors?.has(door.color)) {
          continue;
        }
      }

      if (staticLaserCells.has(key)) continue;

      visited.add(key);
      queue.push({ x: nx, y: ny });
    }
  }

  return visited;
}

export function validateSingleLevel(rawLevel: LevelData): LevelValidationReport {
  const errors: string[] = [];
  let level: LevelData;

  try {
    level = validateLevelData(rawLevel);
  } catch (err) {
    return {
      levelId: rawLevel?.id ?? -1,
      valid: false,
      errors: [err instanceof Error ? err.message : String(err)],
    };
  }

  const world = new World(level, 1);

  // Verify outer perimeter is sealed with solid walls (or wall-mounted cameras)
  const w = world.grid.width;
  const h = world.grid.height;
  for (let x = 0; x < w; x++) {
    const top = world.grid.getTile(x, 0);
    const bot = world.grid.getTile(x, h - 1);
    if ((top !== 'wall' && top !== 'camera_mount') || (bot !== 'wall' && bot !== 'camera_mount')) {
      errors.push(`Level ${level.id}: Perimeter wall is open along top/bottom edge at x=${x}.`);
      break;
    }
  }
  for (let y = 0; y < h; y++) {
    const left = world.grid.getTile(0, y);
    const right = world.grid.getTile(w - 1, y);
    if ((left !== 'wall' && left !== 'camera_mount') || (right !== 'wall' && right !== 'camera_mount')) {
      errors.push(`Level ${level.id}: Perimeter wall is open along left/right edge at y=${y}.`);
      break;
    }
  }

  // Full-unlock passability check: assuming keys/terminals work, S must reach V, E, keys, notes, loot, terminals
  const allUnlocks = new Set<string>(['red', 'blue', 'keypad', 'gate']);
  const fullReach = bfsReachableTiles(world, {
    ignoreDoors: allUnlocks,
    ignoreStaticLasers: true,
  });

  const vKey = `${world.vault.tileX},${world.vault.tileY}`;
  if (!fullReach.has(vKey)) {
    errors.push(`Level ${level.id}: Vault at (${vKey}) is unreachable from Start.`);
  }

  const eTx = Math.floor(world.mission.exitX);
  const eTy = Math.floor(world.mission.exitY);
  if (!fullReach.has(`${eTx},${eTy}`)) {
    errors.push(`Level ${level.id}: Exit E at (${eTx},${eTy}) is unreachable from Start.`);
  }

  for (const c of world.collectibles) {
    if (!fullReach.has(`${c.tileX},${c.tileY}`)) {
      errors.push(`Level ${level.id}: Collectible ${c.id} is unreachable.`);
    }
  }

  for (const t of world.terminals) {
    if (!fullReach.has(`${t.tileX},${t.tileY}`)) {
      errors.push(`Level ${level.id}: Terminal ${t.id} is unreachable.`);
    }
  }

  // Verify key / note necessity: if a locked door of type red/blue/keypad exists, blocking it must block V
  const doorChecks: Array<{ color: 'red' | 'blue' | 'keypad'; keyKind: 'key_red' | 'key_blue' | 'note' }> = [
    { color: 'red', keyKind: 'key_red' },
    { color: 'blue', keyKind: 'key_blue' },
    { color: 'keypad', keyKind: 'note' },
  ];

  for (const dc of doorChecks) {
    const hasDoor = world.doors.some((d) => d.color === dc.color);
    if (!hasDoor) continue;
    const hasKey = world.collectibles.some((c) => c.kind === dc.keyKind);
    if (!hasKey) {
      errors.push(`Level ${level.id}: Has ${dc.color} door without matching ${dc.keyKind}.`);
      continue;
    }
    const withoutDoor = new Set<string>(['red', 'blue', 'keypad', 'gate'].filter((x) => x !== dc.color));
    const reachWithout = bfsReachableTiles(world, {
      ignoreDoors: withoutDoor,
      ignoreStaticLasers: true,
    });
    if (reachWithout.has(vKey)) {
      errors.push(`Level ${level.id}: Vault can be reached without unlocking ${dc.color} door.`);
    }
  }

  // Verify guards patrol waypoints are on valid walkable tiles
  for (const g of world.guards) {
    for (const pt of g.patrolPath) {
      const tx = Math.floor(pt.x);
      const ty = Math.floor(pt.y);
      if (world.grid.getTile(tx, ty) === 'wall' || world.grid.getTile(tx, ty) === 'vault') {
        errors.push(`Level ${level.id}: Guard ${g.id} patrol waypoint (${tx},${ty}) is on solid wall.`);
      }
    }
  }

  return {
    levelId: level.id,
    valid: errors.length === 0,
    errors,
  };
}

export function validateAllLevels(levels: LevelData[] = LEVELS): LevelValidationReport[] {
  return levels.map((lvl) => validateSingleLevel(lvl));
}

if (typeof process !== 'undefined' && process.argv[1]?.includes('validateLevels')) {
  const reports = validateAllLevels(LEVELS);
  let failed = 0;
  for (const r of reports) {
    if (!r.valid) {
      failed += 1;
      console.error(`FAIL L${r.levelId}:`, r.errors);
    } else {
      console.log(`PASS L${r.levelId}`);
    }
  }
  if (failed > 0) {
    process.exit(1);
  }
}
