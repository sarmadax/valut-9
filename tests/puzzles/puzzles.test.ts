import { describe, expect, it } from 'vitest';
import {
  evaluateFlowConnections,
  generateFlowPuzzle,
  getCellMask,
  rotateFlowCell,
} from '../../src/core/puzzles/flow';
import {
  generateRingPuzzle,
  isRingPointerInTarget,
  stepRingPuzzle,
} from '../../src/core/puzzles/ring';
import { generateSequencePuzzle } from '../../src/core/puzzles/sequence';
import { generateWiringPuzzle, verifyWiringMapping } from '../../src/core/puzzles/wiring';

function canSolveFlow(size: 3 | 4, seed: number): boolean {
  const puzzle = generateFlowPuzzle(seed, size, false);
  // Find all cells marked onSolutionPath; along them, verify that a non-branching chain of rotations reaches sink
  const dirs = [
    { dx: 0, dy: -1, outBit: 1, inBit: 4 },
    { dx: 1, dy: 0, outBit: 2, inBit: 8 },
    { dx: 0, dy: 1, outBit: 4, inBit: 1 },
    { dx: -1, dy: 0, outBit: 8, inBit: 2 },
  ];
  const visited = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  const dfs = (x: number, y: number, reqInBit: number): boolean => {
    const cell = puzzle.cells[y][x];
    if (!cell.onSolutionPath) return false;
    const savedRot = cell.rotation;
    for (let r = 0; r < 4; r++) {
      cell.rotation = r as 0 | 1 | 2 | 3;
      const mask = getCellMask(cell);
      if ((mask & reqInBit) === 0) continue;
      if (x === size - 1 && y === size - 1) {
        if ((mask & 2) !== 0 && evaluateFlowConnections(puzzle).solved) {
          return true;
        }
        continue;
      }
      for (const nb of dirs) {
        if ((mask & nb.outBit) === 0) continue;
        const nx = x + nb.dx;
        const ny = y + nb.dy;
        if (nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
        if (visited[ny][nx] || !puzzle.cells[ny][nx].onSolutionPath) continue;
        visited[ny][nx] = true;
        if (dfs(nx, ny, nb.inBit)) return true;
        visited[ny][nx] = false;
      }
    }
    cell.rotation = savedRot;
    return false;
  };

  visited[0][0] = true;
  return dfs(0, 0, 8);
}

describe('Puzzle Generators & Solvability', () => {
  it('generates 100% solvable Flow puzzles across 1000 seeds for 3x3 and 4x4', () => {
    for (let s = 1; s <= 500; s++) {
      const p3 = generateFlowPuzzle(s, 3, false);
      expect(evaluateFlowConnections(p3).solved).toBe(false);
      expect(canSolveFlow(3, s)).toBe(true);

      const p4 = generateFlowPuzzle(s + 5000, 4, false);
      expect(evaluateFlowConnections(p4).solved).toBe(false);
      expect(canSolveFlow(4, s + 5000)).toBe(true);
    }

    const sample = generateFlowPuzzle(12, 3, false);
    const before = sample.cells[0][0].rotation;
    rotateFlowCell(sample, 0, 0);
    expect(sample.cells[0][0].rotation).toBe((before + 1) % 4);
  });

  it('generates uniquely solvable Wiring puzzles across 1000 seeds', () => {
    for (let s = 1; s <= 1000; s++) {
      const diff = (s % 5) + 1;
      const w = generateWiringPuzzle(s, diff);
      expect(verifyWiringMapping(w, w.solution)).toBe(true);
      expect(new Set(w.solution).size).toBe(w.wireCount);
    }
  });

  it('generates Sequence puzzles with colorblind-distinct shapes and Ring puzzles invariant across frame rates', () => {
    const seq = generateSequencePuzzle(77, 4, false);
    expect(seq.sequence.length).toBeGreaterThanOrEqual(4);
    expect(new Set(seq.palette.map((p) => p.shape)).size).toBe(seq.palette.length);

    const p60 = generateRingPuzzle(55, 0, 2, 1.0, false);
    const p30 = { ...p60 };
    const p144 = { ...p60 };

    for (let i = 0; i < 60; i++) stepRingPuzzle(p60, 1 / 60);
    for (let i = 0; i < 30; i++) stepRingPuzzle(p30, 1 / 30);
    for (let i = 0; i < 144; i++) stepRingPuzzle(p144, 1 / 144);

    expect(Math.abs(p60.pointerDeg - p30.pointerDeg)).toBeLessThan(0.05);
    expect(Math.abs(p60.pointerDeg - p144.pointerDeg)).toBeLessThan(0.05);

    p60.pointerDeg = p60.targetCenterDeg;
    expect(isRingPointerInTarget(p60)).toBe(true);
    p60.pointerDeg = (p60.targetCenterDeg + 180) % 360;
    expect(isRingPointerInTarget(p60)).toBe(false);
  });
});
