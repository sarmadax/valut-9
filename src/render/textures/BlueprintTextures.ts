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
    // 64x64 armored surveillance dome & hooded camera assembly
    ctx.fillStyle = 'rgba(3, 6, 14, 0.52)';
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 3, 21, 0, Math.PI * 2);
    ctx.fill();

    // Base mounting ring
    const baseGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 17);
    baseGrad.addColorStop(0, '#445778');
    baseGrad.addColorStop(0.6, '#23314A');
    baseGrad.addColorStop(1, '#101827');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(cx - 4, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090E18';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Articulated swivel housing pointing +X
    const bodyGrad = ctx.createLinearGradient(cx - 8, cy - 12, cx + 18, cy + 12);
    bodyGrad.addColorStop(0, '#5A7096');
    bodyGrad.addColorStop(0.45, '#2A3A57');
    bodyGrad.addColorStop(1, '#141D2E');
    drawRoundedRect(ctx, cx - 8, cy - 11, 27, 22, 5);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = '#090E18';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Cooling vents & metallic edge bevel
    ctx.strokeStyle = 'rgba(232, 238, 247, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 6);
    ctx.lineTo(cx + 8, cy - 6);
    ctx.moveTo(cx - 4, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx - 4, cy + 6);
    ctx.lineTo(cx + 8, cy + 6);
    ctx.stroke();

    // Hooded visor & recessed glass lens aperture
    ctx.fillStyle = '#0A101B';
    drawRoundedRect(ctx, cx + 16, cy - 9, 9, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#7E97BF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const lensGrad = ctx.createRadialGradient(cx + 21, cy - 2, 1, cx + 21, cy, 6);
    lensGrad.addColorStop(0, '#9BFCEB');
    lensGrad.addColorStop(0.45, '#22B8A0');
    lensGrad.addColorStop(1, '#071F24');
    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.ellipse(cx + 21, cy, 3.8, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'terminal_unit') {
    // 80x80 high-security brushed-steel data console
    ctx.fillStyle = 'rgba(3, 6, 14, 0.56)';
    drawRoundedRect(ctx, 11, 13, width - 18, height - 18, 9);
    ctx.fill();

    // Chassis shell
    const chassisGrad = ctx.createLinearGradient(8, 8, width - 8, height - 8);
    chassisGrad.addColorStop(0, '#364A6E');
    chassisGrad.addColorStop(0.55, '#1D2B42');
    chassisGrad.addColorStop(1, '#0F1827');
    drawRoundedRect(ctx, 8, 8, width - 16, height - 16, 8);
    ctx.fillStyle = chassisGrad;
    ctx.fill();
    ctx.strokeStyle = '#080D17';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Inner brushed bezel
    drawRoundedRect(ctx, 13, 13, width - 26, height - 26, 5);
    ctx.strokeStyle = 'rgba(130, 165, 210, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing recessed CRT/OLED screen
    const screenGrad = ctx.createLinearGradient(17, 17, width - 17, 47);
    screenGrad.addColorStop(0, '#0D2B38');
    screenGrad.addColorStop(0.5, '#154659');
    screenGrad.addColorStop(1, '#091E28');
    drawRoundedRect(ctx, 17, 17, width - 34, 30, 4);
    ctx.fillStyle = screenGrad;
    ctx.fill();
    ctx.strokeStyle = '#35E0C2';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Telemetry code lines + glass reflection
    ctx.strokeStyle = 'rgba(53, 224, 194, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 24);
    ctx.lineTo(44, 24);
    ctx.moveTo(22, 31);
    ctx.lineTo(54, 31);
    ctx.moveTo(22, 38);
    ctx.lineTo(38, 38);
    ctx.stroke();

    ctx.fillStyle = 'rgba(232, 245, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(19, 18);
    ctx.lineTo(width - 20, 18);
    ctx.lineTo(width - 28, 29);
    ctx.lineTo(19, 25);
    ctx.closePath();
    ctx.fill();

    // Recessed keyboard deck & status keys
    drawRoundedRect(ctx, 18, 52, width - 36, 13, 3);
    ctx.fillStyle = '#0B121E';
    ctx.fill();
    ctx.strokeStyle = '#2B3F5E';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#6E88AE';
    for (let kx = 22; kx <= 54; kx += 6) {
      ctx.fillRect(kx, 55, 4, 3);
      ctx.fillRect(kx, 60, 4, 2.5);
    }
  } else if (key === 'vault_door') {
    // 92x92 armored circular bank vault bulkhead door
    ctx.fillStyle = 'rgba(2, 5, 12, 0.65)';
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 3, 38, 0, Math.PI * 2);
    ctx.fill();

    // Outer armored collar
    const rimGrad = ctx.createRadialGradient(cx - 8, cy - 8, 6, cx, cy, 37);
    rimGrad.addColorStop(0, '#586A87');
    rimGrad.addColorStop(0.65, '#253349');
    rimGrad.addColorStop(1, '#0F1623');
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.strokeStyle = '#080C14';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Gold/brass locking flange ring
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#F2C94C';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 8 recessed radial locking bolts
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const bx = cx + Math.cos(a) * 26;
      const by = cy + Math.sin(a) * 26;
      ctx.fillStyle = '#A8B9D4';
      ctx.beginPath();
      ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0B101A';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Recessed inner safe plate
    const plateGrad = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 22);
    plateGrad.addColorStop(0, '#2B3A54');
    plateGrad.addColorStop(1, '#101928');
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.fillStyle = plateGrad;
    ctx.fill();
    ctx.strokeStyle = '#6F86AB';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Multi-spoke titanium handwheel
    ctx.strokeStyle = '#D9E4F5';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - 0.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 16.5, cy + Math.sin(a) * 16.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#E8EEF7';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Central brass combination hub
    const hubGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 7.5);
    hubGrad.addColorStop(0, '#FFE48A');
    hubGrad.addColorStop(1, '#B3801E');
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = '#0B101A';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (key === 'closet_locker') {
    // 84x84 top-down steel personnel locker cabinet
    ctx.fillStyle = 'rgba(3, 6, 14, 0.56)';
    drawRoundedRect(ctx, 10, 12, width - 16, height - 16, 7);
    ctx.fill();

    const lockerGrad = ctx.createLinearGradient(8, 8, width - 8, height - 8);
    lockerGrad.addColorStop(0, '#374B6E');
    lockerGrad.addColorStop(0.5, '#1D293E');
    lockerGrad.addColorStop(1, '#101826');
    drawRoundedRect(ctx, 8, 8, width - 16, height - 16, 6);
    ctx.fillStyle = lockerGrad;
    ctx.fill();
    ctx.strokeStyle = '#080C15';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Chamfered top plate & center twin-door divider
    drawRoundedRect(ctx, 13, 13, width - 26, height - 26, 3);
    ctx.strokeStyle = '#5F79A6';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = '#0C1320';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, 13);
    ctx.lineTo(cx, height - 13);
    ctx.stroke();

    // Louvered ventilation slots on both halves
    ctx.strokeStyle = '#090E18';
    ctx.lineWidth = 2;
    for (let y = 22; y <= 36; y += 6) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(cx - 5, y);
      ctx.moveTo(cx + 5, y);
      ctx.lineTo(width - 18, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(232, 238, 247, 0.2)';
    ctx.lineWidth = 1;
    for (let y = 23.2; y <= 37.2; y += 6) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(cx - 5, y);
      ctx.moveTo(cx + 5, y);
      ctx.lineTo(width - 18, y);
      ctx.stroke();
    }

    // Recessed brushed handle latches
    ctx.fillStyle = '#9FB4D6';
    ctx.fillRect(cx - 7, height - 28, 3, 9);
    ctx.fillRect(cx + 4, height - 28, 3, 9);
  } else if (key === 'key_red' || key === 'key_blue') {
    const isRed = key === 'key_red';
    const lightCol = isRed ? '#FF808C' : '#8CC6FF';
    const baseCol = isRed ? '#FF3B4E' : '#3A94FF';
    const darkCol = isRed ? '#8C1524' : '#13468C';

    ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy + 3, 21, 13, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);

    const keyGrad = ctx.createLinearGradient(-16, -10, 18, 10);
    keyGrad.addColorStop(0, lightCol);
    keyGrad.addColorStop(0.5, baseCol);
    keyGrad.addColorStop(1, darkCol);

    // Sculpted bow ring
    ctx.fillStyle = keyGrad;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-9, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner bow cutout
    ctx.fillStyle = '#0E1523';
    ctx.beginPath();
    ctx.arc(-9, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Blade + notched teeth
    ctx.fillStyle = keyGrad;
    ctx.beginPath();
    ctx.moveTo(-2, -2.5);
    ctx.lineTo(18, -2.5);
    ctx.lineTo(18, 2.5);
    ctx.lineTo(14, 2.5);
    ctx.lineTo(14, 7.5);
    ctx.lineTo(10, 7.5);
    ctx.lineTo(10, 3);
    ctx.lineTo(6, 3);
    ctx.lineTo(6, 6.5);
    ctx.lineTo(2, 6.5);
    ctx.lineTo(2, 2.5);
    ctx.lineTo(-2, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular edge sheen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-1, -1.2);
    ctx.lineTo(16, -1.2);
    ctx.stroke();
    ctx.restore();
  } else if (key === 'loot_gem') {
    // 56x56 faceted gold/diamond relic
    ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy + 4, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const gemGrad = ctx.createLinearGradient(10, 8, width - 10, height - 8);
    gemGrad.addColorStop(0, '#FFF6CC');
    gemGrad.addColorStop(0.45, '#F2C94C');
    gemGrad.addColorStop(1, '#9E6E14');

    ctx.fillStyle = gemGrad;
    ctx.strokeStyle = '#FFF3C4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, 7);
    ctx.lineTo(width - 9, cy);
    ctx.lineTo(cx, height - 7);
    ctx.lineTo(9, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Internal cut facets
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(cx, 7);
    ctx.lineTo(cx + 9, cy - 4);
    ctx.lineTo(cx, cy - 1);
    ctx.lineTo(cx - 9, cy - 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(130, 82, 10, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, 7);
    ctx.lineTo(cx, height - 7);
    ctx.moveTo(9, cy);
    ctx.lineTo(width - 9, cy);
    ctx.stroke();
  } else if (key === 'note_pad') {
    // 56x56 crisp dossier clipboard with security cipher
    ctx.fillStyle = 'rgba(2, 5, 12, 0.52)';
    drawRoundedRect(ctx, 13, 10, width - 22, height - 16, 4);
    ctx.fill();

    const paperGrad = ctx.createLinearGradient(12, 8, width - 12, height - 8);
    paperGrad.addColorStop(0, '#F5F8FC');
    paperGrad.addColorStop(1, '#C9D6E8');
    drawRoundedRect(ctx, 11, 8, width - 22, height - 16, 3);
    ctx.fillStyle = paperGrad;
    ctx.fill();
    ctx.strokeStyle = '#35E0C2';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top metallic clip
    drawRoundedRect(ctx, cx - 9, 5, 18, 7, 2);
    ctx.fillStyle = '#324666';
    ctx.fill();
    ctx.strokeStyle = '#0B1220';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Cipher ink lines & red stamp
    ctx.strokeStyle = '#1E2C45';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(17, 19);
    ctx.lineTo(39, 19);
    ctx.moveTo(17, 26);
    ctx.lineTo(39, 26);
    ctx.moveTo(17, 33);
    ctx.lineTo(31, 33);
    ctx.stroke();

    ctx.fillStyle = '#FF4D5E';
    ctx.fillRect(32, 37, 7, 5);
  } else if (key === 'tool_decoy_coin') {
    // 48x48 machined brass & teal acoustic resonator decoy puck
    ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + 1.5, cy + 2.5, 16, 0, Math.PI * 2);
    ctx.fill();

    const coinGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 16);
    coinGrad.addColorStop(0, '#FFF0B3');
    coinGrad.addColorStop(0.5, '#E5A92E');
    coinGrad.addColorStop(1, '#7A510E');
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = coinGrad;
    ctx.fill();
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner acoustic speaker grille ring
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#3B2806';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#35E0C2';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'tool_emp_pod') {
    // 48x48 cyan plasma EMP capacitor cylinder
    ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
    drawRoundedRect(ctx, 11, 16, 28, 18, 6);
    ctx.fill();

    const podGrad = ctx.createLinearGradient(10, 14, 38, 34);
    podGrad.addColorStop(0, '#4A638D');
    podGrad.addColorStop(0.5, '#1D2C45');
    podGrad.addColorStop(1, '#0E1626');
    drawRoundedRect(ctx, 10, 14, 28, 18, 5);
    ctx.fillStyle = podGrad;
    ctx.fill();
    ctx.strokeStyle = '#070B14';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing plasma core window
    drawRoundedRect(ctx, 16, 18, 16, 10, 3);
    ctx.fillStyle = '#35E0C2';
    ctx.fill();
    ctx.fillStyle = '#E8FFFF';
    ctx.fillRect(19, 20, 10, 2.5);
  } else if (key === 'tool_scanner_wave') {
    // 64x64 soft radar pulse ring
    const ringGrad = ctx.createRadialGradient(cx, cy, 16, cx, cy, 31);
    ringGrad.addColorStop(0, 'rgba(53, 224, 194, 0)');
    ringGrad.addColorStop(0.7, 'rgba(53, 224, 194, 0.22)');
    ringGrad.addColorStop(0.92, 'rgba(53, 224, 194, 0.65)');
    ringGrad.addColorStop(1, 'rgba(53, 224, 194, 0)');
    ctx.fillStyle = ringGrad;
    ctx.fillRect(0, 0, width, height);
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
