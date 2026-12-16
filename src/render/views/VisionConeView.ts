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

    for (let i = 0; i < world.guards.length; i++) {
      const g = world.guards[i];
      if (g.neutralized || g.state === 'Neutralized') continue;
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
          : isCameraMountCheck
            ? PALETTE.accentNum
            : 0xf4cf76;

    const outerAlpha = meter >= DETECTION_CONFIG.suspiciousThreshold ? 0.22 : 0.11;
    const innerAlpha = meter >= DETECTION_CONFIG.suspiciousThreshold ? 0.18 : 0.12;
    const strokeAlpha = meter >= DETECTION_CONFIG.suspiciousThreshold ? 0.65 : 0.28;

    const hitPoints: Array<{ x: number; y: number }> = [];
    for (let r = 0; r <= rays; r++) {
      const a = facingRad - halfFov + (fovRad * r) / rays;
      const hit = castVisionRay(originX, originY, a, maxRange, isOpaque);
      hitPoints.push({ x: hit.hitX * TILE_SIZE, y: hit.hitY * TILE_SIZE });
    }

    const sx = originX * TILE_SIZE;
    const sy = originY * TILE_SIZE;
    const gfx = this.graphics;

    // Outer ambient scan cone
    gfx.fillStyle(color, outerAlpha);
    gfx.lineStyle(1, color, strokeAlpha);
    gfx.beginPath();
    gfx.moveTo(sx, sy);
    for (const pt of hitPoints) {
      gfx.lineTo(pt.x, pt.y);
    }
    gfx.closePath();
    gfx.fillPath();
    gfx.strokePath();

    // Inner bright core beam (near-range focus)
    gfx.fillStyle(color, innerAlpha);
    gfx.beginPath();
    gfx.moveTo(sx, sy);
    for (const pt of hitPoints) {
      gfx.lineTo(sx + (pt.x - sx) * 0.56, sy + (pt.y - sy) * 0.56);
    }
    gfx.closePath();
    gfx.fillPath();
  }

  public destroy(): void {
    this.graphics.destroy();
  }
}
