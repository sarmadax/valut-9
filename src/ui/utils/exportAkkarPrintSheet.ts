import type { I18nDict } from '../../i18n';
import { AKKAR_PORTRAIT_SRC } from '../components/LegendProfileCard';

export interface AkkarPrintStats {
  completedMissions: number;
  totalLevels: number;
  totalStars: number;
  maxStars: number;
  ghostStars: number;
  endClearedCount: number;
  issuedDateText: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverTopImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const srcRatio = img.width / Math.max(1, img.height);
  const dstRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) * 0.5;
  } else {
    sh = img.width / dstRatio;
    sy = 0; // Keep head/top aligned cleanly
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function buildAkkarPrintSheetDataUrl(
  dict: I18nDict,
  stats: AkkarPrintStats,
  isRtl: boolean,
): Promise<string> {
  const W = 1400;
  const H = 1760;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const portrait = await loadImage(AKKAR_PORTRAIT_SRC);

  // Outer light print sheet background for crisp paper printing
  ctx.fillStyle = '#F6F4EC';
  ctx.fillRect(0, 0, W, H);

  // ---------------- 1. CERTIFICATE SHEET (Top) ----------------
  const certX = 70;
  const certY = 60;
  const certW = W - 140;
  const certH = 980;

  ctx.fillStyle = '#0D1526';
  ctx.fillRect(certX, certY, certW, certH);

  // Subtle blueprint lines inside certificate
  ctx.strokeStyle = 'rgba(53, 224, 194, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = certX + 40; gx < certX + certW; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, certY);
    ctx.lineTo(gx, certY + certH);
    ctx.stroke();
  }
  for (let gy = certY + 40; gy < certY + certH; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(certX, gy);
    ctx.lineTo(certX + certW, gy);
    ctx.stroke();
  }

  // Ornate double gold frame
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 5;
  ctx.strokeRect(certX + 18, certY + 18, certW - 36, certH - 36);
  ctx.strokeStyle = 'rgba(242, 201, 76, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(certX + 34, certY + 34, certW - 68, certH - 68);

  // Portrait medallion centered near top
  const cx = W / 2;
  const avatarR = 78;
  const avatarY = certY + 148;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, avatarY, avatarR, 0, Math.PI * 2);
  ctx.clip();
  if (portrait) {
    drawCoverTopImage(
      ctx,
      portrait,
      cx - avatarR,
      avatarY - avatarR,
      avatarR * 2,
      avatarR * 2,
    );
  } else {
    ctx.fillStyle = '#151F32';
    ctx.fillRect(cx - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
  }
  ctx.restore();

  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, avatarY, avatarR + 3, 0, Math.PI * 2);
  ctx.stroke();

  // Certificate typography
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';

  ctx.fillStyle = '#35E0C2';
  ctx.font = 'bold 20px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certArchiveTag, cx, certY + 266);

  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 46px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certTitle, cx, certY + 332);

  ctx.fillStyle = '#A9BCD9';
  ctx.font = '600 22px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certSubtitle, cx, certY + 372);

  // Divider line
  ctx.strokeStyle = 'rgba(242, 201, 76, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(certX + 180, certY + 398);
  ctx.lineTo(certX + certW - 180, certY + 398);
  ctx.stroke();

  ctx.fillStyle = '#9DB0CE';
  ctx.font = '600 22px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certPresentedTo, cx, certY + 448);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 54px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certRecipientName, cx, certY + 516);

  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 24px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certRecipientRank, cx, certY + 558);

  // Body citation
  const bodyText = dict.akkar.certBody
    .replaceAll('{{missions}}', String(stats.completedMissions))
    .replaceAll('{{total}}', String(stats.totalLevels))
    .replaceAll('{{stars}}', String(stats.totalStars))
    .replaceAll('{{ghost}}', String(stats.ghostStars))
    .replaceAll('{{endCleared}}', String(stats.endClearedCount));

  ctx.fillStyle = '#E8EEF7';
  ctx.font = '500 24px "IBM Plex Sans Arabic", system-ui, sans-serif';
  const bodyLines = wrapTextLines(ctx, bodyText, certW - 220);
  bodyLines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(line, cx, certY + 626 + i * 38);
  });

  // Footer: Boss signature, official stamp & serial
  const footerY = certY + 845;
  ctx.textAlign = 'center';

  // Gold circular seal at center footer
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, footerY + 12, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, footerY + 12, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 15px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText('VAULT 09', cx, footerY + 6);
  ctx.font = 'bold 14px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certStampText, cx, footerY + 28);

  // Left signature / serial
  const leftX = certX + 240;
  ctx.fillStyle = '#F2C94C';
  ctx.font = 'italic 600 26px serif';
  ctx.fillText('The Boss // V09', leftX, footerY + 2);
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.35)';
  ctx.beginPath();
  ctx.moveTo(leftX - 130, footerY + 16);
  ctx.lineTo(leftX + 130, footerY + 16);
  ctx.stroke();
  ctx.fillStyle = '#9DB0CE';
  ctx.font = '600 18px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(dict.akkar.certSignBossName, leftX, footerY + 46);

  // Right serial / date
  const rightX = certX + certW - 240;
  ctx.fillStyle = '#35E0C2';
  ctx.font = 'bold 20px "Chakra Petch", monospace';
  ctx.fillText(dict.akkar.certSerialValue, rightX, footerY + 2);
  ctx.strokeStyle = 'rgba(232, 238, 247, 0.35)';
  ctx.beginPath();
  ctx.moveTo(rightX - 130, footerY + 16);
  ctx.lineTo(rightX + 130, footerY + 16);
  ctx.stroke();
  ctx.fillStyle = '#9DB0CE';
  ctx.font = '600 18px "IBM Plex Sans Arabic", system-ui, sans-serif';
  ctx.fillText(`${dict.akkar.certDateLabel}: ${stats.issuedDateText}`, rightX, footerY + 46);

  // ---------------- Cut line divider ----------------
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#6B7C99';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(70, 1085);
  ctx.lineTo(W - 70, 1085);
  ctx.stroke();
  ctx.restore();

  // ---------------- 2. OFFICIAL ID CARD (Bottom) ----------------
  const idW = 920;
  const idH = 560;
  const idX = (W - idW) / 2;
  const idY = 1135;

  ctx.fillStyle = '#0D1526';
  ctx.fillRect(idX, idY, idW, idH);
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 4;
  ctx.strokeRect(idX, idY, idW, idH);

  // Header band
  ctx.fillStyle = '#15223B';
  ctx.fillRect(idX + 4, idY + 4, idW - 8, 74);
  ctx.fillStyle = '#F2C94C';
  ctx.fillRect(idX + 4, idY + 76, idW - 8, 3);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#35E0C2';
  ctx.font = 'bold 22px "Chakra Petch", monospace';
  ctx.fillText('VAULT 09 // OFFICIAL OPERATIVE ID', idX + 28, idY + 48);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 20px "Chakra Petch", monospace';
  ctx.fillText('OMEGA LEGEND', idX + idW - 28, idY + 48);

  // Photo box on left inside ID card
  const photoX = idX + 36;
  const photoY = idY + 112;
  const photoW = 240;
  const photoH = 310;
  ctx.fillStyle = '#090F1C';
  ctx.fillRect(photoX, photoY, photoW, photoH);
  if (portrait) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    drawCoverTopImage(ctx, portrait, photoX, photoY, photoW, photoH);
    ctx.restore();
  }
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 3;
  ctx.strokeRect(photoX, photoY, photoW, photoH);

  // ID card fields on right
  const infoX = idX + 314;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  const anchorX = isRtl ? idX + idW - 36 : infoX;

  const rows: Array<{ label: string; value: string; color: string }> = [
    { label: dict.akkar.idFieldName, value: dict.akkar.idFieldNameVal, color: '#FFFFFF' },
    { label: dict.akkar.idFieldRank, value: dict.akkar.rankLegend, color: '#F2C94C' },
    { label: dict.akkar.idFieldSerial, value: dict.akkar.legendCardIdValue, color: '#35E0C2' },
    { label: dict.akkar.idFieldClearance, value: dict.akkar.idFieldClearanceVal, color: '#E8EEF7' },
    {
      label: dict.akkar.idFieldRecord,
      value: `${stats.totalStars}/${stats.maxStars} ★  ·  ${stats.endClearedCount}/${stats.totalLevels} THE END`,
      color: '#F2C94C',
    },
  ];

  rows.forEach((row, idx) => {
    const ry = idY + 132 + idx * 66;
    ctx.fillStyle = '#9DB0CE';
    ctx.font = '600 17px "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText(row.label, anchorX, ry);

    ctx.fillStyle = row.color;
    ctx.font = 'bold 24px "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText(row.value, anchorX, ry + 29);
  });

  // Security barcode at bottom of ID card
  const barY = idY + idH - 78;
  const barX = idX + 36;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(barX, barY, 240, 44);
  ctx.fillStyle = '#0B1220';
  let bx = barX + 10;
  const pattern = [4, 2, 2, 5, 3, 2, 6, 2, 3, 4, 2, 2, 5, 2, 3, 6, 2, 4, 3, 2, 5, 3];
  pattern.forEach((w, i) => {
    if (i % 2 === 0) {
      ctx.fillRect(bx, barY + 6, w * 2, 32);
    }
    bx += w * 2 + 3;
  });

  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9DB0CE';
  ctx.font = 'bold 16px "Chakra Petch", monospace';
  ctx.fillText(`VERIFIED // ${stats.issuedDateText} // V09-AKKAR-9901`, idX + idW - 36, barY + 28);

  return canvas.toDataURL('image/png');
}
