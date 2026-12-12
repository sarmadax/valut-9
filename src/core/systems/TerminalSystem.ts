import { SECURITY_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { World } from '../world/World';

export class TerminalSystem {
  private subscribed = false;
  private readonly pendingHacks: string[] = [];
  private readonly pendingFails: string[] = [];

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;

    const u1 = bus.on('terminal.hacked', (ev) => {
      this.pendingHacks.push(ev.targetId);
    });
    const u2 = bus.on('terminal.failed', (ev) => {
      this.pendingFails.push(ev.targetId);
    });

    return () => {
      this.subscribed = false;
      this.pendingHacks.length = 0;
      this.pendingFails.length = 0;
      u1();
      u2();
    };
  }

  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;

    for (let i = 0; i < world.terminals.length; i++) {
      const t = world.terminals[i];
      if (t.lockoutTimer > 0) {
        t.lockoutTimer = Math.max(0, t.lockoutTimer - dt);
      }
    }

    while (this.pendingHacks.length > 0) {
      const id = this.pendingHacks.shift()!;
      const term = world.terminals.find((t) => t.id === id);
      if (!term || term.hacked) continue;

      term.hacked = true;
      for (let i = 0; i < term.effects.length; i++) {
        const eff = term.effects[i];
        if (eff.type === 'disableCamera') {
          const cam = world.cameras.find(
            (c) => c.tileX === eff.at[0] && c.tileY === eff.at[1],
          );
          if (cam) {
            bus.emit('device.disable', {
              deviceId: cam.id,
              kind: 'camera',
              seconds: eff.seconds,
              x: cam.x,
              y: cam.y,
            });
          }
        } else if (eff.type === 'disableLaser') {
          const laser = world.lasers.find(
            (l) => l.cellsKey === eff.cells,
          );
          if (laser) {
            bus.emit('device.disable', {
              deviceId: laser.id,
              kind: 'laser',
              seconds: 0,
              x: laser.cells[0]?.x ?? term.x,
              y: laser.cells[0]?.y ?? term.y,
            });
          }
        } else if (eff.type === 'openGates') {
          bus.emit('gates.opened', { by: term.id });
        }
      }
    }

    while (this.pendingFails.length > 0) {
      const id = this.pendingFails.shift()!;
      const term = world.terminals.find((t) => t.id === id);
      if (term) {
        term.lockoutTimer = SECURITY_CONFIG.terminalLockoutSeconds;
        bus.emit('puzzle.error', { kind: 'flow', x: term.x, y: term.y });
      }
    }
  }
}
