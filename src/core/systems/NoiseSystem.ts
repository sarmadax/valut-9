import type { CoreEventMap, EventBus } from '../events';
import type { Grid } from '../world/Grid';
import type { World } from '../world/World';

export function computeNoiseReachableTiles(
  grid: Grid,
  originTileX: number,
  originTileY: number,
  maxRadius: number,
): Map<number, number> {
  const distances = new Map<number, number>();
  if (maxRadius <= 0 || !grid.inBounds(originTileX, originTileY)) {
    return distances;
  }

  const startKey = originTileY * grid.width + originTileX;
  distances.set(startKey, 0);

  const queue: Array<{ x: number; y: number; dist: number }> = [
    { x: originTileX, y: originTileY, dist: 0 },
  ];

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.dist >= maxRadius) continue;

    for (let i = 0; i < 4; i++) {
      const nx = cur.x + dirs[i][0];
      const ny = cur.y + dirs[i][1];
      if (!grid.inBounds(nx, ny)) continue;
      if (grid.isOpaque(nx, ny)) continue;

      const key = ny * grid.width + nx;
      const nextDist = cur.dist + 1;
      if (!distances.has(key) && nextDist <= maxRadius) {
        distances.set(key, nextDist);
        queue.push({ x: nx, y: ny, dist: nextDist });
      }
    }
  }

  return distances;
}

export class NoiseSystem {
  private subscribed = false;
  private readonly pendingNoises: Array<{ x: number; y: number; radius: number; source: string }> = [];

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;
    const unsub = bus.on('noise.emitted', (ev) => {
      this.pendingNoises.push(ev);
    });
    return () => {
      this.subscribed = false;
      this.pendingNoises.length = 0;
      unsub();
    };
  }

  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    // Advance visual ripple lifetimes
    for (let i = world.noiseRipples.length - 1; i >= 0; i--) {
      world.noiseRipples[i].age += dt;
      if (world.noiseRipples[i].age >= world.noiseRipples[i].maxAge) {
        world.noiseRipples.splice(i, 1);
      }
    }

    while (this.pendingNoises.length > 0) {
      const ev = this.pendingNoises.shift()!;
      world.noiseRipples.push({
        x: ev.x,
        y: ev.y,
        radius: ev.radius,
        age: 0,
        maxAge: 0.55,
        source: ev.source,
      });

      const originTx = Math.floor(ev.x);
      const originTy = Math.floor(ev.y);
      const reachable = computeNoiseReachableTiles(world.grid, originTx, originTy, Math.ceil(ev.radius));

      const isDecoy = ev.source === 'tool_decoy';
      if (isDecoy) {
        world.guardMemory.decoyLureCount += 1;
      }

      let heardByAny = false;
      for (let i = 0; i < world.guards.length; i++) {
        const g = world.guards[i];
        const gKey = Math.floor(g.y) * world.grid.width + Math.floor(g.x);
        const dist = reachable.get(gKey);
        if (dist !== undefined && dist <= ev.radius) {
          heardByAny = true;
          if (g.state === 'Patrol' || g.state === 'Return' || g.state === 'Search') {
            g.state = 'Suspicious';
            g.stateTimer = 0;
            g.investigateKind = isDecoy ? 'decoy' : 'noise';
            g.investigateX = ev.x;
            g.investigateY = ev.y;
            g.targetFacingRad = Math.atan2(ev.y - g.y, ev.x - g.x);
            g.detectionMeter = Math.max(g.detectionMeter, 35);
            bus.emit('guard.state', { guardId: g.id, state: g.state, x: g.x, y: g.y });
          } else if (g.state === 'Suspicious' || g.state === 'Investigate') {
            g.investigateKind = isDecoy ? 'decoy' : 'noise';
            g.investigateX = ev.x;
            g.investigateY = ev.y;
            g.currentPath = [];
          }
        }
      }

      if (heardByAny && world.alarm.level < 1) {
        bus.emit('alarm.raised', {
          level: 1,
          prevLevel: world.alarm.level,
          source: ev.source,
          x: ev.x,
          y: ev.y,
        });
      }
    }
  }
}
