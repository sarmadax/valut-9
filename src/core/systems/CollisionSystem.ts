import type { Grid } from '../world/Grid';
import type { World } from '../world/World';

export function resolveCircleGridCollision(
  x: number,
  y: number,
  radius: number,
  grid: Grid,
  ignoreDoors = false,
): { x: number; y: number } {
  let rx = x;
  let ry = y;

  const minTx = Math.floor(rx - radius) - 1;
  const maxTx = Math.floor(rx + radius) + 1;
  const minTy = Math.floor(ry - radius) - 1;
  const maxTy = Math.floor(ry + radius) + 1;

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (!grid.isSolid(tx, ty, ignoreDoors)) continue;

      const closestX = Math.max(tx, Math.min(rx, tx + 1));
      const closestY = Math.max(ty, Math.min(ry, ty + 1));
      const dx = rx - closestX;
      const dy = ry - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        if (distSq > 1e-9) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          ry += (dy / dist) * overlap;
        } else {
          // Circle center fell inside tile: push out along nearest edge
          const left = rx - tx;
          const right = tx + 1 - rx;
          const top = ry - ty;
          const bottom = ty + 1 - ry;
          const minEdge = Math.min(left, right, top, bottom);
          if (minEdge === left) rx = tx - radius;
          else if (minEdge === right) rx = tx + 1 + radius;
          else if (minEdge === top) ry = ty - radius;
          else ry = ty + 1 + radius;
        }
      }
    }
  }

  return { x: rx, y: ry };
}

export class CollisionSystem {
  private prevY = 0;
  private hasPrev = false;

  public update(world: World): void {
    const p = world.player;
    if (p.hidingClosetId !== null) {
      this.prevY = p.y;
      this.hasPrev = true;
      return;
    }

    if (!this.hasPrev) {
      this.prevY = p.y;
      this.hasPrev = true;
    }

    // Separate X then Y axis resolution for clean corner sliding
    const stepX = resolveCircleGridCollision(p.x, this.prevY, p.radius, world.grid);
    const stepXY = resolveCircleGridCollision(stepX.x, p.y, p.radius, world.grid);

    p.x = stepXY.x;
    p.y = stepXY.y;
    this.prevY = p.y;
  }

  public reset(): void {
    this.hasPrev = false;
  }
}
