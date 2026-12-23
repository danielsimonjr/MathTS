/**
 * Maximum likelihood estimation for a named family: a simplex search, then Newton steps with
 * numeric derivatives, in coordinates that keep the parameters valid.
 *
 * @packageDocumentation
 */
import { fitNelderMead } from '../distribution-functions/fit-nelder-mead.js';

/** Coordinate in which a parameter is free: itself, its logarithm or its logit. */
export type FitScale = 'real' | 'log' | 'logit';

const toFree = (scale: FitScale, v: number): number =>
  scale === 'log' ? Math.log(v) : scale === 'logit' ? Math.log(v / (1 - v)) : v;
const fromFree = (scale: FitScale, u: number): number =>
  scale === 'log' ? Math.exp(u) : scale === 'logit' ? 1 / (1 + Math.exp(-u)) : u;

type Objective = (x: readonly number[]) => number;

/** Central difference with two Richardson steps: the error is of order `h^6`. */
function derivative(f: (t: number) => number, h: number): number {
  const d = (s: number): number => (f(s) - f(-s)) / (2 * s);
  const [a, b, c] = [d(h), d(h / 2), d(h / 4)];
  const [ab, bc] = [(4 * b - a) / 3, (4 * c - b) / 3];
  return (16 * bc - ab) / 15;
}

const shifted = (x: readonly number[], i: number, t: number): number[] =>
  x.map((v, j) => (j === i ? v + t : v));

/** Numeric Hessian of `f` at `x`, with the steps `h[i]`. */
export function numericHessian(
  f: Objective,
  x: readonly number[],
  h: readonly number[]
): number[][] {
  const d = x.length;
  const out = x.map(() => new Array<number>(d).fill(0));
  const f0 = f(x);
  for (let i = 0; i < d; i++) {
    const second = (s: number): number =>
      (f(shifted(x, i, s)) - 2 * f0 + f(shifted(x, i, -s))) / (s * s);
    const [a, b, c] = [second(h[i]), second(h[i] / 2), second(h[i] / 4)];
    const [ab, bc] = [(4 * b - a) / 3, (4 * c - b) / 3];
    out[i][i] = (16 * bc - ab) / 15;
    for (let j = 0; j < i; j++) {
      const mixed = derivative(
        (s) => derivative((t) => f(shifted(shifted(x, i, s), j, t)), h[j]),
        h[i]
      );
      out[i][j] = mixed;
      out[j][i] = mixed;
    }
  }
  return out;
}

/** Inverse of a small symmetric positive definite matrix; `null` when it is not one. */
export function invertPositiveDefinite(a: readonly (readonly number[])[]): number[][] | null {
  const n = a.length;
  const L = a.map(() => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = a[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 0)) return null;
        L[i][i] = Math.sqrt(s);
      } else L[i][j] = s / L[j][j];
    }
  }
  const columns = a.map((_, c) => {
    const y = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let s = i === c ? 1 : 0;
      for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
      y[i] = s / L[i][i];
    }
    for (let i = n - 1; i >= 0; i--) {
      let s = y[i];
      for (let k = i + 1; k < n; k++) s -= L[k][i] * y[k];
      y[i] = s / L[i][i];
    }
    return y;
  });
  return a.map((_, i) => columns.map((col) => col[i]));
}

/**
 * Minimize a negative log-likelihood over parameters with the given scales.
 *
 * @param nll - Negative log-likelihood of natural parameters (`Infinity` where it is not defined)
 * @param start - Start values, valid
 * @param scales - Free coordinate of each parameter
 */
export function minimizeLikelihood(
  nll: Objective,
  start: readonly number[],
  scales: readonly FitScale[]
): number[] {
  const natural = (u: readonly number[]): number[] => u.map((v, i) => fromFree(scales[i], v));
  const f: Objective = (u) => {
    const v = nll(natural(u));
    return Number.isNaN(v) ? Infinity : v;
  };
  let u = start.map((v, i) => toFree(scales[i], v));
  // Restart the simplex once: a fresh simplex escapes a collapsed one.
  for (let i = 0; i < 2; i++) u = fitNelderMead(f, u, 0.1, 600, 1e-9).x;
  let value = f(u);
  for (let iteration = 0; iteration < 30; iteration++) {
    const h = u.map((v) => 0.02 * Math.max(0.5, Math.min(2, Math.abs(v))));
    const gradient = u.map((_, i) => derivative((t) => f(shifted(u, i, t)), h[i]));
    const inverse = invertPositiveDefinite(numericHessian(f, u, h));
    if (!inverse || gradient.some((g) => !Number.isFinite(g))) break;
    const step = inverse.map((row) => row.reduce((acc, v, j) => acc - v * gradient[j], 0));
    const slack = 1e-13 * Math.abs(value) + 1e-15;
    let scale = 1;
    let next = u;
    let nextValue = Infinity;
    for (; scale > 1e-4; scale /= 2) {
      const trial = u.map((v, i) => v + scale * step[i]);
      nextValue = f(trial);
      if (nextValue <= value + slack) {
        next = trial;
        break;
      }
    }
    if (next === u) break;
    const moved = Math.max(...next.map((v, i) => Math.abs(v - u[i]) / Math.max(1, Math.abs(v))));
    u = next;
    value = nextValue;
    if (moved < 1e-11) break;
  }
  return natural(u);
}
