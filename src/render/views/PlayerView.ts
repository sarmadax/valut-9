import Phaser from 'phaser';
import { PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

export class PlayerView {
  private readonly shadowSprite: Phaser.GameObjects.Image;
  private readonly shadowRing: Phaser.GameObjects.Arc;
  private readonly container: Phaser.GameObjects.Container;
  private readonly leftBoot: Phaser.GameObjects.Image;
  private readonly rightBoot: Phaser.GameObjects.Image;
  private readonly torso: Phaser.GameObjects.Image;
  private readonly head: Phaser.GameObjects.Image;
  private stridePhase = 0;
  private prevSimTime = 0;

  constructor(scene: Phaser.Scene, world: World) {
    const px = world.player.x * TILE_SIZE;
    const py = world.player.y * TILE_SIZE;

    this.shadowRing = scene.add
      .circle(px, py, 20, PALETTE.accentNum, 0.14)
      .setDepth(8);

    this.shadowSprite = scene.add
      .image(px + 2, py + 3, 'char_shadow')
      .setScale(0.56)
      .setDepth(9);

    this.leftBoot = scene.add.image(0, -6.5, 'char_boot').setScale(0.46);
    this.rightBoot = scene.add.image(0, 6.5, 'char_boot').setScale(0.46);
    this.torso = scene.add.image(0, 0, 'player_shade').setScale(0.46);
    this.head = scene.add.image(3, 0, 'player_head').setScale(0.46);

    this.container = scene.add
      .container(px, py, [this.leftBoot, this.rightBoot, this.torso, this.head])
      .setDepth(10);
    this.prevSimTime = world.simTime;
  }

  public sync(world: World, reducedMotion: boolean): void {
    const p = world.player;
    const px = p.x * TILE_SIZE;
    const py = p.y * TILE_SIZE;
    const dt = Math.max(0, world.simTime - this.prevSimTime);
    this.prevSimTime = world.simTime;

    const hiding = p.hidingClosetId !== null;
    this.container.setPosition(px, py);
    this.container.setRotation(p.facingRad);
    this.container.setAlpha(hiding ? 0.25 : 1);

    const isSneak = p.gait === 'sneak';
    const isMoving = p.gait === 'walk' || p.gait === 'run' || isSneak;
    const strideRate = p.gait === 'run' ? 16 : p.gait === 'walk' ? 10.5 : isSneak ? 6.5 : 0;

    if (!reducedMotion && isMoving && (Math.abs(p.vx) > 0.01 || Math.abs(p.vy) > 0.01)) {
      this.stridePhase += dt * strideRate;
    } else {
      // Smoothly return feet to planted stance when idle
      this.stridePhase *= Math.max(0, 1 - dt * 10);
    }

    const stride = reducedMotion ? 0 : Math.sin(this.stridePhase);
    const stepAmplitude = p.gait === 'run' ? 7.5 : isSneak ? 4.2 : 5.8;

    this.leftBoot.setPosition(stride * stepAmplitude, -6.5);
    this.rightBoot.setPosition(-stride * stepAmplitude, 6.5);
    this.leftBoot.setScale(0.46 + Math.max(0, stride) * 0.03);
    this.rightBoot.setScale(0.46 + Math.max(0, -stride) * 0.03);

    // Subtle shoulder counter-twist & crouched sneak posture
    const baseScale = isSneak ? 0.91 : 1;
    const breath = !reducedMotion ? Math.sin(world.simTime * 2.4) * 0.014 : 0;
    this.container.setScale(baseScale + breath, baseScale - breath * 0.5);

    this.torso.setRotation(reducedMotion ? 0 : -stride * 0.07);
    this.head.setPosition(isSneak ? 4.5 : 3, 0);
    this.head.setRotation(reducedMotion ? 0 : stride * 0.03);

    // Ground contact shadow stays anchored slightly down-right in world light
    this.shadowSprite.setPosition(px + (isSneak ? 1.5 : 2.5), py + (isSneak ? 2.5 : 4));
    this.shadowSprite.setVisible(!hiding);
    this.shadowSprite.setScale(isSneak ? 0.5 : 0.56);

    const inShadow = world.grid.isShadow(Math.floor(p.x), Math.floor(p.y));
    this.shadowRing.setPosition(px, py);
    this.shadowRing.setVisible(!hiding && (inShadow || isSneak));
    this.shadowRing.setStrokeStyle(1.5, inShadow ? PALETTE.accentNum : PALETTE.textNum, 0.45);
  }

  public destroy(): void {
    this.container.destroy(true);
    this.shadowSprite.destroy();
    this.shadowRing.destroy();
  }
}
