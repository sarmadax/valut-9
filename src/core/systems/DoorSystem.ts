import { INTERACTION_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { DoorState } from '../world/Grid';
import type { World } from '../world/World';

export class DoorSystem {
  private subscribed = false;
  private readonly pendingInteracts: string[] = [];
  private readonly pendingKeypads: string[] = [];
  private readonly pendingGateOpens: string[] = [];

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;

    const u1 = bus.on('interact.requested', (ev) => {
      if (ev.kind === 'door') {
        this.pendingInteracts.push(ev.targetId);
      }
    });
    const u2 = bus.on('keypad.unlocked', (ev) => {
      this.pendingKeypads.push(ev.targetId);
    });
    const u3 = bus.on('gates.opened', (ev) => {
      this.pendingGateOpens.push(ev.by);
    });

    return () => {
      this.subscribed = false;
      this.pendingInteracts.length = 0;
      this.pendingKeypads.length = 0;
      this.pendingGateOpens.length = 0;
      u1();
      u2();
      u3();
    };
  }

  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;

    while (this.pendingInteracts.length > 0) {
      const doorId = this.pendingInteracts.shift()!;
      const door = world.doors.find((d) => d.id === doorId);
      if (!door || door.open) continue;

      if (door.color === 'red' && !world.inventory.redKey) {
        bus.emit('feedback.notice', { key: 'need_red_key' });
        continue;
      }
      if (door.color === 'blue' && !world.inventory.blueKey) {
        bus.emit('feedback.notice', { key: 'need_blue_key' });
        continue;
      }
      if (door.color === 'gate') {
        bus.emit('feedback.notice', { key: 'need_terminal_gate' });
        continue;
      }

      this.openDoor(world, door, 'player', bus);
      bus.emit('noise.emitted', {
        x: door.tileX + 0.5,
        y: door.tileY + 0.5,
        radius: INTERACTION_CONFIG.doorNoiseRadius,
        source: 'door_open',
      });
    }

    while (this.pendingKeypads.length > 0) {
      const doorId = this.pendingKeypads.shift()!;
      const door = world.doors.find((d) => d.id === doorId);
      if (door && !door.open) {
        this.openDoor(world, door, 'keypad', bus);
      }
    }

    while (this.pendingGateOpens.length > 0) {
      const by = this.pendingGateOpens.shift()!;
      for (let i = 0; i < world.doors.length; i++) {
        const door = world.doors[i];
        if (door.color === 'gate' && !door.open) {
          this.openDoor(world, door, by, bus);
        }
      }
    }

    // Auto-close guard-opened doors safely without crushing any entity
    for (let i = 0; i < world.doors.length; i++) {
      const d = world.doors[i];
      if (!d.open || d.closeTimer <= 0) continue;

      d.closeTimer = Math.max(0, d.closeTimer - dt);
      if (d.closeTimer <= 0) {
        if (this.isEntityOnDoorTile(world, d)) {
          d.closeTimer = 0.25;
        } else {
          d.open = false;
          const idx = world.guardMemory.playerOpenedDoorIds.indexOf(d.id);
          if (idx >= 0) world.guardMemory.playerOpenedDoorIds.splice(idx, 1);
          bus.emit('door.closed', { doorId: d.id, x: d.tileX, y: d.tileY });
        }
      }
    }
  }

  private openDoor(world: World, door: DoorState, by: string, bus: EventBus<CoreEventMap>): void {
    door.open = true;
    door.closeTimer = 0;
    if ((by === 'player' || by === 'keypad') && door.color !== 'gate') {
      if (!world.guardMemory.playerOpenedDoorIds.includes(door.id)) {
        world.guardMemory.playerOpenedDoorIds.push(door.id);
      }
    }
    bus.emit('door.opened', {
      doorId: door.id,
      x: door.tileX,
      y: door.tileY,
      by,
    });
  }

  private isEntityOnDoorTile(world: World, d: DoorState): boolean {
    const cx = d.tileX + 0.5;
    const cy = d.tileY + 0.5;
    const player = world.player;
    if (player.hidingClosetId === null) {
      if (Math.abs(player.x - cx) < 0.85 && Math.abs(player.y - cy) < 0.85) {
        return true;
      }
    }
    for (let i = 0; i < world.guards.length; i++) {
      const g = world.guards[i];
      if (Math.abs(g.x - cx) < 0.85 && Math.abs(g.y - cy) < 0.85) {
        return true;
      }
    }
    return false;
  }
}
