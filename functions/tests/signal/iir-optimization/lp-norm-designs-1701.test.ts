/**
 * Least p-th norm and least-squares designs of #1701 and #1702.
 *
 * The problems have local minima. The reference value is the best of 20 to 25 random starts of
 * `scipy.optimize.least_squares` (`fixtures/signal-filters-1701/signal-filters-1701-ref.py`) for the
 * same error on the same frequency grid.
 */
import { describe, expect, it } from 'vitest';
import {
  butter,
  firlpnorm,
  groupDelay,
  iirgrpdelay,
  iirlpnorm,
  iirlpnormc,
  iirls,
} from '../../../src/index.js';
import {
  deviation,
  expectClose,
  expectRangeError,
  expectTypeError,
  gain,
  reference,
} from '../oracle-1701.js';

const best = reference<{
  iir2: number;
  iir8: number;
  iirOdd8: number;
  fir2: number;
  fir8: number;
  delay: { f: number[]; a: number[]; best2: number; best8: number };
}>('filters', 'leastP');
const f = [0, 0.4, 0.5, 1];
const goal: [number[], number[], number[]] = [f, f, [1, 1, 0, 0]];
const w = [1, 1, 10, 10];

/** `error` is that of the filter on the design grid: the bands divided into equal steps. */
function normOf(
  response: (at: number) => number,
  edges: number[],
  want: (at: number) => number,
  weight: (at: number) => number,
  count: number,
  p: number
): number {
  const total = edges.reduce((s, v, i) => s + (i % 2 === 0 ? -v : v), 0);
  const e: number[] = [];
  for (let i = 0; i < edges.length; i += 2) {
    const steps = Math.max(8, Math.ceil((count * (edges[i + 1] - edges[i])) / total - 1e-12));
    for (let k = 0; k <= steps; k++) {
      const at = edges[i] + ((edges[i + 1] - edges[i]) * k) / steps;
      e.push(Math.abs(weight(at) * (response(at) - want(at))));
    }
  }
  return (e.reduce((s, v) => s + v ** p, 0) / e.length) ** (1 / p);
}

/** Largest pole radius from the reflection coefficients of `a(radius z)`. */
function insideRadius(a: readonly number[], radius: number): boolean {
  let c = a.map((v, i) => v / radius ** i);
  while (c.length > 1) {
    const k = c[c.length - 1] / c[0];
    if (Math.abs(k) >= 1) return false;
    c = c.slice(0, -1).map((v, i) => (v - k * c[c.length - 1 - i]) / (1 - k * k));
  }
  return true;
}

describe('iirlpnorm and iirlpnormc', () => {
  it('is as good as the best of many random starts', () => {
    for (const [n, d, p, optimum] of [
      [4, 4, 2, best.iir2],
      [4, 4, 8, best.iir8],
      [3, 5, 8, best.iirOdd8],
    ]) {
      const { b, a, error } = iirlpnorm(n, d, ...goal, w, { p: [2, p] });
      expect([b.length, a.length]).toEqual([n + 1, d + 1]);
      expect(insideRadius(a, 1)).toBe(true);
      expect(error).toBeLessThan(optimum * (1 + 1e-4));
      const again = normOf(
        (at) => gain(b, a, at),
        f,
        (at) => (at < 0.45 ? 1 : 0),
        (at) => (at < 0.45 ? 1 : 10),
        20 * (n + d + 1),
        p
      );
      expectClose(error, again, 1e-9);
    }
  }, 20_000);

  it('a high norm approaches the equiripple filter', () => {
    const { b, a } = iirlpnorm(4, 4, ...goal, w);
    const [pass, stop] = [deviation(b, a, 0, 0.4, 1), deviation(b, a, 0.5, 1, 0)];
    expect(pass / (10 * stop)).toBeGreaterThan(0.85);
    expect(pass / (10 * stop)).toBeLessThan(1.15);
  });

  it('iirlpnormc keeps the poles inside the radius', () => {
    const { a, error } = iirlpnormc(4, 4, ...goal, w, 0.8, { p: [2, 8] });
    expect(insideRadius(a, 0.8 * (1 + 1e-9))).toBe(true);
    expect(error).toBeGreaterThan(best.iir8);
    const loose = iirlpnormc(4, 4, ...goal, w, 0.99, { p: [2, 8] });
    expect(loose.error).toBeLessThan(best.iir8 * (1 + 1e-4));
  });

  it('rejects wrong arguments', () => {
    expectRangeError(iirlpnorm, 4, 0, ...goal);
    expectRangeError(iirlpnorm, 4, 4, f, [0, 0.45, 0.5, 1], [1, 1, 0, 0]);
    expectRangeError(iirlpnorm, 4, 4, ...goal, w, { p: [2, 7] });
    expectRangeError(iirlpnormc, 4, 4, ...goal, w, 1.2);
    expectTypeError(iirlpnorm, 4, 4, 'f', f, [1, 1, 0, 0]);
  });
});

describe('firlpnorm', () => {
  it('is as good as the best of many random starts', () => {
    const edges = [0, 0.3, 0.4, 1];
    for (const [p, optimum] of [
      [2, best.fir2],
      [8, best.fir8],
    ]) {
      const { b, error } = firlpnorm(8, edges, edges, [1, 1, 0, 0], w, { p: [2, p] });
      expect(b).toHaveLength(9);
      // For p = 2 one random start of 25 finds a local minimum that is 0.2 % lower.
      expect(error).toBeLessThan(optimum * (1 + (p === 2 ? 2e-3 : 1e-4)));
      const minimum = firlpnorm(8, edges, edges, [1, 1, 0, 0], w, { p: [2, p], minphase: true });
      // Zeros can be reflected into the unit circle without a change of the magnitude.
      expect(minimum.error).toBeLessThan(optimum * (1 + 2e-3));
      expect(insideRadius(minimum.b, 1 + 1e-9)).toBe(true);
    }
    expectRangeError(firlpnorm, 0, f, f, [1, 1, 0, 0]);
    expectTypeError(firlpnorm, 8, f, f, [1, 1, 0, 0], w, { minphase: 1 });
  });
});

describe('iirgrpdelay', () => {
  it('is as good as the best of many random starts', () => {
    const { f: points, a: want } = best.delay;
    for (const [p, optimum] of [
      [2, best.delay.best2],
      [8, best.delay.best8],
    ]) {
      const { b, a, error } = iirgrpdelay(4, points, [0, 0.5], want, undefined, { p: [2, p] });
      expect(b).toEqual(a.slice().reverse());
      expect(insideRadius(a, 1)).toBe(true);
      expect(error).toBeLessThan(optimum * (1 + 1e-4));
    }
  });

  it('equalizes the delay of a lowpass filter', () => {
    const low = butter(4, 0.4);
    const grid = Array.from({ length: 21 }, (_, i) => i * 0.015);
    const angular = grid.map((v) => v * Math.PI);
    const delay = Array.from(groupDelay(low.b, low.a, angular).delay);
    const peak = Math.max(...delay);
    const q = iirgrpdelay(
      6,
      grid,
      [0, 0.3],
      delay.map((v) => peak - v)
    );
    const extra = Array.from(groupDelay(q.b, q.a, angular).delay);
    const total = delay.map((v, i) => v + extra[i]);
    const spread = (v: number[]): number => Math.max(...v) - Math.min(...v);
    expect(spread(total)).toBeLessThan(spread(delay) / 20);
    expect(Math.abs(total[5] - peak - q.tau)).toBeLessThan(spread(delay) / 20);
    expectRangeError(iirgrpdelay, 3, grid, [0, 0.3], delay);
  });
});

describe('iirls', () => {
  it('finds the least-squares filter of SciPy', () => {
    const {
      f: grid,
      h,
      b,
      a,
    } = reference<{
      f: number[];
      h: [number, number][];
      b: number[];
      a: number[];
    }>('filters', 'iirls');
    const wanted = h.map(([re, im]) => ({ re, im }));
    const filter = iirls(3, 2, grid, wanted);
    // `least_squares` stops at a relative step of about 1e-8.
    expectClose(filter.b, b, 1e-6);
    expectClose(filter.a, a, 1e-6);
  });

  it('recovers a filter from its response', () => {
    const { b, a } = butter(3, 0.3);
    const grid = Array.from({ length: 30 }, (_, i) => i / 30);
    const response = grid.map((v) => {
      const at = (c: number[]): [number, number] =>
        c.reduce<[number, number]>(
          ([re, im], x, k) => [
            re + x * Math.cos(Math.PI * v * k),
            im - x * Math.sin(Math.PI * v * k),
          ],
          [0, 0]
        );
      const [nr, ni] = at(b);
      const [dr, di] = at(a);
      const size = dr * dr + di * di;
      return { re: (nr * dr + ni * di) / size, im: (ni * dr - nr * di) / size };
    });
    const filter = iirls(3, 3, grid, response);
    expectClose(filter.b, b, 1e-9);
    expectClose(filter.a, a, 1e-9);
    expectRangeError(iirls, 3, 3, grid, response.slice(1));
    expectTypeError(iirls, 3, 3, grid, 'h');
  });
});
