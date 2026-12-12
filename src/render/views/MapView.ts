import Phaser from 'phaser';
import { resolveEnvironmentTheme } from '../../assets/manifest';
import { PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

export class MapView {
  private readonly staticGraphics: Phaser.GameObjects.Graphics;
  private readonly dynamicGraphics: Phaser.GameObjects.Graphics;
  private readonly doorGroup: Phaser.GameObjects.Container;
  private readonly collectibleSprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly vaultDots: Phaser.GameObjects.Arc[] = [];
  private vaultSprite: Phaser.GameObjects.Image | null = null;
  private exitBeacon: Phaser.GameObjects.Arc | null = null;

  constructor(private readonly scene: Phaser.Scene, world: World) {
    this.staticGraphics = scene.add.graphics().setDepth(1);
    this.doorGroup = scene.add.container(0, 0).setDepth(3);
    this.dynamicGraphics = scene.add.graphics().setDepth(2);

    this.drawStaticMap(world);
    this.initEntities(world);
  }

  private drawStaticMap(world: World): void {
    const g = this.staticGraphics;
    const theme = resolveEnvironmentTheme(world.level.environment);
    const { grid } = world;

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const tile = grid.getTile(x, y);

        if (tile === 'wall' || tile === 'camera_mount') {
          g.fillStyle(theme.wallNum, 1);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.lineStyle(1.5, theme.accentStrokeNum, 0.45);
          g.strokeRect(px + 0.75, py + 0.75, TILE_SIZE - 1.5, TILE_SIZE - 1.5);
          // Subtle architectural hatch
          g.lineStyle(1, PALETTE.wallStrokeNum, 0.25);
          g.beginPath();
          g.moveTo(px + 6, py + TILE_SIZE - 6);
          g.lineTo(px + TILE_SIZE - 6, py + 6);
          g.strokePath();
        } else {
          g.fillStyle(theme.floorNum, 1);
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          g.lineStyle(1, PALETTE.gridLineNum, 0.55);
          g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);

          if (tile === 'shadow') {
            g.fillStyle(PALETTE.shadowZoneNum, 0.65);
            g.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            g.lineStyle(1, PALETTE.accentNum, 0.16);
            g.beginPath();
            g.moveTo(px + 6, py + 6);
            g.lineTo(px + TILE_SIZE - 6, py + TILE_SIZE - 6);
            g.moveTo(px + TILE_SIZE - 6, py + 6);
            g.lineTo(px + 6, py + TILE_SIZE - 6);
            g.strokePath();
          }
        }
      }
    }

    // Checkpoints
    for (const cp of world.mission.checkpoints) {
      g.lineStyle(2, PALETTE.accentNum, 0.45);
      g.strokeCircle(cp.x * TILE_SIZE, cp.y * TILE_SIZE, 16);
    }

    // Exit marker ring
    const ex = world.mission.exitX * TILE_SIZE;
    const ey = world.mission.exitY * TILE_SIZE;
    g.lineStyle(2, PALETTE.accentNum, 0.9);
    g.strokeRect(ex - 16, ey - 16, 32, 32);
    this.exitBeacon = this.scene.add.circle(ex, ey, 7, PALETTE.accentNum, 0.55).setDepth(2);
  }

  private initEntities(world: World): void {
    // Closets
    for (const c of world.closets) {
      this.scene.add.image(c.x * TILE_SIZE, c.y * TILE_SIZE, 'closet_locker').setDepth(2);
    }

    // Terminals
    for (const t of world.terminals) {
      this.scene.add.image(t.x * TILE_SIZE, t.y * TILE_SIZE, 'terminal_unit').setDepth(2);
    }

    // Vault
    const v = world.vault;
    this.vaultSprite = this.scene.add.image(v.x * TILE_SIZE, v.y * TILE_SIZE, 'vault_door').setDepth(3);
    for (let i = 0; i < v.stages.length; i++) {
      const offsetX = (i - (v.stages.length - 1) / 2) * 10;
      const dot = this.scene.add
        .circle(v.x * TILE_SIZE + offsetX, v.y * TILE_SIZE + 20, 3.5, PALETTE.warningNum, 1)
        .setDepth(4);
      this.vaultDots.push(dot);
    }

    // Collectibles
    for (const item of world.collectibles) {
      const key =
        item.kind === 'key_red'
          ? 'key_red'
          : item.kind === 'key_blue'
            ? 'key_blue'
            : item.kind === 'note'
              ? 'note_pad'
              : 'loot_gem';
      const spr = this.scene.add.image(item.x * TILE_SIZE, item.y * TILE_SIZE, key).setDepth(4);
      this.collectibleSprites.set(item.id, spr);
    }
  }

  public sync(world: World, reducedMotion: boolean): void {
    // Doors + Terminals status
    const dg = this.dynamicGraphics;
    dg.clear();

    for (const d of world.doors) {
      const px = d.tileX * TILE_SIZE;
      const py = d.tileY * TILE_SIZE;
      const color =
        d.color === 'red'
          ? PALETTE.redKeyNum
          : d.color === 'blue'
            ? PALETTE.blueKeyNum
            : d.color === 'keypad'
              ? PALETTE.warningNum
              : PALETTE.gateNum;

      if (d.open) {
        dg.lineStyle(1.5, color, 0.35);
        dg.strokeRect(px + 4, py + 4, TILE_SIZE - 8, 6);
      } else {
        dg.fillStyle(color, 0.38);
        dg.fillRect(px + 2, py + 12, TILE_SIZE - 4, TILE_SIZE - 24);
        dg.lineStyle(2.5, color, 0.95);
        dg.strokeRect(px + 2, py + 12, TILE_SIZE - 4, TILE_SIZE - 24);
      }
    }

    for (const t of world.terminals) {
      const tx = t.tileX * TILE_SIZE + TILE_SIZE * 0.5;
      const ty = t.tileY * TILE_SIZE + 8;
      const col = t.hacked ? PALETTE.accentNum : t.lockoutTimer > 0 ? PALETTE.dangerNum : PALETTE.warningNum;
      dg.fillStyle(col, 1);
      dg.fillCircle(tx, ty, 3.5);
    }

    // Vault stage dots & open state
    for (let i = 0; i < this.vaultDots.length; i++) {
      this.vaultDots[i].setFillStyle(
        i < world.vault.completedStages ? PALETTE.accentNum : PALETTE.warningNum,
      );
    }
    if (this.vaultSprite && world.vault.opened) {
      this.vaultSprite.setTint(PALETTE.accentNum);
    }

    // Collectibles visibility & subtle hover animation
    const bobOffset = reducedMotion ? 0 : Math.sin(world.simTime * 4) * 2.5;
    for (const item of world.collectibles) {
      const spr = this.collectibleSprites.get(item.id);
      if (!spr) continue;
      spr.setVisible(!item.collected);
      if (!item.collected) {
        spr.setPosition(item.x * TILE_SIZE, item.y * TILE_SIZE + bobOffset);
      }
    }

    if (this.exitBeacon) {
      const exitReady = world.vault.opened;
      this.exitBeacon.setFillStyle(exitReady ? PALETTE.accentNum : PALETTE.textNum, exitReady ? 0.95 : 0.25);
      if (!reducedMotion && exitReady) {
        const scale = 1 + Math.sin(world.simTime * 6) * 0.25;
        this.exitBeacon.setScale(scale);
      } else {
        this.exitBeacon.setScale(1);
      }
    }
  }

  public destroy(): void {
    this.staticGraphics.destroy();
    this.dynamicGraphics.destroy();
    this.doorGroup.destroy();
    this.collectibleSprites.clear();
  }
}
