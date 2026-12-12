import Phaser from 'phaser';
import { PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

export class LaserView {
  private readonly graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(5);
  }

  private drawEmitterPod(gfx: Phaser.GameObjects.Graphics, x: number, y: number, glowCol: number, active: boolean): void {
    // Ground ambient shadow
    gfx.fillStyle(0x03060d, 0.55);
    gfx.fillCircle(x + 1, y + 1.5, 7);

    // Armored steel emitter housing
    gfx.fillStyle(0x1f2d45, 1);
    gfx.fillCircle(x, y, 6);
    gfx.lineStyle(1.4, 0x627da8, 0.9);
    gfx.strokeCircle(x, y, 6);

    // Recessed lens diode
    gfx.fillStyle(glowCol, active ? 0.35 : 0.18);
    gfx.fillCircle(x, y, 4);
    gfx.fillStyle(glowCol, 0.95);
    gfx.fillCircle(x, y, 2.2);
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

      const disabled = l.permanentlyDisabled || l.disabledTimer > 0;
      const nodeColor = disabled
        ? 0x4b5c78
        : l.active
          ? PALETTE.dangerNum
          : l.warning
            ? PALETTE.warningNum
            : PALETTE.accentNum;

      this.drawEmitterPod(gfx, x1, y1, nodeColor, l.active && !disabled);
      this.drawEmitterPod(gfx, x2, y2, nodeColor, l.active && !disabled);

      if (disabled) {
        gfx.lineStyle(1, 0x4b5c78, 0.25);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();
        continue;
      }

      if (l.active) {
        // Multi-layered realistic optical laser beam: outer haze + saturated mid + white-hot core
        gfx.lineStyle(9, PALETTE.dangerNum, 0.14);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();

        gfx.lineStyle(4, PALETTE.dangerNum, 0.38);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();

        gfx.lineStyle(1.8, 0xffb3ba, 0.96);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();
      } else if (l.warning) {
        // Pre-ignition amber warning beam
        gfx.lineStyle(4, PALETTE.warningNum, 0.25);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();

        gfx.lineStyle(1.6, PALETTE.warningNum, 0.85);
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
