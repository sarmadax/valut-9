import Phaser from 'phaser';
import { ASSET_MANIFEST } from '../../assets/manifest';

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for BlueprintTextures');
  }
  return { canvas, ctx };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawRealisticArm(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  elbowX: number,
  elbowY: number,
  handX: number,
  handY: number,
  sleeveDark: string,
  sleeveLight: string,
  gloveOrSkin: string,
  sleeveWidth = 9,
): void {
  // Sleeve drop shadow
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(4, 8, 16, 0.45)';
  ctx.lineWidth = sleeveWidth + 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 2);
  ctx.lineTo(elbowX, elbowY + 2);
  ctx.lineTo(handX, handY + 2);
  ctx.stroke();

  // Main contoured sleeve
  const grad = ctx.createLinearGradient(x0, y0 - 8, handX, handY + 8);
  grad.addColorStop(0, sleeveLight);
  grad.addColorStop(1, sleeveDark);
  ctx.strokeStyle = grad;
  ctx.lineWidth = sleeveWidth;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Sleeve fold highlight
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0 + 1, y0 - 1.5);
  ctx.lineTo(elbowX + 1, elbowY - 1.5);
  ctx.stroke();

  // Cuff ring
  ctx.strokeStyle = '#090F1A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(handX - 2, handY - 3);
  ctx.lineTo(handX - 2, handY + 3);
  ctx.stroke();

  // Hand / Glove
  ctx.fillStyle = gloveOrSkin;
  ctx.beginPath();
  ctx.ellipse(handX + 2.5, handY, 4.6, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawPlayerTorso(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Forward bent stealth arms (left arm forward guard, right arm poised near belt)
  drawRealisticArm(
    ctx,
    cx + 1,
    cy - 22,
    cx + 14,
    cy - 23,
    cx + 25,
    cy - 13,
    '#101B2E',
    '#243652',
    '#1A2230',
    8.5,
  );
  drawRealisticArm(
    ctx,
    cx + 1,
    cy + 22,
    cx + 13,
    cy + 23,
    cx + 22,
    cy + 14,
    '#101B2E',
    '#243652',
    '#1A2230',
    8.5,
  );

  // Tactical matte canvas backpack (offset behind shoulders -X)
  const packGrad = ctx.createLinearGradient(cx - 32, cy - 17, cx - 10, cy + 17);
  packGrad.addColorStop(0, '#27354D');
  packGrad.addColorStop(0.6, '#152033');
  packGrad.addColorStop(1, '#0C1320');
  drawRoundedRect(ctx, cx - 30, cy - 17, 19, 34, 6);
  ctx.fillStyle = packGrad;
  ctx.fill();
  ctx.strokeStyle = '#070B14';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Backpack top flap seam & dual compression buckles
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 21, cy - 15);
  ctx.lineTo(cx - 21, cy + 15);
  ctx.stroke();

  // Coiled grappling cord clipped to left side of pack
  ctx.strokeStyle = '#35E0C2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx - 25, cy - 11, 3.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8EA2C2';
  ctx.fillRect(cx - 23, cy + 7, 4, 5);
  ctx.fillRect(cx - 23, cy - 12, 4, 5);

  // Sculpted athletic shoulders & stealth parka torso
  const torsoGrad = ctx.createRadialGradient(cx + 2, cy - 8, 3, cx, cy, 29);
  torsoGrad.addColorStop(0, '#2E4366');
  torsoGrad.addColorStop(0.55, '#192740');
  torsoGrad.addColorStop(1, '#0B1220');

  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 22);
  ctx.quadraticCurveTo(cx + 4, cy - 30, cx + 14, cy - 18);
  ctx.quadraticCurveTo(cx + 18, cy, cx + 14, cy + 18);
  ctx.quadraticCurveTo(cx + 4, cy + 30, cx - 12, cy + 22);
  ctx.quadraticCurveTo(cx - 17, cy, cx - 12, cy - 22);
  ctx.closePath();
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.strokeStyle = '#09101D';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Shoulder armor / backpack harness straps + teal biometric trim
  ctx.strokeStyle = '#0E1728';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy - 12);
  ctx.lineTo(cx + 10, cy - 16);
  ctx.moveTo(cx - 13, cy + 12);
  ctx.lineTo(cx + 10, cy + 16);
  ctx.stroke();

  // Subtle fabric fold lines across upper back
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.14)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy - 18);
  ctx.quadraticCurveTo(cx + 1, cy - 11, cx - 2, cy - 3);
  ctx.moveTo(cx - 7, cy + 18);
  ctx.quadraticCurveTo(cx + 1, cy + 11, cx - 2, cy + 3);
  ctx.stroke();

  // Signature operative teal collar seam
  ctx.strokeStyle = '#35E0C2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + 4, cy, 13.5, -Math.PI * 0.68, Math.PI * 0.68);
  ctx.stroke();
}

function drawPlayerHead(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // Soft neck shadow beneath hood
  ctx.fillStyle = 'rgba(4, 8, 16, 0.5)';
  ctx.beginPath();
  ctx.arc(cx + 1, cy + 2, 16, 0, Math.PI * 2);
  ctx.fill();

  // Outer sculpted hood silhouette pointing +X subtly
  const hoodGrad = ctx.createRadialGradient(cx + 2, cy - 6, 2, cx, cy, 18);
  hoodGrad.addColorStop(0, '#334B70');
  hoodGrad.addColorStop(0.55, '#19263D');
  hoodGrad.addColorStop(1, '#09101C');

  ctx.beginPath();
  ctx.moveTo(cx - 15, cy - 7);
  ctx.quadraticCurveTo(cx - 13, cy - 17, cx + 2, cy - 15.5);
  ctx.quadraticCurveTo(cx + 16, cy - 13, cx + 17, cy);
  ctx.quadraticCurveTo(cx + 16, cy + 13, cx + 2, cy + 15.5);
  ctx.quadraticCurveTo(cx - 13, cy + 17, cx - 15, cy + 7);
  ctx.quadraticCurveTo(cx - 18, cy, cx - 15, cy - 7);
  ctx.closePath();
  ctx.fillStyle = hoodGrad;
  ctx.fill();
  ctx.strokeStyle = '#070C16';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Hood crown crease & teal piping highlight
  ctx.strokeStyle = 'rgba(53, 224, 194, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 11);
  ctx.quadraticCurveTo(cx + 3, cy - 15, cx + 14, cy - 6);
  ctx.moveTo(cx - 11, cy + 11);
  ctx.quadraticCurveTo(cx + 3, cy + 15, cx + 14, cy + 6);
  ctx.stroke();

  // Recessed face mask & nose bridge inside hood opening
  ctx.fillStyle = '#080D18';
  ctx.beginPath();
  ctx.ellipse(cx + 10, cy, 5.5, 9.5, 0, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.fill();

  // Dual glowing stealth optic lenses
  ctx.fillStyle = '#35E0C2';
  drawRoundedRect(ctx, cx + 11, cy - 7, 4.5, 5.2, 1.5);
  ctx.fill();
  drawRoundedRect(ctx, cx + 11, cy + 1.8, 4.5, 5.2, 1.5);
  ctx.fill();

  // Specular highlights on lenses
  ctx.fillStyle = '#E8EEF7';
  ctx.fillRect(cx + 13, cy - 5.8, 1.6, 2);
  ctx.fillRect(cx + 13, cy + 3, 1.6, 2);

  // Rear hood drawstring fold
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.2)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy - 3);
  ctx.lineTo(cx - 8, cy);
  ctx.lineTo(cx - 13, cy + 3);
  ctx.stroke();
}

function drawGuardTorso(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  isChief: boolean,
): void {
  const coatLight = isChief ? '#4A3656' : '#314466';
  const coatDark = isChief ? '#1D1426' : '#162238';
  const skinCol = '#C8987B';

  // Left arm swinging slightly back/out
  drawRealisticArm(
    ctx,
    cx - 2,
    cy - 24,
    cx + 8,
    cy - 26,
    cx + 16,
    cy - 20,
    coatDark,
    coatLight,
    skinCol,
    9.5,
  );

  // Right arm extending forward holding heavy tactical flashlight
  drawRealisticArm(
    ctx,
    cx,
    cy + 23,
    cx + 13,
    cy + 25,
    cx + 24,
    cy + 18,
    coatDark,
    coatLight,
    skinCol,
    9.5,
  );

  // Cylindrical aluminum flashlight gripped in right hand
  ctx.save();
  ctx.translate(cx + 27, cy + 17);
  ctx.rotate(-0.14);
  const torchGrad = ctx.createLinearGradient(-8, -3, 10, 3);
  torchGrad.addColorStop(0, '#2C384E');
  torchGrad.addColorStop(0.5, '#8DA0BE');
  torchGrad.addColorStop(1, '#3D4B63');
  drawRoundedRect(ctx, -7, -3.4, 15, 6.8, 2);
  ctx.fillStyle = torchGrad;
  ctx.fill();
  ctx.strokeStyle = '#0A101B';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Bezel & glass lens
  ctx.fillStyle = isChief ? '#FFF2B2' : '#FFE099';
  ctx.fillRect(6.5, -2.8, 3, 5.6);
  ctx.restore();

  // Utility duty belt & rear radio pouch
  drawRoundedRect(ctx, cx - 20, cy - 20, 14, 40, 5);
  ctx.fillStyle = '#0F1624';
  ctx.fill();
  ctx.strokeStyle = '#2B3A55';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Broad contoured jacket shoulders & Kevlar tactical vest
  const bodyGrad = ctx.createRadialGradient(cx + 3, cy - 8, 4, cx, cy, 32);
  bodyGrad.addColorStop(0, coatLight);
  bodyGrad.addColorStop(0.6, coatDark);
  bodyGrad.addColorStop(1, '#0C121E');

  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 24);
  ctx.quadraticCurveTo(cx + 4, cy - 33, cx + 16, cy - 20);
  ctx.quadraticCurveTo(cx + 21, cy, cx + 16, cy + 20);
  ctx.quadraticCurveTo(cx + 4, cy + 33, cx - 14, cy + 24);
  ctx.quadraticCurveTo(cx - 19, cy, cx - 14, cy - 24);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#080D17';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Ballistic vest back/shoulder panels
  drawRoundedRect(ctx, cx - 10, cy - 16, 20, 32, 6);
  ctx.fillStyle = isChief ? 'rgba(24, 18, 34, 0.72)' : 'rgba(15, 25, 42, 0.72)';
  ctx.fill();
  ctx.strokeStyle = isChief ? '#F2C94C' : '#566E96';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Epaulets / shoulder rank tabs
  if (isChief) {
    ctx.fillStyle = '#F2C94C';
    drawRoundedRect(ctx, cx - 4, cy - 23, 11, 5.5, 2);
    ctx.fill();
    drawRoundedRect(ctx, cx - 4, cy + 17.5, 11, 5.5, 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#6C84AB';
    drawRoundedRect(ctx, cx - 3, cy - 22, 9, 4.2, 1.5);
    ctx.fill();
    drawRoundedRect(ctx, cx - 3, cy + 17.8, 9, 4.2, 1.5);
    ctx.fill();
  }

  // Left-shoulder clipped radio unit + short stub antenna
  ctx.fillStyle = '#111926';
  ctx.strokeStyle = '#FFB020';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, cx - 6, cy - 15, 7, 5, 1.2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#8EA2C2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 14);
  ctx.lineTo(cx - 15, cy - 21);
  ctx.stroke();
}

function drawGuardHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  isChief: boolean,
): void {
  // Drop shadow on shoulders
  ctx.fillStyle = 'rgba(4, 8, 16, 0.5)';
  ctx.beginPath();
  ctx.arc(cx + 1, cy + 2.5, 16, 0, Math.PI * 2);
  ctx.fill();

  // Realistic ears & neck/jaw skin visible beneath cap
  const skinGrad = ctx.createRadialGradient(cx + 4, cy - 2, 2, cx + 2, cy, 14);
  skinGrad.addColorStop(0, '#DFB396');
  skinGrad.addColorStop(1, '#9E6E52');

  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy - 13.5, 3, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 2, cy + 13.5, 3, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + 2, cy, 13, 0, Math.PI * 2);
  ctx.fill();

  // Cropped hair along nape/back of head (-X)
  ctx.fillStyle = isChief ? '#3E3A3C' : '#1E1B1E';
  ctx.beginPath();
  ctx.arc(cx - 1, cy, 13.6, Math.PI * 0.52, Math.PI * 1.48);
  ctx.fill();

  // Curved rigid security cap brim facing +X
  const brimGrad = ctx.createLinearGradient(cx + 8, cy, cx + 23, cy);
  brimGrad.addColorStop(0, '#0C121D');
  brimGrad.addColorStop(0.6, '#1E2A3F');
  brimGrad.addColorStop(1, '#090E17');

  ctx.beginPath();
  ctx.moveTo(cx + 7, cy - 12.5);
  ctx.quadraticCurveTo(cx + 24, cy - 9.5, cx + 24, cy);
  ctx.quadraticCurveTo(cx + 24, cy + 9.5, cx + 7, cy + 12.5);
  ctx.closePath();
  ctx.fillStyle = brimGrad;
  ctx.fill();
  ctx.strokeStyle = isChief ? '#F2C94C' : '#6F88B2';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Cap dome crown
  const capGrad = ctx.createRadialGradient(cx - 2, cy - 5, 2, cx, cy, 16);
  capGrad.addColorStop(0, isChief ? '#4A3656' : '#354A6E');
  capGrad.addColorStop(0.7, isChief ? '#23182E' : '#18243A');
  capGrad.addColorStop(1, '#0B111C');

  ctx.beginPath();
  ctx.ellipse(cx - 1, cy, 14.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = capGrad;
  ctx.fill();
  ctx.strokeStyle = isChief ? '#F2C94C' : '#96ACC9';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top cap stitch & crest badge
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy);
  ctx.lineTo(cx + 12, cy);
  ctx.stroke();

  // Metallic crest emblem on front of cap
  ctx.fillStyle = isChief ? '#F2C94C' : '#C8D8EE';
  ctx.beginPath();
  ctx.arc(cx + 9.5, cy, isChief ? 3.5 : 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawTexture(key: string, width: number, height: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(width, height);
  const cx = width / 2;
  const cy = height / 2;

  if (key === 'char_shadow') {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx - 2);
    grad.addColorStop(0, 'rgba(3, 6, 14, 0.65)');
    grad.addColorStop(0.55, 'rgba(3, 6, 14, 0.34)');
    grad.addColorStop(1, 'rgba(3, 6, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (key === 'char_boot') {
    const bootGrad = ctx.createLinearGradient(2, 0, width - 2, 0);
    bootGrad.addColorStop(0, '#090D16');
    bootGrad.addColorStop(0.7, '#1B2536');
    bootGrad.addColorStop(1, '#2C3A52');
    drawRoundedRect(ctx, 2, 3, width - 4, height - 6, 6);
    ctx.fillStyle = bootGrad;
    ctx.fill();
    ctx.strokeStyle = '#05080F';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Toe cap stitch highlight
    ctx.strokeStyle = 'rgba(232, 238, 247, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(width - 9, cy, 5, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  } else if (key === 'flashlight_glow') {
    const beam = ctx.createRadialGradient(8, cy, 2, 48, cy, 48);
    beam.addColorStop(0, 'rgba(255, 245, 200, 0.72)');
    beam.addColorStop(0.35, 'rgba(255, 210, 115, 0.28)');
    beam.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(6, cy - 3);
    ctx.lineTo(width, 2);
    ctx.lineTo(width, height - 2);
    ctx.lineTo(6, cy + 3);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'player_shade') {
    drawPlayerTorso(ctx, cx, cy);
  } else if (key === 'player_head') {
    drawPlayerHead(ctx, cx, cy);
  } else if (key === 'guard_basic' || key === 'guard_chief') {
    drawGuardTorso(ctx, cx, cy, key === 'guard_chief');
  } else if (key === 'guard_head' || key === 'guard_chief_head') {
    drawGuardHead(ctx, cx, cy, key === 'guard_chief_head');
  } else if (key === 'camera_body') {
    ctx.fillStyle = '#192740';
    ctx.strokeStyle = '#E8EEF7';
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 10, cy - 7, 17, 14);
    ctx.strokeRect(cx - 10, cy - 7, 17, 14);
    ctx.fillStyle = '#35E0C2';
    ctx.fillRect(cx + 7, cy - 4, 4, 8);
  } else if (key === 'terminal_unit') {
    ctx.fillStyle = '#112236';
    ctx.strokeStyle = '#35E0C2';
    ctx.lineWidth = 2;
    ctx.fillRect(6, 6, width - 12, height - 12);
    ctx.strokeRect(6, 6, width - 12, height - 12);
    ctx.fillStyle = '#1B3A54';
    ctx.fillRect(10, 10, width - 20, height - 22);
    ctx.strokeStyle = '#35E0C2';
    ctx.beginPath();
    ctx.moveTo(13, 16);
    ctx.lineTo(25, 16);
    ctx.moveTo(13, 21);
    ctx.lineTo(22, 21);
    ctx.stroke();
  } else if (key === 'vault_door') {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#182438';
    ctx.fill();
    ctx.strokeStyle = '#F2C94C';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.strokeStyle = '#E8EEF7';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
      ctx.stroke();
    }
  } else if (key === 'closet_locker') {
    ctx.fillStyle = '#131D2E';
    ctx.strokeStyle = '#5B749F';
    ctx.lineWidth = 2;
    ctx.fillRect(4, 4, width - 8, height - 8);
    ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.strokeStyle = '#3B5278';
    ctx.lineWidth = 1.4;
    for (let y = 11; y <= 31; y += 6) {
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(width - 10, y);
      ctx.stroke();
    }
  } else if (key === 'key_red' || key === 'key_blue') {
    const col = key === 'key_red' ? '#FF4D5E' : '#4DA6FF';
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx - 5, cy, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx + 10, cy + 4);
    ctx.moveTo(cx + 6, cy);
    ctx.lineTo(cx + 6, cy + 4);
    ctx.stroke();
  } else if (key === 'loot_gem') {
    ctx.fillStyle = '#F2C94C';
    ctx.strokeStyle = '#FFF3C4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, 4);
    ctx.lineTo(width - 4, cy);
    ctx.lineTo(cx, height - 4);
    ctx.lineTo(4, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (key === 'note_pad') {
    ctx.fillStyle = '#E8EEF7';
    ctx.strokeStyle = '#35E0C2';
    ctx.lineWidth = 1.8;
    ctx.fillRect(6, 4, width - 12, height - 8);
    ctx.strokeRect(6, 4, width - 12, height - 8);
    ctx.strokeStyle = '#151F32';
    ctx.beginPath();
    ctx.moveTo(10, 11);
    ctx.lineTo(18, 11);
    ctx.moveTo(10, 15);
    ctx.lineTo(18, 15);
    ctx.moveTo(10, 19);
    ctx.lineTo(15, 19);
    ctx.stroke();
  }

  return canvas;
}

export function ensureBlueprintTextures(scene: Phaser.Scene): void {
  for (const entry of ASSET_MANIFEST) {
    if (scene.textures.exists(entry.key)) continue;
    const canvas = drawTexture(entry.key, entry.width, entry.height);
    scene.textures.addCanvas(entry.key, canvas);
  }
}
