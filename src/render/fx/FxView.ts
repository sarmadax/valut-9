import Phaser from 'phaser';
import { PALETTE, TILE_SIZE, TOOLS_CONFIG } from '../../core/config';
import type { CoreEventMap, EventBus } from '../../core/events';
import type { World } from '../../core/world/World';

interface DecoyProjectile {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  age: number;
  flightDuration: number;
  beaconDuration: number;
  sprite: Phaser.GameObjects.Image;
}

interface PulseWave {
  x: number;
  y: number;
  maxRadiusPx: number;
  age: number;
  duration: number;
  color: number;
  kind: 'emp' | 'scanner';
  arcs: Array<{ tx: number; ty: number }>;
}

export class FxView {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly unsubs: Array<() => void> = [];
  private readonly decoys: DecoyProjectile[] = [];
  private readonly pulses: PulseWave[] = [];
  private readonly recentDisabledTargets: Array<{ x: number; y: number; time: number }> = [];
  private reducedMotion = false;
  private lastPlayerX = 0;
  private lastPlayerY = 0;
  private lastSimTime = 0;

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
      bus.on('device.disable', (ev) => {
        this.recentDisabledTargets.push({ x: ev.x, y: ev.y, time: this.lastSimTime });
      }),
      bus.on('tool.used', (ev) => {
        if (ev.tool === 'decoy') {
          const sx = this.lastPlayerX || ev.x;
          const sy = this.lastPlayerY || ev.y;
          const sprite = this.scene.add
            .image(sx * TILE_SIZE, sy * TILE_SIZE, 'tool_decoy_coin')
            .setScale(0.45)
            .setDepth(11);
          this.decoys.push({
            startX: sx,
            startY: sy,
            endX: ev.x,
            endY: ev.y,
            age: 0,
            flightDuration: this.reducedMotion ? 0.01 : 0.22,
            beaconDuration: 1.8,
            sprite,
          });
        } else if (ev.tool === 'emp') {
          const arcs = this.recentDisabledTargets
            .filter((t) => Math.abs(t.time - this.lastSimTime) < 0.15)
            .map((t) => ({ tx: t.x, ty: t.y }));
          this.recentDisabledTargets.length = 0;
          this.pulses.push({
            x: ev.x,
            y: ev.y,
            maxRadiusPx: TOOLS_CONFIG.empRadiusTiles * TILE_SIZE,
            age: 0,
            duration: 0.55,
            color: PALETTE.blueKeyNum,
            kind: 'emp',
            arcs,
          });
          if (!this.reducedMotion) {
            this.scene.cameras.main.shake(110, 0.003);
          }
        } else if (ev.tool === 'scanner') {
          this.pulses.push({
            x: ev.x,
            y: ev.y,
            maxRadiusPx: TOOLS_CONFIG.scannerRadiusTiles * TILE_SIZE,
            age: 0,
            duration: 0.9,
            color: PALETTE.accentNum,
            kind: 'scanner',
            arcs: [],
          });
        }
      }),
    );
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  public sync(world: World): void {
    const dt = Math.max(0, Math.min(0.1, world.simTime - this.lastSimTime));
    this.lastSimTime = world.simTime;
    this.lastPlayerX = world.player.x;
    this.lastPlayerY = world.player.y;

    const gfx = this.graphics;
    gfx.clear();

    // Update & render thrown acoustic decoy coins + lure beacons
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.age += dt;
      if (d.age >= d.flightDuration + d.beaconDuration) {
        d.sprite.destroy();
        this.decoys.splice(i, 1);
        continue;
      }

      if (d.age < d.flightDuration) {
        const t = d.age / d.flightDuration;
        const wx = d.startX + (d.endX - d.startX) * t;
        const wy = d.startY + (d.endY - d.startY) * t;
        const arcLift = Math.sin(t * Math.PI) * 18;
        d.sprite.setPosition(wx * TILE_SIZE, wy * TILE_SIZE - arcLift);
        d.sprite.setRotation(t * Math.PI * 4);
        d.sprite.setScale(0.45 + Math.sin(t * Math.PI) * 0.14);
      } else {
        const bProgress = (d.age - d.flightDuration) / d.beaconDuration;
        const bounce = bProgress < 0.12 ? Math.abs(Math.sin((bProgress / 0.12) * Math.PI)) * 4 : 0;
        const lx = d.endX * TILE_SIZE;
        const ly = d.endY * TILE_SIZE;
        d.sprite.setPosition(lx, ly - bounce);
        d.sprite.setScale(0.44);
        d.sprite.setAlpha(Math.max(0, 1 - Math.max(0, bProgress - 0.65) / 0.35));

        // Pulsing sonar ping around landed coin
        const pulsePhase = (bProgress * 3) % 1;
        gfx.lineStyle(1.8, PALETTE.warningNum, (1 - pulsePhase) * (1 - bProgress) * 0.65);
        gfx.strokeCircle(lx, ly, 8 + pulsePhase * 22);
      }
    }

    // Update & render EMP / Scanner wave pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.age += dt;
      if (p.age >= p.duration) {
        this.pulses.splice(i, 1);
        continue;
      }
      const prog = p.age / p.duration;
      const cx = p.x * TILE_SIZE;
      const cy = p.y * TILE_SIZE;
      const radius = p.maxRadiusPx * (1 - Math.pow(1 - prog, 2));
      const alpha = 1 - prog;

      if (p.kind === 'emp') {
        gfx.fillStyle(p.color, alpha * 0.12);
        gfx.fillCircle(cx, cy, radius);
        gfx.lineStyle(3, 0x94ffff, alpha * 0.85);
        gfx.strokeCircle(cx, cy, radius);
        gfx.lineStyle(1.5, p.color, alpha * 0.5);
        gfx.strokeCircle(cx, cy, radius * 0.72);

        // Electric arcs snapping to affected cameras & lasers
        if (prog < 0.7) {
          for (const target of p.arcs) {
            const tx = target.tx * TILE_SIZE;
            const ty = target.ty * TILE_SIZE;
            const midX = (cx + tx) * 0.5 + Math.sin(world.simTime * 55 + tx) * 10;
            const midY = (cy + ty) * 0.5 + Math.cos(world.simTime * 48 + ty) * 10;
            gfx.lineStyle(2.2, 0x94ffff, alpha * 0.9);
            gfx.beginPath();
            gfx.moveTo(cx, cy);
            gfx.lineTo(midX, midY);
            gfx.lineTo(tx, ty);
            gfx.strokePath();
          }
        }
      } else {
        // Scanner tactical radar sweep ring + sweep wedge
        gfx.lineStyle(2.5, p.color, alpha * 0.85);
        gfx.strokeCircle(cx, cy, radius);
        gfx.lineStyle(1.2, p.color, alpha * 0.35);
        gfx.strokeCircle(cx, cy, radius * 0.65);

        const angle = prog * Math.PI * 2.5;
        gfx.lineStyle(2, 0x9fffe9, alpha * 0.7);
        gfx.beginPath();
        gfx.moveTo(cx, cy);
        gfx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
        gfx.strokePath();
      }
    }

    // Source-coded acoustic noise ripples
    for (let i = 0; i < world.noiseRipples.length; i++) {
      const r = world.noiseRipples[i];
      const progress = Math.min(1, r.age / r.maxAge);
      const radiusPx = r.radius * TILE_SIZE * progress;
      const alpha = (1 - progress) * 0.55;
      const rx = r.x * TILE_SIZE;
      const ry = r.y * TILE_SIZE;

      if (r.source === 'tool_decoy') {
        gfx.lineStyle(2.5, PALETTE.warningNum, alpha * 1.15);
        gfx.strokeCircle(rx, ry, radiusPx);
        gfx.lineStyle(1.5, 0xfff0b3, alpha * 0.75);
        gfx.strokeCircle(rx, ry, radiusPx * 0.68);
      } else if (r.source === 'player_walk') {
        gfx.lineStyle(1.4, PALETTE.accentNum, alpha * 0.55);
        gfx.strokeCircle(rx, ry, radiusPx);
      } else if (r.source === 'vault_error') {
        gfx.lineStyle(2.5, PALETTE.dangerNum, alpha * 1.1);
        gfx.strokeCircle(rx, ry, radiusPx);
      } else {
        gfx.lineStyle(2, PALETTE.warningNum, alpha);
        gfx.strokeCircle(rx, ry, radiusPx);
      }
    }
  }

  public destroy(): void {
    for (const u of this.unsubs) u();
    for (const d of this.decoys) d.sprite.destroy();
    this.decoys.length = 0;
    this.pulses.length = 0;
    this.graphics.destroy();
  }
}
