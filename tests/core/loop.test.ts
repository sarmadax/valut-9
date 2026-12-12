import { describe, expect, it } from 'vitest';
import { SIMULATION_CONFIG } from '../../src/core/config';
import { FixedStepLoop } from '../../src/core/loop';

describe('FixedStepLoop', () => {
  it('executes accurate fixed steps across variable frame deltas', () => {
    const loop = new FixedStepLoop();
    const dts: number[] = [];

    // Half a step -> 0 steps executed
    expect(loop.advance(SIMULATION_CONFIG.fixedDt * 0.5, (dt) => dts.push(dt))).toBe(0);
    // Another 0.6 step -> 1 step executed, 0.1 step remaining
    expect(loop.advance(SIMULATION_CONFIG.fixedDt * 0.6, (dt) => dts.push(dt))).toBe(1);
    // 2.0 steps -> 2 steps executed
    expect(loop.advance(SIMULATION_CONFIG.fixedDt * 2.0, (dt) => dts.push(dt))).toBe(2);

    expect(dts).toHaveLength(3);
    expect(loop.getTotalSteps()).toBe(3);
    for (const dt of dts) {
      expect(dt).toBeCloseTo(SIMULATION_CONFIG.fixedDt, 10);
    }
  });

  it('clamps large time jumps to at most 5 steps per frame and clears backlog', () => {
    const loop = new FixedStepLoop();
    let count = 0;

    const executed = loop.advance(2.0, () => {
      count += 1;
    });

    expect(executed).toBe(SIMULATION_CONFIG.maxStepsPerFrame);
    expect(count).toBe(5);
    expect(loop.getAccumulator()).toBe(0);

    // Subsequent tiny dt should not trigger leftover steps from the spike
    const nextExecuted = loop.advance(SIMULATION_CONFIG.fixedDt * 0.5, () => {
      count += 1;
    });
    expect(nextExecuted).toBe(0);
    expect(count).toBe(5);
  });

  it('ignores non-positive or non-finite frame deltas and supports reset', () => {
    const loop = new FixedStepLoop();
    let steps = 0;

    expect(loop.advance(0, () => { steps += 1; })).toBe(0);
    expect(loop.advance(-0.1, () => { steps += 1; })).toBe(0);
    expect(loop.advance(Number.NaN, () => { steps += 1; })).toBe(0);
    expect(loop.advance(Number.POSITIVE_INFINITY, () => { steps += 1; })).toBe(0);
    expect(steps).toBe(0);

    loop.advance(SIMULATION_CONFIG.fixedDt * 2, () => { steps += 1; });
    expect(loop.getTotalSteps()).toBe(2);
    loop.reset();
    expect(loop.getTotalSteps()).toBe(0);
    expect(loop.getAccumulator()).toBe(0);
  });
});
