import Phaser from 'phaser';
import { PALETTE, TILE_SIZE, TOOLS_CONFIG } from '../../core/config';
import type { World } from '../../core/world/World';

export class LaserView {
  private readonly graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(5);
  }

  private drawEmitterPod(
    gfx: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    glowCol: number,
    active: boolean,
    empFrac: number,
  ): void {
    gfx.fillStyle(0x03060d, 0.55);
    gfx.fillCircle(x + 1, y + 1.5, 7);

    gfx.fillStyle(0x1f2d45, 1);
    gfx.fillCircle(x, y, 6);
    gfx.lineStyle(1.4, empFrac > 0 ? 0x70d6ff : 0x627da8, 0.9);
    gfx.strokeCircle(x, y, 6);

    gfx.fillStyle(glowCol, active ? 0.35 : 0.18);
    gfx.fillCircle(x, y, 4);
    gfx.fillStyle(glowCol, 0.95);
    gfx.fillCircle(x, y, 2.2);

    if (empFrac > 0) {
      gfx.lineStyle(2, 0x70d6ff, 0.85);
      gfx.beginPath();
      gfx.arc(x, y, 9.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * empFrac, false);
      gfx.strokePath();
    }
  }

  public sync(world: World): void {
    const gfx = this.graphics;
    gfx.clear();
    const maxEmpSec = TOOLS_CONFIG.empBaseSeconds + world.modifiers.extraEmpSeconds;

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
      const empFrac = !l.permanentlyDisabled && l.disabledTimer > 0
        ? Math.min(1, l.disabledTimer / Math.max(1, maxEmpSec))
        : 0;

      const nodeColor = disabled
        ? empFrac > 0
          ? 0x4da6ff
          : 0x4b5c78
        : l.active
          ? PALETTE.dangerNum
          : l.warning
            ? PALETTE.warningNum
            : PALETTE.accentNum;

      this.drawEmitterPod(gfx, x1, y1, nodeColor, l.active && !disabled, empFrac);
      this.drawEmitterPod(gfx, x2, y2, nodeColor, l.active && !disabled, empFrac);

      if (disabled) {
        gfx.lineStyle(1, empFrac > 0 ? 0x4da6ff : 0x4b5c78, 0.28);
        gfx.beginPath();
        gfx.moveTo(x1, y1);
        gfx.lineTo(x2, y2);
        gfx.strokePath();
        continue;
      }

      if (l.active) {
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
