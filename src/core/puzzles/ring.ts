import { PUZZLE_CONFIG } from '../config';
import { SeededRng } from '../rng';

export interface RingPuzzle {
  pointerDeg: number;
  targetCenterDeg: number;
  arcSpanDeg: number;
  speedDegPerSec: number;
}

export function generateRingPuzzle(
  seed: number,
  stageIndex: number,
  difficulty: number,
  ringArcMultiplier: number,
  extendedTimeout = false,
): RingPuzzle {
  const rng = new SeededRng(seed ^ ((stageIndex + 1) * 0x9e37));
  const rawArc = Math.max(
    PUZZLE_CONFIG.ringMinArcDeg,
    PUZZLE_CONFIG.ringBaseArcDeg - difficulty * 3.5 - stageIndex * 4,
  );
  const arcSpanDeg = Math.min(
    90,
    rawArc * ringArcMultiplier * (extendedTimeout ? PUZZLE_CONFIG.extendedTimeoutMultiplier : 1),
  );
  const speedBase = 216 + difficulty * 32 + stageIndex * 28; // 0.6 to ~1.25 rev/sec
  const speedDegPerSec = extendedTimeout ? speedBase * 0.72 : speedBase;

  return {
    pointerDeg: rng.nextInt(0, 359),
    targetCenterDeg: rng.nextInt(45, 315),
    arcSpanDeg,
    speedDegPerSec,
  };
}

export function stepRingPuzzle(puzzle: RingPuzzle, dt: number): void {
  puzzle.pointerDeg = (puzzle.pointerDeg + puzzle.speedDegPerSec * dt) % 360;
  if (puzzle.pointerDeg < 0) puzzle.pointerDeg += 360;
}

export function angularDistanceDeg(a: number, b: number): number {
  let diff = Math.abs(a - b) % 360;
  if (diff > 180) diff = 360 - diff;
  return diff;
}

export function isRingPointerInTarget(puzzle: RingPuzzle): boolean {
  return angularDistanceDeg(puzzle.pointerDeg, puzzle.targetCenterDeg) <= puzzle.arcSpanDeg / 2;
}
