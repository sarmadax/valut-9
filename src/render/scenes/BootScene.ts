import Phaser from 'phaser';
import { PALETTE, computeCameraZoom } from '../../core/config';
import type { CoreEventMap, EventBus } from '../../core/events';
import type { FixedStepLoop } from '../../core/loop';

export const BOOT_SCENE_KEY = 'BootScene';

export class BootScene extends Phaser.Scene {
  private readonly bus: EventBus<CoreEventMap>;
  private readonly loop: FixedStepLoop;

  constructor(bus: EventBus<CoreEventMap>, loop: FixedStepLoop) {
    super({ key: BOOT_SCENE_KEY });
    this.bus = bus;
    this.loop = loop;
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.backgroundNum);
    this.applyCameraZoom(this.scale.width, this.scale.height);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });
  }

  public override update(_time: number, deltaMs: number): void {
    const dtSeconds = deltaMs / 1000;
    this.loop.advance(dtSeconds, (dt, step) => {
      this.bus.emit('loop.tick', { step, dt });
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.applyCameraZoom(gameSize.width, gameSize.height);
  }

  private applyCameraZoom(width: number, height: number): void {
    this.cameras.main.setZoom(computeCameraZoom(width, height));
  }
}
