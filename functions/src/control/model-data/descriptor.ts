/**
 * Descriptor state-space models `E x' = A x + B u`, `y = C x + D u`.
 *
 * @packageDocumentation
 */

import { abcdNormalize } from '../conversions.js';
import {
  assertSquareMat,
  cloneMat,
  ctrlPolyMul,
  eyeMat,
  frobeniusNorm,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixSingularValues,
  mulMat,
  solveComplexMatrixSystem,
  toComplexPoint,
  toFiniteMatrix,
  zerosMat,
  addMat,
} from '../linalg-helpers.js';
import {
  type DtOrOptions,
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  toLtiModel,
} from '../models.js';
import type {
  ComplexPoint,
  ControlComplexInput,
  ControlMatrixInput,
  LtiSystemOptions,
  NormalizedStateSpace,
} from '../types.js';
import { ioMetadata } from '../system-kernels/model-access.js';
import { descriptorZeros, weierstrassForm } from '../system-kernels/structure.js';

/** Slow (finite) and fast (infinite) parts of a descriptor model in Weierstrass coordinates. */
export interface SlowFastParts {
  /** Finite dynamics `(As, Bs, Cs, D)`. */
  slow: NormalizedStateSpace;
  /** Nilpotent matrix of the fast part `N xf' = xf + Bf u`. */
  N: number[][];
  /** Fast input matrix. */
  Bf: number[][];
  /** Fast output matrix. */
  Cf: number[][];
  /** Left transformation: `P E T = diag(I, N)`, `P A T = diag(As, I)`. */
  P: number[][];
  /** Right transformation. */
  T: number[][];
}

/**
 * Immutable descriptor (implicit, generalized) state-space model
 * `E x' = A x + B u`, `y = C x + D u` with a regular pencil `s E - A`.
 *
 * `E` may be singular, so the model can represent improper transfer functions and
 * algebraic constraints. Create it with {@link dss}.
 */
export class DescriptorStateSpaceModel {
  /** Model representation tag (`'dss'`). */
  readonly type = 'dss';
  /** State matrix (`n x n`). */
  readonly A: number[][];
  /** Input matrix (`n x m`). */
  readonly B: number[][];
  /** Output matrix (`p x n`). */
  readonly C: number[][];
  /** Feedthrough matrix (`p x m`). */
  readonly D: number[][];
  /** Descriptor matrix (`n x n`). */
  readonly E: number[][];
  /** Sample period (`0` for continuous time). */
  readonly dt: number;
  /** Number of descriptor states. */
  readonly states: number;
  /** Number of input channels. */
  readonly inputs: number;
  /** Number of output channels. */
  readonly outputs: number;
  /** Channel names and delays, as constructor options. */
  readonly metadata: LtiSystemOptions;

  /** Build and validate a descriptor model; see {@link dss}. */
  constructor(
    A: ControlMatrixInput,
    B: ControlMatrixInput,
    C: ControlMatrixInput,
    D: ControlMatrixInput | null,
    E: ControlMatrixInput,
    dtOrOpts?: DtOrOptions
  ) {
    const s = abcdNormalize(A, B, C, D);
    const n = s.A.length;
    const Em = toFiniteMatrix(E, 'dss');
    if (assertSquareMat(Em, 'dss') !== n) {
      throw new RangeError(`dss: E must be ${n} x ${n}`);
    }
    // The state-space constructor validates sample time, names and delays.
    const probe = new StateSpaceModel(s.A, s.B, s.C, s.D, dtOrOpts);
    this.A = s.A;
    this.B = s.B;
    this.C = s.C;
    this.D = s.D;
    this.E = Em;
    this.dt = probe.dt;
    this.states = n;
    this.inputs = probe.inputs;
    this.outputs = probe.outputs;
    this.metadata = ioMetadata(probe);
  }

  /** MATLAB-style alias for {@link dt}. */
  get Ts(): number {
    return this.dt;
  }

  /** Split the model into its finite and infinite dynamics (Weierstrass form). */
  slowFast(): SlowFastParts {
    const w = weierstrassForm(this.E, this.A, 'dss');
    const ns = w.As.length;
    const B = mulMat(w.P, this.B, this.inputs);
    const C = mulMat(this.C, w.T, this.states);
    return {
      slow: {
        A: w.As,
        B: B.slice(0, ns),
        C: C.map((r) => r.slice(0, ns)),
        D: cloneMat(this.D),
      },
      N: w.N,
      Bf: B.slice(ns),
      Cf: C.map((r) => r.slice(ns)),
      P: w.P,
      T: w.T,
    };
  }

  /** Coefficients `-Cf N^k Bf` of `s^k`, `k = 0, 1, ...`, contributed by the infinite dynamics. */
  private polynomialPart(parts: SlowFastParts): number[][][] {
    const out: number[][][] = [];
    let X = parts.Bf;
    for (let k = 0; k < parts.N.length; k++) {
      out.push(mulMat(parts.Cf, X, this.inputs).map((r) => r.map((v) => (v === 0 ? 0 : -v))));
      X = mulMat(parts.N, X, this.inputs);
    }
    return out;
  }

  /** Finite poles: the finite generalized eigenvalues of `(A, E)`. */
  poles(): ComplexPoint[] {
    return matrixEigvals(this.slowFast().slow.A);
  }

  /** Finite invariant zeros. */
  zeros(): ComplexPoint[] {
    return descriptorZeros(this, this.E).zeros;
  }

  /** `true` when the transfer function is proper. */
  get isProper(): boolean {
    const parts = this.slowFast();
    const scale =
      (1 + frobeniusNorm(parts.Cf) * frobeniusNorm(parts.Bf)) * (1 + frobeniusNorm(parts.N));
    return this.polynomialPart(parts)
      .slice(1)
      .every((M) => frobeniusNorm(M) <= 1e-10 * scale);
  }

  /** Evaluate the transfer matrix `D + C (s E - A)^-1 B`. */
  evalfr(s: ControlComplexInput): ComplexPoint | ComplexPoint[][] {
    const z = toComplexPoint(s, 'evalfr');
    const M = this.E.map((row, i) =>
      row.map((e, j) => ({ re: e * z.re - this.A[i][j], im: e * z.im }))
    );
    const X = solveComplexMatrixSystem(
      M,
      this.B.map((r) => r.map((v) => ({ re: v, im: 0 }))),
      'evalfr'
    );
    const H = this.D.map((row, i) =>
      row.map((d, j) => {
        let re = d;
        let im = 0;
        for (let k = 0; k < this.states; k++) {
          re += this.C[i][k] * X[k][j].re;
          im += this.C[i][k] * X[k][j].im;
        }
        return { re, im };
      })
    );
    return this.inputs === 1 && this.outputs === 1 ? H[0][0] : H;
  }

  /** Explicit state-space equivalent; throws when the model is improper. See {@link dss2ss}. */
  toSs(): StateSpaceModel {
    const s = matrixSingularValues(cloneMat(this.E));
    if (this.states === 0 || s[0] / s[s.length - 1] < 1e12) {
      const Ei = invertMatrix(this.E, 'dss2ss');
      return new StateSpaceModel(
        mulMat(Ei, this.A),
        mulMat(Ei, this.B),
        this.C,
        this.D,
        this.metadata
      );
    }
    if (!this.isProper) {
      throw new RangeError('dss2ss: the model is improper and has no explicit state-space form');
    }
    const parts = this.slowFast();
    const poly = this.polynomialPart(parts);
    const D = poly.length > 0 ? addMat(this.D, poly[0]) : this.D;
    const { slow } = parts;
    return new StateSpaceModel(
      slow.A,
      slow.A.length > 0 ? slow.B : [],
      slow.A.length > 0 ? slow.C : [],
      D,
      this.metadata
    );
  }

  /** Transfer-function equivalent (SISO models may be improper). */
  toTf(): TransferFunctionModel {
    if (this.inputs !== 1 || this.outputs !== 1) return this.toSs().toTf();
    const parts = this.slowFast();
    const scale =
      (1 + frobeniusNorm(parts.Cf) * frobeniusNorm(parts.Bf)) * (1 + frobeniusNorm(parts.N));
    const poly = this.polynomialPart(parts).map((M, k) =>
      k > 0 && Math.abs(M[0][0]) <= 1e-10 * scale ? 0 : M[0][0]
    );
    const { slow } = parts;
    const base =
      slow.A.length === 0
        ? new TransferFunctionModel([this.D[0][0]], [1])
        : new StateSpaceModel(slow.A, slow.B, slow.C, this.D).toTf();
    const extra = ctrlPolyMul(poly.length > 0 ? poly.slice().reverse() : [0], base.den);
    const num = extra.slice();
    const offset = num.length - base.num.length;
    base.num.forEach((v, i) => {
      num[offset + i] += v;
    });
    return new TransferFunctionModel(num, base.den.slice(), this.metadata);
  }
}

/** Result of {@link dssdata}. */
export interface DssData {
  /** State matrix. */
  A: number[][];
  /** Input matrix. */
  B: number[][];
  /** Output matrix. */
  C: number[][];
  /** Feedthrough matrix. */
  D: number[][];
  /** Descriptor matrix (`I` for explicit models). */
  E: number[][];
  /** Sample period (`0` for continuous time). */
  Ts: number;
}

/**
 * Create a descriptor state-space model `E x' = A x + B u`, `y = C x + D u` (MATLAB `dss`).
 *
 * @param A - State matrix (`n x n`)
 * @param B - Input matrix (`n x m`)
 * @param C - Output matrix (`p x n`)
 * @param D - Feedthrough matrix (`p x m`), or `null` for zero
 * @param E - Descriptor matrix (`n x n`), may be singular
 * @param dtOrOpts - Sample time or model options
 * @returns Descriptor model
 *
 * @example
 * dss([[-5]], [[3]], [[1]], [[0]], [[2]]).poles(); // => [{ re: -2.5, im: 0 }]
 */
export function dss(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  C: ControlMatrixInput,
  D: ControlMatrixInput | null,
  E: ControlMatrixInput,
  dtOrOpts?: DtOrOptions
): DescriptorStateSpaceModel {
  return new DescriptorStateSpaceModel(A, B, C, D, E, dtOrOpts);
}

/**
 * Descriptor form of any LTI model, improper transfer functions included
 * (Mathematica `StateSpaceModel[..., DescriptorStateSpace -> True]`).
 *
 * The polynomial part of an improper channel becomes a nilpotent chain with a
 * singular `E`. Proper models get `E = I`.
 *
 * @param sys - LTI model, tuple or descriptor model
 * @returns Descriptor model with the same transfer function
 *
 * @example
 * descriptorStateSpace(tf([1, 0], [1])).E; // singular E: a pure differentiator
 */
export function descriptorStateSpace(
  sys: LtiModelInput | DescriptorStateSpaceModel
): DescriptorStateSpaceModel {
  if (sys instanceof DescriptorStateSpaceModel) return sys;
  const model = toLtiModel(sys, 'any', 'descriptorStateSpace');
  if (model.isProper) {
    const s = model.toSs();
    return new DescriptorStateSpaceModel(s.A, s.B, s.C, s.D, eyeMat(s.states), ioMetadata(model));
  }
  const g = model.toTf();
  const p = g.outputs;
  const m = g.inputs;
  // Divide every channel: num = q den + r.
  const quotients: number[][][] = [];
  const remainders: number[][][] = [];
  for (let i = 0; i < p; i++) {
    const qr: number[][] = [];
    const rr: number[][] = [];
    for (let j = 0; j < m; j++) {
      const den = g.denMatrix[i][j];
      const rem = g.numMatrix[i][j].slice();
      const q: number[] = [];
      while (rem.length >= den.length) {
        const c = rem[0];
        q.push(c);
        for (let k = 0; k < den.length; k++) rem[k] -= c * den[k];
        rem.shift();
      }
      qr.push(q.reverse());
      rr.push(rem.length > 0 ? rem : [0]);
    }
    quotients.push(qr);
    remainders.push(rr);
  }
  const proper = new TransferFunctionModel(
    remainders,
    g.denMatrix.map((r) => r.map((c) => c.slice())),
    g.dt
  ).toSs();
  const depth = Array.from({ length: m }, (_, j) =>
    quotients.reduce((d, row) => Math.max(d, row[j].length), 0)
  );
  const extra = depth.reduce((s, d) => s + d, 0);
  const n0 = proper.states;
  const n = n0 + extra;
  const A = zerosMat(n, n);
  const E = zerosMat(n, n);
  const B = zerosMat(n, m);
  const C = zerosMat(p, n);
  for (let i = 0; i < n0; i++) {
    E[i][i] = 1;
    for (let j = 0; j < n0; j++) A[i][j] = proper.A[i][j];
    for (let j = 0; j < m; j++) B[i][j] = proper.B[i][j];
    for (let k = 0; k < p; k++) C[k][i] = proper.C[k][i];
  }
  let at = n0;
  for (let j = 0; j < m; j++) {
    for (let k = 0; k < depth[j]; k++) {
      // w_0 = u and w_k = d/dt w_{k-1}.
      A[at + k][at + k] = 1;
      if (k === 0) B[at][j] = -1;
      else E[at + k][at + k - 1] = 1;
      for (let i = 0; i < p; i++) C[i][at + k] = quotients[i][j][k] ?? 0;
    }
    at += depth[j];
  }
  return new DescriptorStateSpaceModel(A, B, C, proper.D, E, ioMetadata(model));
}

/**
 * Extract descriptor matrices from a model (MATLAB `dssdata`).
 *
 * @param sys - Descriptor model or any LTI model (`E = I` for explicit models)
 * @returns `{ A, B, C, D, E, Ts }`
 *
 * @example
 * dssdata(ss([[-1]], [[1]], [[1]], [[0]])).E; // => [[1]]
 */
export function dssdata(sys: LtiModelInput | DescriptorStateSpaceModel): DssData {
  const d = descriptorStateSpace(sys);
  return {
    A: cloneMat(d.A),
    B: cloneMat(d.B),
    C: cloneMat(d.C),
    D: cloneMat(d.D),
    E: cloneMat(d.E),
    Ts: d.dt,
  };
}

/**
 * Convert a descriptor model to an explicit state-space model (MATLAB `dss2ss`).
 *
 * A singular `E` is removed through the Weierstrass form: nondynamic states move into
 * the feedthrough. Improper models have no explicit form and throw a `RangeError`.
 *
 * @param sys - Descriptor model
 * @returns Explicit state-space model with the same transfer function
 *
 * @example
 * dss2ss(dss([[-1, 0], [0, 1]], [[1], [1]], [[1, 1]], [[0]], [[1, 0], [0, 0]])).D; // => [[-1]]
 */
export function dss2ss(sys: DescriptorStateSpaceModel): StateSpaceModel {
  if (!(sys instanceof DescriptorStateSpaceModel)) {
    throw new TypeError('dss2ss: expected a descriptor model created with dss');
  }
  return sys.toSs();
}

/** Result of {@link kroneckerModelDecomposition}. */
export interface KroneckerModelDecompositionResult {
  /** Left transformation `P`. */
  P: number[][];
  /** Right transformation `T` (old state = `T` new state). */
  T: number[][];
  /** Decomposed model: `E = diag(I, N)`, `A = diag(As, I)`. */
  sys: DescriptorStateSpaceModel;
  /** Number of slow (finite) states. */
  slowStates: number;
}

/**
 * Kronecker decomposition of a descriptor model into slow and fast subsystems
 * (Mathematica `KroneckerModelDecomposition`).
 *
 * `P E T = diag(I, N)` and `P A T = diag(As, I)` with `N` nilpotent. The pencil
 * `s E - A` must be regular.
 *
 * @param sys - Descriptor model, or any LTI model
 * @returns `{ P, T, sys, slowStates }`
 *
 * @example
 * kroneckerModelDecomposition(descriptorStateSpace(tf([1, 0], [1]))).slowStates; // => 0
 */
export function kroneckerModelDecomposition(
  sys: LtiModelInput | DescriptorStateSpaceModel
): KroneckerModelDecompositionResult {
  const d = descriptorStateSpace(sys);
  const parts = d.slowFast();
  const ns = parts.slow.A.length;
  const nf = parts.N.length;
  const n = ns + nf;
  const A = zerosMat(n, n);
  const E = zerosMat(n, n);
  for (let i = 0; i < ns; i++) {
    E[i][i] = 1;
    for (let j = 0; j < ns; j++) A[i][j] = parts.slow.A[i][j];
  }
  for (let i = 0; i < nf; i++) {
    A[ns + i][ns + i] = 1;
    for (let j = 0; j < nf; j++) E[ns + i][ns + j] = parts.N[i][j];
  }
  return {
    P: parts.P,
    T: parts.T,
    sys: new DescriptorStateSpaceModel(
      A,
      [...parts.slow.B, ...parts.Bf],
      hcatMat(parts.slow.C, parts.Cf),
      d.D,
      E,
      d.metadata
    ),
    slowStates: ns,
  };
}
