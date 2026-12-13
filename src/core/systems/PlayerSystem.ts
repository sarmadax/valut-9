import { PLAYER_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { InputIntent } from '../../input/InputIntent';
import type { World } from '../world/World';

export class PlayerSystem {
  public update(world: World, intent: InputIntent, dt: number, bus: EventBus<CoreEventMap>): void {
    const player = world.player;

    if (player.hidingClosetId !== null || player.closetMode !== 'none') {
      player.vx = 0;
      player.vy = 0;
      player.gait = 'idle';
      player.stepNoiseAccum = 0;
      return;
    }

    const len = Math.hypot(intent.moveX, intent.moveY);
    if (len < 1e-4) {
      player.vx = 0;
      player.vy = 0;
      player.gait = 'idle';
      player.stepNoiseAccum = 0;
      return;
    }

    const dirX = len > 1 ? intent.moveX / len : intent.moveX;
    const dirY = len > 1 ? intent.moveY / len : intent.moveY;

    const effectiveGait =
      world.modifiers.noRunning && intent.gait === 'run' ? 'walk' : intent.gait;
    const gaitSpec = PLAYER_CONFIG.gaits[effectiveGait];
    player.gait = effectiveGait;
    player.vx = dirX * gaitSpec.speed;
    player.vy = dirY * gaitSpec.speed;
    player.facingRad = Math.atan2(dirY, dirX);

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (gaitSpec.noiseRadius > 0) {
      const interval =
        effectiveGait === 'run'
          ? PLAYER_CONFIG.stepSoundIntervalRun
          : PLAYER_CONFIG.stepSoundIntervalWalk;
      player.stepNoiseAccum += dt;
      if (player.stepNoiseAccum >= interval) {
        player.stepNoiseAccum -= interval;
        const effectiveRadius = gaitSpec.noiseRadius * world.modifiers.noiseMultiplier;
        bus.emit('noise.emitted', {
          x: player.x,
          y: player.y,
          radius: effectiveRadius,
          source: `player_${effectiveGait}`,
        });
      }
    } else {
      player.stepNoiseAccum = 0;
    }
  }
}
