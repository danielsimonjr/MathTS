/**
 * Thin-plate smoothing splines (`tpaps`), scattered-translates `st`-form (`stmak`),
 * and biharmonic Green's-function interpolation (`v4` for `griddata`).
 *
 * Implements MATLAB Curve Fitting Toolbox `stmak` and `tpaps` (thin-plate smoothing
 * spline with affine polynomial tail and smoothing parameter `p` in `(0, 1]`), plus
 * Sandwell (1987) biharmonic spline interpolation for `griddata(..., 'v4')`.
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  isNumericSequence,
  solveDenseLinear,
  solveLeastSquaresQR,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';

/** Supported scattered-translates basis types (MATLAB `stmak` convention). */
export type STBasisType = 'tp00' | 'tp10' | 'tp01' | 'tp';

/**
 * MATLAB-compatible scattered-translates (`st`-form) structure.
 *
 * For `type === 'tp00'` (or `'tp'`) with `n` centers in `R^d` and `dim` target components:
 * `f(x) = sum_{j=0}^{n-1} w_j * psi(x - c_j) + sum_{k=0}^{d-1} a_k * x_k + a_d`
 * where `psi(r) = r^2 * log(r^2)` (with `psi(0) = 0`), and `coefs` has `n` or `n + d + 1` columns.
 */
export interface STForm {
  /** Discriminant identifying the MATLAB st-form. */
  readonly form: 'st';
  /** Centers array of shape `[ncenters, spaceDim]` (each row is a center coordinate). */
  readonly centers: number[][];
  /**
   * Coefficients of shape `[dim, number]` (or flat `number[]` of length `number` when `dim === 1`).
   * For `tp00` with polynomial tail, `number === ncenters + spaceDim + 1`, where the last
   * `spaceDim + 1` entries hold `[a_1, ..., a_d, a_0]` for `a_1*x_1 + ... + a_d*x_d + a_0`.
   */
  readonly coefs: number[] | number[][];
  /** Number of centers (`centers.length`). */
  readonly ncenters: number;
  /** Total number of basis terms (`ncenters` or `ncenters + spaceDim + 1`). */
  readonly number: number;
  /** Target value dimension (`1` for scalar surfaces). */
  readonly dim: number;
  /** Basis type (`'tp00'`, `'tp10'`, `'tp01'`, or `'tp'`). */
  readonly type: STBasisType;
  /** Bounding box intervals `[[xMin, xMax], [yMin, yMax], ...]`. */
  readonly interv: [number, number][];
  /** Smoothing parameter `p` in `(0, 1]` when produced by `tpaps`. */
  readonly smoothing?: number;
}

/**
 * Evaluate the MATLAB thin-plate radial kernel `psi(r2)` or its partial derivatives:
 * - `tp00` / `tp`: `r2 * ln(r2)` (0 when `r2 === 0`)
 * - `tp10`: `d/dx0 (r2 * ln(r2)) = 2 * dx0 * (ln(r2) + 1)`
 * - `tp01`: `d/dx1 (r2 * ln(r2)) = 2 * dx1 * (ln(r2) + 1)`
 */
function evalTpKernel(type: STBasisType, diff: readonly number[], r2: number): number {
  if (r2 === 0) return 0;
  const logR2 = Math.log(r2);
  switch (type) {
    case 'tp00':
    case 'tp':
      return r2 * logR2;
    case 'tp10':
      return 2 * diff[0] * (logR2 + 1);
    case 'tp01':
      return 2 * (diff[1] ?? 0) * (logR2 + 1);
  }
}

/** Compute bounding intervals `[[min_0, max_0], ...]` from a list of center points. */
function computeIntervals(centers: readonly (readonly number[])[]): [number, number][] {
  const spaceDim = centers[0].length;
  const interv: [number, number][] = [];
  for (let d = 0; d < spaceDim; d++) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < centers.length; i++) {
      const v = centers[i][d];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    interv.push([lo, hi]);
  }
  return interv;
}

/**
 * Construct a MATLAB-compatible scattered-translates (`st`-form) structure (`stmak`).
 *
 * Matches MATLAB `stmak(centers, coefs, type, interv)`. Supports 2-D and general N-D
 * centers, scalar or vector-valued coefficients, and thin-plate spline basis types
 * `'tp00'` (default), `'tp10'`, `'tp01'`, and `'tp'`.
 *
 * @param centers - Array of center points `[ncenters, d]` (or 1-D vector of centers)
 * @param coefs - Coefficient vector `[number]` (scalar) or matrix `[dim, number]`
 * @param type - Basis type (default `'tp00'`)
 * @param interv - Optional domain bounding intervals `[[min, max], ...]`
 * @returns An {@link STForm} structure
 *
 * @example
 * const st = stmak([[0, 0], [1, 0], [0, 1]], [0, 0, 0, 1, 2, 3], 'tp00');
 */
export function stmak(
  centers: readonly (readonly number[])[] | SplineVectorInput,
  coefs: SplineVectorInput | readonly (readonly number[])[],
  type: STBasisType = 'tp00',
  interv?: readonly [number, number][]
): STForm {
  if (type !== 'tp00' && type !== 'tp10' && type !== 'tp01' && type !== 'tp') {
    throw new RangeError(`stmak: unsupported basis type '${String(type)}'`);
  }

  let centerMat: number[][];
  if (Array.isArray(centers) && centers.length > 0 && typeof centers[0] === 'number') {
    const arr = toNumericArray('stmak', centers, 'centers');
    assertFiniteArray('stmak', arr, 'centers');
    centerMat = arr.map((v) => [v]);
  } else {
    centerMat = toNumericMatrix('stmak', centers, 'centers');
  }
  if (centerMat.length === 0 || centerMat[0].length === 0) {
    throw new RangeError('stmak: centers must be non-empty');
  }
  const ncenters = centerMat.length;
  const spaceDim = centerMat[0].length;
  for (let i = 0; i < ncenters; i++) {
    if (centerMat[i].length !== spaceDim) {
      throw new RangeError('stmak: all centers must have the same dimension');
    }
    assertFiniteArray('stmak', centerMat[i], `centers[${i}]`);
  }

  let dim: number;
  let numTerms: number;
  let parsedCoefs: number[] | number[][];
  if (Array.isArray(coefs) && coefs.length > 0 && isNumericSequence(coefs[0])) {
    const mat = toNumericMatrix('stmak', coefs, 'coefs');
    dim = mat.length;
    numTerms = mat[0].length;
    for (let r = 0; r < dim; r++) {
      if (mat[r].length !== numTerms) {
        throw new RangeError('stmak: all coefficient rows must have equal length');
      }
      assertFiniteArray('stmak', mat[r], `coefs[${r}]`);
    }
    parsedCoefs = dim === 1 ? [...mat[0]] : mat;
  } else {
    const arr = toNumericArray('stmak', coefs, 'coefs');
    assertFiniteArray('stmak', arr, 'coefs');
    dim = 1;
    numTerms = arr.length;
    parsedCoefs = arr;
  }

  const validWithTail = type === 'tp00' || type === 'tp';
  const expectedTail = ncenters + spaceDim + 1;
  if (numTerms !== ncenters && !(validWithTail && numTerms === expectedTail)) {
    throw new RangeError(
      `stmak: coefs length ${numTerms} must equal ncenters (${ncenters})` +
        (validWithTail ? ` or ncenters + dim + 1 (${expectedTail})` : '')
    );
  }

  let resolvedInterv: [number, number][];
  if (interv !== undefined) {
    if (interv.length !== spaceDim) {
      throw new RangeError(`stmak: interv must have ${spaceDim} pairs`);
    }
    resolvedInterv = interv.map((pair, d) => {
      const lo = assertFiniteScalar('stmak', pair[0], `interv[${d}][0]`);
      const hi = assertFiniteScalar('stmak', pair[1], `interv[${d}][1]`);
      return [lo, hi];
    });
  } else {
    resolvedInterv = computeIntervals(centerMat);
  }

  return {
    form: 'st',
    centers: centerMat,
    coefs: parsedCoefs,
    ncenters,
    number: numTerms,
    dim,
    type,
    interv: resolvedInterv,
  };
}

/**
 * Evaluate an {@link STForm} at a single point `pt` (length `spaceDim`).
 *
 * @param st - Scattered-translates form
 * @param pt - Query point coordinates
 * @returns Scalar value when `st.dim === 1`, or vector of length `st.dim`
 */
export function evalSTPoint(st: STForm, pt: readonly number[]): number | number[] {
  const n = st.ncenters;
  const spaceDim = st.centers[0].length;
  if (pt.length !== spaceDim) {
    throw new RangeError(`evalSTPoint: expected point of dimension ${spaceDim}, got ${pt.length}`);
  }
  for (let d = 0; d < spaceDim; d++) {
    if (Number.isNaN(pt[d])) {
      return st.dim === 1 ? NaN : new Array<number>(st.dim).fill(NaN);
    }
  }

  const hasTail = st.number === n + spaceDim + 1;
  const basis = new Float64Array(st.number);
  const diff = new Array<number>(spaceDim);
  for (let j = 0; j < n; j++) {
    let r2 = 0;
    const cj = st.centers[j];
    for (let d = 0; d < spaceDim; d++) {
      const delta = pt[d] - cj[d];
      diff[d] = delta;
      r2 += delta * delta;
    }
    basis[j] = evalTpKernel(st.type, diff, r2);
  }
  if (hasTail) {
    for (let d = 0; d < spaceDim; d++) {
      basis[n + d] = pt[d];
    }
    basis[n + spaceDim] = 1;
  }

  if (st.dim === 1) {
    const c = Array.isArray(st.coefs[0]) ? (st.coefs as number[][])[0] : (st.coefs as number[]);
    let sum = 0;
    for (let j = 0; j < st.number; j++) sum += c[j] * basis[j];
    return sum;
  }
  const cMat = st.coefs as number[][];
  const out = new Array<number>(st.dim);
  for (let r = 0; r < st.dim; r++) {
    let sum = 0;
    const row = cMat[r];
    for (let j = 0; j < st.number; j++) sum += row[j] * basis[j];
    out[r] = sum;
  }
  return out;
}

/**
 * Evaluate the first partial derivative of a `tp00` {@link STForm} with respect to axis `axis`.
 *
 * @param st - Thin-plate `STForm`
 * @param axis - Coordinate axis (`0` for x, `1` for y)
 * @returns Derivative `STForm` (using `'tp10'` or `'tp01'` for the radial part plus constant term)
 */
export function differentiateSTForm(st: STForm, axis: 0 | 1): STForm {
  if (st.type !== 'tp00' && st.type !== 'tp') {
    throw new RangeError('fnder: higher-order differentiation of st-form is not supported');
  }
  const spaceDim = st.centers[0].length;
  if (axis >= spaceDim) {
    throw new RangeError(`fnder: axis ${axis} out of range for ${spaceDim}-D st-form`);
  }
  const n = st.ncenters;
  const hasTail = st.number === n + spaceDim + 1;
  const derivType: STBasisType = axis === 0 ? 'tp10' : 'tp01';

  // For tp00: d/dx_k [sum w_j psi(x-c_j) + sum a_d x_d + a_0] = sum w_j (d/dx_k psi)(x-c_j) + a_k.
  // If polynomial tail was present and a_k !== 0, represent constant by preserving exact evaluation
  // via tp10/tp01 for radial weights (matching MATLAB fnder(tpaps(...), [1,0])).
  if (st.dim === 1) {
    const c = Array.isArray(st.coefs[0]) ? (st.coefs as number[][])[0] : (st.coefs as number[]);
    const radialCoefs = c.slice(0, n);
    if (!hasTail) {
      return stmak(st.centers, radialCoefs, derivType, st.interv);
    }
    // Keep radial + constant via tp10/tp01 if constant is 0, else store in st-form directly
    const constTerm = c[n + axis];
    if (Math.abs(constTerm) < 1e-15) {
      return stmak(st.centers, radialCoefs, derivType, st.interv);
    }
    // Store radial weights + [0, ..., 0, constTerm]
    const full = [...radialCoefs, ...new Array<number>(spaceDim).fill(0), constTerm];
    return {
      form: 'st',
      centers: st.centers.map((p) => [...p]),
      coefs: full,
      ncenters: n,
      number: full.length,
      dim: 1,
      type: derivType,
      interv: st.interv.map(([a, b]) => [a, b]),
    };
  }
  const cMat = st.coefs as number[][];
  const fullMat = cMat.map((row) => {
    const radial = row.slice(0, n);
    if (!hasTail) return radial;
    const constTerm = row[n + axis];
    return [...radial, ...new Array<number>(spaceDim).fill(0), constTerm];
  });
  return {
    form: 'st',
    centers: st.centers.map((p) => [...p]),
    coefs: fullMat,
    ncenters: n,
    number: fullMat[0].length,
    dim: st.dim,
    type: derivType,
    interv: st.interv.map(([a, b]) => [a, b]),
  };
}

/**
 * Thin-plate smoothing spline (`tpaps`), matching MATLAB Curve Fitting Toolbox `tpaps(x, y, p)`.
 *
 * Minimizes `p * sum_i |y_i - f(x_i)|^2 + (1 - p) * E(f)` over all functions of the form
 * `f(x) = sum_j w_j * |x - x_j|^2 * ln(|x - x_j|^2) + a^T x + a_0`, where `E(f)` is the
 * thin-plate bending energy.
 *
 * - `p = 1`: exact interpolating thin-plate spline; reproduces every affine function `a^T x + a_0`
 *   to machine precision.
 * - `p = 0`: least-squares affine hyperplane `a^T x + a_0` (zero bending energy).
 * - `p` omitted or negative: automatically chooses a data-scaled smoothing parameter in `(0, 1)`.
 *
 * @param points - Scattered data locations of shape `[n, d]` (typically 2-D `[n, 2]`)
 * @param values - Function values of length `n` (scalar) or shape `[dim, n]` (vector-valued)
 * @param p - Optional smoothing parameter in `[0, 1]` (default: automatic)
 * @returns An {@link STForm} with `form: 'st'`, `type: 'tp00'`, and `smoothing` set to the used `p`
 *
 * @example
 * const st = tpaps([[0, 0], [1, 0], [0, 1], [1, 1]], [0, 1, 1, 2], 1);
 * fnval(st, [[0.5, 0.5]]); // [1] (exact affine reproduction)
 */
export function tpaps(
  points: readonly (readonly number[])[],
  values: SplineVectorInput | readonly (readonly number[])[],
  p?: number
): STForm {
  const pts = toNumericMatrix('tpaps', points, 'x');
  const n = pts.length;
  if (n === 0) {
    throw new RangeError('tpaps: at least 1 data point is required');
  }
  const spaceDim = pts[0].length;
  if (spaceDim < 1) {
    throw new RangeError('tpaps: points must have at least 1 coordinate');
  }
  for (let i = 0; i < n; i++) {
    if (pts[i].length !== spaceDim) {
      throw new RangeError('tpaps: all points must have the same dimension');
    }
    assertFiniteArray('tpaps', pts[i], `x[${i}]`);
  }

  let dim: number;
  let yRows: number[][];
  if (Array.isArray(values) && values.length > 0 && isNumericSequence(values[0])) {
    const mat = toNumericMatrix('tpaps', values, 'y');
    if (mat[0].length === n) {
      dim = mat.length;
      yRows = mat;
    } else if (mat.length === n) {
      dim = mat[0].length;
      yRows = Array.from({ length: dim }, (_, r) => mat.map((row) => row[r]));
    } else {
      throw new RangeError(`tpaps: values shape does not match ${n} data points`);
    }
    for (let r = 0; r < dim; r++) assertFiniteArray('tpaps', yRows[r], `y[${r}]`);
  } else {
    const yVec = toNumericArray('tpaps', values, 'y');
    if (yVec.length !== n) {
      throw new RangeError(`tpaps: values length (${yVec.length}) must match points length (${n})`);
    }
    assertFiniteArray('tpaps', yVec, 'y');
    dim = 1;
    yRows = [yVec];
  }

  if (n < spaceDim + 1) {
    throw new RangeError(`tpaps: requires at least ${spaceDim + 1} data points in ${spaceDim}D`);
  }

  // Build radial kernel matrix K[i][j] = psi(pts[i] - pts[j])
  const K: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let sumDist = 0;
  let pairCount = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let r2 = 0;
      for (let d = 0; d < spaceDim; d++) {
        const delta = pts[i][d] - pts[j][d];
        r2 += delta * delta;
      }
      const val = r2 === 0 ? 0 : r2 * Math.log(r2);
      K[i][j] = val;
      K[j][i] = val;
      sumDist += Math.sqrt(r2);
      pairCount++;
    }
  }

  // Determine smoothing parameter p in [0, 1]
  let pVal: number;
  if (p === undefined || p < 0) {
    // MATLAB-style automatic p heuristic scaled by typical point spacing
    const avgDist = pairCount > 0 ? sumDist / pairCount : 1;
    const h = avgDist / Math.sqrt(Math.max(1, n));
    const scale = 16 * Math.PI * h * h;
    pVal = 1 / (1 + scale * 1e-3);
  } else {
    pVal = assertFiniteScalar('tpaps', p, 'p');
    if (pVal > 1) {
      throw new RangeError('tpaps: smoothing parameter p must be <= 1');
    }
  }

  const m = spaceDim + 1;
  const total = n + m;
  const coefRows: number[][] = [];

  if (pVal === 0) {
    // Pure least-squares affine plane: [x_1, ..., x_d, 1] * a = y
    const P: number[][] = pts.map((pt) => [...pt, 1]);
    for (let r = 0; r < dim; r++) {
      const a = solveLeastSquaresQR(P, yRows[r], 'tpaps');
      coefRows.push([...new Array<number>(n).fill(0), ...a]);
    }
  } else {
    // Saddle-point linear system:
    //   [ K + lambda * I,  P ] [ w ] = [ y ]
    //   [ P^T,             0 ] [ a ]   [ 0 ]
    // For psi(r) = r^2 ln(r^2), bending energy E(f) = 16*pi * w^T K w, so lambda = 16*pi * (1 - p) / p
    const lambda = pVal === 1 ? 0 : (16 * Math.PI * (1 - pVal)) / pVal;
    const A: number[][] = Array.from({ length: total }, () => new Array<number>(total).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        A[i][j] = K[i][j];
      }
      A[i][i] += lambda;
      for (let d = 0; d < spaceDim; d++) {
        A[i][n + d] = pts[i][d];
        A[n + d][i] = pts[i][d];
      }
      A[i][n + spaceDim] = 1;
      A[n + spaceDim][i] = 1;
    }

    for (let r = 0; r < dim; r++) {
      const rhs = new Array<number>(total).fill(0);
      for (let i = 0; i < n; i++) rhs[i] = yRows[r][i];
      const sol = solveDenseLinear(A, rhs, 'tpaps');
      coefRows.push(sol);
    }
  }

  return {
    form: 'st',
    centers: pts,
    coefs: dim === 1 ? coefRows[0] : coefRows,
    ncenters: n,
    number: total,
    dim,
    type: 'tp00',
    interv: computeIntervals(pts),
    smoothing: pVal,
  };
}

/**
 * Sandwell (1987) biharmonic Green's function 2-D scattered interpolator (`griddata(..., 'v4')`).
 *
 * Uses `G(r) = r^2 * (ln(r) - 1)` (with `G(0) = 0`) and solves `G * w = v` directly,
 * matching MATLAB `griddata(x, y, v, xq, yq, 'v4')`.
 *
 * @param points - Scattered 2-D points `[n, 2]`
 * @param values - Function values of length `n`
 * @param queries - Query 2-D points `[m, 2]`
 * @returns Interpolated values at `queries`
 */
export function biharmonicV4Interpolate(
  points: readonly (readonly number[])[],
  values: readonly number[],
  queries: readonly (readonly number[])[]
): number[] {
  const n = points.length;
  if (n === 0) {
    throw new RangeError('griddata(v4): requires at least 1 data point');
  }
  if (n === 1) {
    return queries.map(() => values[0]);
  }
  const green = (r2: number): number => {
    if (r2 <= 0) return 0;
    return r2 * (0.5 * Math.log(r2) - 1);
  };
  const G: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = points[i][0] - points[j][0];
      const dy = points[i][1] - points[j][1];
      const val = green(dx * dx + dy * dy);
      G[i][j] = val;
      G[j][i] = val;
    }
  }
  const w = solveDenseLinear(G, [...values], 'griddata(v4)');
  return queries.map((q) => {
    if (Number.isNaN(q[0]) || Number.isNaN(q[1])) return NaN;
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const dx = q[0] - points[j][0];
      const dy = q[1] - points[j][1];
      sum += w[j] * green(dx * dx + dy * dy);
    }
    return sum;
  });
}
