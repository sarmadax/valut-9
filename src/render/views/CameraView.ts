import Phaser from 'phaser';
import { DETECTION_CONFIG, PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

interface CameraVisual {
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc;
  led: Phaser.GameObjects.Arc;
}

export class CameraView {
  private readonly visuals = new Map<string, CameraVisual>();

  constructor(scene: Phaser.Scene, world: World) {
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
    for (const cam of world.cameras) {
      const v = this.visuals.get(cam.id);
      if (!v) continue;

      const disabled = cam.permanentlyDisabled || cam.disabledTimer > 0;
      v.sprite.setRotation(cam.currentAngleRad);
      v.sprite.setAlpha(disabled ? 0.4 : 1);

      const ledX = cam.x * TILE_SIZE + Math.cos(cam.currentAngleRad) * 11.5;
      const ledY = cam.y * TILE_SIZE + Math.sin(cam.currentAngleRad) * 11.5;
      v.halo.setPosition(ledX, ledY);
      v.led.setPosition(ledX, ledY);

      if (disabled) {
        v.halo.setFillStyle(0x556677, 0.12);
        v.led.setFillStyle(0x556677, 0.55);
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
    for (const v of this.visuals.values()) {
      v.sprite.destroy();
      v.halo.destroy();
      v.led.destroy();
    }
    this.visuals.clear();
  }
}
