import Phaser from 'phaser';
import { DETECTION_CONFIG, PALETTE, TILE_SIZE, TOOLS_CONFIG } from '../../core/config';
import type { World } from '../../core/world/World';

interface CameraVisual {
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc;
  led: Phaser.GameObjects.Arc;
}

export class CameraView {
  private readonly visuals = new Map<string, CameraVisual>();
  private readonly empGraphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, world: World) {
    this.empGraphics = scene.add.graphics().setDepth(12);
    for (const cam of world.cameras) {
      const cx = cam.x * TILE_SIZE;
      const cy = cam.y * TILE_SIZE;
      const sprite = scene.add
        .image(cx, cy, 'camera_body')
        .setScale(0.55)
        .setDepth(11);
      const halo = scene.add
        .circle(cx, cy, 5.5, PALETTE.accentNum, 0.28)
        .setDepth(12);
      const led = scene.add
        .circle(cx, cy, 2.5, PALETTE.accentNum, 1)
        .setDepth(13);
      this.visuals.set(cam.id, { sprite, halo, led });
    }
  }

  public sync(world: World): void {
    const empGfx = this.empGraphics;
    empGfx.clear();
    const maxEmpSec = TOOLS_CONFIG.empBaseSeconds + world.modifiers.extraEmpSeconds;

    for (const cam of world.cameras) {
      const v = this.visuals.get(cam.id);
      if (!v) continue;

      const cx = cam.x * TILE_SIZE;
      const cy = cam.y * TILE_SIZE;
      const disabled = cam.permanentlyDisabled || cam.disabledTimer > 0;
      v.sprite.setRotation(cam.currentAngleRad);
      v.sprite.setAlpha(disabled ? 0.45 : 1);

      const ledX = cx + Math.cos(cam.currentAngleRad) * 11.5;
      const ledY = cy + Math.sin(cam.currentAngleRad) * 11.5;
      v.halo.setPosition(ledX, ledY);
      v.led.setPosition(ledX, ledY);

      if (disabled) {
        v.halo.setFillStyle(0x4da6ff, 0.16);
        v.led.setFillStyle(0x4da6ff, 0.45);

        if (!cam.permanentlyDisabled && cam.disabledTimer > 0) {
          const frac = Math.min(1, cam.disabledTimer / Math.max(1, maxEmpSec));
          empGfx.lineStyle(2.2, 0x70d6ff, 0.85);
          empGfx.beginPath();
          empGfx.arc(cx, cy, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac, false);
          empGfx.strokePath();

          // Subtle flickering EMP static spark
          const sparkAngle = world.simTime * 14 + cx;
          empGfx.fillStyle(0xa6ffff, 0.8);
          empGfx.fillCircle(cx + Math.cos(sparkAngle) * 12, cy + Math.sin(sparkAngle) * 12, 1.8);
        }
      } else if (cam.detectionMeter >= DETECTION_CONFIG.caughtThreshold) {
        v.halo.setFillStyle(PALETTE.dangerNum, 0.4);
        v.led.setFillStyle(PALETTE.dangerNum, 1);
      } else if (cam.detectionMeter >= DETECTION_CONFIG.suspiciousThreshold) {
        v.halo.setFillStyle(PALETTE.warningNum, 0.35);
        v.led.setFillStyle(PALETTE.warningNum, 1);
      } else {
        v.halo.setFillStyle(PALETTE.accentNum, 0.25);
        v.led.setFillStyle(PALETTE.accentNum, 1);
      }
    }
  }

  public destroy(): void {
    this.empGraphics.destroy();
    for (const v of this.visuals.values()) {
      v.sprite.destroy();
      v.halo.destroy();
      v.led.destroy();
    }
    this.visuals.clear();
  }
}
