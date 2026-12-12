import Phaser from 'phaser';
import { PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

export class LaserView {
  private readonly graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(5);
  }

  public sync(world: World): void {
    const gfx = this.graphics;
    gfx.clear();

    for (let i = 0; i < world.lasers.length; i++) {
      const l = world.lasers[i];
      if (l.cells.length === 0) continue;

      const first = l.cells[0];
      const last = l.cells[l.cells.length - 1];
      const x1 = (first.x + 0.5) * TILE_SIZE;
      const y1 = (first.y + 0.5) * TILE_SIZE;
      const x2 = (last.x + 0.5) * TILE_SIZE;
      const y2 = (last.y + 0.5) * TILE_SIZE;

      // Emitter nodes
      const nodeColor = l.permanentlyDisabled || l.disabledTimer > 0
        ? 0x4b5c78
        : l.active
          ? PALETTE.dangerNum
          : l.warning
            ? PALETTE.warningNum
            : PALETTE.accentNum;

      gfx.fillStyle(nodeColor, 0.9);
      gfx.fillCircle(x1, y1, 4);
      gfx.fillCircle(x2, y2, 4);

      if (l.permanentlyDisabled || l.disabledTimer > 0) {
        gfx.lineStyle(1, 0x4b5c78, 0.3);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();
        continue;
      }

      if (l.active) {
        // Outer glow + solid core
        gfx.lineStyle(7, PALETTE.dangerNum, 0.25);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();

        gfx.lineStyle(2.5, PALETTE.dangerNum, 0.98);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();
      } else if (l.warning) {
        // 0.5s telegraph warning before blink turns on
        gfx.lineStyle(2.5, PALETTE.warningNum, 0.78);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();
      }
    }
  }

  public destroy(): void {
    this.graphics.destroy();
  }
}
