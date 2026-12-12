import { describe, expect, it } from 'vitest';
import { SeededRng } from '../../src/core/rng';

describe('SeededRng', () => {
  it('produces identical sequences for the same numeric or string seed', () => {
    const rngA = new SeededRng(4242);
    const rngB = new SeededRng(4242);

    const seqA = Array.from({ length: 20 }, () => rngA.next());
    const seqB = Array.from({ length: 20 }, () => rngB.next());
    expect(seqA).toEqual(seqB);

    const strA = new SeededRng('vault-09-L08');
    const strB = new SeededRng('vault-09-L08');
    const intSeqA = Array.from({ length: 15 }, () => strA.nextInt(0, 9));
    const intSeqB = Array.from({ length: 15 }, () => strB.nextInt(0, 9));
    expect(intSeqA).toEqual(intSeqB);
  });

  it('produces distinct sequences for different seeds and stays within bounds', () => {
    const rng1 = new SeededRng(100);
    const rng2 = new SeededRng(101);

    const seq1 = Array.from({ length: 10 }, () => rng1.next());
    const seq2 = Array.from({ length: 10 }, () => rng2.next());
    expect(seq1).not.toEqual(seq2);

    for (let i = 0; i < 200; i++) {
      const val = rng1.next();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);

      const intVal = rng1.nextInt(3, 7);
      expect(intVal).toBeGreaterThanOrEqual(3);
      expect(intVal).toBeLessThanOrEqual(7);
      expect(Number.isInteger(intVal)).toBe(true);
    }
  });

  it('supports state save/restore and array pick', () => {
    const rng = new SeededRng(777);
    rng.next();
    rng.next();
    const savedState = rng.getState();

    const expected = [rng.next(), rng.next(), rng.pick(['a', 'b', 'c', 'd'])];
    rng.setState(savedState);
    const replayed = [rng.next(), rng.next(), rng.pick(['a', 'b', 'c', 'd'])];

    expect(replayed).toEqual(expected);
  });
});
