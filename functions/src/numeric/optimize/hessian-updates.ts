/**
 * Quasi-Newton Hessian update strategies and limited-memory inverse-Hessian operator:
 * `HessianUpdateStrategy`, `BFGS`, `SR1`, and `LbfgsInvHessProduct`, matching
 * `scipy.optimize.HessianUpdateStrategy`, `BFGS`, `SR1`, and `LbfgsInvHessProduct`.
 *
 * @packageDocumentation
 */

import type { InverseHessianOperatorLike } from './results.js';
import {
  assertOptFiniteVector,
  assertKnownOptions,
  vecDot as dot,
  optEyeMatrix,
  optMatVec,
  norm2,
} from './validation.js';

/** Approximation mode for {@link HessianUpdateStrategy} (`'hess'` or `'inv_hess'`; `'hess_inv'` accepted as alias). */
export type HessianApproxType = 'hess' | 'inv_hess' | 'hess_inv';

/**
 * Abstract base class for quasi-Newton Hessian update strategies,
 * matching `scipy.optimize.HessianUpdateStrategy`.
 */
export abstract class HessianUpdateStrategy {
  /** Dimension `n` of the problem. */
  protected n = 0;
  /** Whether the strategy maintains the Hessian (`'hess'`) or its inverse (`'inv_hess'`). */
  protected approxType: 'hess' | 'inv_hess' = 'hess';
  /** Current dense matrix representation (`B` or `H`). */
  protected B: number[][] = [];
  /** True before the first successful curvature update. */
  protected firstIteration = true;
  /** Initial scaling factor (`'auto'` or positive scalar). */
  protected readonly initScale: 'auto' | number;

  /**
   * Create a Hessian update strategy.
   *
   * @param initScale - Initial diagonal scaling (`'auto'` or positive number, default `'auto'`).
   */
  constructor(initScale: 'auto' | number = 'auto') {
    if (
      initScale !== 'auto' &&
      (typeof initScale !== 'number' || !(initScale > 0) || !Number.isFinite(initScale))
    ) {
      throw new RangeError(
        'HessianUpdateStrategy: initScale must be "auto" or a positive finite number'
      );
    }
    this.initScale = initScale;
  }

  /**
   * Initialize internal `n x n` matrix representation.
   *
   * @param n - Problem dimension (positive integer).
   * @param approxType - `'hess'` for Hessian `B`, `'inv_hess'` (or `'hess_inv'`) for inverse Hessian `H`.
   */
  initialize(n: number, approxType: HessianApproxType): void {
    if (!Number.isInteger(n) || n < 1) {
      throw new RangeError('HessianUpdateStrategy.initialize: n must be a positive integer');
    }
    if (approxType !== 'hess' && approxType !== 'inv_hess' && approxType !== 'hess_inv') {
      throw new TypeError(
        `HessianUpdateStrategy.initialize: approxType must be 'hess' or 'inv_hess'`
      );
    }
    this.n = n;
    this.approxType = approxType === 'hess' ? 'hess' : 'inv_hess';
    this.firstIteration = true;
    const scale = this.initScale === 'auto' ? 1 : this.initScale;
    this.B = optEyeMatrix(n, scale);
  }

  /**
   * Update the internal Hessian (or inverse Hessian) approximation from step `deltaX`
   * and gradient difference `deltaGrad`.
   *
   * @param deltaX - Step vector `x_{k+1} - x_k`.
   * @param deltaGrad - Gradient difference `g_{k+1} - g_k`.
   */
  abstract update(deltaX: readonly number[], deltaGrad: readonly number[]): void;

  /**
   * Compute matrix-vector product `B * p` (or `H * p` when `approxType === 'hess_inv'`).
   *
   * @param p - Vector of length `n`.
   * @returns Matrix-vector product of length `n`.
   */
  dot(p: readonly number[]): number[] {
    if (this.n === 0) {
      throw new Error('HessianUpdateStrategy.dot: strategy has not been initialized');
    }
    const v = assertOptFiniteVector('HessianUpdateStrategy.dot', p, 'p');
    if (v.length !== this.n) {
      throw new RangeError(
        `HessianUpdateStrategy.dot: vector length (${v.length}) must match dimension (${this.n})`
      );
    }
    return optMatVec(this.B, v);
  }

  /**
   * Return a deep copy of the current `n x n` Hessian (or inverse Hessian) matrix.
   */
  getMatrix(): number[][] {
    if (this.n === 0) {
      throw new Error('HessianUpdateStrategy.getMatrix: strategy has not been initialized');
    }
    return this.B.map((row) => row.slice());
  }
}

/** Options for {@link BFGS}. */
export interface BfgsStrategyOptions {
  /**
   * Strategy when curvature condition `s^T y <= minCurvature * ||s|| ||y||` is violated:
   * `'skip_update'` (default) or `'damp_update'` (Powell damping).
   */
  exceptionStrategy?: 'skip_update' | 'damp_update';
  /** Minimum curvature threshold (default `null` -> `1e-8` for skip, `0.2` for damp). */
  minCurvature?: number | null;
  /** Initial Hessian scaling (`'auto'` default, or positive scalar). */
  initScale?: 'auto' | number;
}

const BFGS_STRATEGY_ALLOWED = new Set(['exceptionStrategy', 'minCurvature', 'initScale']);

/**
 * Broyden-Fletcher-Goldfarb-Shanno (BFGS) Hessian update strategy,
 * matching `scipy.optimize.BFGS`.
 */
export class BFGS extends HessianUpdateStrategy {
  /** Curvature-violation policy (`'skip_update'` or `'damp_update'`). */
  readonly exceptionStrategy: 'skip_update' | 'damp_update';
  /** Minimum curvature ratio threshold. */
  readonly minCurvature: number;

  /**
   * Construct a {@link BFGS} Hessian update strategy.
   *
   * @param opts - Strategy options (`exceptionStrategy`, `minCurvature`, `initScale`).
   */
  constructor(opts: BfgsStrategyOptions = {}) {
    assertKnownOptions('BFGS', opts, BFGS_STRATEGY_ALLOWED);
    const exceptionStrategy = opts.exceptionStrategy ?? 'skip_update';
    if (exceptionStrategy !== 'skip_update' && exceptionStrategy !== 'damp_update') {
      throw new TypeError(`BFGS: exceptionStrategy must be 'skip_update' or 'damp_update'`);
    }
    super(opts.initScale ?? 'auto');
    this.exceptionStrategy = exceptionStrategy;
    if (opts.minCurvature !== undefined && opts.minCurvature !== null) {
      if (typeof opts.minCurvature !== 'number' || !Number.isFinite(opts.minCurvature)) {
        throw new RangeError('BFGS: minCurvature must be a finite number');
      }
      this.minCurvature = opts.minCurvature;
    } else {
      this.minCurvature = exceptionStrategy === 'skip_update' ? 1e-8 : 0.2;
    }
  }

  /**
   * Apply a rank-2 BFGS update using `(deltaX, deltaGrad)`.
   */
  update(deltaX: readonly number[], deltaGrad: readonly number[]): void {
    if (this.n === 0) {
      throw new Error('BFGS.update: strategy has not been initialized');
    }
    const s = assertOptFiniteVector('BFGS.update', deltaX, 'deltaX');
    const yOrig = assertOptFiniteVector('BFGS.update', deltaGrad, 'deltaGrad');
    if (s.length !== this.n || yOrig.length !== this.n) {
      throw new RangeError(`BFGS.update: vectors must have length ${this.n}`);
    }
    if (s.every((v) => v === 0)) return;

    const syOrig = dot(s, yOrig);
    const yyOrig = dot(yOrig, yOrig);

    if (this.firstIteration) {
      if (this.initScale === 'auto') {
        const absSy = Math.abs(syOrig);
        let beta = 1;
        if (this.approxType === 'hess') {
          if (absSy > 0 && yyOrig > 0 && Number.isFinite(yyOrig / absSy)) {
            beta = yyOrig / absSy;
          }
        } else {
          if (absSy > 0 && yyOrig > 0 && Number.isFinite(absSy / yyOrig)) {
            beta = absSy / yyOrig;
          }
        }
        this.B = optEyeMatrix(this.n, beta);
      }
      this.firstIteration = false;
    }

    if (this.approxType === 'hess') {
      const Bs = optMatVec(this.B, s);
      const sBs = dot(s, Bs);
      let y = yOrig;
      let sy = syOrig;

      if (sy <= this.minCurvature * sBs) {
        if (this.exceptionStrategy === 'skip_update') return;
        const denom = sBs - sy;
        if (!(denom > 0) || !Number.isFinite(denom)) return;
        const theta = ((1 - this.minCurvature) * sBs) / denom;
        y = yOrig.map((yi, i) => theta * yi + (1 - theta) * Bs[i]);
        sy = dot(s, y);
      }

      if (!(sy > 0) || !(sBs > 0)) return;
      for (let i = 0; i < this.n; i++) {
        for (let j = 0; j < this.n; j++) {
          this.B[i][j] += (y[i] * y[j]) / sy - (Bs[i] * Bs[j]) / sBs;
        }
      }
    } else {
      const Hy = optMatVec(this.B, yOrig);
      const yHy = dot(yOrig, Hy);
      let sUse = s;
      let sy = syOrig;

      if (sy <= this.minCurvature * yHy) {
        if (this.exceptionStrategy === 'skip_update') return;
        const denom = yHy - sy;
        if (!(denom > 0) || !Number.isFinite(denom)) return;
        const theta = ((1 - this.minCurvature) * yHy) / denom;
        sUse = s.map((si, i) => theta * si + (1 - theta) * Hy[i]);
        sy = dot(sUse, yOrig);
      }

      if (!(sy > 0)) return;
      const rho = 1 / sy;
      const factor = (1 + rho * yHy) * rho;
      for (let i = 0; i < this.n; i++) {
        for (let j = 0; j < this.n; j++) {
          this.B[i][j] += factor * sUse[i] * sUse[j] - rho * (Hy[i] * sUse[j] + sUse[i] * Hy[j]);
        }
      }
    }
  }
}

/** Options for {@link SR1}. */
export interface Sr1StrategyOptions {
  /** Threshold to skip update when denominator is near zero (default `1e-8`). */
  minDenominator?: number;
  /** Initial Hessian scaling (`'auto'` default, or positive scalar). */
  initScale?: 'auto' | number;
}

const SR1_STRATEGY_ALLOWED = new Set(['minDenominator', 'initScale']);

/**
 * Symmetric Rank-1 (SR1) Hessian update strategy, matching `scipy.optimize.SR1`.
 * Unlike BFGS, SR1 can capture negative curvature (indefinite Hessians) for trust-region methods.
 */
export class SR1 extends HessianUpdateStrategy {
  /** Relative denominator threshold below which the rank-1 update is skipped. */
  readonly minDenominator: number;

  /**
   * Construct an {@link SR1} Hessian update strategy.
   *
   * @param opts - Strategy options (`minDenominator`, `initScale`).
   */
  constructor(opts: Sr1StrategyOptions = {}) {
    assertKnownOptions('SR1', opts, SR1_STRATEGY_ALLOWED);
    super(opts.initScale ?? 'auto');
    const minDen = opts.minDenominator ?? 1e-8;
    if (typeof minDen !== 'number' || !(minDen >= 0) || !Number.isFinite(minDen)) {
      throw new RangeError('SR1: minDenominator must be a non-negative finite number');
    }
    this.minDenominator = minDen;
  }

  /**
   * Apply a Symmetric Rank-1 update using `(deltaX, deltaGrad)`.
   */
  update(deltaX: readonly number[], deltaGrad: readonly number[]): void {
    if (this.n === 0) {
      throw new Error('SR1.update: strategy has not been initialized');
    }
    const s = assertOptFiniteVector('SR1.update', deltaX, 'deltaX');
    const y = assertOptFiniteVector('SR1.update', deltaGrad, 'deltaGrad');
    if (s.length !== this.n || y.length !== this.n) {
      throw new RangeError(`SR1.update: vectors must have length ${this.n}`);
    }
    if (s.every((v) => v === 0)) return;

    const sy = dot(s, y);
    const yy = dot(y, y);

    if (this.firstIteration) {
      if (this.initScale === 'auto') {
        let beta = 1;
        if (this.approxType === 'hess') {
          if (sy !== 0 && Number.isFinite(yy / sy)) beta = yy / sy;
        } else {
          if (yy !== 0 && Number.isFinite(sy / yy)) beta = sy / yy;
        }
        this.B = optEyeMatrix(this.n, beta);
      }
      this.firstIteration = false;
    }

    if (this.approxType === 'hess') {
      const Bs = optMatVec(this.B, s);
      const r = y.map((yi, i) => yi - Bs[i]);
      const denom = dot(r, s);
      if (Math.abs(denom) <= this.minDenominator * norm2(s) * norm2(r)) return;
      for (let i = 0; i < this.n; i++) {
        for (let j = 0; j < this.n; j++) {
          this.B[i][j] += (r[i] * r[j]) / denom;
        }
      }
    } else {
      const Hy = optMatVec(this.B, y);
      const r = s.map((si, i) => si - Hy[i]);
      const denom = dot(r, y);
      if (Math.abs(denom) <= this.minDenominator * norm2(y) * norm2(r)) return;
      for (let i = 0; i < this.n; i++) {
        for (let j = 0; j < this.n; j++) {
          this.B[i][j] += (r[i] * r[j]) / denom;
        }
      }
    }
  }
}

/**
 * Linear operator for the L-BFGS approximate inverse Hessian using the Nocedal
 * two-loop recursion, matching `scipy.optimize.LbfgsInvHessProduct`.
 */
export class LbfgsInvHessProduct implements InverseHessianOperatorLike {
  /** Stored step vectors `s_k = x_{k+1} - x_k`, shape `(nCorrs, n)`. */
  readonly sk: number[][];
  /** Stored gradient difference vectors `y_k = g_{k+1} - g_k`, shape `(nCorrs, n)`. */
  readonly yk: number[][];
  /** Number of stored curvature pairs. */
  readonly nCorrs: number;
  /** Precomputed `1 / (s_k^T y_k)` values. */
  readonly rhos: number[];
  /** Operator dimensions `[n, n]`. */
  readonly shape: readonly [number, number];

  /**
   * Construct an {@link LbfgsInvHessProduct} from step/gradient-difference history.
   *
   * @param sk - Array of `m` step vectors of length `n`.
   * @param yk - Array of `m` gradient difference vectors of length `n`.
   */
  constructor(sk: readonly (readonly number[])[], yk: readonly (readonly number[])[]) {
    if (!Array.isArray(sk) || !Array.isArray(yk) || sk.length !== yk.length) {
      throw new TypeError('LbfgsInvHessProduct: sk and yk must be arrays of equal length');
    }
    const m = sk.length;
    const n = m > 0 ? sk[0].length : 0;
    this.sk = sk.map((row, idx) => {
      const arr = assertOptFiniteVector('LbfgsInvHessProduct', row, `sk[${idx}]`, true);
      if (arr.length !== n) {
        throw new RangeError(`LbfgsInvHessProduct: sk[${idx}] length must equal ${n}`);
      }
      return arr;
    });
    this.yk = yk.map((row, idx) => {
      const arr = assertOptFiniteVector('LbfgsInvHessProduct', row, `yk[${idx}]`, true);
      if (arr.length !== n) {
        throw new RangeError(`LbfgsInvHessProduct: yk[${idx}] length must equal ${n}`);
      }
      return arr;
    });
    this.nCorrs = m;
    this.shape = [n, n];
    this.rhos = new Array<number>(m);
    for (let i = 0; i < m; i++) {
      const sy = dot(this.sk[i], this.yk[i]);
      this.rhos[i] = sy !== 0 ? 1 / sy : 0;
    }
  }

  /**
   * Compute `H * x` via Nocedal's two-loop L-BFGS recursion in O(m * n) time.
   *
   * @param x - Input vector of length `n`.
   * @returns Product `H * x`.
   */
  matvec(x: readonly number[]): number[] {
    const n = this.shape[0];
    const q = assertOptFiniteVector('LbfgsInvHessProduct.matvec', x, 'x', n === 0);
    if (q.length !== n) {
      throw new RangeError(
        `LbfgsInvHessProduct.matvec: vector length (${q.length}) must match operator size (${n})`
      );
    }
    const m = this.nCorrs;
    if (m === 0) return q;

    const alphas = new Array<number>(m);
    for (let i = m - 1; i >= 0; i--) {
      const a = this.rhos[i] * dot(this.sk[i], q);
      alphas[i] = a;
      const yi = this.yk[i];
      for (let j = 0; j < n; j++) q[j] -= a * yi[j];
    }

    const r = q.slice();

    for (let i = 0; i < m; i++) {
      const beta = this.rhos[i] * dot(this.yk[i], r);
      const diff = alphas[i] - beta;
      const si = this.sk[i];
      for (let j = 0; j < n; j++) r[j] += si[j] * diff;
    }
    return r;
  }

  /**
   * Adjoint matrix-vector product `H^T * x` (identical to `matvec` since `H` is symmetric).
   */
  rmatvec(x: readonly number[]): number[] {
    return this.matvec(x);
  }

  /**
   * Multiply `H * X` for a matrix `X` of shape `(n, k)`.
   */
  matmat(X: readonly (readonly number[])[]): number[][] {
    const n = this.shape[0];
    if (!Array.isArray(X) || X.length !== n) {
      throw new RangeError(`LbfgsInvHessProduct.matmat: expected ${n} rows`);
    }
    const k = n > 0 ? X[0].length : 0;
    const out: number[][] = Array.from({ length: n }, () => new Array<number>(k).fill(0));
    for (let col = 0; col < k; col++) {
      const v = new Array<number>(n);
      for (let i = 0; i < n; i++) v[i] = X[i][col];
      const hv = this.matvec(v);
      for (let i = 0; i < n; i++) out[i][col] = hv[i];
    }
    return out;
  }

  /**
   * Materialize the dense `n x n` inverse Hessian matrix.
   */
  todense(): number[][] {
    const n = this.shape[0];
    const cols: number[][] = new Array<number[]>(n);
    const e = new Array<number>(n).fill(0);
    for (let j = 0; j < n; j++) {
      e[j] = 1;
      cols[j] = this.matvec(e);
      e[j] = 0;
    }
    return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cols[j][i]));
  }
}
