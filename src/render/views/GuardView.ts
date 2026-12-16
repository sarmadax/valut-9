import Phaser from 'phaser';
import { PALETTE, TILE_SIZE } from '../../core/config';
import { angleDiffRad } from '../../core/math/los';
import type { GuardEntity, World } from '../../core/world/World';

interface GuardVisual {
  shadowSprite: Phaser.GameObjects.Image;
  container: Phaser.GameObjects.Container;
  leftBoot: Phaser.GameObjects.Image;
  rightBoot: Phaser.GameObjects.Image;
  torso: Phaser.GameObjects.Image;
  head: Phaser.GameObjects.Image;
  flashlightGlow: Phaser.GameObjects.Image;
  badgeText: Phaser.GameObjects.Text;
  telegraphGraphics: Phaser.GameObjects.Graphics;
  stridePhase: number;
}

export class GuardView {
  private readonly visuals = new Map<string, GuardVisual>();
  private readonly scannerGraphics: Phaser.GameObjects.Graphics;
  private prevSimTime = 0;

  constructor(private readonly scene: Phaser.Scene, world: World) {
    this.scannerGraphics = scene.add.graphics().setDepth(7);
    this.prevSimTime = world.simTime;
    this.ensureVisuals(world);
  }

  private ensureVisuals(world: World): void {
    for (const g of world.guards) {
      if (this.visuals.has(g.id)) continue;
      const gx = g.x * TILE_SIZE;
      const gy = g.y * TILE_SIZE;
      const scale = g.isChief ? 0.5 : 0.47;

      const shadowSprite = this.scene.add
        .image(gx + 2.5, gy + 4, 'char_shadow')
        .setScale(scale * 1.15)
        .setDepth(9);

      const leftBoot = this.scene.add.image(0, -7, 'char_boot').setScale(scale);
      const rightBoot = this.scene.add.image(0, 7, 'char_boot').setScale(scale);
      const torso = this.scene.add
        .image(0, 0, g.isChief ? 'guard_chief' : 'guard_basic')
        .setScale(scale);
      const head = this.scene.add
        .image(2, 0, g.isChief ? 'guard_chief_head' : 'guard_head')
        .setScale(scale);
      const flashlightGlow = this.scene.add
        .image(27, 8, 'flashlight_glow')
        .setOrigin(0.08, 0.5)
        .setScale(0.72)
        .setAlpha(0.75);

      const container = this.scene.add
        .container(gx, gy, [leftBoot, rightBoot, flashlightGlow, torso, head])
        .setDepth(10);

      const badgeText = this.scene.add
        .text(gx, gy - 28, '', {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: PALETTE.warningHex,
          stroke: '#0B1220',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(14)
        .setVisible(false);

      const telegraphGraphics = this.scene.add.graphics().setDepth(9);

      this.visuals.set(g.id, {
        shadowSprite,
        container,
        leftBoot,
        rightBoot,
        torso,
        head,
        flashlightGlow,
        badgeText,
        telegraphGraphics,
        stridePhase: (Number(g.id) || 0) * 1.1,
      });
    }
  }

  public sync(world: World, reducedMotion: boolean): void {
    this.ensureVisuals(world);
    const dt = Math.max(0, world.simTime - this.prevSimTime);
    this.prevSimTime = world.simTime;

    // Draw directional patrol path lines, waypoints & tracking rings when Scanner active
    this.scannerGraphics.clear();
    if (world.inventory.scannerTimer > 0) {
      const pulse = 0.55 + Math.sin(world.simTime * 6) * 0.2;
      for (const g of world.guards) {
        // Tracking ring beneath guard
        this.scannerGraphics.lineStyle(1.6, PALETTE.accentNum, pulse);
        this.scannerGraphics.strokeCircle(g.x * TILE_SIZE, g.y * TILE_SIZE, 22);

        if (g.patrolPath.length < 2) continue;
        this.scannerGraphics.lineStyle(2, PALETTE.accentNum, 0.55);
        this.scannerGraphics.beginPath();
        this.scannerGraphics.moveTo(g.patrolPath[0].x * TILE_SIZE, g.patrolPath[0].y * TILE_SIZE);
        for (let i = 1; i < g.patrolPath.length; i++) {
          this.scannerGraphics.lineTo(g.patrolPath[i].x * TILE_SIZE, g.patrolPath[i].y * TILE_SIZE);
        }
        this.scannerGraphics.closePath();
        this.scannerGraphics.strokePath();

        // Waypoint nodes & directional midpoint chevrons
        for (let i = 0; i < g.patrolPath.length; i++) {
          const curr = g.patrolPath[i];
          const next = g.patrolPath[(i + 1) % g.patrolPath.length];
          const cx = curr.x * TILE_SIZE;
          const cy = curr.y * TILE_SIZE;
          const nx = next.x * TILE_SIZE;
          const ny = next.y * TILE_SIZE;

          this.scannerGraphics.fillStyle(PALETTE.accentNum, 0.85);
          this.scannerGraphics.fillCircle(cx, cy, 3.2);

          const mx = (cx + nx) * 0.5;
          const my = (cy + ny) * 0.5;
          const dir = Math.atan2(ny - cy, nx - cx);
          this.scannerGraphics.lineStyle(1.8, 0x9fffe9, 0.85);
          this.scannerGraphics.beginPath();
          this.scannerGraphics.moveTo(mx - Math.cos(dir - 0.5) * 6, my - Math.sin(dir - 0.5) * 6);
          this.scannerGraphics.lineTo(mx, my);
          this.scannerGraphics.lineTo(mx - Math.cos(dir + 0.5) * 6, my - Math.sin(dir + 0.5) * 6);
          this.scannerGraphics.strokePath();
        }
      }
    }

    for (const g of world.guards) {
      const v = this.visuals.get(g.id);
      if (!v) continue;

      const gx = g.x * TILE_SIZE;
      const gy = g.y * TILE_SIZE;
      const baseScale = g.isChief ? 0.5 : 0.47;

      v.container.setPosition(gx, gy);
      v.container.setRotation(g.facingRad);
      v.shadowSprite.setPosition(gx + 2.5, gy + 4);

      if (g.neutralized || g.state === 'Neutralized') {
        v.container.setAlpha(0.35);
        v.container.setScale(baseScale * 1.8, baseScale * 0.9);
        v.flashlightGlow.setVisible(false);
        v.badgeText.setText('KO').setColor('#7A8B9E').setVisible(true);
        v.badgeText.setPosition(gx, gy - 20);
        v.telegraphGraphics.clear();
        continue;
      } else {
        v.container.setAlpha(1);
        v.flashlightGlow.setVisible(true);
      }

      const moving =
        (g.state === 'Patrol' && g.patrolPauseTimer <= 0 && g.patrolPath.length > 1) ||
        g.state === 'Chase' ||
        g.state === 'Investigate' ||
        g.state === 'Search' ||
        g.state === 'Return';

      if (!reducedMotion && moving) {
        const rate = g.state === 'Chase' ? 14.5 : 8.5;
        v.stridePhase += dt * rate;
      }

      const stride = reducedMotion || !moving ? 0 : Math.sin(v.stridePhase);
      const amp = g.state === 'Chase' ? 7.2 : 5.4;

      v.leftBoot.setPosition(stride * amp, -7);
      v.rightBoot.setPosition(-stride * amp, 7);
      v.leftBoot.setScale(baseScale + Math.max(0, stride) * 0.03);
      v.rightBoot.setScale(baseScale + Math.max(0, -stride) * 0.03);

      // Natural shoulder twist + subtle breathing
      const breath = reducedMotion ? 0 : Math.sin(world.simTime * 2.1 + (Number(g.id) || 0)) * 0.015;
      v.container.setScale(1 + breath, 1 - breath * 0.5);
      v.torso.setRotation(-stride * 0.075);

      // Head anticipates turning slightly ahead of shoulders
      const neckLead = Math.max(-0.32, Math.min(0.32, angleDiffRad(g.facingRad, g.targetFacingRad) * 0.55));
      v.head.setRotation(neckLead + stride * 0.03);

      // Flashlight glow tint reacts to guard alertness state
      if (g.state === 'Chase') {
        v.flashlightGlow.setTint(PALETTE.dangerNum).setAlpha(0.9);
      } else if (g.state === 'Suspicious' || g.state === 'Investigate' || g.state === 'Search') {
        v.flashlightGlow.setTint(PALETTE.warningNum).setAlpha(0.85);
      } else {
        v.flashlightGlow.clearTint().setAlpha(0.7);
      }

      this.syncBadge(v.badgeText, g, gx, gy);
      this.syncTelegraph(v.telegraphGraphics, g, gx, gy);
    }
  }

  private syncBadge(label: Phaser.GameObjects.Text, g: GuardEntity, gx: number, gy: number): void {
    label.setPosition(gx, gy - 30);
    if (g.state === 'Chase') {
      label.setText('!').setColor(PALETTE.dangerHex).setVisible(true);
    } else if (g.state === 'Suspicious' || g.state === 'Investigate' || g.state === 'Search') {
      label.setText('?').setColor(PALETTE.warningHex).setVisible(true);
    } else {
      label.setVisible(false);
    }
  }

  private syncTelegraph(gfx: Phaser.GameObjects.Graphics, g: GuardEntity, gx: number, gy: number): void {
    gfx.clear();
    if (g.patrolAdapted) {
      gfx.lineStyle(1.4, PALETTE.warningNum, 0.42);
      gfx.strokeCircle(gx, gy, 20);
    }
    if (g.turnTelegraphTimer <= 0) return;

    const tipX = gx + Math.cos(g.targetFacingRad) * 26;
    const tipY = gy + Math.sin(g.targetFacingRad) * 26;
    gfx.lineStyle(2, PALETTE.accentNum, 0.55);
    gfx.beginPath();
    gfx.moveTo(gx, gy);
    gfx.lineTo(tipX, tipY);
    gfx.strokePath();
    gfx.fillStyle(PALETTE.accentNum, 0.7);
    gfx.fillCircle(tipX, tipY, 3);
  }

  public destroy(): void {
    this.scannerGraphics.destroy();
    for (const v of this.visuals.values()) {
      v.container.destroy(true);
      v.shadowSprite.destroy();
      v.badgeText.destroy();
      v.telegraphGraphics.destroy();
    }
    this.visuals.clear();
  }
}
