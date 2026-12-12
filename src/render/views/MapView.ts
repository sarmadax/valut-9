import Phaser from 'phaser';
import { resolveEnvironmentTheme, type EnvironmentTheme } from '../../assets/manifest';
import { PALETTE, TILE_SIZE } from '../../core/config';
import type { World } from '../../core/world/World';

const BAKED_MAP_TEXTURE_KEY = 'vault09_baked_facility_map';

function tileHash(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function isWallAt(world: World, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= world.grid.width || ty >= world.grid.height) {
    return true;
  }
  const t = world.grid.getTile(tx, ty);
  return t === 'wall' || t === 'camera_mount';
}

function numToHex(num: number): string {
  return `#${num.toString(16).padStart(6, '0')}`;
}

export class MapView {
  private readonly bakedMapImage: Phaser.GameObjects.Image;
  private readonly dynamicGraphics: Phaser.GameObjects.Graphics;
  private readonly collectibleSprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly vaultDots: Phaser.GameObjects.Arc[] = [];
  private vaultSprite: Phaser.GameObjects.Image | null = null;
  private vaultGlowRing: Phaser.GameObjects.Arc | null = null;
  private exitBeacon: Phaser.GameObjects.Arc | null = null;

  constructor(private readonly scene: Phaser.Scene, world: World) {
    this.bakedMapImage = this.createBakedMapSprite(world);
    this.dynamicGraphics = scene.add.graphics().setDepth(2);
    this.initEntities(world);
  }

  private drawFloorTileCtx(
    ctx: CanvasRenderingContext2D,
    theme: EnvironmentTheme,
    tx: number,
    ty: number,
    px: number,
    py: number,
    s: number,
    h: number,
  ): void {
    const checker = (tx + ty) % 2 === 0;
    const baseHex = checker ? theme.floorHex : numToHex(theme.floorAltNum);
    const altHex = checker ? numToHex(theme.floorAltNum) : theme.floorHex;

    const grad = ctx.createLinearGradient(px, py, px + s, py + s);
    grad.addColorStop(0, baseHex);
    grad.addColorStop(1, altHex);
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, s, s);

    if (theme.id === 'pawnshop_wood') {
      const plankH = s / 4;
      for (let i = 0; i < 4; i++) {
        const tone = (i + tx) % 2 === 0 ? numToHex(theme.floorAltNum) : theme.floorHex;
        const pGrad = ctx.createLinearGradient(px, py + i * plankH, px, py + (i + 1) * plankH);
        pGrad.addColorStop(0, tone);
        pGrad.addColorStop(0.5, i % 2 === 0 ? '#29201D' : '#1E1716');
        pGrad.addColorStop(1, '#120D0C');
        ctx.fillStyle = pGrad;
        ctx.fillRect(px, py + i * plankH, s, plankH);

        ctx.strokeStyle = 'rgba(7, 5, 5, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py + i * plankH);
        ctx.lineTo(px + s, py + i * plankH);
        ctx.stroke();

        const jointX = px + (((tx * 23 + i * 31) % 68) + 14) * (s / 96);
        ctx.beginPath();
        ctx.moveTo(jointX, py + i * plankH);
        ctx.lineTo(jointX, py + (i + 1) * plankH);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(212, 160, 102, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + s * 0.1, py + s * (0.2 + h * 0.6));
      ctx.lineTo(px + s * 0.85, py + s * (0.2 + h * 0.6));
      ctx.stroke();
    } else if (theme.id === 'warehouse_rust') {
      // Industrial poured concrete slab with bevel seam and occasional drain grate
      ctx.strokeStyle = 'rgba(7, 10, 16, 0.75)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(px + 0.9, py + 0.9, s - 1.8, s - 1.8);

      ctx.strokeStyle = 'rgba(130, 150, 180, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + 3, py + 3);
      ctx.lineTo(px + s - 3, py + 3);
      ctx.moveTo(px + 3, py + 3);
      ctx.lineTo(px + 3, py + s - 3);
      ctx.stroke();

      if (h > 0.78) {
        const pad = s * 0.28;
        ctx.fillStyle = 'rgba(6, 9, 15, 0.65)';
        ctx.fillRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
        ctx.strokeStyle = 'rgba(184, 98, 70, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(px + pad, py + pad, s - pad * 2, s - pad * 2);
        for (let gx = px + pad + 6; gx <= px + s - pad - 6; gx += 7) {
          ctx.beginPath();
          ctx.moveTo(gx, py + pad + 4);
          ctx.lineTo(gx, py + s - pad - 4);
          ctx.stroke();
        }
      } else if (h < 0.24) {
        const scuff = ctx.createRadialGradient(
          px + s * 0.45,
          py + s * 0.52,
          2,
          px + s * 0.45,
          py + s * 0.52,
          s * 0.26,
        );
        scuff.addColorStop(0, 'rgba(6, 8, 14, 0.34)');
        scuff.addColorStop(1, 'rgba(6, 8, 14, 0)');
        ctx.fillStyle = scuff;
        ctx.fillRect(px, py, s, s);
      }
    } else if (theme.id === 'museum_marble') {
      // Honed dark marble tiles with glossy stone reflection & veining
      ctx.strokeStyle = 'rgba(7, 10, 18, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(px + 0.9, py + 0.9, s - 1.8, s - 1.8);

      ctx.strokeStyle = 'rgba(209, 188, 130, 0.1)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px + 5, py + 5, s - 10, s - 10);

      // Subtle diagonal stone veins
      ctx.strokeStyle = checker ? 'rgba(195, 215, 240, 0.1)' : 'rgba(209, 188, 130, 0.08)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (checker) {
        ctx.moveTo(px + s * 0.1, py + s * (0.2 + h * 0.2));
        ctx.quadraticCurveTo(px + s * 0.52, py + s * 0.45, px + s * 0.88, py + s * 0.82);
      } else {
        ctx.moveTo(px + s * 0.85, py + s * 0.14);
        ctx.quadraticCurveTo(px + s * 0.44, py + s * 0.54, px + s * 0.14, py + s * 0.86);
      }
      ctx.stroke();

      // Soft satin marble sheen
      const sheen = ctx.createRadialGradient(px + s * 0.32, py + s * 0.32, 2, px + s * 0.45, py + s * 0.45, s * 0.6);
      sheen.addColorStop(0, 'rgba(220, 234, 255, 0.05)');
      sheen.addColorStop(1, 'rgba(220, 234, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(px, py, s, s);
    } else if (theme.id === 'lab_cold') {
      ctx.strokeStyle = 'rgba(7, 13, 24, 0.76)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(px + 0.9, py + 0.9, s - 1.8, s - 1.8);

      ctx.strokeStyle = 'rgba(84, 174, 255, 0.11)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + s * 0.5, py + 5);
      ctx.lineTo(px + s * 0.5, py + s - 5);
      ctx.moveTo(px + 5, py + s * 0.5);
      ctx.lineTo(px + s - 5, py + s * 0.5);
      ctx.stroke();

      ctx.fillStyle = 'rgba(130, 198, 255, 0.24)';
      for (const [rx, ry] of [[8, 8], [s - 8, 8], [8, s - 8], [s - 8, s - 8]]) {
        ctx.beginPath();
        ctx.arc(px + rx, py + ry, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // High-security bank vault brushed titanium deck plates
      ctx.strokeStyle = 'rgba(5, 8, 15, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, s - 2, s - 2);

      // Machined bevel border
      ctx.strokeStyle = 'rgba(120, 155, 205, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(px + 5, py + 5, s - 10, s - 10);

      // Brushed metal diagonal luster
      const brushed = ctx.createLinearGradient(px, py, px + s, py + s);
      brushed.addColorStop(0, 'rgba(200, 225, 255, 0.04)');
      brushed.addColorStop(0.5, 'rgba(200, 225, 255, 0)');
      brushed.addColorStop(1, 'rgba(5, 9, 18, 0.12)');
      ctx.fillStyle = brushed;
      ctx.fillRect(px + 6, py + 6, s - 12, s - 12);

      // Corner hex rivets
      ctx.fillStyle = 'rgba(128, 158, 202, 0.34)';
      for (const [rx, ry] of [[10, 10], [s - 10, 10], [10, s - 10], [s - 10, s - 10]]) {
        ctx.beginPath();
        ctx.arc(px + rx, py + ry, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private createBakedMapSprite(world: World): Phaser.GameObjects.Image {
    const { grid } = world;
    const theme = resolveEnvironmentTheme(world.level.environment);
    const maxDim = Math.max(grid.width, grid.height);
    const scaleFactor = maxDim > 38 ? 1 : 2;
    const s = TILE_SIZE * scaleFactor;
    const canvasW = grid.width * s;
    const canvasH = grid.height * s;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to acquire 2D context for MapView');
    }

    // Pass 1: Detailed material floor tiles & feathered dark shadow alcoves
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const tile = grid.getTile(x, y);
        if (tile === 'wall' || tile === 'camera_mount') continue;

        const px = x * s;
        const py = y * s;
        const h = tileHash(x, y);
        this.drawFloorTileCtx(ctx, theme, x, y, px, py, s, h);

        if (tile === 'shadow') {
          const alcove = ctx.createRadialGradient(
            px + s * 0.5,
            py + s * 0.5,
            s * 0.12,
            px + s * 0.5,
            py + s * 0.5,
            s * 0.72,
          );
          alcove.addColorStop(0, 'rgba(2, 4, 10, 0.86)');
          alcove.addColorStop(0.65, 'rgba(3, 6, 14, 0.72)');
          alcove.addColorStop(1, 'rgba(4, 8, 18, 0.45)');
          ctx.fillStyle = alcove;
          ctx.fillRect(px, py, s, s);

          // Crisp blueprint stealth zone corner brackets
          ctx.strokeStyle = 'rgba(53, 224, 194, 0.24)';
          ctx.lineWidth = 1.6;
          const b = s * 0.18;
          const m = s * 0.08;
          ctx.beginPath();
          ctx.moveTo(px + m, py + m + b);
          ctx.lineTo(px + m, py + m);
          ctx.lineTo(px + m + b, py + m);
          ctx.moveTo(px + s - m - b, py + m);
          ctx.lineTo(px + s - m, py + m);
          ctx.lineTo(px + s - m, py + m + b);
          ctx.moveTo(px + m, py + s - m - b);
          ctx.lineTo(px + m, py + s - m);
          ctx.lineTo(px + m + b, py + s - m);
          ctx.moveTo(px + s - m - b, py + s - m);
          ctx.lineTo(px + s - m, py + s - m);
          ctx.lineTo(px + s - m, py + s - m - b);
          ctx.stroke();
        }
      }
    }

    // Pass 2: Ambient architectural light pools (terminals, vault, exit)
    const addLightPool = (wx: number, wy: number, radiusTiles: number, rgbaInner: string) => {
      const cx = wx * s;
      const cy = wy * s;
      const r = radiusTiles * s;
      const glow = ctx.createRadialGradient(cx, cy, s * 0.15, cx, cy, r);
      glow.addColorStop(0, rgbaInner);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    };

    addLightPool(world.vault.x, world.vault.y, 2.8, 'rgba(242, 201, 76, 0.12)');
    addLightPool(world.mission.exitX, world.mission.exitY, 2.2, 'rgba(53, 224, 194, 0.11)');
    for (const t of world.terminals) {
      addLightPool(t.x, t.y, 1.8, 'rgba(53, 224, 194, 0.1)');
    }

    // Pass 3: Silky-smooth gradient cast wall shadows onto neighboring floor tiles
    const shadowDepth = s * 0.34;
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const tile = grid.getTile(x, y);
        if (tile === 'wall' || tile === 'camera_mount') continue;

        const px = x * s;
        const py = y * s;
        const wallN = isWallAt(world, x, y - 1);
        const wallW = isWallAt(world, x - 1, y);
        const wallS = isWallAt(world, x, y + 1);
        const wallE = isWallAt(world, x + 1, y);

        if (wallN) {
          const gN = ctx.createLinearGradient(px, py, px, py + shadowDepth);
          gN.addColorStop(0, 'rgba(2, 5, 12, 0.68)');
          gN.addColorStop(0.45, 'rgba(2, 5, 12, 0.28)');
          gN.addColorStop(1, 'rgba(2, 5, 12, 0)');
          ctx.fillStyle = gN;
          ctx.fillRect(px, py, s, shadowDepth);
        }
        if (wallW) {
          const gW = ctx.createLinearGradient(px, py, px + shadowDepth * 0.85, py);
          gW.addColorStop(0, 'rgba(2, 5, 12, 0.56)');
          gW.addColorStop(0.5, 'rgba(2, 5, 12, 0.2)');
          gW.addColorStop(1, 'rgba(2, 5, 12, 0)');
          ctx.fillStyle = gW;
          ctx.fillRect(px, py, shadowDepth * 0.85, s);
        }
        if (wallS) {
          const gS = ctx.createLinearGradient(px, py + s, px, py + s - s * 0.14);
          gS.addColorStop(0, 'rgba(2, 5, 12, 0.36)');
          gS.addColorStop(1, 'rgba(2, 5, 12, 0)');
          ctx.fillStyle = gS;
          ctx.fillRect(px, py + s - s * 0.14, s, s * 0.14);
        }
        if (wallE) {
          const gE = ctx.createLinearGradient(px + s, py, px + s - s * 0.12, py);
          gE.addColorStop(0, 'rgba(2, 5, 12, 0.3)');
          gE.addColorStop(1, 'rgba(2, 5, 12, 0)');
          ctx.fillStyle = gE;
          ctx.fillRect(px + s - s * 0.12, py, s * 0.12, s);
        }

        if (theme.id === 'museum_marble' && (wallN || wallS)) {
          ctx.strokeStyle = 'rgba(209, 188, 130, 0.28)';
          ctx.lineWidth = 1.6;
          if (wallN) {
            ctx.beginPath();
            ctx.moveTo(px + 2, py + s * 0.12);
            ctx.lineTo(px + s - 2, py + s * 0.12);
            ctx.stroke();
          }
          if (wallS) {
            ctx.beginPath();
            ctx.moveTo(px + 2, py + s * 0.88);
            ctx.lineTo(px + s - 2, py + s * 0.88);
            ctx.stroke();
          }
        }
      }
    }

    // Pass 4: Seamless 2.5D architectural raised walls
    const wallBaseHex = theme.wallHex;
    const wallTopHex = numToHex(theme.wallTopNum);
    const trimHex = numToHex(theme.trimNum);

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const tile = grid.getTile(x, y);
        if (tile !== 'wall' && tile !== 'camera_mount') continue;

        const px = x * s;
        const py = y * s;
        const nWall = isWallAt(world, x, y - 1);
        const sWall = isWallAt(world, x, y + 1);
        const wWall = isWallAt(world, x - 1, y);
        const eWall = isWallAt(world, x + 1, y);

        // Outer structural base
        ctx.fillStyle = wallBaseHex;
        ctx.fillRect(px, py, s, s);

        // Raised beveled architectural roof cap
        const insetN = nWall ? 0 : s * 0.08;
        const insetS = sWall ? 0 : s * 0.12;
        const insetW = wWall ? 0 : s * 0.08;
        const insetE = eWall ? 0 : s * 0.08;

        const capGrad = ctx.createLinearGradient(px, py, px + s, py + s);
        capGrad.addColorStop(0, wallTopHex);
        capGrad.addColorStop(1, wallBaseHex);
        ctx.fillStyle = capGrad;
        ctx.fillRect(px + insetW, py + insetN, s - insetW - insetE, s - insetN - insetS);

        // Subtle concrete/steel seam inside connected walls
        ctx.strokeStyle = 'rgba(5, 8, 15, 0.32)';
        ctx.lineWidth = 1.4;
        if (nWall && wWall) {
          ctx.beginPath();
          ctx.moveTo(px, py + s * 0.5);
          ctx.lineTo(px + s, py + s * 0.5);
          ctx.stroke();
        }

        // Exposed baseboard lip & crisp top-left architectural highlight
        if (!sWall) {
          ctx.fillStyle = trimHex;
          ctx.fillRect(px + insetW, py + s - s * 0.12, s - insetW - insetE, s * 0.08);
          ctx.strokeStyle = '#04070D';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(px, py + s - 1);
          ctx.lineTo(px + s, py + s - 1);
          ctx.stroke();
        }
        if (!nWall) {
          ctx.strokeStyle = theme.accentStrokeHex;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + insetW, py + insetN);
          ctx.lineTo(px + s - insetE, py + insetN);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        if (!wWall) {
          ctx.strokeStyle = theme.accentStrokeHex;
          ctx.globalAlpha = 0.32;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + insetW, py + insetN);
          ctx.lineTo(px + insetW, py + s - insetS);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        if (!eWall) {
          ctx.strokeStyle = '#04070D';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(px + s - 1, py);
          ctx.lineTo(px + s - 1, py + s);
          ctx.stroke();
        }

        if (tile === 'camera_mount') {
          ctx.fillStyle = '#0B121F';
          ctx.beginPath();
          ctx.roundRect(px + s * 0.28, py + s * 0.28, s * 0.44, s * 0.44, 5);
          ctx.fill();
          ctx.strokeStyle = PALETTE.accentHex;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }
    }

    // Pass 5: Grounded floor pads (Start pad, Checkpoints, Collectible pedestals, Exit hatch)
    const sx = world.player.x * s;
    const sy = world.player.y * s;
    ctx.fillStyle = 'rgba(12, 24, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(sx - s * 0.34, sy - s * 0.34, s * 0.68, s * 0.68, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(53, 224, 194, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    for (const cp of world.mission.checkpoints) {
      const cpx = cp.x * s;
      const cpy = cp.y * s;
      ctx.fillStyle = 'rgba(10, 22, 38, 0.85)';
      ctx.beginPath();
      ctx.arc(cpx, cpy, s * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(53, 224, 194, 0.58)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(53, 224, 194, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cpx, cpy, s * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const item of world.collectibles) {
      const ix = item.x * s;
      const iy = item.y * s;
      ctx.fillStyle = 'rgba(8, 14, 24, 0.55)';
      ctx.beginPath();
      ctx.arc(ix, iy, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle =
        item.kind === 'loot' ? 'rgba(242, 201, 76, 0.32)' : 'rgba(126, 156, 202, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Armored Exit Extraction Hatch
    const ex = world.mission.exitX * s;
    const ey = world.mission.exitY * s;
    ctx.fillStyle = '#09131F';
    ctx.beginPath();
    ctx.roundRect(ex - s * 0.42, ey - s * 0.42, s * 0.84, s * 0.84, 7);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(98, 128, 171, 0.45)';
    ctx.lineWidth = 2;
    for (let gx = ex - s * 0.24; gx <= ex + s * 0.24; gx += s * 0.12) {
      ctx.beginPath();
      ctx.moveTo(gx, ey - s * 0.28);
      ctx.lineTo(gx, ey + s * 0.28);
      ctx.stroke();
    }

    if (this.scene.textures.exists(BAKED_MAP_TEXTURE_KEY)) {
      this.scene.textures.remove(BAKED_MAP_TEXTURE_KEY);
    }
    this.scene.textures.addCanvas(BAKED_MAP_TEXTURE_KEY, canvas);

    const img = this.scene.add
      .image(0, 0, BAKED_MAP_TEXTURE_KEY)
      .setOrigin(0, 0)
      .setScale(1 / scaleFactor)
      .setDepth(1);

    this.exitBeacon = this.scene.add
      .circle(world.mission.exitX * TILE_SIZE, world.mission.exitY * TILE_SIZE, 8, PALETTE.accentNum, 0.55)
      .setDepth(2);

    return img;
  }

  private initEntities(world: World): void {
    for (const c of world.closets) {
      this.scene.add
        .image(c.x * TILE_SIZE, c.y * TILE_SIZE, 'closet_locker')
        .setScale(0.54)
        .setDepth(2);
    }

    for (const t of world.terminals) {
      this.scene.add
        .image(t.x * TILE_SIZE, t.y * TILE_SIZE, 'terminal_unit')
        .setScale(0.54)
        .setDepth(2);
    }

    const v = world.vault;
    this.vaultGlowRing = this.scene.add
      .circle(v.x * TILE_SIZE, v.y * TILE_SIZE, 23, PALETTE.accentNum, 0)
      .setStrokeStyle(2, PALETTE.accentNum, 0)
      .setDepth(2);
    this.vaultSprite = this.scene.add
      .image(v.x * TILE_SIZE, v.y * TILE_SIZE, 'vault_door')
      .setScale(0.54)
      .setDepth(3);
    for (let i = 0; i < v.stages.length; i++) {
      const offsetX = (i - (v.stages.length - 1) / 2) * 10;
      const dot = this.scene.add
        .circle(v.x * TILE_SIZE + offsetX, v.y * TILE_SIZE + 21, 3.2, PALETTE.warningNum, 1)
        .setStrokeStyle(1, 0x070b14, 0.9)
        .setDepth(4);
      this.vaultDots.push(dot);
    }

    for (const item of world.collectibles) {
      const key =
        item.kind === 'key_red'
          ? 'key_red'
          : item.kind === 'key_blue'
            ? 'key_blue'
            : item.kind === 'note'
              ? 'note_pad'
              : 'loot_gem';
      const spr = this.scene.add
        .image(item.x * TILE_SIZE, item.y * TILE_SIZE, key)
        .setScale(0.54)
        .setDepth(4);
      this.collectibleSprites.set(item.id, spr);
    }
  }

  public sync(world: World, reducedMotion: boolean): void {
    const dg = this.dynamicGraphics;
    dg.clear();

    // Corridor-oriented armored bulkhead security doors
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

      const wallsLeftRight = isWallAt(world, d.tileX - 1, d.tileY) || isWallAt(world, d.tileX + 1, d.tileY);

      if (wallsLeftRight) {
        dg.fillStyle(0x060a12, 0.82);
        dg.fillRect(px + 2, py + 21, TILE_SIZE - 4, 6);
        dg.fillStyle(0x36496b, 1);
        dg.fillRect(px, py + 15, 5, 18);
        dg.fillRect(px + TILE_SIZE - 5, py + 15, 5, 18);

        if (d.open) {
          dg.fillStyle(0x1b2940, 0.95);
          dg.fillRect(px + 3, py + 17, 7, 14);
          dg.fillRect(px + TILE_SIZE - 10, py + 17, 7, 14);
          dg.lineStyle(1.5, PALETTE.accentNum, 0.72);
          dg.strokeRect(px + 3, py + 17, 7, 14);
          dg.strokeRect(px + TILE_SIZE - 10, py + 17, 7, 14);
        } else {
          dg.fillStyle(0x04070e, 0.55);
          dg.fillRect(px + 4, py + 20, TILE_SIZE - 8, 16);

          dg.fillStyle(0x1f2e47, 1);
          dg.fillRect(px + 4, py + 16, TILE_SIZE - 8, 16);
          dg.lineStyle(1.8, 0x5c76a3, 0.9);
          dg.strokeRect(px + 4, py + 16, TILE_SIZE - 8, 16);

          dg.lineStyle(2, 0x090e18, 1);
          dg.beginPath();
          dg.moveTo(px + TILE_SIZE * 0.5, py + 16);
          dg.lineTo(px + TILE_SIZE * 0.5, py + 32);
          dg.strokePath();

          dg.fillStyle(color, 0.88);
          dg.fillRect(px + 8, py + 22, TILE_SIZE - 16, 3.5);
          dg.fillStyle(color, 1);
          dg.fillCircle(px + TILE_SIZE * 0.5, py + 24, 3.5);
        }
      } else {
        dg.fillStyle(0x060a12, 0.82);
        dg.fillRect(px + 21, py + 2, 6, TILE_SIZE - 4);
        dg.fillStyle(0x36496b, 1);
        dg.fillRect(px + 15, py, 18, 5);
        dg.fillRect(px + 15, py + TILE_SIZE - 5, 18, 5);

        if (d.open) {
          dg.fillStyle(0x1b2940, 0.95);
          dg.fillRect(px + 17, py + 3, 14, 7);
          dg.fillRect(px + 17, py + TILE_SIZE - 10, 14, 7);
          dg.lineStyle(1.5, PALETTE.accentNum, 0.72);
          dg.strokeRect(px + 17, py + 3, 14, 7);
          dg.strokeRect(px + 17, py + TILE_SIZE - 10, 14, 7);
        } else {
          dg.fillStyle(0x04070e, 0.55);
          dg.fillRect(px + 18, py + 6, 16, TILE_SIZE - 8);

          dg.fillStyle(0x1f2e47, 1);
          dg.fillRect(px + 16, py + 4, 16, TILE_SIZE - 8);
          dg.lineStyle(1.8, 0x5c76a3, 0.9);
          dg.strokeRect(px + 16, py + 4, 16, TILE_SIZE - 8);

          dg.lineStyle(2, 0x090e18, 1);
          dg.beginPath();
          dg.moveTo(px + 16, py + TILE_SIZE * 0.5);
          dg.lineTo(px + 32, py + TILE_SIZE * 0.5);
          dg.strokePath();

          dg.fillStyle(color, 0.88);
          dg.fillRect(px + 22, py + 8, 3.5, TILE_SIZE - 16);
          dg.fillStyle(color, 1);
          dg.fillCircle(px + 24, py + TILE_SIZE * 0.5, 3.5);
        }
      }
    }

    for (const t of world.terminals) {
      const tx = t.tileX * TILE_SIZE + TILE_SIZE * 0.5;
      const ty = t.tileY * TILE_SIZE + 8;
      const col = t.hacked ? PALETTE.accentNum : t.lockoutTimer > 0 ? PALETTE.dangerNum : PALETTE.warningNum;
      dg.fillStyle(col, 0.25);
      dg.fillCircle(tx, ty, 6.5);
      dg.fillStyle(col, 1);
      dg.fillCircle(tx, ty, 3.2);
    }

    for (let i = 0; i < this.vaultDots.length; i++) {
      this.vaultDots[i].setFillStyle(
        i < world.vault.completedStages ? PALETTE.accentNum : PALETTE.warningNum,
      );
    }
    if (this.vaultGlowRing && world.vault.opened) {
      this.vaultGlowRing.setFillStyle(PALETTE.accentNum, 0.22);
      this.vaultGlowRing.setStrokeStyle(2.5, PALETTE.accentNum, 0.9);
      if (this.vaultSprite && !reducedMotion) {
        this.vaultSprite.setRotation(0.35);
      }
    }

    const bobOffset = reducedMotion ? 0 : Math.sin(world.simTime * 4) * 2.2;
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
      this.exitBeacon.setFillStyle(exitReady ? PALETTE.accentNum : PALETTE.textNum, exitReady ? 0.9 : 0.22);
      if (!reducedMotion && exitReady) {
        const scale = 1 + Math.sin(world.simTime * 6) * 0.22;
        this.exitBeacon.setScale(scale);
      } else {
        this.exitBeacon.setScale(1);
      }
    }
  }

  public destroy(): void {
    this.bakedMapImage.destroy();
    this.dynamicGraphics.destroy();
    this.collectibleSprites.clear();
    this.vaultGlowRing?.destroy();
    this.exitBeacon?.destroy();
  }
}
