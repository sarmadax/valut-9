import Phaser from 'phaser';
import { DETECTION_CONFIG, PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

interface CameraVisual {
  sprite: Phaser.GameObjects.Image;
  led: Phaser.GameObjects.Arc;
}

export class CameraView {
  private readonly visuals = new Map<string, CameraVisual>();

  constructor(scene: Phaser.Scene, world: World) {
    for (const cam of world.cameras) {
      const sprite = scene.add
        .image(cam.x * TILE_SIZE, cam.y * TILE_SIZE, 'camera_body')
        .setDepth(11);
      const led = scene.add
        .circle(cam.x * TILE_SIZE, cam.y * TILE_SIZE, 3.5, PALETTE.accentNum, 1)
        .setDepth(12);
      this.visuals.set(cam.id, { sprite, led });
    }
  }

  public sync(world: World): void {
    for (const cam of world.cameras) {
      const v = this.visuals.get(cam.id);
      if (!v) continue;

      const disabled = cam.permanentlyDisabled || cam.disabledTimer > 0;
      v.sprite.setRotation(cam.currentAngleRad);
      v.sprite.setAlpha(disabled ? 0.35 : 1);

      const ledX = cam.x * TILE_SIZE + Math.cos(cam.currentAngleRad) * 8;
      const ledY = cam.y * TILE_SIZE + Math.sin(cam.currentAngleRad) * 8;
      v.led.setPosition(ledX, ledY);

      if (disabled) {
        v.led.setFillStyle(0x556677, 0.5);
      } else if (cam.detectionMeter >= DETECTION_CONFIG.caughtThreshold) {
        v.led.setFillStyle(PALETTE.dangerNum, 1);
      } else if (cam.detectionMeter >= DETECTION_CONFIG.suspiciousThreshold) {
        v.led.setFillStyle(PALETTE.warningNum, 1);
      } else {
        v.led.setFillStyle(PALETTE.accentNum, 1);
      }
    }
  }

  public destroy(): void {
    for (const v of this.visuals.values()) {
      v.sprite.destroy();
      v.led.destroy();
    }
    this.visuals.clear();
  }
}
