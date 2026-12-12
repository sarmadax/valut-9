import { SIMULATION_CONFIG } from './config';

export type StepCallback = (dt: number, totalSteps: number) => void;

export class FixedStepLoop {
  public readonly fixedDt: number;
  public readonly maxStepsPerFrame: number;

  private accumulator = 0;
  private totalSteps = 0;

  constructor(
    fixedDt: number = SIMULATION_CONFIG.fixedDt,
    maxStepsPerFrame: number = SIMULATION_CONFIG.maxStepsPerFrame,
  ) {
    if (fixedDt <= 0 || !Number.isFinite(fixedDt)) {
      throw new RangeError(`fixedDt must be a positive finite number, got ${fixedDt}`);
    }
    if (maxStepsPerFrame < 1 || !Number.isInteger(maxStepsPerFrame)) {
      throw new RangeError(
        `maxStepsPerFrame must be a positive integer, got ${maxStepsPerFrame}`,
      );
    }
    this.fixedDt = fixedDt;
    this.maxStepsPerFrame = maxStepsPerFrame;
  }

  /**
   * Advances the fixed-step simulation by `rawDtSeconds`.
   * Clamps steps per frame to `maxStepsPerFrame` and discards excess backlog
   * on large pauses to prevent spiral-of-death catch-up.
   */
  public advance(rawDtSeconds: number, onStep: StepCallback): number {
    if (!Number.isFinite(rawDtSeconds) || rawDtSeconds <= 0) {
      return 0;
    }

    const maxAccumulated = this.fixedDt * this.maxStepsPerFrame;
    const nextAccum = this.accumulator + rawDtSeconds;
    const wasClamped = nextAccum > maxAccumulated;
    this.accumulator = wasClamped ? maxAccumulated : nextAccum;

    let stepsThisFrame = 0;
    while (this.accumulator >= this.fixedDt && stepsThisFrame < this.maxStepsPerFrame) {
      this.accumulator -= this.fixedDt;
      stepsThisFrame += 1;
      this.totalSteps += 1;
      onStep(this.fixedDt, this.totalSteps);
    }

    if (wasClamped) {
      this.accumulator = 0;
    }

    return stepsThisFrame;
  }

  public getAccumulator(): number {
    return this.accumulator;
  }

  public getTotalSteps(): number {
    return this.totalSteps;
  }

  public reset(): void {
    this.accumulator = 0;
    this.totalSteps = 0;
  }
}
