/**
 * Rational filter fits: `prony` and `stmcb` from a time response, `invfreqz` and `invfreqs` from
 * a frequency response (MATLAB Signal Processing Toolbox).
 *
 * @packageDocumentation
 */
import { lstsq } from '@danielsimonjr/mathts-matrix';
import { polyRootsAberth, realPolyMul } from '../filters/filter-transforms.js';
import { unwrapComplexND } from '../fft-axis-core.js';
import { polystab } from '../systems/system-analysis.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Transfer function `B / A` with `a[0] = 1`. */
export interface RationalFilter {
  /** Numerator coefficients. */
  b: number[];
  /** Denominator coefficients; the leading one is 1. */
  a: number[];
}

/** Options for {@link stmcb}. */
export interface StmcbOptions {
  /** System input; without it `h` is an impulse response. */
  input?: SignalInput;
  /** Number of iterations (default 5). */
  iterations?: number;
  /** Initial denominator (default: the one of {@link prony}). */
  initial?: SignalInput;
}

/** Options for {@link invfreqz} and {@link invfreqs}. */
export interface InvfreqOptions {
  /** Weight of the squared error at each frequency (default 1). */
  weights?: SignalInput;
  /**
   * Maximum number of Gauss-Newton steps on the output error `B/A - h` (default 0: only the
   * linear equation-error fit). As in MATLAB, a positive value also keeps the filter stable.
   */
  iterations?: number;
  /** Stop when the norm of the Gauss-Newton step is below this value (default 0.01). */
  tolerance?: number;
}

/** Least squares with no unknowns allowed: an empty system has the empty solution. */
function leastSquares(A: number[][], y: number[]): number[] {
  return A.length === 0 || A[0].length === 0
    ? new Array<number>(A[0]?.length ?? 0).fill(0)
    : lstsq(A, y);
}

/**
 * IIR filter whose impulse response matches `h`, by Prony's method — MATLAB `prony`. The first
 * `nb + 1` samples match exactly; the denominator is the least-squares fit of the tail.
 *
 * @param h - Impulse response
 * @param nb - Numerator order
 * @param na - Denominator order
 * @returns `{ b, a }`
 */
export function prony(h: SignalInput, nb: number, na: number): RationalFilter {
  const fn = 'prony';
  const response = finiteSignal(fn, h, 'h');
  const M = integerInRange(fn, 'nb', nb, 0);
  const N = integerInRange(fn, 'na', na, 0);
  // MATLAB pads a short response with zeros.
  while (response.length <= Math.max(M, N) + 1) response.push(0);
  const c = response[0] === 0 ? 1 : response[0];
  const g = response.map((v) => v / c);
  const row = (i: number): number[] => Array.from({ length: N }, (_, j) => g[i - 1 - j] ?? 0);
  const tail = Array.from({ length: g.length - M - 1 }, (_, i) => M + 1 + i);
  const a = [
    1,
    ...leastSquares(
      tail.map(row),
      tail.map((i) => -g[i])
    ),
  ];
  const b = Array.from({ length: M + 1 }, (_, i) => {
    let s = 0;
    for (let j = 0; j <= N && j <= i; j++) s += a[j] * g[i - j];
    return c * s;
  });
  return { b, a };
}

/** `y = x / A(z)` with a zero initial state. */
function allPole(a: readonly number[], x: readonly number[]): number[] {
  const y = new Array<number>(x.length);
  for (let n = 0; n < x.length; n++) {
    let s = x[n];
    for (let j = 1; j < a.length && j <= n; j++) s -= a[j] * y[n - j];
    y[n] = s;
  }
  return y;
}

/**
 * IIR filter for a time response by the Steiglitz-McBride iteration — MATLAB `stmcb`.
 *
 * Each step prefilters the input and the output with `1/A` of the step before and solves the
 * linear least-squares problem, so that a fixed point is close to the minimum of the output error.
 *
 * @param y - Impulse response, or system output when `input` is given
 * @param nb - Numerator order
 * @param na - Denominator order
 * @param opts - {@link StmcbOptions}
 * @returns `{ b, a }`
 */
export function stmcb(y: SignalInput, nb: number, na: number, opts?: StmcbOptions): RationalFilter {
  const fn = 'stmcb';
  const o = checkOptions(fn, opts, ['input', 'iterations', 'initial']);
  const output = finiteSignal(fn, y, 'y');
  const M = integerInRange(fn, 'nb', nb, 0);
  const N = integerInRange(fn, 'na', na, 0);
  const iterations = integerInRange(fn, 'iterations', o.iterations ?? 5, 1, 10_000);
  const input =
    o.input === undefined
      ? output.map((_, i) => (i === 0 ? 1 : 0))
      : finiteSignal(fn, o.input, 'input');
  if (input.length !== output.length) {
    throw new RangeError(`${fn}: input and output must have the same length`);
  }
  let a = o.initial === undefined ? prony(output, M, N).a : finiteSignal(fn, o.initial, 'initial');
  if (a[0] === 0) throw new RangeError(`${fn}: initial[0] must not be 0`);
  a = a.map((v) => v / a[0]);
  let b: number[] = [];
  for (let step = 0; step < iterations; step++) {
    const u = allPole(a, output);
    const v = allPole(a, input);
    const rows = output.map((_, n) => [
      ...Array.from({ length: N }, (_, j) => -(u[n - 1 - j] ?? 0)),
      ...Array.from({ length: M + 1 }, (_, j) => v[n - j] ?? 0),
    ]);
    if (rows.some((row) => !row.every(Number.isFinite))) {
      throw new RangeError(`${fn}: the iteration diverged; use a lower order or fewer iterations`);
    }
    const theta = lstsq(rows, u);
    a = [1, ...theta.slice(0, N)];
    b = theta.slice(N);
  }
  return { b, a };
}

interface FrequencyData {
  re: Float64Array;
  im: Float64Array;
  w: number[];
  weight: number[];
  iterations: number;
  tolerance: number;
}

function frequencyData(
  fn: string,
  h: unknown,
  w: unknown,
  opts: InvfreqOptions | undefined
): FrequencyData {
  const o = checkOptions(fn, opts, ['weights', 'iterations', 'tolerance']);
  const { shape, re, im } = unwrapComplexND(fn, h);
  const omega = finiteSignal(fn, w, 'w');
  if (shape.length !== 1 || shape[0] !== omega.length) {
    throw new RangeError(`${fn}: h must be a vector with one value per frequency`);
  }
  if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) {
    throw new RangeError(`${fn}: h must be finite`);
  }
  const weight =
    o.weights === undefined ? omega.map(() => 1) : finiteSignal(fn, o.weights, 'weights');
  if (weight.length !== omega.length || weight.some((v) => v < 0)) {
    throw new RangeError(`${fn}: weights must hold one non-negative value per frequency`);
  }
  return {
    re,
    im,
    w: omega,
    weight: weight.map(Math.sqrt),
    iterations: integerInRange(fn, 'iterations', o.iterations ?? 0, 0, 100_000),
    tolerance: positiveNumber(fn, 'tolerance', o.tolerance ?? 0.01),
  };
}

/** Powers `s_k^j` for `j = 0 .. count - 1` of the points `s_k`, by row. */
type PowerTable = { re: number[]; im: number[] }[];

function powerTable(points: readonly { re: number; im: number }[], count: number): PowerTable {
  return points.map((s) => {
    const re = [1];
    const im = [0];
    for (let j = 1; j < count; j++) {
      re.push(re[j - 1] * s.re - im[j - 1] * s.im);
      im.push(re[j - 1] * s.im + im[j - 1] * s.re);
    }
    return { re, im };
  });
}

function evaluate(c: readonly number[], row: PowerTable[number]): { re: number; im: number } {
  let re = 0;
  let im = 0;
  c.forEach((v, j) => {
    re += v * row.re[j];
    im += v * row.im[j];
  });
  return { re, im };
}

/**
 * Fit `B(s) / A(s)` with ascending coefficients to `data`. `constant` is the index of the
 * coefficient of A that is fixed at 1: 0 for `invfreqz`, the highest power for `invfreqs`.
 */
function fitResponse(
  data: FrequencyData,
  P: PowerTable,
  nb: number,
  na: number,
  constant: number,
  stabilize: (a: number[]) => number[]
): RationalFilter {
  const { re, im, weight } = data;
  const free = Array.from({ length: na + 1 }, (_, j) => j).filter((j) => j !== constant);
  const count = P.length;
  const split = (theta: readonly number[]): RationalFilter => {
    const a = new Array<number>(na + 1).fill(1);
    free.forEach((j, i) => (a[j] = theta[i]));
    return { a, b: theta.slice(na) };
  };

  // Linear equation error: sum weight² |B - h A|².
  const rows: number[][] = Array.from({ length: 2 * count }, () => []);
  const rhs = new Array<number>(2 * count);
  P.forEach((p, k) => {
    for (const j of free) {
      rows[k].push(-weight[k] * (p.re[j] * re[k] - p.im[j] * im[k]));
      rows[k + count].push(-weight[k] * (p.re[j] * im[k] + p.im[j] * re[k]));
    }
    for (let j = 0; j <= nb; j++) {
      rows[k].push(weight[k] * p.re[j]);
      rows[k + count].push(weight[k] * p.im[j]);
    }
    rhs[k] = weight[k] * (p.re[constant] * re[k] - p.im[constant] * im[k]);
    rhs[k + count] = weight[k] * (p.re[constant] * im[k] + p.im[constant] * re[k]);
  });
  let { a, b } = split(lstsq(rows, rhs));
  if (data.iterations === 0) return { b, a };

  // Damped Gauss-Newton on the output error weight (B/A - h).
  const residual = (f: RationalFilter): { error: number[]; cost: number } => {
    const error = new Array<number>(2 * count);
    let cost = 0;
    P.forEach((p, k) => {
      const B = evaluate(f.b, p);
      const A = evaluate(f.a, p);
      const d = A.re * A.re + A.im * A.im;
      error[k] = weight[k] * ((B.re * A.re + B.im * A.im) / d - re[k]);
      error[k + count] = weight[k] * ((B.im * A.re - B.re * A.im) / d - im[k]);
      cost += error[k] ** 2 + error[k + count] ** 2;
    });
    return { error, cost: Number.isNaN(cost) ? Infinity : cost };
  };
  a = stabilize(a);
  let current = residual({ a, b });
  for (let step = 0; step < data.iterations; step++) {
    const J: number[][] = Array.from({ length: 2 * count }, () => []);
    P.forEach((p, k) => {
      const A = evaluate(a, p);
      const B = evaluate(b, p);
      const d = A.re * A.re + A.im * A.im;
      const inv = { re: A.re / d, im: -A.im / d };
      const g = { re: B.re * inv.re - B.im * inv.im, im: B.re * inv.im + B.im * inv.re };
      const push = (c: { re: number; im: number }, j: number): void => {
        J[k].push(weight[k] * (c.re * p.re[j] - c.im * p.im[j]));
        J[k + count].push(weight[k] * (c.re * p.im[j] + c.im * p.re[j]));
      };
      const da = {
        re: -(g.re * inv.re - g.im * inv.im),
        im: -(g.re * inv.im + g.im * inv.re),
      };
      for (const j of free) push(da, j);
      for (let j = 0; j <= nb; j++) push(inv, j);
    });
    const direction = lstsq(J, current.error);
    const theta = [...free.map((j) => a[j]), ...b];
    let accepted: { filter: RationalFilter; state: ReturnType<typeof residual> } | undefined;
    for (let half = 0, t = 1; half < 20 && accepted === undefined; half++, t /= 2) {
      const trial = split(theta.map((v, i) => v - t * direction[i]));
      const filter = { a: stabilize(trial.a), b: trial.b };
      const state = residual(filter);
      if (state.cost < current.cost) accepted = { filter, state };
    }
    if (accepted === undefined) break;
    ({ a, b } = accepted.filter);
    current = accepted.state;
    if (Math.hypot(...direction) <= data.tolerance) break;
  }
  return { b, a };
}

/**
 * Digital filter for a frequency response — MATLAB `invfreqz`.
 *
 * Without `iterations` it minimizes the linear equation error
 * `sum weights |B(w) - h A(w)|²` (Levi's method). With `iterations` it goes on with damped
 * Gauss-Newton steps on the output error `sum weights |B(w)/A(w) - h|²` and keeps the filter
 * stable.
 *
 * @param h - Complex frequency response, one value per frequency
 * @param w - Frequencies in rad/sample, in `[0, pi]`
 * @param nb - Numerator order
 * @param na - Denominator order
 * @param opts - {@link InvfreqOptions}
 * @returns `{ b, a }` in ascending powers of `z^-1`, `a[0] = 1`
 */
export function invfreqz(
  h: unknown,
  w: SignalInput,
  nb: number,
  na: number,
  opts?: InvfreqOptions
): RationalFilter {
  const fn = 'invfreqz';
  const M = integerInRange(fn, 'nb', nb, 0);
  const N = integerInRange(fn, 'na', na, 0);
  const data = frequencyData(fn, h, w, opts);
  if (data.w.some((v) => v < 0 || v > Math.PI)) {
    throw new RangeError(`${fn}: frequencies must be between 0 and pi rad/sample`);
  }
  const points = data.w.map((v) => ({ re: Math.cos(v), im: -Math.sin(v) }));
  return fitResponse(data, powerTable(points, Math.max(M, N) + 1), M, N, 0, (a) =>
    N === 0 ? a : polystab(a)
  );
}

/** Reflect the roots of a monic polynomial (descending powers) into the left half-plane. */
function reflectLeft(a: readonly number[]): number[] {
  if (a.length < 2) return a.slice();
  const roots = polyRootsAberth(a);
  if (roots.every((z) => z.re <= 0)) return a.slice();
  return roots
    .filter((z) => z.im >= 0)
    .reduce<number[]>(
      (p, z) =>
        z.im === 0
          ? realPolyMul(p, [1, Math.abs(z.re)])
          : realPolyMul(p, [1, 2 * Math.abs(z.re), z.re * z.re + z.im * z.im]),
      [1]
    );
}

/**
 * Analog filter for a frequency response — MATLAB `invfreqs`. The method is that of
 * {@link invfreqz}; the frequencies are scaled inside, so large values keep the system well
 * conditioned.
 *
 * @param h - Complex frequency response, one value per frequency
 * @param w - Angular frequencies in rad/s
 * @param nb - Numerator order
 * @param na - Denominator order
 * @param opts - {@link InvfreqOptions}
 * @returns `{ b, a }` in descending powers of `s`, `a[0] = 1`
 */
export function invfreqs(
  h: unknown,
  w: SignalInput,
  nb: number,
  na: number,
  opts?: InvfreqOptions
): RationalFilter {
  const fn = 'invfreqs';
  const M = integerInRange(fn, 'nb', nb, 0);
  const N = integerInRange(fn, 'na', na, 0);
  const data = frequencyData(fn, h, w, opts);
  const top = data.w.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (top === 0) throw new RangeError(`${fn}: at least one frequency must differ from 0`);
  const points = data.w.map((v) => ({ re: 0, im: v / top }));
  // In the scaled variable p = s / top the equation error keeps A monic: it is |top^N| times the
  // error in s, and the output error does not change.
  const fit = fitResponse(data, powerTable(points, Math.max(M, N) + 1), M, N, N, (a) =>
    reflectLeft(a.slice().reverse()).reverse()
  );
  const scale = top ** N;
  return {
    b: fit.b.map((v, j) => (v * scale) / top ** j).reverse(),
    a: fit.a.map((v, j) => (v * scale) / top ** j).reverse(),
  };
}
