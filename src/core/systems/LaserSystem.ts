import { SECURITY_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { LaserEntity, World } from '../world/World';

export function evaluateBlinkLaserState(
  onDuration: number,
  offDuration: number,
  phase: number,
  simTime: number,
): { active: boolean; warning: boolean } {
  const cycle = onDuration + offDuration;
  if (cycle <= 0) return { active: true, warning: false };
  const localT = ((simTime + phase) % cycle + cycle) % cycle;
  if (localT < onDuration) {
    return { active: true, warning: false };
  }
  const timeUntilOn = cycle - localT;
  return {
    active: false,
    warning: timeUntilOn <= SECURITY_CONFIG.laserBlinkWarnSeconds,
  };
}

export class LaserSystem {
  private subscribed = false;
  private readonly pendingDisables: Array<{ deviceId: string; seconds: number }> = [];
  private hitCooldown = 0;

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;
    const unsub = bus.on('device.disable', (ev) => {
      if (ev.kind === 'laser') {
        this.pendingDisables.push({ deviceId: ev.deviceId, seconds: ev.seconds });
      }
    });
    return () => {
      this.subscribed = false;
      this.pendingDisables.length = 0;
      this.hitCooldown = 0;
      unsub();
    };
  }

  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }

    while (this.pendingDisables.length > 0) {
      const req = this.pendingDisables.shift()!;
      const laser = world.lasers.find((l) => l.id === req.deviceId || l.cellsKey === req.deviceId);
      if (laser) {
        if (req.seconds <= 0) {
          laser.permanentlyDisabled = true;
          laser.active = false;
          laser.warning = false;
        } else {
          laser.disabledTimer = Math.max(laser.disabledTimer, req.seconds);
        }
      }
    }

    const pTx = Math.floor(world.player.x);
    const pTy = Math.floor(world.player.y);
    const playerHidden = world.player.hidingClosetId !== null;

    for (let i = 0; i < world.lasers.length; i++) {
      const l = world.lasers[i];
      if (l.permanentlyDisabled) {
        l.active = false;
        l.warning = false;
        continue;
      }
      if (l.disabledTimer > 0) {
        l.disabledTimer = Math.max(0, l.disabledTimer - dt);
        l.active = false;
        l.warning = false;
        continue;
      }

      this.updateLaserTiming(l, world.simTime, bus);

      if (l.active && !playerHidden && this.hitCooldown <= 0) {
        const hit = l.cells.some((c) => c.x === pTx && c.y === pTy);
        if (hit) {
          this.hitCooldown = 1.5;
          bus.emit('alarm.raised', {
            level: 3,
            prevLevel: world.alarm.level,
            source: l.id,
            x: world.player.x,
            y: world.player.y,
          });
        }
      }
    }
  }

  private updateLaserTiming(l: LaserEntity, simTime: number, bus: EventBus<CoreEventMap>): void {
    if (l.type === 'static') {
      l.active = true;
      l.warning = false;
      return;
    }
    const prevWarn = l.warning;
    const state = evaluateBlinkLaserState(l.onDuration, l.offDuration, l.phase, simTime);
    l.active = state.active;
    l.warning = state.warning;
    if (!prevWarn && l.warning && l.cells[0]) {
      bus.emit('laser.warning', {
        laserId: l.id,
        x: l.cells[0].x + 0.5,
        y: l.cells[0].y + 0.5,
      });
    }
  }
}
