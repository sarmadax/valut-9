import { DETECTION_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { World } from '../world/World';

export class HideSystem {
  private subscribed = false;
  private requestedClosetId: string | null = null;

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;
    const unsub = bus.on('interact.requested', (ev) => {
      if (ev.kind === 'closet') {
        this.requestedClosetId = ev.targetId;
      }
    });
    return () => {
      this.subscribed = false;
      this.requestedClosetId = null;
      unsub();
    };
  }

  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    const p = world.player;

    if (this.requestedClosetId !== null) {
      const targetId = this.requestedClosetId;
      this.requestedClosetId = null;

      if (p.closetMode === 'none') {
        if (p.hidingClosetId === null) {
          p.closetMode = 'entering';
          p.closetTargetId = targetId;
          p.closetTimer = DETECTION_CONFIG.closetTransitionSeconds;
        } else {
          p.closetMode = 'exiting';
          p.closetTargetId = p.hidingClosetId;
          p.closetTimer = DETECTION_CONFIG.closetTransitionSeconds;
        }
      }
    }

    if (p.closetMode === 'entering') {
      p.closetTimer = Math.max(0, p.closetTimer - dt);
      if (p.closetTimer <= 0) {
        p.hidingClosetId = p.closetTargetId;
        p.closetTargetId = null;
        p.closetMode = 'none';
        const closet = world.closets.find((c) => c.id === p.hidingClosetId);
        if (closet) {
          p.x = closet.x;
          p.y = closet.y;
        }
        bus.emit('player.closet', { hiding: true, x: p.x, y: p.y });
      }
    } else if (p.closetMode === 'exiting') {
      p.closetTimer = Math.max(0, p.closetTimer - dt);
      if (p.closetTimer <= 0) {
        p.hidingClosetId = null;
        p.closetTargetId = null;
        p.closetMode = 'none';
        p.seenEnteringCloset = false;
        bus.emit('player.closet', { hiding: false, x: p.x, y: p.y });
      }
    }
  }
}
