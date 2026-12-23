/** Helpers of the #1619 tests: numeric values of expression texts. */
import { expect } from 'vitest';
import { evaluate, polylog } from '../../../src/index.js';

/** The value of a text. The evaluator does not have `polylog`, so the scope gives it. */
export function valueOf(text: string, scope: Record<string, unknown> = {}): number {
  const v: unknown = evaluate(text, { polylog, ...scope });
  if (typeof v === 'number') return v;
  const { re, im } = v as { re?: number; im?: number };
  if (typeof re === 'number' && Math.abs(im ?? 0) <= 1e-12 * Math.max(1, Math.abs(re))) return re;
  throw new Error(`no real value of ${text}: ${String(v)}`);
}

/** Compare with a relative tolerance. */
export function near(actual: number, expected: number, rel = 1e-12, abs = rel): void {
  const gap = Math.abs(actual - expected);
  const limit = Math.max(abs, rel * Math.abs(expected));
  expect(gap, `${actual} against ${expected}`).toBeLessThanOrEqual(limit);
}

/** Derivatives of a function by central differences of high order; relative error about 1e-7. */
export function derivatives(f: (x: number) => number, x: number, n: number): number[] {
  const h = [0, 1e-3, 4e-3, 2e-2, 4e-2];
  const five = (g: (x: number) => number, d: number) => (t: number) =>
    (g(t - 2 * d) - 8 * g(t - d) + 8 * g(t + d) - g(t + 2 * d)) / (12 * d);
  const out = [f(x)];
  let g = f;
  for (let k = 1; k <= n; k++) {
    g = five(g, h[Math.min(n, 4)]);
    out.push(g(x));
  }
  return out;
}
