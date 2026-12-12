import type { CoreEventMap, EventBus } from '../events';
import { castRayDDA } from '../math/los';
import type { World } from '../world/World';

const COLLECT_RADIUS_TILES = 0.7;

export class InventorySystem {
  public update(world: World, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;
    const p = world.player;
    if (p.hidingClosetId !== null) return;

    const isOpaque = (tx: number, ty: number) => world.grid.isOpaque(tx, ty);

    for (let i = 0; i < world.collectibles.length; i++) {
      const item = world.collectibles[i];
      if (item.collected) continue;

      const dist = Math.hypot(item.x - p.x, item.y - p.y);
      if (dist > COLLECT_RADIUS_TILES) continue;

      const los = castRayDDA(p.x, p.y, item.x, item.y, isOpaque);
      if (!los.clear) continue;

      item.collected = true;
      if (item.kind === 'key_red') {
        world.inventory.redKey = true;
      } else if (item.kind === 'key_blue') {
        world.inventory.blueKey = true;
      } else if (item.kind === 'note') {
        world.inventory.noteRead = true;
      } else if (item.kind === 'loot') {
        world.inventory.lootCollected += item.value;
      }

      bus.emit('item.collected', {
        itemType: item.kind,
        x: item.x,
        y: item.y,
        value: item.kind === 'loot' ? item.value : undefined,
      });
    }
  }
}
