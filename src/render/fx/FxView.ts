import Phaser from 'phaser';
import { PALETTE, TILE_SIZE } from '../../core/config';
import type { CoreEventMap, EventBus } from '../../core/events';
import type { World } from '../../core/world/World';

export class FxView {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly unsubs: Array<() => void> = [];
  private reducedMotion = false;

  constructor(private readonly scene: Phaser.Scene, bus: EventBus<CoreEventMap>) {
    this.graphics = scene.add.graphics().setDepth(8);

    this.unsubs.push(
      bus.on('vault.opened', () => {
        if (!this.reducedMotion) {
          this.scene.cameras.main.shake(180, 0.005);
        }
      }),
      bus.on('alarm.raised', (ev) => {
        if (ev.level >= 3 && !this.reducedMotion) {
          this.scene.cameras.main.shake(140, 0.004);
        }
      }),
    );
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  public sync(world: World): void {
    const gfx = this.graphics;
    gfx.clear();

    // Noise circular ripples
    for (let i = 0; i < world.noiseRipples.length; i++) {
      const r = world.noiseRipples[i];
      const progress = Math.min(1, r.age / r.maxAge);
      const radiusPx = r.radius * TILE_SIZE * progress;
      const alpha = (1 - progress) * 0.55;
      gfx.lineStyle(2, PALETTE.warningNum, alpha);
      gfx.strokeCircle(r.x * TILE_SIZE, r.y * TILE_SIZE, radiusPx);
    }
  }

  public destroy(): void {
    for (const u of this.unsubs) u();
    this.graphics.destroy();
  }
}
