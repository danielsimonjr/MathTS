/**
 * Bivariate and spherical tensor-product B-splines for `#1642` (`FN-NUM-6-p2`).
 *
 * Implements:
 * - {@link LSQBivariateSpline} (`scipy.interpolate.LSQBivariateSpline`)
 * - {@link SmoothBivariateSpline} (`scipy.interpolate.SmoothBivariateSpline`)
 * - {@link RectSphereBivariateSpline} (`scipy.interpolate.RectSphereBivariateSpline`)
 * - {@link LSQSphereBivariateSpline} (`scipy.interpolate.LSQSphereBivariateSpline`)
 * - {@link SmoothSphereBivariateSpline} (`scipy.interpolate.SmoothSphereBivariateSpline`)
 *
 * @packageDocumentation
 */

import {
  p2AssertFinite,
  p2AssertFiniteScalar,
  p2AssertIntRange,
  p2AssertStrictIncreasing,
  p2BasisDerivatives,
  p2BasisFuns,
  p2BSplineDerivativeTuple,
  p2BSplineIntegrate,
  p2BuildDesignMatrix,
  p2ClampedKnots,
  p2FindSpan,
  p2NotAKnotKnots,
  p2SolveDense,
  p2SolveWeightedLSQ,
  p2ToMatrix,
  p2ToVector,
  type P2MatrixInput,
  type P2VectorInput,
} from './p2-core.js';

const TWO_PI = 2 * Math.PI;

/** Options for {@link LSQBivariateSpline}. */
export interface LSQBivariateSplineOptions {
  /** Positive weights per data point (`sum (w_i * (z_i - S(x_i, y_i)))^2`, default all `1`). */
  w?: P2VectorInput;
  /** Bounding box `[xmin, xmax, ymin, ymax]` (defaults to data min/max). */
  bbox?: readonly [
    number | null | undefined,
    number | null | undefined,
    number | null | undefined,
    number | null | undefined,
  ];
  /** Spline degree in x (`1 <= kx <= 5`, default `3`). */
  kx?: number;
  /** Spline degree in y (`1 <= ky <= 5`, default `3`). */
  ky?: number;
  /** Rank threshold hint (must satisfy `0 < eps < 1`, default `1e-16`). */
  eps?: number;
}

/** Options for {@link SmoothBivariateSpline}. */
export interface SmoothBivariateSplineOptions {
  /** Positive weights per data point (default all `1`). */
  w?: P2VectorInput;
  /** Bounding box `[xmin, xmax, ymin, ymax]` (defaults to data min/max). */
  bbox?: readonly [
    number | null | undefined,
    number | null | undefined,
    number | null | undefined,
    number | null | undefined,
  ];
  /** Spline degree in x (`1 <= kx <= 5`, default `3`). */
  kx?: number;
  /** Spline degree in y (`1 <= ky <= 5`, default `3`). */
  ky?: number;
  /** Positive smoothing factor (`>= 0`, default `x.length`). */
  s?: number;
  /** Rank threshold hint (`0 < eps < 1`, default `1e-16`). */
  eps?: number;
}

/** Options for {@link RectSphereBivariateSpline}. */
export interface RectSphereBivariateSplineOptions {
  /** Non-negative smoothing factor (`0` default = exact interpolation). */
  s?: number;
  /** Enforce continuity at north/south poles (`boolean | [boolean, boolean]`, default `false`). */
  poleContinuity?: boolean | readonly [boolean, boolean];
  /** Optional explicit values at north (`u = 0`) and south (`u = pi`) poles. */
  poleValues?: readonly [number | null | undefined, number | null | undefined] | null;
  /** Enforce exactness at supplied pole values (`boolean | [boolean, boolean]`, default `false`). */
  poleExact?: boolean | readonly [boolean, boolean];
  /** Enforce vanishing derivative at poles (`boolean | [boolean, boolean]`, default `false`). */
  poleFlat?: boolean | readonly [boolean, boolean];
}

/** Options for {@link LSQSphereBivariateSpline}. */
export interface LSQSphereBivariateSplineOptions {
  /** Positive weights per data point (default all `1`). */
  w?: P2VectorInput;
  /** Rank threshold hint (`0 < eps < 1`, default `1e-16`). */
  eps?: number;
}

/** Options for {@link SmoothSphereBivariateSpline}. */
export interface SmoothSphereBivariateSplineOptions {
  /** Positive weights per data point (default all `1`). */
  w?: P2VectorInput;
  /** Non-negative smoothing factor (default `0`). */
  s?: number;
  /** Rank threshold hint (`0 < eps < 1`, default `1e-16`). */
  eps?: number;
}

// =============================================================================
// Shared bivariate & periodic spherical tensor-product kernels
// =============================================================================

function parsePositiveWeights(fnName: string, w: P2VectorInput | undefined, n: number): number[] {
  if (w === undefined) return new Array<number>(n).fill(1);
  const ws = p2ToVector(fnName, w, 'w');
  if (ws.length !== n) {
    throw new RangeError(`${fnName}: w must have length ${n} (got ${ws.length})`);
  }
  p2AssertFinite(fnName, ws, 'w');
  for (let i = 0; i < n; i++) {
    if (!(ws[i] > 0)) {
      throw new RangeError(`${fnName}: weights must be strictly positive (w[${i}]=${ws[i]})`);
    }
  }
  return ws;
}

function wrapPeriodic(val: number, start: number, period: number): number {
  let r = (val - start) % period;
  if (r < 0) r += period;
  return start + r;
}

/** Build periodic knots of degree `k` over `[start, start + period]` from interior knots `interior`. */
function buildPeriodicAxisKnots(
  start: number,
  period: number,
  interior: readonly number[],
  k: number
): number[] {
  const end = start + period;
  const base = [start, ...interior, end];
  const m = base.length - 1;
  const t: number[] = [];
  for (let i = k; i >= 1; i--) {
    const idx = (((m - i) % m) + m) % m;
    const wraps = Math.ceil(i / m);
    t.push(base[idx] - wraps * period);
  }
  for (const v of base) t.push(v);
  for (let i = 1; i <= k; i++) {
    const idx = i % m;
    const wraps = Math.floor((i - 1) / m) + 1;
    t.push(base[idx] + wraps * period);
  }
  return t;
}

/** Evaluate a bivariate tensor-product B-spline `(tx, ty, c, kx, ky)` at `(qx, qy)` with partial orders `(dx, dy)`. */
function evalTensor2D(
  tx: readonly number[],
  ty: readonly number[],
  c: readonly number[],
  kx: number,
  ky: number,
  qx: number,
  qy: number,
  dx: number,
  dy: number,
  periodicY = false,
  yStart = 0,
  yPeriod = TWO_PI
): number {
  if (Number.isNaN(qx) || Number.isNaN(qy)) return NaN;
  if (dx > kx || dy > ky) return 0;

  const nx = tx.length - kx - 1;
  const ny = ty.length - ky - 1;
  const qyEval = periodicY ? wrapPeriodic(qy, yStart, yPeriod) : qy;

  const spanX = p2FindSpan(nx, kx, qx, tx);
  const spanY = p2FindSpan(ny, ky, qyEval, ty);
  const bx =
    dx === 0 ? p2BasisFuns(spanX, qx, kx, tx) : p2BasisDerivatives(spanX, qx, kx, tx, dx)[dx];
  const by =
    dy === 0
      ? p2BasisFuns(spanY, qyEval, ky, ty)
      : p2BasisDerivatives(spanY, qyEval, ky, ty, dy)[dy];

  let sum = 0;
  const xBase = spanX - kx;
  const yBase = spanY - ky;
  for (let ix = 0; ix <= kx; ix++) {
    const wx = bx[ix];
    if (wx === 0) continue;
    const rowOff = (xBase + ix) * ny;
    for (let iy = 0; iy <= ky; iy++) {
      sum += wx * by[iy] * c[rowOff + yBase + iy];
    }
  }
  return sum;
}

/** Exact 2-D rectangular integral of bivariate B-spline `(tx, ty, c, kx, ky)` over `[xa, xb] x [ya, yb]`. */
function integrateTensor2D(
  tx: readonly number[],
  ty: readonly number[],
  c: readonly number[],
  kx: number,
  ky: number,
  xa: number,
  xb: number,
  ya: number,
  yb: number
): number {
  const nx = tx.length - kx - 1;
  const ny = ty.length - ky - 1;
  const intY = new Array<number>(nx);
  for (let ix = 0; ix < nx; ix++) {
    const row = c.slice(ix * ny, (ix + 1) * ny);
    intY[ix] = p2BSplineIntegrate(ty, row, ky, ya, yb, false);
  }
  return p2BSplineIntegrate(tx, intY, kx, xa, xb, false);
}

/** Build exact partial derivative `(dx, dy)` tensor-product B-spline representation. */
function differentiateTensor2D(
  tx: readonly number[],
  ty: readonly number[],
  c: readonly number[],
  kx: number,
  ky: number,
  dx: number,
  dy: number
): { tx: number[]; ty: number[]; c: number[]; kx: number; ky: number } {
  const nx = tx.length - kx - 1;
  const ny = ty.length - ky - 1;

  // Differentiate along y first for every x-row
  const yDerived = Array.from({ length: nx }, (_, ix) =>
    p2BSplineDerivativeTuple(ty, c.slice(ix * ny, (ix + 1) * ny), ky, dy)
  );
  const newTy = yDerived[0].t;
  const newKy = yDerived[0].k;
  const newNy = yDerived[0].c.length;

  // Differentiate along x for every y-column
  const xDerived = Array.from({ length: newNy }, (_, iy) => {
    const col = Array.from({ length: nx }, (__, ix) => yDerived[ix].c[iy]);
    return p2BSplineDerivativeTuple(tx, col, kx, dx);
  });
  const newTx = xDerived[0].t;
  const newKx = xDerived[0].k;
  const newNx = xDerived[0].c.length;
  const newC = new Array<number>(newNx * newNy);
  for (let ix = 0; ix < newNx; ix++) {
    for (let iy = 0; iy < newNy; iy++) {
      newC[ix * newNy + iy] = xDerived[iy].c[ix];
    }
  }
  return { tx: newTx, ty: newTy, c: newC, kx: newKx, ky: newKy };
}

/** Assemble row-major 2-D tensor-product B-spline design matrix `[m, nx * ny]`. */
function buildTensor2DDesign(
  x: readonly number[],
  y: readonly number[],
  tx: readonly number[],
  ty: readonly number[],
  kx: number,
  ky: number
): number[][] {
  const m = x.length;
  const nx = tx.length - kx - 1;
  const ny = ty.length - ky - 1;
  const cols = nx * ny;
  const A: number[][] = Array.from({ length: m }, () => new Array<number>(cols).fill(0));
  for (let i = 0; i < m; i++) {
    const spanX = p2FindSpan(nx, kx, x[i], tx);
    const spanY = p2FindSpan(ny, ky, y[i], ty);
    const bx = p2BasisFuns(spanX, x[i], kx, tx);
    const by = p2BasisFuns(spanY, y[i], ky, ty);
    const xBase = spanX - kx;
    const yBase = spanY - ky;
    for (let ix = 0; ix <= kx; ix++) {
      const wx = bx[ix];
      const rowOff = (xBase + ix) * ny;
      for (let iy = 0; iy <= ky; iy++) {
        A[i][rowOff + yBase + iy] = wx * by[iy];
      }
    }
  }
  return A;
}

/** Assemble periodic-in-phi spherical tensor-product design matrix `[m, nTheta * nPhiFree]`. */
function buildSphereDesignPeriodic(
  theta: readonly number[],
  phi: readonly number[],
  tt: readonly number[],
  tp: readonly number[],
  kTheta: number,
  kPhi: number,
  phiStart: number
): { A: number[][]; nTheta: number; nPhiTotal: number; nPhiFree: number } {
  const m = theta.length;
  const nTheta = tt.length - kTheta - 1;
  const nPhiTotal = tp.length - kPhi - 1;
  const nPhiFree = nPhiTotal - kPhi;
  const cols = nTheta * nPhiFree;
  const A: number[][] = Array.from({ length: m }, () => new Array<number>(cols).fill(0));
  for (let i = 0; i < m; i++) {
    const ph = wrapPeriodic(phi[i], phiStart, TWO_PI);
    const spanT = p2FindSpan(nTheta, kTheta, theta[i], tt);
    const spanP = p2FindSpan(nPhiTotal, kPhi, ph, tp);
    const bt = p2BasisFuns(spanT, theta[i], kTheta, tt);
    const bp = p2BasisFuns(spanP, ph, kPhi, tp);
    const tBase = spanT - kTheta;
    const pBase = spanP - kPhi;
    for (let it = 0; it <= kTheta; it++) {
      const wt = bt[it];
      const rowOff = (tBase + it) * nPhiFree;
      for (let ip = 0; ip <= kPhi; ip++) {
        const freeCol = (pBase + ip) % nPhiFree;
        A[i][rowOff + freeCol] += wt * bp[ip];
      }
    }
  }
  return { A, nTheta, nPhiTotal, nPhiFree };
}

/** Expand periodic free coefficients `[nTheta * nPhiFree]` to full `[nTheta * nPhiTotal]`. */
function expandPeriodicSphereCoefs(
  cFree: readonly number[],
  nTheta: number,
  nPhiTotal: number,
  nPhiFree: number
): number[] {
  const out = new Array<number>(nTheta * nPhiTotal);
  for (let it = 0; it < nTheta; it++) {
    for (let ip = 0; ip < nPhiTotal; ip++) {
      out[it * nPhiTotal + ip] = cFree[it * nPhiFree + (ip % nPhiFree)];
    }
  }
  return out;
}

/** Base evaluation mixin class for bivariate tensor-product splines. */
class BaseBivariateSpline2D {
  protected readonly tx: number[];
  protected readonly ty: number[];
  protected readonly c: number[];
  protected readonly kx: number;
  protected readonly ky: number;
  protected readonly residual: number;
  protected readonly periodicY: boolean;
  protected readonly yStart: number;

  protected constructor(
    tx: number[],
    ty: number[],
    c: number[],
    kx: number,
    ky: number,
    residual: number,
    periodicY = false,
    yStart = 0
  ) {
    this.tx = tx;
    this.ty = ty;
    this.c = c;
    this.kx = kx;
    this.ky = ky;
    this.residual = residual;
    this.periodicY = periodicY;
    this.yStart = yStart;
  }

  /** Evaluate the spline (or partial derivative `(dx, dy)`) at pointwise coordinates `(xi, yi)`. */
  public ev(xi: number, yi: number, dx?: number, dy?: number): number;
  public ev(xi: P2VectorInput, yi: P2VectorInput, dx?: number, dy?: number): number[];
  public ev(
    xi: number | P2VectorInput,
    yi: number | P2VectorInput,
    dx = 0,
    dy = 0
  ): number | number[] {
    const dxInt = p2AssertIntRange('BivariateSpline.ev', dx, 0, 20, 'dx');
    const dyInt = p2AssertIntRange('BivariateSpline.ev', dy, 0, 20, 'dy');
    if (typeof xi === 'number' && typeof yi === 'number') {
      return evalTensor2D(
        this.tx,
        this.ty,
        this.c,
        this.kx,
        this.ky,
        xi,
        yi,
        dxInt,
        dyInt,
        this.periodicY,
        this.yStart
      );
    }
    const xs = typeof xi === 'number' ? [xi] : p2ToVector('BivariateSpline.ev', xi, 'xi');
    const ys = typeof yi === 'number' ? [yi] : p2ToVector('BivariateSpline.ev', yi, 'yi');
    if (xs.length !== ys.length) {
      throw new RangeError(
        `BivariateSpline.ev: xi and yi must have the same length (${xs.length} vs ${ys.length})`
      );
    }
    return xs.map((xVal, i) =>
      evalTensor2D(
        this.tx,
        this.ty,
        this.c,
        this.kx,
        this.ky,
        xVal,
        ys[i],
        dxInt,
        dyInt,
        this.periodicY,
        this.yStart
      )
    );
  }

  /**
   * Evaluate the spline on an outer grid `(x, y)` (default `grid = true`, returning `[x.length][y.length]`)
   * or pointwise (`grid = false`, returning `number[]`).
   */
  public evaluate(
    x: P2VectorInput,
    y: P2VectorInput,
    dx?: number,
    dy?: number,
    grid?: true
  ): number[][];
  public evaluate(
    x: P2VectorInput,
    y: P2VectorInput,
    dx: number,
    dy: number,
    grid: false
  ): number[];
  public evaluate(
    x: P2VectorInput,
    y: P2VectorInput,
    dx = 0,
    dy = 0,
    grid = true
  ): number[][] | number[] {
    const dxInt = p2AssertIntRange('BivariateSpline.evaluate', dx, 0, 20, 'dx');
    const dyInt = p2AssertIntRange('BivariateSpline.evaluate', dy, 0, 20, 'dy');
    const xs = p2ToVector('BivariateSpline.evaluate', x, 'x');
    const ys = p2ToVector('BivariateSpline.evaluate', y, 'y');
    if (!grid) {
      if (xs.length !== ys.length) {
        throw new RangeError(
          'BivariateSpline.evaluate: with grid=false, x and y must match length'
        );
      }
      return xs.map((xv, i) =>
        evalTensor2D(
          this.tx,
          this.ty,
          this.c,
          this.kx,
          this.ky,
          xv,
          ys[i],
          dxInt,
          dyInt,
          this.periodicY,
          this.yStart
        )
      );
    }
    return xs.map((xv) =>
      ys.map((yv) =>
        evalTensor2D(
          this.tx,
          this.ty,
          this.c,
          this.kx,
          this.ky,
          xv,
          yv,
          dxInt,
          dyInt,
          this.periodicY,
          this.yStart
        )
      )
    );
  }

  /** Return a new bivariate spline representing the `(dx, dy)` partial derivative. */
  public partialDerivative(dx: number, dy: number): BaseBivariateSpline2D {
    const dxInt = p2AssertIntRange('BivariateSpline.partialDerivative', dx, 0, this.kx, 'dx');
    const dyInt = p2AssertIntRange('BivariateSpline.partialDerivative', dy, 0, this.ky, 'dy');
    const der = differentiateTensor2D(this.tx, this.ty, this.c, this.kx, this.ky, dxInt, dyInt);
    return new BaseBivariateSpline2D(
      der.tx,
      der.ty,
      der.c,
      der.kx,
      der.ky,
      0,
      this.periodicY,
      this.yStart
    );
  }

  /** Snake_case alias for {@link partialDerivative}. */
  public partial_derivative(dx: number, dy: number): BaseBivariateSpline2D {
    return this.partialDerivative(dx, dy);
  }

  /** Return the knot vectors `[tx, ty]`. */
  public getKnots(): [number[], number[]] {
    return [[...this.tx], [...this.ty]];
  }

  /** Snake_case alias for {@link getKnots}. */
  public get_knots(): [number[], number[]] {
    return this.getKnots();
  }

  /** Return a copy of the flattened row-major B-spline coefficients. */
  public getCoeffs(): number[] {
    return [...this.c];
  }

  /** Snake_case alias for {@link getCoeffs}. */
  public get_coeffs(): number[] {
    return this.getCoeffs();
  }

  /** Return the weighted sum of squared residuals. */
  public getResidual(): number {
    return this.residual;
  }

  /** Snake_case alias for {@link getResidual}. */
  public get_residual(): number {
    return this.getResidual();
  }
}

// =============================================================================
// Row 7: LSQBivariateSpline
// =============================================================================

/**
 * Weighted least-squares bivariate B-spline with caller-specified interior knots
 * `tx` and `ty` (`scipy.interpolate.LSQBivariateSpline`).
 */
export class LSQBivariateSpline extends BaseBivariateSpline2D {
  /** Construct a weighted least-squares bivariate spline from scattered `(x, y, z)` and interior knots `(tx, ty)`. */
  public constructor(
    x: P2VectorInput,
    y: P2VectorInput,
    z: P2VectorInput,
    tx: P2VectorInput,
    ty: P2VectorInput,
    options: LSQBivariateSplineOptions = {}
  ) {
    const xs = p2ToVector('LSQBivariateSpline', x, 'x');
    const ys = p2ToVector('LSQBivariateSpline', y, 'y');
    const zs = p2ToVector('LSQBivariateSpline', z, 'z');
    const txInt = p2ToVector('LSQBivariateSpline', tx, 'tx');
    const tyInt = p2ToVector('LSQBivariateSpline', ty, 'ty');
    const kx = p2AssertIntRange('LSQBivariateSpline', options.kx ?? 3, 1, 5, 'kx');
    const ky = p2AssertIntRange('LSQBivariateSpline', options.ky ?? 3, 1, 5, 'ky');

    const m = xs.length;
    if (m === 0 || ys.length !== m || zs.length !== m) {
      throw new RangeError(
        'LSQBivariateSpline: x, y, and z must be non-empty and have equal length'
      );
    }
    p2AssertFinite('LSQBivariateSpline', xs, 'x');
    p2AssertFinite('LSQBivariateSpline', ys, 'y');
    p2AssertFinite('LSQBivariateSpline', zs, 'z');
    p2AssertFinite('LSQBivariateSpline', txInt, 'tx');
    p2AssertFinite('LSQBivariateSpline', tyInt, 'ty');
    const ws = parsePositiveWeights('LSQBivariateSpline', options.w, m);
    const eps = options.eps ?? 1e-16;
    if (!(eps > 0 && eps < 1)) {
      throw new RangeError('LSQBivariateSpline: eps must lie in (0, 1)');
    }

    let xMin = xs[0];
    let xMax = xs[0];
    let yMin = ys[0];
    let yMax = ys[0];
    for (let i = 1; i < m; i++) {
      if (xs[i] < xMin) xMin = xs[i];
      if (xs[i] > xMax) xMax = xs[i];
      if (ys[i] < yMin) yMin = ys[i];
      if (ys[i] > yMax) yMax = ys[i];
    }
    const xb =
      options.bbox?.[0] !== undefined && options.bbox[0] !== null
        ? p2AssertFiniteScalar('LSQBivariateSpline', options.bbox[0], 'bbox[0]')
        : xMin;
    const xe =
      options.bbox?.[1] !== undefined && options.bbox[1] !== null
        ? p2AssertFiniteScalar('LSQBivariateSpline', options.bbox[1], 'bbox[1]')
        : xMax;
    const yb =
      options.bbox?.[2] !== undefined && options.bbox[2] !== null
        ? p2AssertFiniteScalar('LSQBivariateSpline', options.bbox[2], 'bbox[2]')
        : yMin;
    const ye =
      options.bbox?.[3] !== undefined && options.bbox[3] !== null
        ? p2AssertFiniteScalar('LSQBivariateSpline', options.bbox[3], 'bbox[3]')
        : yMax;
    if (!(xe > xb) || !(ye > yb) || xb > xMin || xe < xMax || yb > yMin || ye < yMax) {
      throw new RangeError('LSQBivariateSpline: bbox must enclose all (x, y) points');
    }

    const sortedTx = [...txInt].sort((a, b) => a - b);
    const sortedTy = [...tyInt].sort((a, b) => a - b);
    for (const kt of sortedTx) {
      if (!(kt > xb && kt < xe)) {
        throw new RangeError(
          'LSQBivariateSpline: tx interior knots must lie strictly inside [xb, xe]'
        );
      }
    }
    for (const kt of sortedTy) {
      if (!(kt > yb && kt < ye)) {
        throw new RangeError(
          'LSQBivariateSpline: ty interior knots must lie strictly inside [yb, ye]'
        );
      }
    }

    const fullTx = p2ClampedKnots(xb, xe, sortedTx, kx);
    const fullTy = p2ClampedKnots(yb, ye, sortedTy, ky);
    const nx = fullTx.length - kx - 1;
    const ny = fullTy.length - ky - 1;
    if (m < nx * ny) {
      throw new RangeError(
        `LSQBivariateSpline: need at least ${nx * ny} data points for the requested knots and degrees (got ${m})`
      );
    }

    const A = buildTensor2DDesign(xs, ys, fullTx, fullTy, kx, ky);
    const c = p2SolveWeightedLSQ(A, zs, ws);

    let rss = 0;
    for (let i = 0; i < m; i++) {
      const r = ws[i] * (zs[i] - evalTensor2D(fullTx, fullTy, c, kx, ky, xs[i], ys[i], 0, 0));
      rss += r * r;
    }

    super(fullTx, fullTy, c, kx, ky, rss, false);
  }

  /** Compute the exact 2-D definite integral over `[xa, xb] x [ya, yb]`. */
  public integral(xa: number, xb: number, ya: number, yb: number): number {
    p2AssertFiniteScalar('LSQBivariateSpline.integral', xa, 'xa');
    p2AssertFiniteScalar('LSQBivariateSpline.integral', xb, 'xb');
    p2AssertFiniteScalar('LSQBivariateSpline.integral', ya, 'ya');
    p2AssertFiniteScalar('LSQBivariateSpline.integral', yb, 'yb');
    return integrateTensor2D(this.tx, this.ty, this.c, this.kx, this.ky, xa, xb, ya, yb);
  }
}

// =============================================================================
// Row 19: SmoothBivariateSpline
// =============================================================================

/**
 * Smooth bivariate B-spline approximation on scattered 2-D data
 * (`scipy.interpolate.SmoothBivariateSpline`).
 *
 * Adaptively places tensor-product knots along `x` and `y` to achieve weighted
 * residual sum of squares `<= s` (default `s = x.length`), minimizing oscillations
 * via least-squares B-spline regression.
 */
export class SmoothBivariateSpline extends BaseBivariateSpline2D {
  /** Construct a smooth bivariate B-spline from scattered `(x, y, z)` observations. */
  public constructor(
    x: P2VectorInput,
    y: P2VectorInput,
    z: P2VectorInput,
    options: SmoothBivariateSplineOptions = {}
  ) {
    const xs = p2ToVector('SmoothBivariateSpline', x, 'x');
    const ys = p2ToVector('SmoothBivariateSpline', y, 'y');
    const zs = p2ToVector('SmoothBivariateSpline', z, 'z');
    const kx = p2AssertIntRange('SmoothBivariateSpline', options.kx ?? 3, 1, 5, 'kx');
    const ky = p2AssertIntRange('SmoothBivariateSpline', options.ky ?? 3, 1, 5, 'ky');
    const m = xs.length;
    if (m < (kx + 1) * (ky + 1) || ys.length !== m || zs.length !== m) {
      throw new RangeError(
        `SmoothBivariateSpline: x, y, z must have equal length >= ${(kx + 1) * (ky + 1)} (got ${m})`
      );
    }
    p2AssertFinite('SmoothBivariateSpline', xs, 'x');
    p2AssertFinite('SmoothBivariateSpline', ys, 'y');
    p2AssertFinite('SmoothBivariateSpline', zs, 'z');
    const ws = parsePositiveWeights('SmoothBivariateSpline', options.w, m);
    const s =
      options.s !== undefined ? p2AssertFiniteScalar('SmoothBivariateSpline', options.s, 's') : m;
    if (s < 0) throw new RangeError('SmoothBivariateSpline: s must be non-negative');
    const eps = options.eps ?? 1e-16;
    if (!(eps > 0 && eps < 1)) {
      throw new RangeError('SmoothBivariateSpline: eps must lie in (0, 1)');
    }

    let xMin = xs[0];
    let xMax = xs[0];
    let yMin = ys[0];
    let yMax = ys[0];
    for (let i = 1; i < m; i++) {
      if (xs[i] < xMin) xMin = xs[i];
      if (xs[i] > xMax) xMax = xs[i];
      if (ys[i] < yMin) yMin = ys[i];
      if (ys[i] > yMax) yMax = ys[i];
    }
    const xb =
      options.bbox?.[0] !== undefined && options.bbox[0] !== null
        ? p2AssertFiniteScalar('SmoothBivariateSpline', options.bbox[0], 'bbox[0]')
        : xMin;
    const xe =
      options.bbox?.[1] !== undefined && options.bbox[1] !== null
        ? p2AssertFiniteScalar('SmoothBivariateSpline', options.bbox[1], 'bbox[1]')
        : xMax;
    const yb =
      options.bbox?.[2] !== undefined && options.bbox[2] !== null
        ? p2AssertFiniteScalar('SmoothBivariateSpline', options.bbox[2], 'bbox[2]')
        : yMin;
    const ye =
      options.bbox?.[3] !== undefined && options.bbox[3] !== null
        ? p2AssertFiniteScalar('SmoothBivariateSpline', options.bbox[3], 'bbox[3]')
        : yMax;
    if (!(xe > xb) || !(ye > yb) || xb > xMin || xe < xMax || yb > yMin || ye < yMax) {
      throw new RangeError('SmoothBivariateSpline: bbox must enclose all (x, y) points');
    }

    const txInt: number[] = [];
    const tyInt: number[] = [];
    const uniqueX = Array.from(new Set(xs)).sort((a, b) => a - b);
    const uniqueY = Array.from(new Set(ys)).sort((a, b) => a - b);
    const maxTotalCoefs = Math.max((kx + 1) * (ky + 1), Math.floor(0.75 * m));

    const fit = (
      intX: readonly number[],
      intY: readonly number[]
    ): { tx: number[]; ty: number[]; c: number[]; rss: number; pointErr: number[] } => {
      const tx = p2ClampedKnots(xb, xe, intX, kx);
      const ty = p2ClampedKnots(yb, ye, intY, ky);
      const A = buildTensor2DDesign(xs, ys, tx, ty, kx, ky);
      const c = p2SolveWeightedLSQ(A, zs, ws);
      const pointErr = new Array<number>(m);
      let rss = 0;
      for (let i = 0; i < m; i++) {
        const r = ws[i] * (zs[i] - evalTensor2D(tx, ty, c, kx, ky, xs[i], ys[i], 0, 0));
        const r2 = r * r;
        pointErr[i] = r2;
        rss += r2;
      }
      return { tx, ty, c, rss, pointErr };
    };

    let state = fit(txInt, tyInt);
    const maxSteps = 20;
    for (let step = 0; step < maxSteps && state.rss > s; step++) {
      const nx = txInt.length + kx + 1;
      const ny = tyInt.length + ky + 1;
      const canAddX = (nx + 1) * ny <= maxTotalCoefs && txInt.length < uniqueX.length - 2;
      const canAddY = nx * (ny + 1) <= maxTotalCoefs && tyInt.length < uniqueY.length - 2;
      if (!canAddX && !canAddY) break;

      const findBestKnot = (
        coords: readonly number[],
        loEdge: number,
        hiEdge: number,
        existing: readonly number[]
      ): { knot: number | null; err: number } => {
        const edges = [loEdge, ...existing, hiEdge];
        let bestErr = -1;
        let bestVals: number[] = [];
        for (let sp = 0; sp < edges.length - 1; sp++) {
          let err = 0;
          const inside: number[] = [];
          for (let i = 0; i < m; i++) {
            const v = coords[i];
            if (v >= edges[sp] && v <= edges[sp + 1]) {
              err += state.pointErr[i];
              if (v > edges[sp] && v < edges[sp + 1]) inside.push(v);
            }
          }
          if (inside.length > 0 && err > bestErr) {
            bestErr = err;
            bestVals = inside;
          }
        }
        if (bestVals.length === 0) return { knot: null, err: -1 };
        bestVals.sort((a, b) => a - b);
        const candidate = bestVals[Math.floor(bestVals.length / 2)];
        if (existing.includes(candidate)) return { knot: null, err: -1 };
        return { knot: candidate, err: bestErr };
      };

      const candX = canAddX ? findBestKnot(xs, xb, xe, txInt) : { knot: null, err: -1 };
      const candY = canAddY ? findBestKnot(ys, yb, ye, tyInt) : { knot: null, err: -1 };
      if (candX.knot === null && candY.knot === null) break;

      if (candX.knot !== null && (candY.knot === null || candX.err >= candY.err)) {
        txInt.push(candX.knot);
        txInt.sort((a, b) => a - b);
      } else if (candY.knot !== null) {
        tyInt.push(candY.knot);
        tyInt.sort((a, b) => a - b);
      }
      state = fit(txInt, tyInt);
    }

    super(state.tx, state.ty, state.c, kx, ky, state.rss, false);
  }

  /** Compute the exact 2-D definite integral over `[xa, xb] x [ya, yb]`. */
  public integral(xa: number, xb: number, ya: number, yb: number): number {
    p2AssertFiniteScalar('SmoothBivariateSpline.integral', xa, 'xa');
    p2AssertFiniteScalar('SmoothBivariateSpline.integral', xb, 'xb');
    p2AssertFiniteScalar('SmoothBivariateSpline.integral', ya, 'ya');
    p2AssertFiniteScalar('SmoothBivariateSpline.integral', yb, 'yb');
    return integrateTensor2D(this.tx, this.ty, this.c, this.kx, this.ky, xa, xb, ya, yb);
  }
}

// =============================================================================
// Row 18: RectSphereBivariateSpline
// =============================================================================

/**
 * Bivariate cubic B-spline on a rectangular spherical grid `(u, v)`
 * (`scipy.interpolate.RectSphereBivariateSpline`).
 *
 * - `u` is colatitude strictly increasing in `(0, pi)`
 * - `v` is longitude strictly increasing in `[0, 2*pi)` (periodic with period `2*pi`)
 * - `r` is the `[u.length, v.length]` matrix of function values on the sphere.
 */
export class RectSphereBivariateSpline extends BaseBivariateSpline2D {
  /** Construct a rectangular spherical B-spline from `(u, v, r)`. */
  public constructor(
    u: P2VectorInput,
    v: P2VectorInput,
    r: P2MatrixInput,
    options: RectSphereBivariateSplineOptions = {}
  ) {
    const us = p2ToVector('RectSphereBivariateSpline', u, 'u');
    const vs = p2ToVector('RectSphereBivariateSpline', v, 'v');
    const rMat = p2ToMatrix('RectSphereBivariateSpline', r, 'r');
    p2AssertStrictIncreasing('RectSphereBivariateSpline', us, 4, 'u');
    p2AssertStrictIncreasing('RectSphereBivariateSpline', vs, 4, 'v');
    if (us[0] <= 0 || us[us.length - 1] >= Math.PI) {
      throw new RangeError(
        'RectSphereBivariateSpline: u (colatitude) must lie strictly inside (0, pi)'
      );
    }
    if (vs[0] < 0 || vs[vs.length - 1] >= TWO_PI) {
      throw new RangeError('RectSphereBivariateSpline: v (longitude) must lie in [0, 2*pi)');
    }
    if (rMat.length !== us.length || rMat[0].length !== vs.length) {
      throw new RangeError(
        `RectSphereBivariateSpline: r shape [${rMat.length}, ${rMat[0].length}] must match [${us.length}, ${vs.length}]`
      );
    }
    for (let i = 0; i < rMat.length; i++) {
      p2AssertFinite('RectSphereBivariateSpline', rMat[i], `r[${i}]`);
    }
    const s =
      options.s !== undefined
        ? p2AssertFiniteScalar('RectSphereBivariateSpline', options.s, 's')
        : 0;
    if (s < 0) throw new RangeError('RectSphereBivariateSpline: s must be non-negative');

    const poleCont: [boolean, boolean] = Array.isArray(options.poleContinuity)
      ? [options.poleContinuity[0], options.poleContinuity[1]]
      : [Boolean(options.poleContinuity), Boolean(options.poleContinuity)];

    // Optionally augment grid with north (u = 0) and/or south (u = pi) pole rows
    const uAug: number[] = [];
    const rAug: number[][] = [];
    const hasNorthPole =
      poleCont[0] || (options.poleValues?.[0] !== undefined && options.poleValues[0] !== null);
    const hasSouthPole =
      poleCont[1] || (options.poleValues?.[1] !== undefined && options.poleValues[1] !== null);

    if (hasNorthPole) {
      const northVal =
        options.poleValues?.[0] !== undefined && options.poleValues[0] !== null
          ? p2AssertFiniteScalar(
              'RectSphereBivariateSpline',
              options.poleValues[0],
              'poleValues[0]'
            )
          : rMat[0].reduce((a, b) => a + b, 0) / vs.length;
      uAug.push(0);
      rAug.push(new Array<number>(vs.length).fill(northVal));
    }
    for (let i = 0; i < us.length; i++) {
      uAug.push(us[i]);
      rAug.push(rMat[i]);
    }
    if (hasSouthPole) {
      const southVal =
        options.poleValues?.[1] !== undefined && options.poleValues[1] !== null
          ? p2AssertFiniteScalar(
              'RectSphereBivariateSpline',
              options.poleValues[1],
              'poleValues[1]'
            )
          : rMat[us.length - 1].reduce((a, b) => a + b, 0) / vs.length;
      uAug.push(Math.PI);
      rAug.push(new Array<number>(vs.length).fill(southVal));
    }

    const k = 3;
    const nU = uAug.length;
    const nV = vs.length;

    // Periodic cubic knots in longitude anchored at v[0] with period 2*pi
    const vStart = vs[0];
    const tp = buildPeriodicAxisKnots(vStart, TWO_PI, vs.slice(1), k);
    const nPhiTotal = tp.length - k - 1;
    const nPhiFree = nPhiTotal - k; // === nV

    // Build exact periodic longitude collocation matrix [nV, nV]
    const BvFull = p2BuildDesignMatrix(vs, tp, k);
    const BvPer: number[][] = Array.from({ length: nV }, (_, i) => {
      const row = new Array<number>(nPhiFree).fill(0);
      for (let j = 0; j < nPhiTotal; j++) {
        row[j % nPhiFree] += BvFull[i][j];
      }
      return row;
    });

    // Colatitude knots
    let tt: number[];
    let cFree: number[];
    if (s === 0) {
      tt = p2NotAKnotKnots(uAug, k, uAug[0], uAug[nU - 1]);
      const Bu = p2BuildDesignMatrix(uAug, tt, k);
      // Separable tensor-product solve: first along v for each u-row, then along u for each v-column
      const mid: number[][] = rAug.map((row) => p2SolveDense(BvPer, row));
      const cGrid: number[][] = Array.from({ length: nU }, () =>
        new Array<number>(nPhiFree).fill(0)
      );
      for (let j = 0; j < nPhiFree; j++) {
        const col = Array.from({ length: nU }, (_, i) => mid[i][j]);
        const cCol = p2SolveDense(Bu, col);
        for (let i = 0; i < nU; i++) cGrid[i][j] = cCol[i];
      }
      cFree = new Array<number>(nU * nPhiFree);
      for (let i = 0; i < nU; i++) {
        for (let j = 0; j < nPhiFree; j++) cFree[i * nPhiFree + j] = cGrid[i][j];
      }
    } else {
      // Smoothing mode: reduce interior knots in proportion to s and fit least squares on the grid
      const totalPts = nU * nV;
      const frac = Math.max(0, Math.min(1, 1 / (1 + s / Math.max(totalPts, 1))));
      const nIntU = Math.min(Math.max(0, Math.round((nU - 4) * frac)), Math.max(0, nU - 4));
      const intU = Array.from({ length: nIntU }, (_, i) => {
        const idx = Math.round(((i + 1) * (nU - 1)) / (nIntU + 1));
        return uAug[idx];
      });
      tt = p2ClampedKnots(uAug[0], uAug[nU - 1], intU, k);
      const flatU: number[] = [];
      const flatV: number[] = [];
      const flatR: number[] = [];
      for (let i = 0; i < nU; i++) {
        for (let j = 0; j < nV; j++) {
          flatU.push(uAug[i]);
          flatV.push(vs[j]);
          flatR.push(rAug[i][j]);
        }
      }
      const { A } = buildSphereDesignPeriodic(flatU, flatV, tt, tp, k, k, vStart);
      cFree = p2SolveWeightedLSQ(A, flatR);
    }

    const nTheta = tt.length - k - 1;
    const cFull = expandPeriodicSphereCoefs(cFree, nTheta, nPhiTotal, nPhiFree);

    let rss = 0;
    for (let i = 0; i < us.length; i++) {
      for (let j = 0; j < vs.length; j++) {
        const diff =
          rMat[i][j] - evalTensor2D(tt, tp, cFull, k, k, us[i], vs[j], 0, 0, true, vStart);
        rss += diff * diff;
      }
    }

    super(tt, tp, cFull, k, k, rss, true, vStart);
  }
}

// =============================================================================
// Row 8: LSQSphereBivariateSpline
// =============================================================================

/**
 * Weighted least-squares bivariate cubic B-spline in spherical coordinates
 * with caller-specified interior knots `tt` and `tp`
 * (`scipy.interpolate.LSQSphereBivariateSpline`).
 */
export class LSQSphereBivariateSpline extends BaseBivariateSpline2D {
  /** Construct a weighted least-squares spherical B-spline from `(theta, phi, r)` and interior knots `(tt, tp)`. */
  public constructor(
    theta: P2VectorInput,
    phi: P2VectorInput,
    r: P2VectorInput,
    tt: P2VectorInput,
    tp: P2VectorInput,
    options: LSQSphereBivariateSplineOptions = {}
  ) {
    const th = p2ToVector('LSQSphereBivariateSpline', theta, 'theta');
    const ph = p2ToVector('LSQSphereBivariateSpline', phi, 'phi');
    const rs = p2ToVector('LSQSphereBivariateSpline', r, 'r');
    const ttInt = p2ToVector('LSQSphereBivariateSpline', tt, 'tt');
    const tpInt = p2ToVector('LSQSphereBivariateSpline', tp, 'tp');

    const m = th.length;
    if (m === 0 || ph.length !== m || rs.length !== m) {
      throw new RangeError(
        'LSQSphereBivariateSpline: theta, phi, and r must be non-empty and have equal length'
      );
    }
    p2AssertFinite('LSQSphereBivariateSpline', th, 'theta');
    p2AssertFinite('LSQSphereBivariateSpline', ph, 'phi');
    p2AssertFinite('LSQSphereBivariateSpline', rs, 'r');
    p2AssertFinite('LSQSphereBivariateSpline', ttInt, 'tt');
    p2AssertFinite('LSQSphereBivariateSpline', tpInt, 'tp');
    for (let i = 0; i < m; i++) {
      if (!(th[i] > 0 && th[i] < Math.PI)) {
        throw new RangeError('LSQSphereBivariateSpline: theta must lie strictly inside (0, pi)');
      }
      if (!(ph[i] >= 0 && ph[i] <= TWO_PI)) {
        throw new RangeError('LSQSphereBivariateSpline: phi must lie in [0, 2*pi]');
      }
    }
    const ws = parsePositiveWeights('LSQSphereBivariateSpline', options.w, m);
    const eps = options.eps ?? 1e-16;
    if (!(eps > 0 && eps < 1)) {
      throw new RangeError('LSQSphereBivariateSpline: eps must lie in (0, 1)');
    }

    const sortedTt = [...ttInt].sort((a, b) => a - b);
    const sortedTp = [...tpInt].sort((a, b) => a - b);
    for (const v of sortedTt) {
      if (!(v > 0 && v < Math.PI)) {
        throw new RangeError('LSQSphereBivariateSpline: tt interior knots must lie in (0, pi)');
      }
    }
    for (const v of sortedTp) {
      if (!(v > 0 && v < TWO_PI)) {
        throw new RangeError('LSQSphereBivariateSpline: tp interior knots must lie in (0, 2*pi)');
      }
    }

    const k = 3;
    const fullTt = p2ClampedKnots(0, Math.PI, sortedTt, k);
    const fullTp = buildPeriodicAxisKnots(0, TWO_PI, sortedTp, k);
    const { A, nTheta, nPhiTotal, nPhiFree } = buildSphereDesignPeriodic(
      th,
      ph,
      fullTt,
      fullTp,
      k,
      k,
      0
    );
    const cFree = p2SolveWeightedLSQ(A, rs, ws);
    const cFull = expandPeriodicSphereCoefs(cFree, nTheta, nPhiTotal, nPhiFree);

    let rss = 0;
    for (let i = 0; i < m; i++) {
      const diff =
        ws[i] * (rs[i] - evalTensor2D(fullTt, fullTp, cFull, k, k, th[i], ph[i], 0, 0, true, 0));
      rss += diff * diff;
    }

    super(fullTt, fullTp, cFull, k, k, rss, true, 0);
  }
}

// =============================================================================
// Row 20: SmoothSphereBivariateSpline
// =============================================================================

/**
 * Smooth bivariate cubic B-spline approximation in spherical coordinates
 * (`scipy.interpolate.SmoothSphereBivariateSpline`).
 *
 * Adaptively places knots on colatitude `(0, pi)` and periodic longitude `[0, 2*pi)`
 * to fit scattered spherical observations `(theta, phi, r)` within weighted residual `<= s`.
 */
export class SmoothSphereBivariateSpline extends BaseBivariateSpline2D {
  /** Construct a smooth spherical B-spline from scattered `(theta, phi, r)`. */
  public constructor(
    theta: P2VectorInput,
    phi: P2VectorInput,
    r: P2VectorInput,
    options: SmoothSphereBivariateSplineOptions = {}
  ) {
    const th = p2ToVector('SmoothSphereBivariateSpline', theta, 'theta');
    const ph = p2ToVector('SmoothSphereBivariateSpline', phi, 'phi');
    const rs = p2ToVector('SmoothSphereBivariateSpline', r, 'r');
    const m = th.length;
    if (m < 8 || ph.length !== m || rs.length !== m) {
      throw new RangeError(
        `SmoothSphereBivariateSpline: theta, phi, r must have equal length >= 8 (got ${m})`
      );
    }
    p2AssertFinite('SmoothSphereBivariateSpline', th, 'theta');
    p2AssertFinite('SmoothSphereBivariateSpline', ph, 'phi');
    p2AssertFinite('SmoothSphereBivariateSpline', rs, 'r');
    for (let i = 0; i < m; i++) {
      if (!(th[i] > 0 && th[i] < Math.PI)) {
        throw new RangeError('SmoothSphereBivariateSpline: theta must lie strictly inside (0, pi)');
      }
      if (!(ph[i] >= 0 && ph[i] <= TWO_PI)) {
        throw new RangeError('SmoothSphereBivariateSpline: phi must lie in [0, 2*pi]');
      }
    }
    const ws = parsePositiveWeights('SmoothSphereBivariateSpline', options.w, m);
    const s =
      options.s !== undefined
        ? p2AssertFiniteScalar('SmoothSphereBivariateSpline', options.s, 's')
        : 0;
    if (s < 0) throw new RangeError('SmoothSphereBivariateSpline: s must be non-negative');
    const eps = options.eps ?? 1e-16;
    if (!(eps > 0 && eps < 1)) {
      throw new RangeError('SmoothSphereBivariateSpline: eps must lie in (0, 1)');
    }

    const k = 3;
    const ttInt: number[] = [];
    // Start periodic longitude with 3 interior knots so cubic periodic basis has >= 4 independent degrees of freedom
    const tpInt: number[] = [Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    const maxParams = Math.max(16, Math.floor(0.75 * m));

    const fit = (
      intT: readonly number[],
      intP: readonly number[]
    ): { tt: number[]; tp: number[]; c: number[]; rss: number; pointErr: number[] } => {
      const fullTt = p2ClampedKnots(0, Math.PI, intT, k);
      const fullTp = buildPeriodicAxisKnots(0, TWO_PI, intP, k);
      const { A, nTheta, nPhiTotal, nPhiFree } = buildSphereDesignPeriodic(
        th,
        ph,
        fullTt,
        fullTp,
        k,
        k,
        0
      );
      const cFree = p2SolveWeightedLSQ(A, rs, ws);
      const cFull = expandPeriodicSphereCoefs(cFree, nTheta, nPhiTotal, nPhiFree);
      const pointErr = new Array<number>(m);
      let rss = 0;
      for (let i = 0; i < m; i++) {
        const diff =
          ws[i] * (rs[i] - evalTensor2D(fullTt, fullTp, cFull, k, k, th[i], ph[i], 0, 0, true, 0));
        const d2 = diff * diff;
        pointErr[i] = d2;
        rss += d2;
      }
      return { tt: fullTt, tp: fullTp, c: cFull, rss, pointErr };
    };

    let state = fit(ttInt, tpInt);
    for (let step = 0; step < 16 && state.rss > s; step++) {
      const nT = ttInt.length + 4;
      const nP = tpInt.length + 1;
      const canAddT = (nT + 1) * nP <= maxParams;
      const canAddP = nT * (nP + 1) <= maxParams;
      if (!canAddT && !canAddP) break;

      const pickKnot = (
        coords: readonly number[],
        loEdge: number,
        hiEdge: number,
        existing: readonly number[]
      ): { knot: number | null; err: number } => {
        const edges = [loEdge, ...existing, hiEdge];
        let bestErr = -1;
        let bestInside: number[] = [];
        for (let sp = 0; sp < edges.length - 1; sp++) {
          let err = 0;
          const inside: number[] = [];
          for (let i = 0; i < m; i++) {
            const v = coords[i];
            if (v >= edges[sp] && v <= edges[sp + 1]) {
              err += state.pointErr[i];
              if (v > edges[sp] && v < edges[sp + 1]) inside.push(v);
            }
          }
          if (inside.length > 0 && err > bestErr) {
            bestErr = err;
            bestInside = inside;
          }
        }
        if (bestInside.length === 0) return { knot: null, err: -1 };
        bestInside.sort((a, b) => a - b);
        const cand = bestInside[Math.floor(bestInside.length / 2)];
        if (existing.includes(cand)) return { knot: null, err: -1 };
        return { knot: cand, err: bestErr };
      };

      const cT = canAddT ? pickKnot(th, 0, Math.PI, ttInt) : { knot: null, err: -1 };
      const cP = canAddP ? pickKnot(ph, 0, TWO_PI, tpInt) : { knot: null, err: -1 };
      if (cT.knot === null && cP.knot === null) break;

      if (cT.knot !== null && (cP.knot === null || cT.err >= cP.err)) {
        ttInt.push(cT.knot);
        ttInt.sort((a, b) => a - b);
      } else if (cP.knot !== null) {
        tpInt.push(cP.knot);
        tpInt.sort((a, b) => a - b);
      }
      state = fit(ttInt, tpInt);
    }

    super(state.tt, state.tp, state.c, k, k, state.rss, true, 0);
  }
}
