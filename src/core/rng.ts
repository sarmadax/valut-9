const UINT32_MOD = 0x100000000;
const DEFAULT_SEED = 0x9e3779b9;

function hashStringSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || DEFAULT_SEED;
}

function normalizeSeed(seed: number | string): number {
  if (typeof seed === 'string') {
    return hashStringSeed(seed);
  }
  const intSeed = Math.floor(seed) >>> 0;
  return intSeed === 0 ? DEFAULT_SEED : intSeed;
}

/**
 * Deterministic Mulberry32 PRNG. Pure TypeScript with zero platform randomness calls.
 */
export class SeededRng {
  private state: number;

  constructor(seed: number | string) {
    this.state = normalizeSeed(seed);
  }

  /** Returns a float in [0, 1). */
  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_MOD;
  }

  /** Returns an integer in [min, maxInclusive]. */
  public nextInt(min: number, maxInclusive: number): number {
    const low = Math.ceil(min);
    const high = Math.floor(maxInclusive);
    if (high < low) {
      throw new RangeError(`Invalid integer range: [${min}, ${maxInclusive}]`);
    }
    return low + Math.floor(this.next() * (high - low + 1));
  }

  /** Returns a float in [min, max). */
  public nextFloat(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new RangeError('Cannot pick from an empty array');
    }
    return items[this.nextInt(0, items.length - 1)];
  }

  public shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    return items;
  }

  public getState(): number {
    return this.state;
  }

  public setState(state: number): void {
    this.state = normalizeSeed(state);
  }
}
