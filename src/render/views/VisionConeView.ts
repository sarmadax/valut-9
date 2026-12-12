import Phaser from 'phaser';
import { DETECTION_CONFIG, PALETTE, TILE_SIZE } from '../../core/config';
import { castVisionRay } from '../../core/math/los';
import type { World } from '../../core/world/World';

export class VisionConeView {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private accumTime = 0;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(6);
  }

  public sync(world: World, dt: number, force = false): void {
    this.accumTime += dt;
    const interval = 1 / DETECTION_CONFIG.visionConeRenderHz;
    if (!force && this.accumTime < interval) {
      return;
    }
    this.accumTime = 0;

    const gfx = this.graphics;
    gfx.clear();

    const alarmBonus = world.alarm.level >= 3 ? DETECTION_CONFIG.alarmBonusRangeTiles : 0;

    // Guards cones
    for (let i = 0; i < world.guards.length; i++) {
      const g = world.guards[i];
      this.drawCone(
        world,
        g.x,
        g.y,
        g.facingRad,
        g.visionFovRad,
        g.visionRange + alarmBonus,
        g.detectionMeter,
        false,
      );
    }

    // Security cameras cones (disabled cameras draw nothing)
    for (let i = 0; i < world.cameras.length; i++) {
      const c = world.cameras[i];
      if (c.permanentlyDisabled || c.disabledTimer > 0) continue;
      this.drawCone(
        world,
        c.x,
        c.y,
        c.currentAngleRad,
        c.fovRad,
        c.range + alarmBonus,
        c.detectionMeter,
        true,
      );
    }
  }

  private drawCone(
    world: World,
    originX: number,
    originY: number,
    facingRad: number,
    fovRad: number,
    maxRange: number,
    meter: number,
    isCameraMountCheck: boolean,
  ): void {
    const rays = DETECTION_CONFIG.visionConeRayCount;
    const halfFov = fovRad / 2;
    const ox = Math.floor(originX);
    const oy = Math.floor(originY);

    const isOpaque = (tx: number, ty: number) => {
      if (
        isCameraMountCheck &&
        tx === ox &&
        ty === oy &&
        world.grid.getTile(tx, ty) === 'camera_mount'
      ) {
        return false;
      }
      return world.grid.isOpaque(tx, ty);
    };

    const color =
      meter >= DETECTION_CONFIG.caughtThreshold
        ? PALETTE.dangerNum
        : meter >= DETECTION_CONFIG.suspiciousThreshold
          ? PALETTE.warningNum
          : PALETTE.accentNum;

    const fillAlpha = meter >= DETECTION_CONFIG.suspiciousThreshold ? 0.25 : 0.14;
    const strokeAlpha = meter >= DETECTION_CONFIG.suspiciousThreshold ? 0.65 : 0.32;

    const gfx = this.graphics;
    gfx.fillStyle(color, fillAlpha);
    gfx.lineStyle(1, color, strokeAlpha);

    gfx.beginPath();
    gfx.moveTo(originX * TILE_SIZE, originY * TILE_SIZE);

    for (let r = 0; r <= rays; r++) {
      const a = facingRad - halfFov + (fovRad * r) / rays;
      const hit = castVisionRay(originX, originY, a, maxRange, isOpaque);
      gfx.lineTo(hit.hitX * TILE_SIZE, hit.hitY * TILE_SIZE);
    }

    gfx.closePath();
    gfx.fillPath();
    gfx.strokePath();
  }

  public destroy(): void {
    this.graphics.destroy();
  }
}
