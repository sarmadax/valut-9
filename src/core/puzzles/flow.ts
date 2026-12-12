import { PUZZLE_CONFIG } from '../config';
import { SeededRng } from '../rng';

// Port bitmask: 0=North(1), 1=East(2), 2=South(4), 3=West(8)
export type PipeKind = 'straight' | 'corner' | 'tee' | 'cross';

export interface FlowCell {
  x: number;
  y: number;
  kind: PipeKind;
  rotation: 0 | 1 | 2 | 3; // clockwise 90-deg turns
  onSolutionPath: boolean;
}

export interface FlowPuzzle {
  size: 3 | 4;
  cells: FlowCell[][];
  timeoutSeconds: number;
}

const BASE_MASKS: Record<PipeKind, number> = {
  straight: 1 | 4, // North-South
  corner: 1 | 2,   // North-East
  tee: 1 | 2 | 4,  // North-East-South
  cross: 1 | 2 | 4 | 8,
};

export function rotateMask(mask: number, rotation: 0 | 1 | 2 | 3): number {
  let m = mask;
  for (let r = 0; r < rotation; r++) {
    let next = 0;
    if (m & 1) next |= 2;
    if (m & 2) next |= 4;
    if (m & 4) next |= 8;
    if (m & 8) next |= 1;
    m = next;
  }
  return m;
}

export function getCellMask(cell: FlowCell): number {
  return rotateMask(BASE_MASKS[cell.kind], cell.rotation);
}

function findKindAndRotation(requiredMask: number, rng: SeededRng): { kind: PipeKind; rotation: 0 | 1 | 2 | 3 } {
  const candidates: Array<{ kind: PipeKind; rotation: 0 | 1 | 2 | 3 }> = [];
  const kinds: PipeKind[] = ['straight', 'corner', 'tee'];
  for (const kind of kinds) {
    for (let r = 0; r < 4; r++) {
      const rot = r as 0 | 1 | 2 | 3;
      const mask = rotateMask(BASE_MASKS[kind], rot);
      if ((mask & requiredMask) === requiredMask && mask === requiredMask) {
        candidates.push({ kind, rotation: rot });
      }
    }
  }
  if (candidates.length > 0) {
    return candidates[rng.nextInt(0, candidates.length - 1)];
  }
  return { kind: 'cross', rotation: 0 };
}

function buildRandomWalkPath(size: number, rng: SeededRng): Array<{ x: number; y: number }> {
  const path: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
  const visited = new Set<string>(['0,0']);

  const dfs = (x: number, y: number): boolean => {
    if (x === size - 1 && y === size - 1) return true;
    const dirs = [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: -1 },
    ];
    // Bias toward East/South while still shuffling
    rng.shuffle(dirs);
    for (const d of dirs) {
      const nx = x + d.dx;
      const ny = y + d.dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
      if (visited.has(key)) continue;
      visited.add(key);
      path.push({ x: nx, y: ny });
      if (dfs(nx, ny)) return true;
      path.pop();
      visited.delete(key);
    }
    return false;
  };

  dfs(0, 0);
  return path;
}

export function generateFlowPuzzle(
  seed: number,
  size: 3 | 4 = 3,
  extendedTimeout = false,
): FlowPuzzle {
  const rng = new SeededRng(seed ^ 0x51a7b3);
  const path = buildRandomWalkPath(size, rng);

  // Required connection masks along the guaranteed solution path
  const reqMask: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const onPath: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  // Source enters (0,0) from West (8), Sink exits (size-1, size-1) to East (2)
  reqMask[0][0] |= 8;
  reqMask[size - 1][size - 1] |= 2;

  for (let i = 0; i < path.length; i++) {
    const cur = path[i];
    onPath[cur.y][cur.x] = true;
    if (i + 1 < path.length) {
      const next = path[i + 1];
      const dx = next.x - cur.x;
      const dy = next.y - cur.y;
      if (dx === 1) {
        reqMask[cur.y][cur.x] |= 2;
        reqMask[next.y][next.x] |= 8;
      } else if (dx === -1) {
        reqMask[cur.y][cur.x] |= 8;
        reqMask[next.y][next.x] |= 2;
      } else if (dy === 1) {
        reqMask[cur.y][cur.x] |= 4;
        reqMask[next.y][next.x] |= 1;
      } else if (dy === -1) {
        reqMask[cur.y][cur.x] |= 1;
        reqMask[next.y][next.x] |= 4;
      }
    }
  }

  const cells: FlowCell[][] = [];
  const decoKinds: PipeKind[] = ['straight', 'corner', 'tee'];
  for (let y = 0; y < size; y++) {
    const row: FlowCell[] = [];
    for (let x = 0; x < size; x++) {
      if (onPath[y][x]) {
        const solvedPiece = findKindAndRotation(reqMask[y][x], rng);
        const scrambleOffset = rng.nextInt(1, 3);
        const scrambledRot = ((solvedPiece.rotation + scrambleOffset) % 4) as 0 | 1 | 2 | 3;
        row.push({
          x,
          y,
          kind: solvedPiece.kind,
          rotation: scrambledRot,
          onSolutionPath: true,
        });
      } else {
        row.push({
          x,
          y,
          kind: decoKinds[rng.nextInt(0, decoKinds.length - 1)],
          rotation: rng.nextInt(0, 3) as 0 | 1 | 2 | 3,
          onSolutionPath: false,
        });
      }
    }
    cells.push(row);
  }

  const baseTime = size === 4 ? PUZZLE_CONFIG.flowBaseSeconds + 10 : PUZZLE_CONFIG.flowBaseSeconds;
  const timeoutSeconds = Math.round(
    baseTime * (extendedTimeout ? PUZZLE_CONFIG.extendedTimeoutMultiplier : 1),
  );

  // Guarantee puzzle does not accidentally spawn already solved
  const puzzle: FlowPuzzle = { size, cells, timeoutSeconds };
  if (evaluateFlowConnections(puzzle).solved) {
    cells[0][0].rotation = ((cells[0][0].rotation + 1) % 4) as 0 | 1 | 2 | 3;
  }
  return puzzle;
}

export function rotateFlowCell(puzzle: FlowPuzzle, x: number, y: number): void {
  const cell = puzzle.cells[y]?.[x];
  if (!cell) return;
  cell.rotation = ((cell.rotation + 1) % 4) as 0 | 1 | 2 | 3;
}

export function evaluateFlowConnections(puzzle: FlowPuzzle): {
  solved: boolean;
  connected: boolean[][];
} {
  const n = puzzle.size;
  const connected: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));

  const startMask = getCellMask(puzzle.cells[0][0]);
  if ((startMask & 8) === 0) {
    return { solved: false, connected };
  }

  const queue: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
  connected[0][0] = true;

  const neighbors: Array<{ dx: number; dy: number; outBit: number; inBit: number }> = [
    { dx: 0, dy: -1, outBit: 1, inBit: 4 },
    { dx: 1, dy: 0, outBit: 2, inBit: 8 },
    { dx: 0, dy: 1, outBit: 4, inBit: 1 },
    { dx: -1, dy: 0, outBit: 8, inBit: 2 },
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const curMask = getCellMask(puzzle.cells[cur.y][cur.x]);
    for (const nb of neighbors) {
      if ((curMask & nb.outBit) === 0) continue;
      const nx = cur.x + nb.dx;
      const ny = cur.y + nb.dy;
      if (nx < 0 || nx >= n || ny < 0 || ny >= n) continue;
      if (connected[ny][nx]) continue;
      const nbMask = getCellMask(puzzle.cells[ny][nx]);
      if ((nbMask & nb.inBit) !== 0) {
        connected[ny][nx] = true;
        queue.push({ x: nx, y: ny });
      }
    }
  }

  const sinkConnected =
    connected[n - 1][n - 1] && (getCellMask(puzzle.cells[n - 1][n - 1]) & 2) !== 0;

  return { solved: sinkConnected, connected };
}
