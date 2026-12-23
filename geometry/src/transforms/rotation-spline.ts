/**
 * Smooth interpolation of rotations, matching `scipy.spatial.transform.RotationSpline`.
 *
 * The rotation vector relative to the start of each segment is a cubic polynomial in time;
 * the angular rates at the knots make the angular rate and acceleration continuous.
 *
 * @packageDocumentation
 */

import { cross3, vecDot, vecNorm } from '../regions/region-types.js';
import { Rotation } from './rotation.js';

type Mat3 = number[][];

const MAX_ITERATIONS = 10;
const TOLERANCE = 1e-9;

/** `v + a (r x v) + b (r x (r x v))`. */
function turned(r: readonly number[], v: readonly number[], a: number, b: number): number[] {
  const c = cross3(r, v);
  const cc = cross3(r, c);
  return v.map((x, i) => x + a * c[i] + b * cc[i]);
}

/** Rotation vector derivative for an angular rate at the attitude `r`. */
function rotvecRate(r: readonly number[], rate: readonly number[]): number[] {
  const n = vecNorm(r);
  const k = n > 1e-4 ? (1 - (0.5 * n) / Math.tan(0.5 * n)) / (n * n) : 1 / 12 + (n * n) / 720;
  return turned(r, rate, 0.5, k);
}

/** Angular rate for a rotation vector derivative at the attitude `r`. */
function angularRate(r: readonly number[], rdot: readonly number[]): number[] {
  const n = vecNorm(r);
  const small = n <= 1e-4;
  const k1 = small ? 0.5 - (n * n) / 24 : (1 - Math.cos(n)) / (n * n);
  const k2 = small ? 1 / 6 - (n * n) / 120 : (n - Math.sin(n)) / n ** 3;
  return turned(r, rdot, -k1, k2);
}

/** Part of the angular acceleration that is quadratic in the rotation vector derivative. */
function quadraticTerm(r: readonly number[], rdot: readonly number[]): number[] {
  const n = vecNorm(r);
  const dp = vecDot(r, rdot);
  const cp = cross3(r, rdot);
  const ccp = cross3(r, cp);
  const dccp = cross3(rdot, cp);
  let k1 = 1 / 12 - (n * n) / 180;
  let k2 = -1 / 60 + (n * n) / 12604;
  let k3 = 1 / 6 - (n * n) / 120;
  if (n > 1e-4) {
    const [s, c] = [Math.sin(n), Math.cos(n)];
    k1 = (-n * s - 2 * (c - 1)) / n ** 4;
    k2 = (-2 * n + 3 * s - n * c) / n ** 5;
    k3 = (n - s) / n ** 3;
  }
  return cp.map((x, i) => dp * (k1 * x + k2 * ccp[i]) + k3 * dccp[i]);
}

/** Matrix of a linear map of 3-vectors. */
function matrixOf(f: (v: number[]) => number[]): Mat3 {
  const cols = [f([1, 0, 0]), f([0, 1, 0]), f([0, 0, 1])];
  return [0, 1, 2].map((i) => cols.map((c) => c[i]));
}

/** Solves a banded system (bandwidth 5) with partial pivoting; the inputs are overwritten. */
function solveBand(m: number[][], b: number[]): number[] {
  const n = b.length;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < Math.min(n, k + 6); i++) {
      if (Math.abs(m[i][k]) > Math.abs(m[p][k])) p = i;
    }
    if (p !== k) {
      [m[k], m[p]] = [m[p], m[k]];
      [b[k], b[p]] = [b[p], b[k]];
    }
    for (let i = k + 1; i < Math.min(n, k + 6); i++) {
      const f = m[i][k] / m[k][k];
      if (f === 0) continue;
      for (let j = k; j < Math.min(n, k + 11); j++) m[i][j] -= f * m[k][j];
      b[i] -= f * b[k];
    }
  }
  for (let k = n - 1; k >= 0; k--) {
    for (let j = k + 1; j < Math.min(n, k + 11); j++) b[k] -= m[k][j] * b[j];
    b[k] /= m[k][k];
  }
  return b;
}

/**
 * Interpolates rotations with continuous angular rate and acceleration, matching
 * `scipy.spatial.transform.RotationSpline(times, rotations)`.
 */
export class RotationSpline {
  /** Knot times. */
  readonly times: number[];
  /** Knot rotations. */
  readonly rotations: Rotation[];
  /** Cubic coefficients per segment: `rotvec(s) = c0 s^3 + c1 s^2 + c2 s`. */
  readonly #coefficients: [number[], number[], number[]][];

  /**
   * Fits the spline through the given orientations.
   *
   * @param times - Strictly increasing knot times
   * @param rotations - One rotation per time (at least two)
   */
  constructor(times: readonly number[], rotations: readonly Rotation[]) {
    const fn = 'RotationSpline';
    if (!Array.isArray(rotations) || !rotations.every((r) => r instanceof Rotation)) {
      throw new TypeError(`${fn}: rotations must be an array of Rotation objects`);
    }
    if (!Array.isArray(times) || !times.every((t) => typeof t === 'number')) {
      throw new TypeError(`${fn}: times must be an array of numbers`);
    }
    if (rotations.length < 2) throw new RangeError(`${fn}: expected at least 2 rotations`);
    if (times.length !== rotations.length) {
      throw new RangeError(`${fn}: got ${rotations.length} rotations and ${times.length} times`);
    }
    const dt = times.slice(1).map((t, i) => t - times[i]);
    if (!times.every(Number.isFinite) || dt.some((d) => !(d > 0))) {
      throw new RangeError(`${fn}: times must be finite and strictly increasing`);
    }
    const step: number[][] = dt.map((_, i) =>
      rotations[i]
        .inv()
        .compose(rotations[i + 1])
        .as_rotvec()
    );
    const mean = step.map((r, i) => r.map((x) => x / dt[i]));
    const { start, end } = dt.length === 1 ? { start: mean, end: mean } : knotRates(dt, mean, step);
    this.times = times.slice();
    this.rotations = rotations.slice();
    this.#coefficients = dt.map((h, i) => [
      step[i].map((r, k) => (-2 * r + h * start[i][k] + h * end[i][k]) / h ** 3),
      step[i].map((r, k) => (3 * r - 2 * h * start[i][k] - h * end[i][k]) / h ** 2),
      start[i],
    ]);
  }

  /** Rotation at a time (`order` 0), or at each of several times. */
  evaluate(time: number, order?: 0): Rotation;
  evaluate(times: readonly number[], order?: 0): Rotation[];
  /** Angular rate (`order` 1) or angular acceleration (`order` 2) in the body frame. */
  evaluate(time: number, order: 1 | 2): number[];
  evaluate(times: readonly number[], order: 1 | 2): number[][];
  evaluate(
    time: number | readonly number[],
    order: 0 | 1 | 2 = 0
  ): Rotation | number[] | (Rotation | number[])[] {
    if (order !== 0 && order !== 1 && order !== 2) {
      throw new RangeError('RotationSpline.evaluate: order must be 0, 1 or 2');
    }
    if (typeof time === 'number') return this.#at(time, order);
    if (!Array.isArray(time))
      throw new TypeError('RotationSpline.evaluate: expected a time or an array of times');
    return time.map((t) => this.#at(t, order));
  }

  #at(t: number, order: 0 | 1 | 2): Rotation | number[] {
    if (typeof t !== 'number')
      throw new TypeError('RotationSpline.evaluate: times must be numbers');
    if (!Number.isFinite(t)) throw new RangeError('RotationSpline.evaluate: times must be finite');
    let i = 0;
    while (i < this.times.length - 2 && this.times[i + 1] <= t) i++;
    const s = t - this.times[i];
    const [a, b, c] = this.#coefficients[i];
    const r = a.map((x, k) => ((x * s + b[k]) * s + c[k]) * s);
    if (order === 0) return this.rotations[i].compose(Rotation.from_rotvec(r));
    const rdot = a.map((x, k) => (3 * x * s + 2 * b[k]) * s + c[k]);
    if (order === 1) return angularRate(r, rdot);
    const rddot = a.map((x, k) => 6 * x * s + 2 * b[k]);
    const q = quadraticTerm(r, rdot);
    return angularRate(r, rddot).map((x, k) => x + q[k]);
  }
}

/** Angular rates at the segment starts and rotation vector derivatives at the segment ends. */
function knotRates(
  dt: readonly number[],
  mean: readonly number[][],
  step: readonly number[][]
): { start: number[][]; end: number[][] } {
  const n = dt.length;
  const first = mean[0].slice();
  const rates = mean.map((r) => r.slice());
  const size = 3 * (n - 1);
  const system = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const put = (row: number, col: number, m: Mat3, f: number): void => {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) system[3 * row + i][3 * col + j] = f * m[i][j];
  };
  const toRotvec = step.map((r) => matrixOf((v) => rotvecRate(r, v)));
  const toRate = step.map((r) => matrixOf((v) => angularRate(r, v)));
  const id = matrixOf((v) => v);
  for (let i = 0; i < n - 1; i++) {
    put(i, i, id, 4 * (1 / dt[i] + 1 / dt[i + 1]));
    if (i > 0) put(i, i - 1, toRate[i], 2 / dt[i]);
    if (i < n - 2) put(i, i + 1, toRotvec[i + 1], 2 / dt[i + 1]);
  }
  const rhs = Array.from({ length: n - 1 }, (_, i) =>
    step[i].map((r, k) => 6 * (r / dt[i] ** 2 + step[i + 1][k] / dt[i + 1] ** 2))
  );
  toRate[0].forEach((r, k) => (rhs[0][k] -= (2 / dt[0]) * vecDot(r, first)));
  toRotvec[n - 1].forEach((r, k) => (rhs[n - 2][k] -= (2 / dt[n - 1]) * vecDot(r, rates[n - 1])));
  for (let it = 0; it < MAX_ITERATIONS; it++) {
    const b = rhs.flatMap((r, i) => {
      const q = quadraticTerm(step[i], rotvecRate(step[i], rates[i]));
      return r.map((x, k) => x - q[k]);
    });
    const x = solveBand(
      system.map((r) => r.slice()),
      b
    );
    let settled = true;
    x.forEach((v, j) => {
      const [i, k] = [Math.floor(j / 3), j % 3];
      if (!(Math.abs(v - rates[i][k]) < TOLERANCE * (1 + Math.abs(v)))) settled = false;
      rates[i][k] = v;
    });
    if (settled) break;
  }
  return {
    start: [first, ...rates.slice(0, -1)],
    end: rates.map((r, i) => rotvecRate(step[i], r)),
  };
}
