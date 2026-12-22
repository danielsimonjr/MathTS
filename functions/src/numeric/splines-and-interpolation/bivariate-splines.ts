/**
 * Bivariate tensor-product B-splines and bicubic surface interpolation:
 * - {@link BivariateSpline} (SciPy base class)
 * - {@link RectBivariateSpline} (SciPy rectangular grid bivariate spline)
 * - {@link bisplrep}, {@link bisplev} (SciPy FITPACK-style bivariate B-spline fit & eval)
 * - {@link Bicubic2D} (Mathcad 2-D bicubic spline interpolation)
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  assertNonDecreasing,
  assertStrictIncreasing,
  solveLeastSquaresQR,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { BSpline, make_interp_spline, type BForm2D } from './bspline-ops.js';
import { evalBSplineBasisOrder } from './knots.js';

/**
 * Bivariate B-spline tuple `{ tx, ty, c, kx, ky }` matching SciPy `bisplrep` / `bisplev`.
 *
 * `c` is flattened in row-major order of length `nx * ny` where `nx = tx.length - kx - 1`
 * and `ny = ty.length - ky - 1`, so coefficient `(ix, iy)` sits at `c[ix * ny + iy]`.
 */
export interface BivariateBSplineTuple {
  /** Knot vector along x (length `nx + kx + 1`). */
  tx: number[];
  /** Knot vector along y (length `ny + ky + 1`). */
  ty: number[];
  /** Flattened row-major B-spline coefficients of length `nx * ny`. */
  c: number[];
  /** Degree in x (`1 <= kx <= 5`). */
  kx: number;
  /** Degree in y (`1 <= ky <= 5`). */
  ky: number;
}

/** Input accepted by {@link bisplev}: object tuple or 5-element array `[tx, ty, c, kx, ky]`. */
export type BivariateTckInput =
  | BivariateBSplineTuple
  | BivariateSpline
  | readonly [SplineVectorInput, SplineVectorInput, SplineVectorInput, number, number];

/** Options for {@link RectBivariateSpline}. */
export interface RectBivariateSplineOptions {
  /** Domain bounding box `[xmin, xmax, ymin, ymax]` (defaults to grid endpoints). */
  bbox?: readonly [number, number, number, number];
  /** Spline degree in x (`1 <= kx <= 5`, default `3`). */
  kx?: number;
  /** Spline degree in y (`1 <= ky <= 5`, default `3`). */
  ky?: number;
  /** Non-negative smoothing factor (`0` default = exact interpolation). */
  s?: number;
}

/** Options for {@link bisplrep}. */
export interface BisplrepOptions {
  /** Positive data weights (same length as `x`, default all `1`). */
  w?: SplineVectorInput;
  /** Lower bound in x (default `min(x)`). */
  xb?: number;
  /** Upper bound in x (default `max(x)`). */
  xe?: number;
  /** Lower bound in y (default `min(y)`). */
  yb?: number;
  /** Upper bound in y (default `max(y)`). */
  ye?: number;
  /** Spline degree in x (`1 <= kx <= 5`, default `3`). */
  kx?: number;
  /** Spline degree in y (`1 <= ky <= 5`, default `3`). */
  ky?: number;
  /** Target weighted sum of squared residuals (`>= 0`, default `m - sqrt(2*m)`). */
  s?: number;
  /** Explicit knot vector in x (when supplied alongside `ty`, fits fixed-knot LSQ). */
  tx?: SplineVectorInput;
  /** Explicit knot vector in y. */
  ty?: SplineVectorInput;
}

/** Evaluate a bivariate B-spline `(tx, ty, c, kx, ky)` and partial derivatives `(dx, dy)` at `(qx, qy)`. */
function evalBivariatePoint(
  tx: readonly number[],
  ty: readonly number[],
  c: readonly number[],
  kx: number,
  ky: number,
  qx: number,
  qy: number,
  dx: number,
  dy: number
): number {
  if (Number.isNaN(qx) || Number.isNaN(qy)) return NaN;
  if (dx > kx || dy > ky) return 0;

  const nx = tx.length - kx - 1;
  const ny = ty.length - ky - 1;

  // Differentiate along y for each x-row, evaluate at qy, then differentiate along x and evaluate at qx
  const yVals = new Array<number>(nx);
  for (let ix = 0; ix < nx; ix++) {
    const row = c.slice(ix * ny, (ix + 1) * ny);
    const splY = new BSpline(ty, row, ky, true);
    yVals[ix] = dy === 0 ? splY.evaluate(qy) : splY.derivative(dy).evaluate(qy);
  }
  const splX = new BSpline(tx, yVals, kx, true);
  return dx === 0 ? splX.evaluate(qx) : splX.derivative(dx).evaluate(qx);
}

/**
 * Base class for bivariate tensor-product B-splines (SciPy `scipy.interpolate.BivariateSpline` parity).
 *
 * Represents `S(x, y) = sum_{i=0}^{nx-1} sum_{j=0}^{ny-1} c[i * ny + j] * B_{i,kx;tx}(x) * B_{j,ky;ty}(y)`.
 * Provides pointwise evaluation (`ev`), outer-grid evaluation (`evaluate`), exact partial derivatives,
 * and exact 2-D rectangular definite integration (`integral`).
 */
export class BivariateSpline {
  /** Knot vector along x. */
  public readonly tx: number[];
  /** Knot vector along y. */
  public readonly ty: number[];
  /** Flattened row-major coefficients of length `nx * ny`. */
  public readonly c: number[];
  /** Degree in x. */
  public readonly kx: number;
  /** Degree in y. */
  public readonly ky: number;
  /** Weighted sum of squared residuals from fitting (`0` for interpolating splines). */
  protected readonly residual: number;

  /**
   * Construct a `BivariateSpline` from `(tx, ty, c, kx, ky)`.
   *
   * @param tx - Non-decreasing knot vector in x
   * @param ty - Non-decreasing knot vector in y
   * @param c - Flattened coefficients of length `(tx.length - kx - 1) * (ty.length - ky - 1)`
   * @param kx - Degree in x (`>= 0`)
   * @param ky - Degree in y (`>= 0`)
   * @param residual - Optional fitting residual (default `0`)
   */
  public constructor(
    tx: SplineVectorInput,
    ty: SplineVectorInput,
    c: SplineVectorInput,
    kx: number,
    ky: number,
    residual = 0
  ) {
    if (!Number.isInteger(kx) || kx < 0 || !Number.isInteger(ky) || ky < 0) {
      throw new RangeError('BivariateSpline: degrees kx and ky must be non-negative integers');
    }
    const txArr = toNumericArray('BivariateSpline', tx, 'tx');
    const tyArr = toNumericArray('BivariateSpline', ty, 'ty');
    const cArr = toNumericArray('BivariateSpline', c, 'c');
    assertNonDecreasing('BivariateSpline', txArr, 2 * kx + 2, 'tx');
    assertNonDecreasing('BivariateSpline', tyArr, 2 * ky + 2, 'ty');
    assertFiniteArray('BivariateSpline', cArr, 'c');
    const nx = txArr.length - kx - 1;
    const ny = tyArr.length - ky - 1;
    if (cArr.length !== nx * ny) {
      throw new RangeError(
        `BivariateSpline: c length (${cArr.length}) must equal nx * ny (${nx * ny})`
      );
    }
    this.tx = txArr;
    this.ty = tyArr;
    this.c = cArr;
    this.kx = kx;
    this.ky = ky;
    this.residual = residual;
  }

  /** Return `{ tx, ty, c, kx, ky }` tuple compatible with {@link bisplev}. */
  public get tck(): BivariateBSplineTuple {
    return {
      tx: [...this.tx],
      ty: [...this.ty],
      c: [...this.c],
      kx: this.kx,
      ky: this.ky,
    };
  }

  /** Return knot vectors `[tx, ty]` (SciPy `get_knots()`). */
  public getKnots(): [number[], number[]] {
    return [[...this.tx], [...this.ty]];
  }

  /** Return flattened B-spline coefficients (SciPy `get_coeffs()`). */
  public getCoeffs(): number[] {
    return [...this.c];
  }

  /** Return weighted sum of squared fitting residuals (SciPy `get_residual()`). */
  public getResidual(): number {
    return this.residual;
  }

  /** Convert this spline to a MATLAB-compatible {@link BForm2D}. */
  public toBForm2D(): BForm2D {
    const nx = this.tx.length - this.kx - 1;
    const ny = this.ty.length - this.ky - 1;
    const mat: number[][] = Array.from({ length: nx }, (_, ix) =>
      this.c.slice(ix * ny, (ix + 1) * ny)
    );
    return {
      form: 'B-2d',
      knots: [[...this.tx], [...this.ty]],
      coefs: mat,
      number: [nx, ny],
      order: [this.kx + 1, this.ky + 1],
      dim: 1,
    };
  }

  /**
   * Evaluate the bivariate spline (or partial derivative `(dx, dy)`) at paired points `(xi, yi)`
   * (SciPy `BivariateSpline.ev(xi, yi, dx=0, dy=0)`).
   *
   * @param xi - Scalar or vector of x-coordinates
   * @param yi - Scalar or vector of y-coordinates (same shape as `xi`)
   * @param dx - Derivative order in x (default `0`)
   * @param dy - Derivative order in y (default `0`)
   * @returns Evaluated scalar or 1-D array
   */
  public ev(xi: number, yi: number, dx?: number, dy?: number): number;
  public ev(xi: SplineVectorInput, yi: SplineVectorInput, dx?: number, dy?: number): number[];
  public ev(
    xi: number | SplineVectorInput,
    yi: number | SplineVectorInput,
    dx = 0,
    dy = 0
  ): number | number[] {
    if (!Number.isInteger(dx) || dx < 0 || !Number.isInteger(dy) || dy < 0) {
      throw new RangeError('BivariateSpline.ev: dx and dy must be non-negative integers');
    }
    if (typeof xi === 'number' && typeof yi === 'number') {
      return evalBivariatePoint(this.tx, this.ty, this.c, this.kx, this.ky, xi, yi, dx, dy);
    }
    const xs = toNumericArray('BivariateSpline.ev', xi, 'xi');
    const ys = toNumericArray('BivariateSpline.ev', yi, 'yi');
    if (xs.length !== ys.length) {
      throw new RangeError('BivariateSpline.ev: xi and yi must have the same length');
    }
    const out = new Array<number>(xs.length);
    for (let i = 0; i < xs.length; i++) {
      out[i] = evalBivariatePoint(this.tx, this.ty, this.c, this.kx, this.ky, xs[i], ys[i], dx, dy);
    }
    return out;
  }

  /**
   * Evaluate the spline on an outer grid `x x y` (when `grid = true`, default) or pairwise
   * (when `grid = false`), matching SciPy `BivariateSpline.__call__(x, y, dx=0, dy=0, grid=True)`.
   *
   * @param x - Scalar or vector of x-coordinates
   * @param y - Scalar or vector of y-coordinates
   * @param dx - Derivative order in x (default `0`)
   * @param dy - Derivative order in y (default `0`)
   * @param grid - Outer-product grid evaluation if `true` (default), pairwise if `false`
   * @returns Scalar, 1-D array, or 2-D matrix `[x.length][y.length]`
   */
  public evaluate(
    x: number | SplineVectorInput,
    y: number | SplineVectorInput,
    dx = 0,
    dy = 0,
    grid = true
  ): number | number[] | number[][] {
    if (!Number.isInteger(dx) || dx < 0 || !Number.isInteger(dy) || dy < 0) {
      throw new RangeError('BivariateSpline.evaluate: dx and dy must be non-negative integers');
    }
    if (!grid) {
      if (typeof x === 'number' && typeof y === 'number') {
        return this.ev(x, y, dx, dy);
      }
      return this.ev(
        toNumericArray('BivariateSpline.evaluate', x, 'x'),
        toNumericArray('BivariateSpline.evaluate', y, 'y'),
        dx,
        dy
      );
    }
    if (typeof x === 'number' && typeof y === 'number') {
      return evalBivariatePoint(this.tx, this.ty, this.c, this.kx, this.ky, x, y, dx, dy);
    }
    const xs = typeof x === 'number' ? [x] : toNumericArray('BivariateSpline.evaluate', x, 'x');
    const ys = typeof y === 'number' ? [y] : toNumericArray('BivariateSpline.evaluate', y, 'y');
    const nx = this.tx.length - this.kx - 1;
    const ny = this.ty.length - this.ky - 1;

    // Precompute differentiated 1-D splines along y for fast outer-grid evaluation
    const ySplines = Array.from({ length: nx }, (_, ix) => {
      const s = new BSpline(this.ty, this.c.slice(ix * ny, (ix + 1) * ny), this.ky, true);
      return dy === 0 ? s : s.derivative(dy);
    });
    const out: number[][] = Array.from({ length: xs.length }, () => new Array<number>(ys.length));
    for (let j = 0; j < ys.length; j++) {
      const qy = ys[j];
      const yVals = ySplines.map((s) => s.evaluate(qy));
      const xSplBase = new BSpline(this.tx, yVals, this.kx, true);
      const xSpl = dx === 0 ? xSplBase : xSplBase.derivative(dx);
      for (let i = 0; i < xs.length; i++) {
        out[i][j] = xSpl.evaluate(xs[i]);
      }
    }
    if (typeof x === 'number') return out[0];
    if (typeof y === 'number') return out.map((row) => row[0]);
    return out;
  }

  /**
   * Compute the exact 2-D definite integral over `[xa, xb] x [ya, yb]`
   * (SciPy `BivariateSpline.integral(xa, xb, ya, yb)`).
   *
   * @param xa - Lower x limit
   * @param xb - Upper x limit
   * @param ya - Lower y limit
   * @param yb - Upper y limit
   * @returns Double integral value
   */
  public integral(xa: number, xb: number, ya: number, yb: number): number {
    assertFiniteScalar('BivariateSpline.integral', xa, 'xa');
    assertFiniteScalar('BivariateSpline.integral', xb, 'xb');
    assertFiniteScalar('BivariateSpline.integral', ya, 'ya');
    assertFiniteScalar('BivariateSpline.integral', yb, 'yb');
    if (xa === xb || ya === yb) return 0;

    // Separable integration: int_xa^xb int_ya^yb sum c_{ij} B_i(x) B_j(y) dy dx
    // = sum_i (int_xa^xb B_i(x) dx) * (int_ya^yb (sum_j c_{ij} B_j(y)) dy)
    const nx = this.tx.length - this.kx - 1;
    const ny = this.ty.length - this.ky - 1;
    const yInts = new Array<number>(nx);
    for (let ix = 0; ix < nx; ix++) {
      const splY = new BSpline(this.ty, this.c.slice(ix * ny, (ix + 1) * ny), this.ky, true);
      yInts[ix] = splY.integrate(ya, yb, true);
    }
    const splX = new BSpline(this.tx, yInts, this.kx, true);
    return splX.integrate(xa, xb, true);
  }
}

/** Build a clamped B-spline knot vector on `[a, b]` with `nInterior` equally spaced interior knots. */
function clampedUniformKnots(a: number, b: number, k: number, nInterior: number): number[] {
  const t: number[] = [];
  for (let i = 0; i <= k; i++) t.push(a);
  for (let i = 1; i <= nInterior; i++) {
    t.push(a + (i * (b - a)) / (nInterior + 1));
  }
  for (let i = 0; i <= k; i++) t.push(b);
  return t;
}

/**
 * Bivariate B-spline approximation over a rectangular mesh
 * (SciPy `scipy.interpolate.RectBivariateSpline` parity).
 *
 * Fits a tensor-product B-spline of degrees `(kx, ky)` to grid values `z[i][j] = f(x[i], y[j])`.
 * When `s === 0` (default), constructs an exact interpolating bivariate spline matching SciPy's
 * not-a-knot interior knots; when `s > 0`, fits a least-squares smoothing spline meeting the
 * residual target `sum (z - S(x, y))^2 <= s`.
 *
 * @example
 * const rbs = new RectBivariateSpline([0, 1, 2, 3], [0, 1, 2, 3], z);
 * rbs.ev(1.5, 1.5);
 * rbs.integral(0, 3, 0, 3);
 */
export class RectBivariateSpline extends BivariateSpline {
  /**
   * Construct a `RectBivariateSpline` on rectangular grid `(x, y)` with values `z`.
   *
   * @param x - Strictly increasing 1-D x-grid (length `mx > kx`)
   * @param y - Strictly increasing 1-D y-grid (length `my > ky`)
   * @param z - 2-D grid values of shape `[x.length, y.length]`
   * @param options - Optional `{ bbox, kx, ky, s }` (defaults: `kx=3, ky=3, s=0`)
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    z: readonly (readonly number[])[],
    options: RectBivariateSplineOptions = {}
  ) {
    const xs = toNumericArray('RectBivariateSpline', x, 'x');
    const ys = toNumericArray('RectBivariateSpline', y, 'y');
    const zMat = toNumericMatrix('RectBivariateSpline', z, 'z');
    assertStrictIncreasing('RectBivariateSpline', xs, 2, 'x');
    assertStrictIncreasing('RectBivariateSpline', ys, 2, 'y');

    const mx = xs.length;
    const my = ys.length;
    if (zMat.length !== mx || zMat[0]?.length !== my) {
      throw new RangeError(
        `RectBivariateSpline: z shape must be [${mx}, ${my}], got [${zMat.length}, ${zMat[0]?.length ?? 0}]`
      );
    }
    for (let i = 0; i < mx; i++) assertFiniteArray('RectBivariateSpline', zMat[i], `z[${i}]`);

    const kx = options.kx ?? 3;
    const ky = options.ky ?? 3;
    if (!Number.isInteger(kx) || kx < 1 || kx > 5 || !Number.isInteger(ky) || ky < 1 || ky > 5) {
      throw new RangeError('RectBivariateSpline: kx and ky must be integers in [1, 5]');
    }
    if (mx <= kx || my <= ky) {
      throw new RangeError(
        `RectBivariateSpline: need x.length > kx (${mx} > ${kx}) and y.length > ky (${my} > ${ky})`
      );
    }
    const s = options.s ?? 0;
    assertFiniteScalar('RectBivariateSpline', s, 's');
    if (s < 0) {
      throw new RangeError('RectBivariateSpline: smoothing factor s must be >= 0');
    }

    if (s === 0) {
      // Exact tensor-product interpolation: solve along y rows, then along x columns
      let ty: number[] = [];
      const rowCoefs: number[][] = Array.from({ length: mx }, (_, ix) => {
        const splY = make_interp_spline(ys, zMat[ix], ky, { bc_type: 'not-a-knot' });
        if (ix === 0) ty = [...splY.t];
        return [...splY.c];
      });
      let tx: number[] = [];
      const colCoefs: number[][] = Array.from({ length: my }, (_, iy) => {
        const col = rowCoefs.map((r) => r[iy]);
        const splX = make_interp_spline(xs, col, kx, { bc_type: 'not-a-knot' });
        if (iy === 0) tx = [...splX.t];
        return [...splX.c];
      });
      // Pack into row-major flat array c[ix * my + iy]
      const c = new Array<number>(mx * my);
      for (let ix = 0; ix < mx; ix++) {
        for (let iy = 0; iy < my; iy++) {
          c[ix * my + iy] = colCoefs[iy][ix];
        }
      }
      super(tx, ty, c, kx, ky, 0);
      return;
    }

    // Smoothing s > 0: increase interior knot counts until weighted SSE <= s
    const xmin = options.bbox ? options.bbox[0] : xs[0];
    const xmax = options.bbox ? options.bbox[1] : xs[mx - 1];
    const ymin = options.bbox ? options.bbox[2] : ys[0];
    const ymax = options.bbox ? options.bbox[3] : ys[my - 1];

    const maxIntX = Math.max(0, mx - kx - 1);
    const maxIntY = Math.max(0, my - ky - 1);
    let bestTx = clampedUniformKnots(xmin, xmax, kx, 0);
    let bestTy = clampedUniformKnots(ymin, ymax, ky, 0);
    let bestC: number[] = [];
    let bestRes = Infinity;

    const maxSteps = Math.max(maxIntX, maxIntY);
    for (let step = 0; step <= maxSteps; step++) {
      const nIntX = Math.min(step, maxIntX);
      const nIntY = Math.min(step, maxIntY);
      const tx = clampedUniformKnots(xmin, xmax, kx, nIntX);
      const ty = clampedUniformKnots(ymin, ymax, ky, nIntY);
      const nx = tx.length - kx - 1;
      const ny = ty.length - ky - 1;

      const Bx = BSpline.designMatrix(xs, tx, kx);
      const By = BSpline.designMatrix(ys, ty, ky);

      // Separable least squares: solve By * W_i = z_i for each row, then Bx * C_j = W_j
      const W: number[][] = Array.from({ length: mx }, (_, ix) =>
        solveLeastSquaresQR(By, zMat[ix], 'RectBivariateSpline')
      );
      const Ccols: number[][] = Array.from({ length: ny }, (_, iy) =>
        solveLeastSquaresQR(
          Bx,
          W.map((row) => row[iy]),
          'RectBivariateSpline'
        )
      );
      const c = new Array<number>(nx * ny);
      for (let ix = 0; ix < nx; ix++) {
        for (let iy = 0; iy < ny; iy++) {
          c[ix * ny + iy] = Ccols[iy][ix];
        }
      }

      // Compute residual SSE
      let sse = 0;
      for (let ix = 0; ix < mx; ix++) {
        for (let iy = 0; iy < my; iy++) {
          let pred = 0;
          for (let a = 0; a < nx; a++) {
            const bxa = Bx[ix][a];
            if (bxa === 0) continue;
            for (let b = 0; b < ny; b++) {
              const byb = By[iy][b];
              if (byb !== 0) pred += bxa * byb * c[a * ny + b];
            }
          }
          const diff = zMat[ix][iy] - pred;
          sse += diff * diff;
        }
      }
      bestTx = tx;
      bestTy = ty;
      bestC = c;
      bestRes = sse;
      if (sse <= s) break;
    }

    super(bestTx, bestTy, bestC, kx, ky, bestRes);
  }
}

/**
 * Compute a bivariate B-spline representation `{ tx, ty, c, kx, ky }` of a surface
 * (SciPy `scipy.interpolate.bisplrep` parity).
 *
 * Accepts 1-D arrays `(x, y, z)` of scattered or flattened-grid points (or 2-D meshgrid matrices
 * flattened automatically), fits a tensor-product B-spline of degrees `(kx, ky)` meeting the
 * smoothing target `s` via weighted QR least squares with progressive knot refinement.
 *
 * @param x - x-coordinates (1-D array of length `m`, or 2-D array)
 * @param y - y-coordinates (same shape as `x`)
 * @param z - Function values (same shape as `x`)
 * @param options - Optional `{ w, xb, xe, yb, ye, kx, ky, s, tx, ty }`
 * @returns A {@link BivariateBSplineTuple} `{ tx, ty, c, kx, ky }`
 *
 * @example
 * const tck = bisplrep(xFlat, yFlat, zFlat, { kx: 3, ky: 3, s: 0 });
 * bisplev(0.5, 0.5, tck);
 */
export function bisplrep(
  x: SplineVectorInput | readonly (readonly number[])[],
  y: SplineVectorInput | readonly (readonly number[])[],
  z: SplineVectorInput | readonly (readonly number[])[],
  options: BisplrepOptions = {}
): BivariateBSplineTuple {
  const flattenInput = (
    input: SplineVectorInput | readonly (readonly number[])[],
    label: string
  ): number[] => {
    if (Array.isArray(input) && input.length > 0 && Array.isArray(input[0])) {
      return toNumericMatrix('bisplrep', input, label).flat();
    }
    return toNumericArray('bisplrep', input, label);
  };

  const xs = flattenInput(x, 'x');
  const ys = flattenInput(y, 'y');
  const zs = flattenInput(z, 'z');
  const m = xs.length;
  if (m === 0 || ys.length !== m || zs.length !== m) {
    throw new RangeError('bisplrep: x, y, and z must be non-empty with identical lengths');
  }
  assertFiniteArray('bisplrep', xs, 'x');
  assertFiniteArray('bisplrep', ys, 'y');
  assertFiniteArray('bisplrep', zs, 'z');

  const kx = options.kx ?? 3;
  const ky = options.ky ?? 3;
  if (!Number.isInteger(kx) || kx < 1 || kx > 5 || !Number.isInteger(ky) || ky < 1 || ky > 5) {
    throw new RangeError('bisplrep: kx and ky must be integers in [1, 5]');
  }
  if (m < (kx + 1) * (ky + 1)) {
    throw new RangeError(
      `bisplrep: need at least ${(kx + 1) * (ky + 1)} points for degrees (${kx}, ${ky})`
    );
  }

  let weights: number[];
  if (options.w !== undefined) {
    weights = toNumericArray('bisplrep', options.w, 'w');
    if (weights.length !== m) {
      throw new RangeError('bisplrep: weights w must match length of x');
    }
    assertFiniteArray('bisplrep', weights, 'w');
    for (let i = 0; i < m; i++) {
      if (!(weights[i] > 0)) throw new RangeError('bisplrep: weights must be strictly positive');
    }
  } else {
    weights = new Array<number>(m).fill(1);
  }

  const xb = options.xb ?? Math.min(...xs);
  const xe = options.xe ?? Math.max(...xs);
  const yb = options.yb ?? Math.min(...ys);
  const ye = options.ye ?? Math.max(...ys);
  if (!(xe > xb) || !(ye > yb)) {
    throw new RangeError('bisplrep: bounding box requires xe > xb and ye > yb');
  }

  // Fit helper for a fixed knot pair (tx, ty)
  const fitFixedKnots = (tx: number[], ty: number[]): { c: number[]; sse: number } => {
    const nx = tx.length - kx - 1;
    const ny = ty.length - ky - 1;
    const nCols = nx * ny;
    const A: number[][] = Array.from({ length: m }, () => new Array<number>(nCols).fill(0));
    const b = new Array<number>(m);
    for (let p = 0; p < m; p++) {
      const wp = weights[p];
      b[p] = wp * zs[p];
      const bx = evalBSplineBasisOrder(tx, kx + 1, xs[p]);
      const by = evalBSplineBasisOrder(ty, ky + 1, ys[p]);
      for (let i = 0; i <= kx; i++) {
        const ix = bx.span - kx + i;
        if (ix < 0 || ix >= nx || bx.values[i] === 0) continue;
        const wbx = wp * bx.values[i];
        for (let j = 0; j <= ky; j++) {
          const iy = by.span - ky + j;
          if (iy >= 0 && iy < ny && by.values[j] !== 0) {
            A[p][ix * ny + iy] = wbx * by.values[j];
          }
        }
      }
    }
    const c = solveLeastSquaresQR(A, b, 'bisplrep');
    let sse = 0;
    for (let p = 0; p < m; p++) {
      let pred = 0;
      const row = A[p];
      for (let col = 0; col < nCols; col++) pred += row[col] * c[col];
      const r = b[p] - pred;
      sse += r * r;
    }
    return { c, sse };
  };

  if (options.tx !== undefined && options.ty !== undefined) {
    const tx = toNumericArray('bisplrep', options.tx, 'tx');
    const ty = toNumericArray('bisplrep', options.ty, 'ty');
    assertNonDecreasing('bisplrep', tx, 2 * kx + 2, 'tx');
    assertNonDecreasing('bisplrep', ty, 2 * ky + 2, 'ty');
    const { c } = fitFixedKnots(tx, ty);
    return { tx, ty, c, kx, ky };
  }

  // Detect exact rectangular grid layout for fast exact tensor-product fit when s === 0
  const s = options.s ?? Math.max(0, m - Math.sqrt(2 * m));
  const uniqueX = Array.from(new Set(xs)).sort((a, b) => a - b);
  const uniqueY = Array.from(new Set(ys)).sort((a, b) => a - b);
  if (
    s === 0 &&
    options.w === undefined &&
    uniqueX.length * uniqueY.length === m &&
    uniqueX.length > kx &&
    uniqueY.length > ky
  ) {
    const xIndex = new Map<number, number>(uniqueX.map((v, idx) => [v, idx]));
    const yIndex = new Map<number, number>(uniqueY.map((v, idx) => [v, idx]));
    const zGrid: number[][] = Array.from({ length: uniqueX.length }, () =>
      new Array<number>(uniqueY.length).fill(NaN)
    );
    let complete = true;
    for (let p = 0; p < m; p++) {
      const ix = xIndex.get(xs[p]);
      const iy = yIndex.get(ys[p]);
      if (ix === undefined || iy === undefined) {
        complete = false;
        break;
      }
      zGrid[ix][iy] = zs[p];
    }
    if (complete && zGrid.every((row) => row.every((v) => !Number.isNaN(v)))) {
      const rbs = new RectBivariateSpline(uniqueX, uniqueY, zGrid, { kx, ky, s: 0 });
      return rbs.tck;
    }
  }

  // Progressive knot refinement on [xb, xe] x [yb, ye] until weighted SSE <= s
  const maxIntX = Math.max(0, Math.min(uniqueX.length - kx - 1, Math.floor(Math.sqrt(m)) - kx));
  const maxIntY = Math.max(0, Math.min(uniqueY.length - ky - 1, Math.floor(Math.sqrt(m)) - ky));
  let bestTx = clampedUniformKnots(xb, xe, kx, 0);
  let bestTy = clampedUniformKnots(yb, ye, ky, 0);
  let bestC: number[] = [];

  const maxStep = Math.max(maxIntX, maxIntY);
  for (let step = 0; step <= maxStep; step++) {
    const nIntX = Math.min(step, maxIntX);
    const nIntY = Math.min(step, maxIntY);
    const nx = nIntX + kx + 1;
    const ny = nIntY + ky + 1;
    if (nx * ny > m) break;
    const tx = clampedUniformKnots(xb, xe, kx, nIntX);
    const ty = clampedUniformKnots(yb, ye, ky, nIntY);
    const { c, sse } = fitFixedKnots(tx, ty);
    bestTx = tx;
    bestTy = ty;
    bestC = c;
    if (sse <= s) break;
  }

  return { tx: bestTx, ty: bestTy, c: bestC, kx, ky };
}

/**
 * Evaluate a bivariate B-spline or its partial derivative `(dx, dy)` on grid `(x, y)`
 * (SciPy `scipy.interpolate.bisplev` parity).
 *
 * @param x - Evaluation x-coordinate(s) (scalar or 1-D vector)
 * @param y - Evaluation y-coordinate(s) (scalar or 1-D vector)
 * @param tck - Bivariate B-spline representation `{ tx, ty, c, kx, ky }`, 5-tuple, or {@link BivariateSpline}
 * @param dx - Derivative order in x (default `0`)
 * @param dy - Derivative order in y (default `0`)
 * @returns Scalar when both `x` and `y` are scalars, 1-D array when one is scalar, or 2-D matrix `[x.length][y.length]`
 *
 * @example
 * const tck = bisplrep(x, y, z, { s: 0 });
 * bisplev([0.25, 0.75], [0.25, 0.75], tck);
 */
export function bisplev(
  x: number,
  y: number,
  tck: BivariateTckInput,
  dx?: number,
  dy?: number
): number;
export function bisplev(
  x: number,
  y: SplineVectorInput,
  tck: BivariateTckInput,
  dx?: number,
  dy?: number
): number[];
export function bisplev(
  x: SplineVectorInput,
  y: number,
  tck: BivariateTckInput,
  dx?: number,
  dy?: number
): number[];
export function bisplev(
  x: SplineVectorInput,
  y: SplineVectorInput,
  tck: BivariateTckInput,
  dx?: number,
  dy?: number
): number[][];
export function bisplev(
  x: number | SplineVectorInput,
  y: number | SplineVectorInput,
  tck: BivariateTckInput,
  dx = 0,
  dy = 0
): number | number[] | number[][] {
  let spl: BivariateSpline;
  if (tck instanceof BivariateSpline) {
    spl = tck;
  } else if (Array.isArray(tck)) {
    spl = new BivariateSpline(tck[0], tck[1], tck[2], tck[3], tck[4]);
  } else {
    const obj = tck as BivariateBSplineTuple;
    spl = new BivariateSpline(obj.tx, obj.ty, obj.c, obj.kx, obj.ky);
  }
  return spl.evaluate(x, y, dx, dy, true);
}

/**
 * Mathcad-style 2-D bicubic spline interpolation (`Bicubic2D`).
 *
 * Fits a `C^2` tensor-product bicubic spline (not-a-knot cubic along each axis, clamped to
 * available degree when a grid axis has 2 or 3 points) to rectangular grid `(vx, vy, M)` where
 * `M[i][j] = f(vx[i], vy[j])`.
 *
 * - With `(vx, vy, M, x, y)`: evaluates at scalar `(x, y)` or paired vectors `(x, y)`.
 * - With `(vx, vy, M)` alone: returns a reusable {@link RectBivariateSpline} evaluator.
 *
 * @param vx - Strictly increasing x-grid vector (length `>= 2`)
 * @param vy - Strictly increasing y-grid vector (length `>= 2`)
 * @param M - 2-D matrix of sampled values `[vx.length, vy.length]`
 * @param x - Optional query x-coordinate(s)
 * @param y - Optional query y-coordinate(s)
 * @returns Evaluated scalar, array, or {@link RectBivariateSpline}
 *
 * @example
 * Bicubic2D([0, 1, 2, 3], [0, 1, 2, 3], zGrid, 1.5, 2.5);
 */
export function Bicubic2D(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  M: readonly (readonly number[])[]
): RectBivariateSpline;
export function Bicubic2D(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  M: readonly (readonly number[])[],
  x: number,
  y: number
): number;
export function Bicubic2D(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  M: readonly (readonly number[])[],
  x: SplineVectorInput,
  y: SplineVectorInput
): number[];
export function Bicubic2D(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  M: readonly (readonly number[])[],
  x?: number | SplineVectorInput,
  y?: number | SplineVectorInput
): RectBivariateSpline | number | number[] {
  const xs = toNumericArray('Bicubic2D', vx, 'vx');
  const ys = toNumericArray('Bicubic2D', vy, 'vy');
  assertStrictIncreasing('Bicubic2D', xs, 2, 'vx');
  assertStrictIncreasing('Bicubic2D', ys, 2, 'vy');
  const kx = Math.min(3, xs.length - 1);
  const ky = Math.min(3, ys.length - 1);
  const spl = new RectBivariateSpline(xs, ys, M, { kx, ky, s: 0 });
  if (x === undefined || y === undefined) {
    return spl;
  }
  if (typeof x === 'number' && typeof y === 'number') {
    return spl.ev(x, y);
  }
  return spl.ev(toNumericArray('Bicubic2D', x, 'x'), toNumericArray('Bicubic2D', y, 'y'));
}
