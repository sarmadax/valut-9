import Phaser from 'phaser';
import { PALETTE, TILE_SIZE } from '../core/config';
import type { World } from '../core/world/World';

export class DebugOverlay {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private enabled = false;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(20);
    // Only active in non-production builds when ?debug=1 is present
    if (import.meta.env.DEV && typeof window !== 'undefined') {
      this.enabled = new URLSearchParams(window.location.search).get('debug') === '1';
    }
  }

  public isEnabled(): boolean {
    return import.meta.env.DEV && this.enabled;
  }

  public sync(world: World): void {
    this.graphics.clear();
    if (!this.isEnabled()) return;

    // Draw A* current paths and guard coordinates
    for (const g of world.guards) {
      if (g.currentPath.length > 0) {
        this.graphics.lineStyle(1.5, PALETTE.warningNum, 0.85);
        this.graphics.beginPath();
        this.graphics.moveTo(g.x * TILE_SIZE, g.y * TILE_SIZE);
        for (const pt of g.currentPath) {
          this.graphics.lineTo(pt.x * TILE_SIZE, pt.y * TILE_SIZE);
        }
        this.graphics.strokePath();
      }

      // Draw detection meter ring
      if (g.detectionMeter > 0) {
        this.graphics.lineStyle(2, PALETTE.dangerNum, 0.9);
        this.graphics.strokeCircle(
          g.x * TILE_SIZE,
          g.y * TILE_SIZE,
          (g.detectionMeter / 100) * 22 + 4,
        );
      }
    }
  }

  public destroy(): void {
    this.graphics.destroy();
  }
}
