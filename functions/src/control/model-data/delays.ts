/**
 * Transport delays: state-space models with delayed states and inputs (`delayss`),
 * delay bookkeeping (`totaldelay`, `absorbDelay`), and rational approximations
 * (`pade`, `thiran`).
 *
 * @packageDocumentation
 */

import { abcdNormalize } from '../conversions.js';
import {
  addMat,
  cloneMat,
  ctrlPolyMul,
  frobeniusNorm,
  hcatMat,
  matVec,
  scaleMat,
  matrixSvd,
  solveComplexMatrixSystem,
  toComplexPoint,
  toFiniteMatrix,
  toFiniteVector,
  vcatMat,
  zerosMat,
} from '../linalg-helpers.js';
import { feedbackSsRaw, seriesSsRaw } from '../kernels-analysis.js';
import { normalizeX0 } from '../kernels-response.js';
import {
  type LtiModel,
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGainModel,
  absorbed,
  isLtiModel,
  toLtiModel,
} from '../models.js';
import type {
  ComplexPoint,
  ControlComplexInput,
  ControlMatrixInput,
  ControlVectorInput,
  LtiSystemOptions,
  NormalizedStateSpace,
} from '../types.js';
import {
  channelDelays,
  delayFactor,
  hasDelay,
  ioMetadata,
} from '../system-kernels/model-access.js';

/** One delayed term of {@link delayss}; omitted matrices are zero. */
export interface DelayTerm {
  /** Delay (seconds in continuous time, samples in discrete time). */
  delay: number;
  /** Contribution `a x(t - delay)` to the state equation. */
  a?: ControlMatrixInput;
  /** Contribution `b u(t - delay)` to the state equation. */
  b?: ControlMatrixInput;
  /** Contribution `c x(t - delay)` to the output. */
  c?: ControlMatrixInput;
  /** Contribution `d u(t - delay)` to the output. */
  d?: ControlMatrixInput;
}

/** Normalized delayed term with all four matrices present. */
export interface NormalizedDelayTerm extends NormalizedStateSpace {
  /** Delay (seconds in continuous time, samples in discrete time). */
  delay: number;
}

/** Simulated response of a {@link DelayStateSpaceModel}. */
export interface DelayResponse {
  /** Time vector. */
  t: number[];
  /** Outputs, one row per time point. */
  y: number[][];
  /** States, one row per time point. */
  x: number[][];
}

function emptyParts(n: number, m: number, p: number): NormalizedStateSpace {
  return { A: zerosMat(n, n), B: zerosMat(n, m), C: zerosMat(p, n), D: zerosMat(p, m) };
}

/**
 * Immutable state-space model with delayed states and inputs:
 *
 * `x' = A x + B u + sum_j (a_j x(t - tau_j) + b_j u(t - tau_j))`,
 * `y = C x + D u + sum_j (c_j x(t - tau_j) + d_j u(t - tau_j))`.
 *
 * In discrete time `x'` is `x[k+1]` and the delays count samples. Create it with
 * {@link delayss} or {@link toDelayModel}.
 */
export class DelayStateSpaceModel {
  /** Model representation tag (`'delayss'`). */
  readonly type = 'delayss';
  /** Undelayed state matrix. */
  readonly A: number[][];
  /** Undelayed input matrix. */
  readonly B: number[][];
  /** Undelayed output matrix. */
  readonly C: number[][];
  /** Undelayed feedthrough matrix. */
  readonly D: number[][];
  /** Delayed terms with distinct positive delays, in increasing order. */
  readonly terms: readonly NormalizedDelayTerm[];
  /** Sample period (`0` for continuous time). */
  readonly dt: number;
  /** Number of states. */
  readonly states: number;
  /** Number of inputs. */
  readonly inputs: number;
  /** Number of outputs. */
  readonly outputs: number;
  /** Input channel names. */
  readonly inputName: readonly string[];
  /** Output channel names. */
  readonly outputName: readonly string[];

  /** Build and validate a delay model; see {@link delayss}. */
  constructor(
    base: NormalizedStateSpace,
    terms: readonly DelayTerm[],
    dt = 0,
    names: { inputName?: readonly string[]; outputName?: readonly string[] } = {}
  ) {
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt < 0) {
      throw new RangeError(`delayss: the sample time must be >= 0, got ${String(dt)}`);
    }
    if (!Array.isArray(terms)) throw new TypeError('delayss: delay terms must be an array');
    const n = base.A.length;
    const p = base.D.length;
    const m = p > 0 ? base.D[0].length : 0;
    let current: NormalizedStateSpace = {
      A: cloneMat(base.A),
      B: cloneMat(base.B),
      C: cloneMat(base.C),
      D: cloneMat(base.D),
    };
    const byDelay = new Map<number, NormalizedStateSpace>();
    const read = (
      M: ControlMatrixInput | undefined,
      rows: number,
      cols: number,
      label: string
    ): number[][] => {
      if (M === undefined) return zerosMat(rows, cols);
      const v = toFiniteMatrix(M, `delayss.${label}`);
      if (v.length === 0 || v[0].length === 0) return zerosMat(rows, cols);
      if (v.length !== rows || v[0].length !== cols) {
        throw new RangeError(`delayss: ${label} must be ${rows} x ${cols}`);
      }
      return v;
    };
    for (const term of terms) {
      const tau = term.delay;
      if (typeof tau !== 'number' || !Number.isFinite(tau) || tau < 0) {
        throw new RangeError(`delayss: delays must be finite and >= 0, got ${String(tau)}`);
      }
      if (dt > 0 && !Number.isInteger(tau)) {
        throw new RangeError(`delayss: discrete-time delays must be whole samples, got ${tau}`);
      }
      const parts: NormalizedStateSpace = {
        A: read(term.a, n, n, 'a'),
        B: read(term.b, n, m, 'b'),
        C: read(term.c, p, n, 'c'),
        D: read(term.d, p, m, 'd'),
      };
      const old = tau === 0 ? current : (byDelay.get(tau) ?? emptyParts(n, m, p));
      const sum: NormalizedStateSpace = {
        A: addMat(old.A, parts.A),
        B: addMat(old.B, parts.B),
        C: addMat(old.C, parts.C),
        D: addMat(old.D, parts.D),
      };
      if (tau === 0) current = sum;
      else byDelay.set(tau, sum);
    }
    this.A = current.A;
    this.B = current.B;
    this.C = current.C;
    this.D = current.D;
    this.terms = [...byDelay.entries()]
      .sort((x, y) => x[0] - y[0])
      .map(([delay, s]) => ({ delay, ...s }));
    this.dt = dt;
    this.states = n;
    this.inputs = m;
    this.outputs = p;
    const label = (
      given: readonly string[] | undefined,
      count: number,
      letter: string
    ): string[] => {
      if (given !== undefined && given.length !== count) {
        throw new RangeError(`delayss: expected ${count} channel names, got ${given.length}`);
      }
      return Array.from({ length: count }, (_, i) => given?.[i] ?? `${letter}${i + 1}`);
    };
    this.inputName = label(names.inputName, m, 'u');
    this.outputName = label(names.outputName, p, 'y');
  }

  /** The model with its output multiplied by `k`. */
  scale(k: number): DelayStateSpaceModel {
    if (typeof k !== 'number' || !Number.isFinite(k)) {
      throw new RangeError(`delayss: the scale factor must be finite, got ${String(k)}`);
    }
    return new DelayStateSpaceModel(
      { A: this.A, B: this.B, C: scaleMat(this.C, k), D: scaleMat(this.D, k) },
      this.terms.map((t) => ({
        delay: t.delay,
        a: t.A,
        b: t.B,
        c: scaleMat(t.C, k),
        d: scaleMat(t.D, k),
      })),
      this.dt,
      this
    );
  }

  /** Evaluate the transfer matrix at a complex point `s` (or `z`). */
  evalfr(point: ControlComplexInput): ComplexPoint | ComplexPoint[][] {
    const s = toComplexPoint(point, 'evalfr');
    const factors = this.terms.map((t) => delayFactor(s, t.delay, this.dt));
    const combine = (key: 'A' | 'B' | 'C' | 'D'): ComplexPoint[][] =>
      this[key].map((row, i) =>
        row.map((v, j) => {
          let re = v;
          let im = 0;
          this.terms.forEach((t, k) => {
            re += t[key][i][j] * factors[k].re;
            im += t[key][i][j] * factors[k].im;
          });
          return { re, im };
        })
      );
    const [A, B, C, D] = [combine('A'), combine('B'), combine('C'), combine('D')];
    const M = A.map((row, i) =>
      row.map((v, j) => ({ re: (i === j ? s.re : 0) - v.re, im: (i === j ? s.im : 0) - v.im }))
    );
    const X = this.states > 0 ? solveComplexMatrixSystem(M, B, 'evalfr') : [];
    const H = D.map((row, i) =>
      row.map((d, j) => {
        let { re, im } = d;
        for (let k = 0; k < this.states; k++) {
          re += C[i][k].re * X[k][j].re - C[i][k].im * X[k][j].im;
          im += C[i][k].re * X[k][j].im + C[i][k].im * X[k][j].re;
        }
        return { re, im };
      })
    );
    return this.inputs === 1 && this.outputs === 1 ? H[0][0] : H;
  }

  /** Steady-state gain matrix. */
  dcgain(): number[][] {
    const H = this.evalfr({ re: this.dt === 0 ? 0 : 1, im: 0 });
    return Array.isArray(H) ? H.map((r) => r.map((z) => z.re)) : [[H.re]];
  }

  /** Frequency response at the frequencies `w` (rad/s): `response[k][output][input]`. */
  freqresp(w: ControlVectorInput): { w: number[]; response: ComplexPoint[][][] } {
    const ws = toFiniteVector(w, 'freqresp');
    const response = ws.map((om) => {
      const pt =
        this.dt === 0
          ? { re: 0, im: om }
          : { re: Math.cos(om * this.dt), im: Math.sin(om * this.dt) };
      const H = this.evalfr(pt);
      return Array.isArray(H) ? H : [[H]];
    });
    return { w: ws, response };
  }

  /**
   * Replace each delay by a rational model: a Pade approximation of order `order`
   * (continuous time), or the exact shift register (discrete time).
   */
  toDelayFree(order = 1): StateSpaceModel {
    const { A, B, C, D, states: n, inputs: m, outputs: p } = this;
    // Pull every delay out: w_j = R_j [x; u] is the delayed signal, fed back through L_j.
    let plant: NormalizedStateSpace = { A, B, C, D };
    let delays: NormalizedStateSpace | undefined;
    let q = 0;
    for (const t of this.terms) {
      const block = vcatMat(hcatMat(t.A, t.B), hcatMat(t.C, t.D));
      const { U, S, V } = matrixSvd(block, false);
      const r = S.filter((s) => s > 1e-14 * Math.max(S[0], Number.MIN_VALUE)).length;
      if (r === 0) continue;
      const L = U.map((row) => row.slice(0, r).map((v, k) => v * S[k]));
      const R = Array.from({ length: r }, (_, k) => V.map((row) => row[k]));
      const Rx = R.map((row) => row.slice(0, n));
      const Ru = R.map((row) => row.slice(n));
      const prev = plant;
      plant = {
        A: prev.A,
        B: n === 0 ? [] : hcatMat(prev.B, L.slice(0, n)),
        C: vcatMat(prev.C, Rx),
        D: vcatMat(
          hcatMat(prev.D, L.slice(n)),
          Ru.map((row) => [...row, ...new Array<number>(q + r).fill(0)])
        ),
      };
      const one = this.dt === 0 ? pade(t.delay, order).sys.toSs() : shiftRegister(t.delay, this.dt);
      for (let k = 0; k < r; k++) delays = delays === undefined ? one : stackDiagonal(delays, one);
      q += r;
    }
    if (delays === undefined) return new StateSpaceModel(A, B, C, D, this.dt);
    const r = closeUpper(plant, delays, m, p);
    return new StateSpaceModel(r.A, r.B, r.C, r.D, this.dt);
  }

  /**
   * Simulate the response to an input.
   *
   * Continuous time uses the method of steps: a fourth-order Runge-Kutta scheme whose
   * steps end at every delayed discontinuity, with cubic Hermite interpolation of the
   * past states. The past is zero input and the constant state `x0`.
   *
   * @param u - Input as a function of time returning a number or one value per input
   * @param t - Increasing time vector starting at 0 (whole multiples of `dt` in discrete time)
   * @param x0 - Initial state, held for `t < 0`
   */
  simulate(
    u: (t: number) => number | readonly number[],
    t: ControlVectorInput,
    x0?: ControlVectorInput
  ): DelayResponse {
    const ts = toFiniteVector(t, 'simulate');
    if (ts.length === 0) return { t: [], y: [], x: [] };
    if (ts[0] !== 0 || ts.some((v, i) => i > 0 && !(v > ts[i - 1]))) {
      throw new RangeError('simulate: t must start at 0 and increase strictly');
    }
    const start = normalizeX0(x0, this.states, 'simulate');
    const m = this.inputs;
    const input = (time: number): number[] => {
      if (time < 0) return new Array<number>(m).fill(0);
      const v = u(time);
      const row = typeof v === 'number' ? [v] : v.slice();
      if (row.length !== m || row.some((e) => typeof e !== 'number' || !Number.isFinite(e))) {
        throw new RangeError(`simulate: the input must return ${m} finite value(s)`);
      }
      return row;
    };
    return this.dt > 0
      ? this.simulateDiscrete(input, ts, start)
      : this.simulateContinuous(input, ts, start);
  }

  private combineAt(
    P: number[][],
    Q: number[][],
    key: ['A', 'B'] | ['C', 'D'],
    x: number[],
    u: number[],
    past: (tau: number) => { x: number[]; u: number[] }
  ): number[] {
    const out = new Array<number>(P.length === 0 ? Q.length : P.length).fill(0);
    const accumulate = (M: number[][], v: number[]): void => {
      if (v.length === 0 || M.length === 0) return;
      matVec(M, v).forEach((e, i) => {
        out[i] += e;
      });
    };
    accumulate(P, x);
    accumulate(Q, u);
    for (const term of this.terms) {
      const h = past(term.delay);
      accumulate(term[key[0]], h.x);
      accumulate(term[key[1]], h.u);
    }
    return out;
  }

  private simulateDiscrete(
    input: (t: number) => number[],
    ts: number[],
    x0: number[]
  ): DelayResponse {
    const last = Math.round(ts[ts.length - 1] / this.dt);
    const xs: number[][] = [x0];
    const us: number[][] = [];
    const ys: number[][] = [];
    for (let k = 0; k <= last; k++) {
      us.push(input(k * this.dt));
      const past = (tau: number): { x: number[]; u: number[] } =>
        k - tau >= 0
          ? { x: xs[k - tau], u: us[k - tau] }
          : { x: x0, u: new Array<number>(this.inputs).fill(0) };
      ys.push(this.combineAt(this.C, this.D, ['C', 'D'], xs[k], us[k], past));
      if (this.states > 0) {
        xs.push(this.combineAt(this.A, this.B, ['A', 'B'], xs[k], us[k], past));
      } else {
        xs.push([]);
      }
    }
    const at = ts.map((v) => {
      const k = Math.round(v / this.dt);
      if (Math.abs(v / this.dt - k) > 1e-9 * Math.max(1, k)) {
        throw new RangeError('simulate: t must hold whole multiples of the sample time');
      }
      return k;
    });
    return { t: ts, y: at.map((k) => ys[k]), x: at.map((k) => xs[k]) };
  }

  private simulateContinuous(
    input: (t: number) => number[],
    ts: number[],
    x0: number[]
  ): DelayResponse {
    const end = ts[ts.length - 1];
    const taus = this.terms.map((v) => v.delay);
    // Steps must end wherever a jump at t = 0 reaches the equations, up to order 5.
    let front = [0];
    const marks = new Set<number>(ts);
    for (let k = 0; k < 5; k++) {
      const next = new Set<number>();
      for (const a of front) for (const d of taus) if (a + d < end) next.add(a + d);
      next.forEach((v) => marks.add(v));
      front = [...next];
      if (front.length > 500) break;
    }
    const grid = [...marks]
      .sort((a, b) => a - b)
      .filter((v, i, g) => i === 0 || v - g[i - 1] > 1e-13 * Math.max(1, end));
    const rate = frobeniusNorm(this.A) + this.terms.reduce((s, v) => s + frobeniusNorm(v.A), 0);
    const hMax = Math.min(
      taus.length > 0 ? taus[0] : Number.POSITIVE_INFINITY,
      rate > 0 ? 0.02 / rate : Number.POSITIVE_INFINITY,
      end > 0 ? end / 200 : 1
    );
    const T: number[] = [0];
    const X: number[][] = [x0];
    const slopeL: number[][] = [new Array<number>(this.states).fill(0)];
    const slopeR: number[][] = [];
    const stateAt = (time: number): number[] => {
      if (time < 0 || this.states === 0) return x0;
      let lo = 0;
      let hi = T.length - 1;
      if (time >= T[hi]) return X[hi];
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (T[mid] <= time) lo = mid;
        else hi = mid;
      }
      const h = T[hi] - T[lo];
      const s = (time - T[lo]) / h;
      const h00 = (1 + 2 * s) * (1 - s) * (1 - s);
      const h10 = s * (1 - s) * (1 - s);
      const h01 = s * s * (3 - 2 * s);
      const h11 = s * s * (s - 1);
      return X[lo].map(
        (v, i) => h00 * v + h10 * h * slopeR[lo][i] + h01 * X[hi][i] + h11 * h * slopeL[hi][i]
      );
    };
    // `side` picks the one-sided input limit so that a jump at a step end is not smeared.
    const rhs = (time: number, x: number[], side: number): number[] =>
      this.combineAt(this.A, this.B, ['A', 'B'], x, input(time + side), (tau) => ({
        x: stateAt(time - tau),
        u: input(time - tau + side),
      }));
    for (let g = 1; g < grid.length; g++) {
      const steps = Math.max(1, Math.ceil((grid[g] - grid[g - 1]) / hMax));
      const h = (grid[g] - grid[g - 1]) / steps;
      const eps = 1e-9 * h;
      for (let k = 0; k < steps; k++) {
        const t0 = grid[g - 1] + k * h;
        const x = X[X.length - 1];
        if (this.states === 0) {
          T.push(t0 + h);
          X.push([]);
          continue;
        }
        const k1 = rhs(t0, x, eps);
        const k2 = rhs(
          t0 + h / 2,
          x.map((v, i) => v + (h / 2) * k1[i]),
          0
        );
        const k3 = rhs(
          t0 + h / 2,
          x.map((v, i) => v + (h / 2) * k2[i]),
          0
        );
        const k4 = rhs(
          t0 + h,
          x.map((v, i) => v + h * k3[i]),
          -eps
        );
        const next = x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
        slopeR.push(k1);
        const t1 = k === steps - 1 ? grid[g] : t0 + h;
        slopeL.push(rhs(t1, next, -eps));
        T.push(t1);
        X.push(next);
      }
    }
    const x = ts.map((v) => stateAt(v).slice());
    const y = ts.map((v, i) =>
      this.combineAt(this.C, this.D, ['C', 'D'], x[i], input(v), (tau) => ({
        x: stateAt(v - tau),
        u: input(v - tau),
      }))
    );
    return { t: ts, y, x };
  }
}

function stackDiagonal(a: NormalizedStateSpace, b: NormalizedStateSpace): NormalizedStateSpace {
  const pad = (M: number[][], left: number, right: number): number[][] =>
    M.map((r) => [...new Array<number>(left).fill(0), ...r, ...new Array<number>(right).fill(0)]);
  const [na, nb] = [a.A.length, b.A.length];
  const [ma, mb] = [a.D[0].length, b.D[0].length];
  return {
    A: [...pad(a.A, 0, nb), ...pad(b.A, na, 0)],
    B: [...pad(a.B, 0, mb), ...pad(b.B, ma, 0)],
    C: [...pad(a.C, 0, nb), ...pad(b.C, na, 0)],
    D: [...pad(a.D, 0, mb), ...pad(b.D, ma, 0)],
  };
}

/** Close the last `q` channels of `plant` through `delta` (an upper-channel-preserving LFT). */
function closeUpper(
  plant: NormalizedStateSpace,
  delta: NormalizedStateSpace,
  m: number,
  p: number
): NormalizedStateSpace {
  const total = plant.D[0].length;
  const q = total - m;
  const outs = plant.D.length;
  // delta reads the last q outputs and writes the last q inputs.
  const wide: NormalizedStateSpace = {
    A: delta.A,
    B: delta.B.map((r) => [...new Array<number>(p).fill(0), ...r]),
    C: [...zerosMat(m, delta.A.length), ...delta.C],
    D: [...zerosMat(m, p + q), ...delta.D.map((r) => [...new Array<number>(p).fill(0), ...r])],
  };
  const closed = feedbackSsRaw(plant, wide, 1);
  const inMap = zerosMat(total, m);
  for (let i = 0; i < m; i++) inMap[i][i] = 1;
  const outMap = zerosMat(p, outs);
  for (let i = 0; i < p; i++) outMap[i][i] = 1;
  const pre: NormalizedStateSpace = { A: [], B: [], C: zerosMat(total, 0), D: inMap };
  const post: NormalizedStateSpace = { A: [], B: [], C: zerosMat(p, 0), D: outMap };
  return seriesSsRaw(seriesSsRaw(pre, closed), post);
}

/** Exact state-space model of a delay by `k` samples. */
function shiftRegister(k: number, dt: number): StateSpaceModel {
  const A = zerosMat(k, k);
  const B = zerosMat(k, 1);
  const C = zerosMat(1, k);
  for (let i = 1; i < k; i++) A[i][i - 1] = 1;
  B[0][0] = 1;
  C[0][k - 1] = 1;
  return new StateSpaceModel(A, B, C, [[0]], dt);
}

/**
 * Create a state-space model with delayed terms (MATLAB `delayss`).
 *
 * `delayss(sys)` writes an LTI model with input, output or I/O delays in this form. Use it
 * in front of {@link feedback}, {@link parallel} or {@link connect} when the result has
 * internal delays.
 *
 * @param A - State matrix (`n x n`), or an LTI model
 * @param B - Input matrix (`n x m`)
 * @param C - Output matrix (`p x n`)
 * @param D - Feedthrough matrix (`p x m`), or `null` for zero
 * @param terms - Delayed terms `{ delay, a, b, c, d }`; omitted matrices are zero
 * @param dt - Sample time (`0` for continuous time; delays then count seconds, else samples)
 * @returns Delay model
 *
 * @example
 * // x' = -x(t - 1) + u, y = x
 * const sys = delayss([[0]], [[1]], [[1]], [[0]], [{ delay: 1, a: [[-1]] }]);
 * sys.dcgain(); // => [[1]]
 */
export function delayss(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  C: ControlMatrixInput,
  D: ControlMatrixInput | null,
  terms: readonly DelayTerm[],
  dt?: number
): DelayStateSpaceModel;
export function delayss(sys: LtiModelInput): DelayStateSpaceModel;
/** Implementation of the `delayss` overloads. */
export function delayss(
  A: ControlMatrixInput | LtiModelInput,
  B?: ControlMatrixInput,
  C?: ControlMatrixInput,
  D: ControlMatrixInput | null = null,
  terms: readonly DelayTerm[] = [],
  dt = 0
): DelayStateSpaceModel {
  if (B === undefined || C === undefined) return toDelayModel(A as LtiModelInput);
  return new DelayStateSpaceModel(abcdNormalize(A as ControlMatrixInput, B, C, D), terms, dt);
}

/**
 * Write an LTI model with input, output or I/O delays as an exact delay state-space model.
 *
 * @param sys - LTI model or delay model
 * @returns Equivalent {@link DelayStateSpaceModel}
 */
export function toDelayModel(sys: LtiModelInput | DelayStateSpaceModel): DelayStateSpaceModel {
  if (sys instanceof DelayStateSpaceModel) return sys;
  const model = toLtiModel(sys, 'any', 'delayss');
  if (!model.isProper) throw new RangeError('delayss: the model must be proper');
  const s = model.toSs();
  const { states: n, inputs: m, outputs: p } = s;
  const tau = channelDelays(model);
  const terms: DelayTerm[] = [];
  const add = (delay: number, part: Partial<NormalizedStateSpace>): void => {
    const e = emptyParts(n, m, p);
    terms.push({
      delay,
      a: part.A ?? e.A,
      b: part.B ?? e.B,
      c: part.C ?? e.C,
      d: part.D ?? e.D,
    });
  };
  if (model.ioDelay === undefined) {
    // Input delays act on B; output delays on C; the feedthrough sees their sum.
    for (let j = 0; j < m; j++) {
      add(model.inputDelay[j], { B: s.B.map((r) => r.map((v, k) => (k === j ? v : 0))) });
      for (let i = 0; i < p; i++) {
        const D = zerosMat(p, m);
        D[i][j] = s.D[i][j];
        add(tau[i][j], { D });
      }
    }
    for (let i = 0; i < p; i++) {
      add(model.outputDelay[i], { C: s.C.map((r, k) => (k === i ? r.slice() : r.map(() => 0))) });
    }
    return new DelayStateSpaceModel(
      { A: s.A, B: zerosMat(n, m), C: zerosMat(p, n), D: zerosMat(p, m) },
      terms,
      model.dt,
      model
    );
  }
  // A general delay matrix needs one copy of the states per input.
  const N = n * m;
  const A = zerosMat(N, N);
  const B = zerosMat(N, m);
  for (let j = 0; j < m; j++) {
    for (let r = 0; r < n; r++) {
      B[j * n + r][j] = s.B[r][j];
      for (let c = 0; c < n; c++) A[j * n + r][j * n + c] = s.A[r][c];
    }
    for (let i = 0; i < p; i++) {
      const c = zerosMat(p, N);
      const d = zerosMat(p, m);
      for (let k = 0; k < n; k++) c[i][j * n + k] = s.C[i][k];
      d[i][j] = s.D[i][j];
      terms.push({ delay: tau[i][j], c, d });
    }
  }
  return new DelayStateSpaceModel(
    { A, B, C: zerosMat(p, N), D: zerosMat(p, m) },
    terms,
    model.dt,
    model
  );
}

/**
 * Total delay from every input to every output (MATLAB `totaldelay`).
 *
 * Sums the input, output and I/O delays: seconds in continuous time, samples in
 * discrete time.
 *
 * @param sys - LTI model
 * @returns `outputs x inputs` delay matrix
 *
 * @example
 * totaldelay(tf([1], [1, 1], { inputDelay: [2], outputDelay: [3] })); // => [[5]]
 */
export function totaldelay(sys: LtiModelInput): number[][] {
  return channelDelays(toLtiModel(sys, 'any', 'totaldelay'));
}

/**
 * Replace the delays of a discrete-time model by poles at `z = 0` (MATLAB `absorbDelay`).
 *
 * A model without delays comes back unchanged. Continuous delays are not rational, so a
 * delayed continuous model throws; use {@link pade} there.
 *
 * @param sys - Discrete-time LTI model with whole-sample delays
 * @returns Delay-free model of the same type
 *
 * @example
 * absorbDelay(tf([1], [1, -0.5], { dt: 1, inputDelay: [2] })).den; // => [1, -0.5, 0, 0]
 */
export function absorbDelay(sys: LtiModelInput): LtiModel {
  const model = toLtiModel(sys, 'any', 'absorbDelay');
  if (!hasDelay(model)) return model;
  if (model.isContinuous) {
    throw new RangeError('absorbDelay: continuous-time delays are not rational; use pade');
  }
  return absorbed(model, 'absorbDelay');
}

/** Result of `pade(T, N)`. */
export interface DelayApproximation {
  /** Numerator coefficients, highest power first. */
  num: number[];
  /** Denominator coefficients, highest power first. */
  den: number[];
  /** The approximation as a transfer-function model. */
  sys: TransferFunctionModel;
}

/** Denominator of the `(N, N)` Pade approximant of `exp(-s T)` in ascending powers of `s T`, leading term one. */
function padeCoefficients(N: number): number[] {
  // c_k = (2N - k)! N! / ((2N)! k! (N - k)!)
  const c = [1];
  for (let k = 1; k <= N; k++) c.push((c[k - 1] * (N - k + 1)) / (k * (2 * N - k + 1)));
  return c;
}

function checkPadeOrder(N: unknown, name: string): number {
  if (typeof N !== 'number' || !Number.isInteger(N) || N < 0 || N > 50) {
    throw new RangeError(`${name}: the order must be an integer in 0..50, got ${String(N)}`);
  }
  return N;
}

/**
 * Pade approximation of a time delay (MATLAB `pade`).
 *
 * `pade(T, N)` returns the `N`th-order all-pass approximation of `exp(-s T)` with a
 * monic denominator. `pade(sys, N)` replaces every delay of a continuous-time model (or
 * of a {@link delayss} model) by such approximations. Orders above about 10 give badly
 * scaled coefficients.
 *
 * @param T - Delay in seconds, or a model with delays
 * @param N - Approximation order (default 1)
 * @returns `{ num, den, sys }` for a delay; a delay-free model for a model
 *
 * @example
 * pade(1, 1).den; // => [1, 2]   (2 - s) / (s + 2)
 */
export function pade(T: number, N?: number): DelayApproximation;
export function pade(sys: DelayStateSpaceModel, N?: number): StateSpaceModel;
export function pade(sys: LtiModelInput, N?: number): LtiModel;
/** Implementation of the `pade` overloads. */
export function pade(
  T: number | LtiModelInput | DelayStateSpaceModel,
  N = 1
): DelayApproximation | LtiModel {
  const order = checkPadeOrder(N, 'pade');
  if (typeof T === 'number') {
    if (!Number.isFinite(T) || T < 0) {
      throw new RangeError(`pade: the delay must be finite and >= 0, got ${T}`);
    }
    if (T === 0 || order === 0) {
      return { num: [1], den: [1], sys: new TransferFunctionModel([1], [1]) };
    }
    const c = padeCoefficients(order);
    const lead = c[order] * T ** order;
    const den = c.map((v, k) => (v * T ** k) / lead).reverse();
    const num = den.map((v, i) => ((order - i) % 2 === 0 ? v : -v));
    return { num, den, sys: new TransferFunctionModel(num, den) };
  }
  if (T instanceof DelayStateSpaceModel) {
    if (T.dt > 0) throw new RangeError('pade: the model must be continuous-time');
    return T.toDelayFree(order);
  }
  const model = toLtiModel(T, 'any', 'pade');
  if (model.isDiscrete) {
    throw new RangeError('pade: the model must be continuous-time; use absorbDelay');
  }
  if (!hasDelay(model)) return model;
  const meta: LtiSystemOptions = {
    name: model.name,
    inputName: model.inputName,
    outputName: model.outputName,
  };
  const tau = channelDelays(model);
  if (model instanceof StateSpaceModel) {
    const free = toDelayModel(model).toDelayFree(order);
    return new StateSpaceModel(free.A, free.B, free.C, free.D, meta);
  }
  const g = model.toTf();
  const cells = g.numMatrix.map((row, i) =>
    row.map((num, j) => {
      const d = pade(tau[i][j], order);
      return { num: ctrlPolyMul(num, d.num), den: ctrlPolyMul(g.denMatrix[i][j], d.den) };
    })
  );
  const out = g.isSiso
    ? new TransferFunctionModel(cells[0][0].num, cells[0][0].den, meta)
    : new TransferFunctionModel(
        cells.map((r) => r.map((c) => c.num)),
        cells.map((r) => r.map((c) => c.den)),
        meta
      );
  return model instanceof ZerosPolesGainModel ? out.toZpk() : out;
}

/**
 * Thiran all-pass approximation of a fractional delay (MATLAB `thiran`).
 *
 * Returns the discrete-time filter with maximally flat group delay `tau`. A delay that is
 * a whole multiple of `Ts` gives the exact shift `z^-k`; otherwise the order is
 * `ceil(tau / Ts)`.
 *
 * @param tau - Delay in seconds (`>= 0`)
 * @param Ts - Sample time in seconds
 * @returns Discrete-time transfer function
 *
 * @example
 * thiran(2.4, 1).den; // => [1, 0.5294, -0.0481, 0.0042]
 */
export function thiran(tau: number, Ts: number): TransferFunctionModel {
  if (typeof tau !== 'number' || !Number.isFinite(tau) || tau < 0) {
    throw new RangeError(`thiran: tau must be finite and >= 0, got ${String(tau)}`);
  }
  if (typeof Ts !== 'number' || !Number.isFinite(Ts) || Ts <= 0) {
    throw new RangeError(`thiran: Ts must be finite and positive, got ${String(Ts)}`);
  }
  const d = tau / Ts;
  const whole = Math.round(d);
  if (Math.abs(d - whole) <= 4 * 2.220446049250313e-16 * Math.max(1, whole)) {
    return new TransferFunctionModel([1], [1, ...new Array<number>(whole).fill(0)], Ts);
  }
  const N = Math.ceil(d);
  const a = [1];
  let binom = 1;
  for (let k = 1; k <= N; k++) {
    binom = (binom * (N - k + 1)) / k;
    let prod = 1;
    for (let i = 0; i <= N; i++) prod *= (d - N + i) / (d - N + k + i);
    a.push((k % 2 === 0 ? 1 : -1) * binom * prod);
  }
  return new TransferFunctionModel(a.slice().reverse(), a, Ts);
}

/** Add delays to the channels of a model; shared by the Mathematica-named wrappers. */
export function withInputDelay(sys: LtiModelInput, tau: number): LtiModel {
  const model = toLtiModel(sys, 'any', 'systemsModelDelay');
  const meta: LtiSystemOptions = {
    ...ioMetadata(model),
    inputDelay: model.inputDelay.map((d) => d + tau),
  };
  if (model instanceof StateSpaceModel) {
    return new StateSpaceModel(model.A, model.B, model.C, model.D, {
      ...meta,
      stateName: model.stateName,
    });
  }
  if (model instanceof ZerosPolesGainModel) {
    return new ZerosPolesGainModel(model.zerosList, model.polesList, model.gain, meta);
  }
  return model.isSiso
    ? new TransferFunctionModel(model.num, model.den, meta)
    : new TransferFunctionModel(model.numMatrix, model.denMatrix, meta);
}

/**
 * Pure time delay, alone or in front of a model (Mathematica `SystemsModelDelay`).
 *
 * `systemsModelDelay(tau)` is the model `exp(-s tau)`; `systemsModelDelay(tau, dt)` with a
 * number is `z^-tau` in samples; `systemsModelDelay(tau, sys)` delays every input of `sys`.
 *
 * @param tau - Delay: seconds, or whole samples in discrete time
 * @param sysOrDt - Model to delay, or the sample time of the pure delay
 * @returns LTI model that carries the delay
 *
 * @example
 * totaldelay(systemsModelDelay(0.5, tf([1], [1, 1]))); // => [[0.5]]
 */
export function systemsModelDelay(tau: number, sysOrDt: LtiModelInput | number = 0): LtiModel {
  if (typeof tau !== 'number' || !Number.isFinite(tau) || tau < 0) {
    throw new RangeError(`systemsModelDelay: tau must be finite and >= 0, got ${String(tau)}`);
  }
  const target =
    typeof sysOrDt === 'number' ? new TransferFunctionModel([1], [1], sysOrDt) : sysOrDt;
  const dt = isLtiModel(target) ? target.dt : toLtiModel(target, 'any', 'systemsModelDelay').dt;
  if (dt > 0 && !Number.isInteger(tau)) {
    throw new RangeError(
      `systemsModelDelay: discrete-time delays must be whole samples, got ${tau}`
    );
  }
  return withInputDelay(target, tau);
}

/**
 * Delay-free approximation of a model with delays (Mathematica `SystemsModelDelayApproximate`).
 *
 * Continuous-time delays become Pade approximations of the given order; discrete-time
 * delays become exact shift registers.
 *
 * @param sys - LTI model or delay model
 * @param order - Pade order (default 1)
 * @returns Delay-free model
 *
 * @example
 * systemsModelDelayApproximate(systemsModelDelay(1), 1); // (2 - s) / (s + 2)
 */
export function systemsModelDelayApproximate(
  sys: LtiModelInput | DelayStateSpaceModel,
  order = 1
): LtiModel {
  checkPadeOrder(order, 'systemsModelDelayApproximate');
  if (sys instanceof DelayStateSpaceModel) return sys.toDelayFree(order);
  const model = toLtiModel(sys, 'any', 'systemsModelDelayApproximate');
  return model.isDiscrete ? absorbDelay(model) : pade(model, order);
}

/**
 * Smith delay compensator (Mathematica `SmithDelayCompensator`).
 *
 * For a plant `P0(s) exp(-s tau)` and a controller `K` designed for the delay-free `P0`,
 * returns `C = K / (1 + K P0 (1 - exp(-s tau)))`. In a negative feedback loop with the
 * plant, `C` gives the closed loop `exp(-s tau) K P0 / (1 + K P0)`: the delay leaves the
 * characteristic equation.
 *
 * @param sys - SISO plant with a transport delay
 * @param controller - SISO controller for the delay-free plant
 * @returns Compensator as a delay state-space model
 *
 * @example
 * smithDelayCompensator(systemsModelDelay(1, tf([1], [1, 1])), tf([2], [1])).terms[0].delay; // => 1
 */
export function smithDelayCompensator(
  sys: LtiModelInput,
  controller: LtiModelInput
): DelayStateSpaceModel {
  const plant = toLtiModel(sys, 'any', 'smithDelayCompensator');
  const con = toLtiModel(controller, 'any', 'smithDelayCompensator');
  for (const [label, g] of [
    ['plant', plant],
    ['controller', con],
  ] as const) {
    if (g.inputs !== 1 || g.outputs !== 1) {
      throw new RangeError(
        `smithDelayCompensator: the ${label} must be single-input single-output`
      );
    }
    if (!g.isProper) throw new RangeError(`smithDelayCompensator: the ${label} must be proper`);
  }
  if (hasDelay(con))
    throw new RangeError('smithDelayCompensator: the controller must be delay-free');
  if (Math.abs(plant.dt - con.dt) > 1e-12 * Math.max(plant.dt, con.dt)) {
    throw new RangeError('smithDelayCompensator: plant and controller need the same sample time');
  }
  const tau = channelDelays(plant)[0][0];
  const P = plant.toSs();
  const K = con.toSs();
  const [np, nk] = [P.states, K.states];
  const dp = P.D[0][0];
  const dk = K.D[0][0];
  if (dp !== 0 && dk !== 0) {
    throw new RangeError(
      'smithDelayCompensator: plant and controller cannot both have direct feedthrough'
    );
  }
  // e = r - yp + yp(t - tau), u = Ck xk + dk e, yp = Cp xp + dp u.
  const n = nk + np;
  const row = (len: number, at: number, v: readonly number[]): number[] => {
    const out = new Array<number>(len).fill(0);
    v.forEach((e, i) => {
      out[at + i] = e;
    });
    return out;
  };
  const cp = row(n, nk, np > 0 ? P.C[0] : []);
  const ck = row(n, 0, nk > 0 ? K.C[0] : []);
  // With dp dk = 0: yp = cp x + dp ck x, and e(t) needs only x(t) and x(t - tau).
  const yp = cp.map((v, i) => v + dp * ck[i]);
  const uNow = ck.map((v, i) => v - dk * yp[i]);
  const uLate = yp.map((v) => dk * v);
  const bk = Array.from({ length: n }, (_, i) => (i < nk ? K.B[i][0] : 0));
  const bp = Array.from({ length: n }, (_, i) => (i >= nk ? P.B[i - nk][0] : 0));
  const A0 = zerosMat(n, n);
  for (let i = 0; i < nk; i++) for (let j = 0; j < nk; j++) A0[i][j] = K.A[i][j];
  for (let i = 0; i < np; i++) for (let j = 0; j < np; j++) A0[nk + i][nk + j] = P.A[i][j];
  const outer = (b: number[], c: number[]): number[][] => b.map((x) => c.map((y) => x * y));
  return new DelayStateSpaceModel(
    {
      A: addMat(
        A0,
        addMat(
          outer(
            bk,
            yp.map((v) => -v)
          ),
          outer(bp, uNow)
        )
      ),
      B: bk.map((v, i) => [v + bp[i] * dk]),
      C: [uNow],
      D: [[dk]],
    },
    [{ delay: tau, a: addMat(outer(bk, yp), outer(bp, uLate)), c: [uLate] }],
    plant.dt
  );
}
