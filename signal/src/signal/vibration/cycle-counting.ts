/**
 * Rainflow counting of load cycles for fatigue analysis (`rainflow`).
 *
 * @packageDocumentation
 */
import { checkOptions, finiteSignal, type SignalInput } from '../spectral/spectral-options.js';

/** Options for {@link rainflow}. */
export interface RainflowOptions {
  /** The input holds only the reversals, so none are removed (default `false`). */
  extrema?: boolean;
}

/** One cycle or half cycle of {@link rainflow}. */
export interface RainflowCycle {
  /** 1 for a full cycle, 1/2 for a half cycle. */
  count: number;
  /** Difference between the highest and the lowest value. */
  range: number;
  /** Mean of the highest and the lowest value. */
  mean: number;
  /** Index of the sample at which the cycle starts. */
  start: number;
  /** Index of the sample at which it ends. */
  end: number;
}

/** Indices of the first and the last sample and of the turning points between them. */
function reversals(x: readonly number[]): number[] {
  const out = [0];
  let direction = 0;
  for (let i = 1; i < x.length; i++) {
    const step = Math.sign(x[i] - x[i - 1]);
    if (step === 0) continue;
    if (direction !== 0 && step !== direction) out.push(i - 1);
    direction = step;
  }
  if (x.length > 1) out.push(x.length - 1);
  return out;
}

/**
 * Rainflow cycle counting of the standard ASTM E 1049, matching the rows `[count, range, mean, start,
 * end]` of MATLAB `rainflow(x)`.
 *
 * The cycles have the order in which the algorithm closes them; the half cycles of the rest follow
 * the full cycles.
 *
 * @param x - Load history, or its reversals with `extrema`
 * @param opts - {@link RainflowOptions}
 * @example
 * rainflow([-2, 1, -3, 5, -1, 3, -4, 4, -2]);
 */
export function rainflow(x: SignalInput, opts?: RainflowOptions): RainflowCycle[] {
  const fn = 'rainflow';
  const o = checkOptions(fn, opts, ['extrema']);
  if (o.extrema !== undefined && typeof o.extrema !== 'boolean') {
    throw new TypeError(`${fn}: extrema must be a boolean`);
  }
  const load = finiteSignal(fn, x);
  const cycles: RainflowCycle[] = [];
  const add = (from: number, to: number, count: number): void => {
    cycles.push({
      count,
      range: Math.abs(load[from] - load[to]),
      mean: 0.5 * (load[from] + load[to]),
      start: from,
      end: to,
    });
  };
  // Stack of reversals; `base` is the starting point of the history
  const stack: number[] = [];
  let base = 0;
  for (const i of o.extrema === true ? load.keys() : reversals(load)) {
    stack.push(i);
    while (stack.length - base >= 3) {
      const [a, b, c] = stack.slice(-3);
      const [last, before] = [Math.abs(load[c] - load[b]), Math.abs(load[b] - load[a])];
      if (last < before) break;
      if (stack.length - base === 3) {
        add(a, b, 0.5);
        base++;
      } else {
        add(a, b, 1);
        stack.splice(-3, 2);
      }
    }
  }
  for (let i = base + 1; i < stack.length; i++) add(stack[i - 1], stack[i], 0.5);
  return cycles;
}
