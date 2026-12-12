import { SeededRng } from '../rng';

export interface WireSpec {
  index: number;
  colorHex: string;
  shape: 'circle' | 'triangle' | 'square' | 'diamond' | 'hex';
  key: 'teal' | 'amber' | 'crimson' | 'azure' | 'violet';
}

export type WireRule =
  | { type: 'exact'; wire: number; port: number }
  | { type: 'not_port'; wire: number; port: number }
  | { type: 'above'; wireA: number; wireB: number } // port(wireA) < port(wireB)
  | { type: 'adjacent'; wireA: number; wireB: number }; // |port(wireA) - port(wireB)| === 1

export interface WiringPuzzle {
  wireCount: number;
  wires: WireSpec[];
  rules: WireRule[];
  solution: number[]; // solution[wireIdx] = portIdx
}

const WIRE_SPECS: WireSpec[] = [
  { index: 0, colorHex: '#35E0C2', shape: 'circle', key: 'teal' },
  { index: 1, colorHex: '#FFB020', shape: 'triangle', key: 'amber' },
  { index: 2, colorHex: '#FF4D5E', shape: 'square', key: 'crimson' },
  { index: 3, colorHex: '#4DA6FF', shape: 'diamond', key: 'azure' },
  { index: 4, colorHex: '#A78BFA', shape: 'hex', key: 'violet' },
];

export function checkWireRule(rule: WireRule, mapping: number[]): boolean {
  if (rule.type === 'exact') {
    return mapping[rule.wire] === rule.port;
  }
  if (rule.type === 'not_port') {
    return mapping[rule.wire] !== rule.port;
  }
  if (rule.type === 'above') {
    return mapping[rule.wireA] < mapping[rule.wireB];
  }
  return Math.abs(mapping[rule.wireA] - mapping[rule.wireB]) === 1;
}

export function verifyWiringMapping(puzzle: WiringPuzzle, mapping: number[]): boolean {
  if (mapping.length !== puzzle.wireCount) return false;
  const used = new Set<number>();
  for (let i = 0; i < mapping.length; i++) {
    const port = mapping[i];
    if (port < 0 || port >= puzzle.wireCount || used.has(port)) return false;
    used.add(port);
  }
  for (let i = 0; i < puzzle.rules.length; i++) {
    if (!checkWireRule(puzzle.rules[i], mapping)) return false;
  }
  return true;
}

function countValidPermutations(wireCount: number, rules: WireRule[]): number {
  const current = new Array<number>(wireCount).fill(-1);
  const used = new Array<boolean>(wireCount).fill(false);
  let count = 0;

  const backtrack = (wire: number): void => {
    if (count > 2) return;
    if (wire === wireCount) {
      for (let i = 0; i < rules.length; i++) {
        if (!checkWireRule(rules[i], current)) return;
      }
      count += 1;
      return;
    }
    for (let port = 0; port < wireCount; port++) {
      if (used[port]) continue;
      used[port] = true;
      current[wire] = port;
      backtrack(wire + 1);
      used[port] = false;
    }
  };

  backtrack(0);
  return count;
}

export function generateWiringPuzzle(seed: number, difficulty: number): WiringPuzzle {
  const rng = new SeededRng(seed ^ 0x7712b);
  const wireCount = Math.min(5, Math.max(3, 2 + Math.ceil(difficulty / 2)));
  const wires = WIRE_SPECS.slice(0, wireCount);

  const solution = Array.from({ length: wireCount }, (_, i) => i);
  rng.shuffle(solution);

  // Generate candidate valid rules satisfied by `solution`, starting with relational/exclusion clues
  const candidateRules: WireRule[] = [];
  for (let i = 0; i < wireCount; i++) {
    for (let j = i + 1; j < wireCount; j++) {
      if (solution[i] < solution[j]) {
        candidateRules.push({ type: 'above', wireA: i, wireB: j });
      } else {
        candidateRules.push({ type: 'above', wireA: j, wireB: i });
      }
      if (Math.abs(solution[i] - solution[j]) === 1) {
        candidateRules.push({ type: 'adjacent', wireA: i, wireB: j });
      }
    }
    for (let p = 0; p < wireCount; p++) {
      if (solution[i] !== p) {
        candidateRules.push({ type: 'not_port', wire: i, port: p });
      }
    }
  }
  rng.shuffle(candidateRules);

  const rules: WireRule[] = [];
  // Add up to 3 relational/exclusion rules that narrow permutations
  for (const r of candidateRules) {
    if (rules.length >= 3) break;
    const before = countValidPermutations(wireCount, rules);
    const after = countValidPermutations(wireCount, [...rules, r]);
    if (after < before) {
      rules.push(r);
      if (after === 1) break;
    }
  }

  // If more than 1 permutation still fits, pin exact wire anchors until unique
  for (let i = 0; i < wireCount; i++) {
    if (countValidPermutations(wireCount, rules) === 1) break;
    const exactRule: WireRule = { type: 'exact', wire: i, port: solution[i] };
    rules.push(exactRule);
  }

  return {
    wireCount,
    wires,
    rules,
    solution,
  };
}
