import { DIFFICULTY_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { World } from '../world/World';

export function computeCameraAngleAt(
  baseFaceRad: number,
  sweepRad: number,
  period: number,
  t: number,
): number {
  if (period <= 0) return baseFaceRad;
  return baseFaceRad + sweepRad * Math.sin((2 * Math.PI * t) / period);
}

export class CameraSystem {
  private subscribed = false;
  private readonly pendingDisables: Array<{ deviceId: string; seconds: number }> = [];

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;
    const unsub = bus.on('device.disable', (ev) => {
      if (ev.kind === 'camera') {
        this.pendingDisables.push({ deviceId: ev.deviceId, seconds: ev.seconds });
      }
    });
    return () => {
      this.subscribed = false;
      this.pendingDisables.length = 0;
      unsub();
    };
  }

  public update(world: World, dt: number): void {
    while (this.pendingDisables.length > 0) {
      const req = this.pendingDisables.shift()!;
      const cam = world.cameras.find((c) => c.id === req.deviceId);
      if (cam) {
        cam.disabledTimer = Math.max(cam.disabledTimer, req.seconds);
      }
    }

    const diffCamMult = DIFFICULTY_CONFIG[world.modifiers.difficulty ?? 'normal'].cameraSpeedMultiplier;
    const timeMult = diffCamMult * (world.modifiers.fastGuards ? 1.25 : 1);

    for (let i = 0; i < world.cameras.length; i++) {
      const cam = world.cameras[i];
      if (cam.permanentlyDisabled) continue;
      if (cam.disabledTimer > 0) {
        cam.disabledTimer = Math.max(0, cam.disabledTimer - dt);
        continue;
      }
      cam.currentAngleRad = computeCameraAngleAt(
        cam.baseFaceRad,
        cam.sweepRad,
        cam.period,
        world.simTime * timeMult,
      );
    }
  }
}
