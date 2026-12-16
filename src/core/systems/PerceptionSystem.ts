import { DETECTION_CONFIG, PLAYER_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import { castRayDDA, isWithinCone } from '../math/los';
import type { World } from '../world/World';

export interface ObserverEvaluation {
  seesPlayer: boolean;
  distance: number;
  effectiveRange: number;
}

export function evaluateObserverPerception(
  world: World,
  originX: number,
  originY: number,
  facingRad: number,
  fovRad: number,
  baseRange: number,
): ObserverEvaluation {
  const player = world.player;
  const isShadowed = world.grid.isShadow(Math.floor(player.x), Math.floor(player.y));
  const shadowMult = isShadowed ? world.modifiers.shadowRangeMultiplier : 1;
  const alarmRangeBonus = world.alarm.level >= 3 ? DETECTION_CONFIG.alarmBonusRangeTiles : 0;
  const effectiveRange = (baseRange + alarmRangeBonus) * shadowMult;

  if (player.hidingClosetId !== null && !player.seenEnteringCloset) {
    return { seesPlayer: false, distance: Infinity, effectiveRange };
  }

  const dx = player.x - originX;
  const dy = player.y - originY;
  const distance = Math.hypot(dx, dy);

  const originTx = Math.floor(originX);
  const originTy = Math.floor(originY);
  const isOpaque = (tx: number, ty: number) => {
    if (tx === originTx && ty === originTy && world.grid.getTile(tx, ty) === 'camera_mount') {
      return false;
    }
    return world.grid.isOpaque(tx, ty);
  };

  // Point-blank proximity (< 0.6 tiles) detects regardless of facing cone, if LOS is clear
  if (distance < DETECTION_CONFIG.pointBlankTiles) {
    const los = castRayDDA(originX, originY, player.x, player.y, isOpaque);
    return { seesPlayer: los.clear, distance, effectiveRange };
  }

  if (!isWithinCone(originX, originY, facingRad, fovRad / 2, player.x, player.y, effectiveRange)) {
    return { seesPlayer: false, distance, effectiveRange };
  }

  const los = castRayDDA(originX, originY, player.x, player.y, isOpaque);
  return { seesPlayer: los.clear, distance, effectiveRange };
}

function distanceMultiplier(distance: number): number {
  if (distance <= DETECTION_CONFIG.closeRangeTiles) return DETECTION_CONFIG.closeMultiplier;
  if (distance <= DETECTION_CONFIG.midRangeTiles) return DETECTION_CONFIG.midMultiplier;
  return DETECTION_CONFIG.farMultiplier;
}

export class PerceptionSystem {
  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;

    const player = world.player;
    const gaitMult = PLAYER_CONFIG.gaits[player.gait].detectionMultiplier;

    // 1. Guards perception
    for (let i = 0; i < world.guards.length; i++) {
      const g = world.guards[i];
      if (g.neutralized || g.state === 'Neutralized') continue;
      const evalRes = evaluateObserverPerception(
        world,
        g.x,
        g.y,
        g.facingRad,
        g.visionFovRad,
        g.visionRange,
      );

      const prevMeter = g.detectionMeter;

      if (evalRes.seesPlayer) {
        g.decayDelayTimer = DETECTION_CONFIG.decayDelaySeconds;
        g.lastSeenPlayerX = player.x;
        g.lastSeenPlayerY = player.y;

        if (evalRes.distance < DETECTION_CONFIG.pointBlankTiles) {
          g.detectionMeter = DETECTION_CONFIG.caughtThreshold;
        } else {
          const distMult = distanceMultiplier(evalRes.distance);
          g.detectionMeter = Math.min(
            DETECTION_CONFIG.caughtThreshold,
            g.detectionMeter + g.fillRate * distMult * gaitMult * dt,
          );
        }

        if (player.closetMode === 'entering' && g.detectionMeter >= DETECTION_CONFIG.suspiciousThreshold) {
          player.seenEnteringCloset = true;
        }
      } else {
        if (g.decayDelayTimer > 0) {
          g.decayDelayTimer = Math.max(0, g.decayDelayTimer - dt);
        } else if (g.detectionMeter > 0) {
          g.detectionMeter = Math.max(0, g.detectionMeter - DETECTION_CONFIG.decayRatePerSecond * dt);
        }
      }

      if (Math.abs(g.detectionMeter - prevMeter) > 0.01) {
        bus.emit('detection.changed', {
          observerId: g.id,
          meter: g.detectionMeter,
          maxMeter: DETECTION_CONFIG.caughtThreshold,
        });
      }

      if (prevMeter < DETECTION_CONFIG.suspiciousThreshold && g.detectionMeter >= DETECTION_CONFIG.suspiciousThreshold) {
        bus.emit('alarm.raised', {
          level: 1,
          prevLevel: world.alarm.level,
          source: g.id,
          x: player.x,
          y: player.y,
        });
      }

      if (prevMeter < DETECTION_CONFIG.caughtThreshold && g.detectionMeter >= DETECTION_CONFIG.caughtThreshold) {
        bus.emit('alarm.raised', {
          level: 2,
          prevLevel: world.alarm.level,
          source: g.id,
          x: player.x,
          y: player.y,
        });
      }
    }

    // 2. Security cameras perception (reuses exact same evaluator)
    for (let i = 0; i < world.cameras.length; i++) {
      const cam = world.cameras[i];
      if (cam.permanentlyDisabled || cam.disabledTimer > 0) {
        if (cam.detectionMeter > 0) {
          cam.detectionMeter = 0;
          bus.emit('detection.changed', {
            observerId: cam.id,
            meter: 0,
            maxMeter: DETECTION_CONFIG.caughtThreshold,
          });
        }
        continue;
      }

      const evalRes = evaluateObserverPerception(
        world,
        cam.x,
        cam.y,
        cam.currentAngleRad,
        cam.fovRad,
        cam.range,
      );
      const prevMeter = cam.detectionMeter;

      if (evalRes.seesPlayer) {
        cam.decayDelayTimer = DETECTION_CONFIG.decayDelaySeconds;
        const distMult = distanceMultiplier(evalRes.distance);
        cam.detectionMeter = Math.min(
          DETECTION_CONFIG.caughtThreshold,
          cam.detectionMeter + cam.fillRate * distMult * gaitMult * dt,
        );
      } else if (cam.decayDelayTimer > 0) {
        cam.decayDelayTimer = Math.max(0, cam.decayDelayTimer - dt);
      } else if (cam.detectionMeter > 0) {
        cam.detectionMeter = Math.max(0, cam.detectionMeter - DETECTION_CONFIG.decayRatePerSecond * dt);
      }

      if (Math.abs(cam.detectionMeter - prevMeter) > 0.01) {
        bus.emit('detection.changed', {
          observerId: cam.id,
          meter: cam.detectionMeter,
          maxMeter: DETECTION_CONFIG.caughtThreshold,
        });
      }

      if (prevMeter < DETECTION_CONFIG.caughtThreshold && cam.detectionMeter >= DETECTION_CONFIG.caughtThreshold) {
        bus.emit('alarm.raised', {
          level: 3,
          prevLevel: world.alarm.level,
          source: cam.id,
          x: player.x,
          y: player.y,
        });
      }
    }
  }
}
