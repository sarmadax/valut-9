import type { Grid } from '../world/Grid';

export interface TilePoint {
  x: number;
  y: number;
}

export interface AStarOptions {
  allowLockedDoors?: boolean;
}

function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function isWalkableForGuard(grid: Grid, tx: number, ty: number, allowLockedDoors: boolean): boolean {
  if (!grid.inBounds(tx, ty)) return false;
  const tile = grid.getTile(tx, ty);
  if (tile === 'wall' || tile === 'vault') return false;
  const door = grid.getDoorAt(tx, ty);
  if (!door || door.open) return true;
  if (!allowLockedDoors) return false;
  return door.color !== 'gate';
}

export function findTilePathAStar(
  grid: Grid,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  options: AStarOptions = {},
): TilePoint[] {
  const allowLockedDoors = options.allowLockedDoors ?? true;
  if (!grid.inBounds(startX, startY) || !grid.inBounds(goalX, goalY)) {
    return [];
  }
  if (!isWalkableForGuard(grid, goalX, goalY, allowLockedDoors)) {
    return [];
  }
  if (startX === goalX && startY === goalY) {
    return [{ x: goalX + 0.5, y: goalY + 0.5 }];
  }

  const width = grid.width;
  const total = width * grid.height;
  const gScore = new Float64Array(total).fill(Infinity);
  const fScore = new Float64Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);

  const startIdx = startY * width + startX;
  const goalIdx = goalY * width + goalX;
  gScore[startIdx] = 0;
  fScore[startIdx] = manhattan(startX, startY, goalX, goalY);

  const open: number[] = [startIdx];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }

    const current = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();

    if (current === goalIdx) {
      const path: TilePoint[] = [];
      let trace = current;
      while (trace !== -1 && trace !== startIdx) {
        const tx = trace % width;
        const ty = Math.floor(trace / width);
        path.push({ x: tx + 0.5, y: ty + 0.5 });
        trace = cameFrom[trace];
      }
      path.reverse();
      return path;
    }

    if (closed[current] === 1) continue;
    closed[current] = 1;

    const cx = current % width;
    const cy = Math.floor(current / width);

    for (let i = 0; i < 4; i++) {
      const nx = cx + dirs[i][0];
      const ny = cy + dirs[i][1];
      if (!isWalkableForGuard(grid, nx, ny, allowLockedDoors)) continue;

      const nIdx = ny * width + nx;
      if (closed[nIdx] === 1) continue;

      const tentativeG = gScore[current] + 1;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + manhattan(nx, ny, goalX, goalY);
        if (!open.includes(nIdx)) {
          open.push(nIdx);
        }
      }
    }
  }

  return [];
}
