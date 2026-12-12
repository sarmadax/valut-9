export type OpaqueLookup = (tileX: number, tileY: number) => boolean;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EPS = 1e-6;

export function degToRad(deg: number): number {
  return deg * DEG_TO_RAD;
}

export function radToDeg(rad: number): number {
  return rad * RAD_TO_DEG;
}

export function normalizeAngleRad(angle: number): number {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiffRad(a: number, b: number): number {
  return normalizeAngleRad(b - a);
}

export function isWithinCone(
  originX: number,
  originY: number,
  facingRad: number,
  halfFovRad: number,
  targetX: number,
  targetY: number,
  maxRange: number,
): boolean {
  const dx = targetX - originX;
  const dy = targetY - originY;
  const distSq = dx * dx + dy * dy;
  if (distSq > maxRange * maxRange) return false;
  if (distSq < 1e-8) return true;
  const angleToTarget = Math.atan2(dy, dx);
  return Math.abs(angleDiffRad(facingRad, angleToTarget)) <= halfFovRad;
}

/**
 * Deterministic grid raycast (Amanatides-Woo DDA) in tile coordinates.
 * Returns normalized hit fraction t in [0, 1] along segment (x0,y0)->(x1,y1)
 * and whether line-of-sight is clear (no opaque tile hit before target).
 */
export function castRayDDA(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  isOpaque: OpaqueLookup,
): { clear: boolean; hitX: number; hitY: number; t: number } {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < EPS) {
    return { clear: !isOpaque(Math.floor(x0), Math.floor(y0)), hitX: x0, hitY: y0, t: 1 };
  }

  let tileX = Math.floor(x0);
  let tileY = Math.floor(y0);
  const endTileX = Math.floor(x1);
  const endTileY = Math.floor(y1);

  if (isOpaque(tileX, tileY)) {
    return { clear: false, hitX: x0, hitY: y0, t: 0 };
  }

  const dirX = dx / dist;
  const dirY = dy / dist;

  const stepX = dirX > 0 ? 1 : dirX < 0 ? -1 : 0;
  const stepY = dirY > 0 ? 1 : dirY < 0 ? -1 : 0;

  const tDeltaX = stepX !== 0 ? Math.abs(1 / dirX) : Infinity;
  const tDeltaY = stepY !== 0 ? Math.abs(1 / dirY) : Infinity;

  let tMaxX =
    stepX > 0
      ? (tileX + 1 - x0) * tDeltaX
      : stepX < 0
        ? (x0 - tileX) * tDeltaX
        : Infinity;
  let tMaxY =
    stepY > 0
      ? (tileY + 1 - y0) * tDeltaY
      : stepY < 0
        ? (y0 - tileY) * tDeltaY
        : Infinity;

  const maxSteps = Math.abs(endTileX - tileX) + Math.abs(endTileY - tileY) + 4;
  let traveled: number;

  for (let i = 0; i < maxSteps; i++) {
    if (tileX === endTileX && tileY === endTileY) {
      return { clear: true, hitX: x1, hitY: y1, t: 1 };
    }

    // Check corner adjacency to prevent diagonal ray leaks between touching opaque tiles
    if (Math.abs(tMaxX - tMaxY) < 1e-5) {
      const nextX = tileX + stepX;
      const nextY = tileY + stepY;
      if (isOpaque(nextX, tileY) && isOpaque(tileX, nextY)) {
        const t = Math.min(1, tMaxX / dist);
        return { clear: false, hitX: x0 + dx * t, hitY: y0 + dy * t, t };
      }
    }

    if (tMaxX < tMaxY) {
      traveled = tMaxX;
      tMaxX += tDeltaX;
      tileX += stepX;
    } else {
      traveled = tMaxY;
      tMaxY += tDeltaY;
      tileY += stepY;
    }

    if (traveled > dist + EPS) {
      return { clear: true, hitX: x1, hitY: y1, t: 1 };
    }

    if (isOpaque(tileX, tileY)) {
      const t = Math.min(1, traveled / dist);
      return { clear: false, hitX: x0 + dx * t, hitY: y0 + dy * t, t };
    }
  }

  return { clear: true, hitX: x1, hitY: y1, t: 1 };
}

export function castVisionRay(
  originX: number,
  originY: number,
  angleRad: number,
  maxRange: number,
  isOpaque: OpaqueLookup,
): { hitX: number; hitY: number; distance: number } {
  const endX = originX + Math.cos(angleRad) * maxRange;
  const endY = originY + Math.sin(angleRad) * maxRange;
  const hit = castRayDDA(originX, originY, endX, endY, isOpaque);
  return {
    hitX: hit.hitX,
    hitY: hit.hitY,
    distance: hit.t * maxRange,
  };
}
