/**
 * Adaptive multidimensional cubature over hypercubes (`cubature`), mirroring
 * `scipy.integrate.cubature`.
 *
 * Supports:
 * - Finite, semi-infinite, and doubly infinite bounds per dimension.
 * - Scalar- or array-valued integrands (per-point `(x: number[]) => number | NDNumericArray`,
 *   or batched `(xs: number[][]) => ...` when `vectorized: true`).
 * - `'gk21'` (default, Cartesian product of 21-point Gauss-Kronrod), `'gk15'` (15-point
 *   Gauss-Kronrod), and `'genz-malik'` (degree-7/5 Genz-Malik 1980 symmetric rule for `d >= 2`).
 * - Optional interior breakpoints `points` (array of interior points in `R^d`).
 *
 * @packageDocumentation
 */

import {
  assertAllowedKeys,
  fromFlatND,
  isNDArrayLike,
  toFlatND,
  type NDNumericArray,
  type NDNumericInput,
} from '../differentiation/nd-array-utils.js';
import {
  errorNorm,
  GK15_RULE,
  GK21_RULE,
  makeIntervalTransform,
  MaxHeap,
  type GaussKronrodRule,
  type IntervalTransform1D,
} from './kronrod-rules.js';

/** Integration rule identifier for {@link cubature}. */
export type CubatureRule = 'gk21' | 'gk15' | 'gauss-kronrod' | 'genz-malik';

/** Options for {@link cubature}. */
export interface CubatureOptions {
  /** Cubature rule: `'gk21'` / `'gauss-kronrod'` (default), `'gk15'`, or `'genz-malik'`. */
  rule?: CubatureRule;
  /** Relative error tolerance (default `1e-8`). */
  rtol?: number;
  /** Absolute error tolerance (default `0`). */
  atol?: number;
  /** Maximum number of region subdivisions (default `10000`). */
  maxSubdivisions?: number;
  /** Interior points `[[p_00, ..., p_{0,d-1}], ...]` whose coordinates split the initial grid. */
  points?: readonly (readonly number[])[];
  /** When `true`, `f` accepts a batch `number[][]` of shape `(npoints, ndim)` instead of a single point. */
  vectorized?: boolean;
}

/** Result returned by {@link cubature}. */
export interface CubatureResult<T = NDNumericArray> {
  /** Estimated integral in the same scalar or N-D array shape returned by `f`. */
  value: T;
  /** Estimated error (infinity/Euclidean bound matching SciPy cubature error norm). */
  error: number;
  /** True when the requested tolerance was satisfied with finite values. */
  converged: boolean;
  /** Status string: `'converged'` or `'not_converged'`. */
  status: 'converged' | 'not_converged';
  /** Number of region subdivisions performed. */
  subdivisions: number;
  /** Total integrand point evaluations performed. */
  neval: number;
}

const CUBATURE_KEYS: ReadonlySet<string> = new Set([
  'rule',
  'rtol',
  'atol',
  'maxSubdivisions',
  'points',
  'vectorized',
]);

// Genz-Malik (1980) degree-7 / embedded degree-5 constants.
const GM_L2 = Math.sqrt(9 / 70);
const GM_L3 = Math.sqrt(9 / 10);
const GM_L4 = Math.sqrt(9 / 10);
const GM_L5 = Math.sqrt(9 / 19);

interface CubatureRegion {
  lo: Float64Array;
  hi: Float64Array;
  val: Float64Array;
  errVec: Float64Array;
  errMax: number;
  splitAxis: number;
  priority: number;
}

/** Coerce a single evaluation value into a flat Float64Array. */
function sampleToFlat(raw: unknown, shapeBox: { shape: number[] | null }): Float64Array {
  if (typeof raw === 'number') {
    if (shapeBox.shape !== null && shapeBox.shape.length !== 0) {
      throw new TypeError('cubature: integrand returned scalar where array was expected');
    }
    shapeBox.shape = [];
    const buf = new Float64Array(1);
    buf[0] = raw;
    return buf;
  }
  if (isNDArrayLike(raw)) {
    const flat = toFlatND('cubature', raw);
    if (shapeBox.shape === null) {
      shapeBox.shape = flat.shape;
    } else {
      if (flat.shape.length !== shapeBox.shape.length) {
        throw new RangeError('cubature: integrand returned inconsistent array shapes');
      }
      for (let i = 0; i < flat.shape.length; i++) {
        if (flat.shape[i] !== shapeBox.shape[i]) {
          throw new RangeError('cubature: integrand returned inconsistent array shapes');
        }
      }
    }
    return flat.data;
  }
  throw new TypeError('cubature: integrand must return a number or numeric array');
}

/** Generate all nodes and higher/lower weights for a Cartesian-product Gauss-Kronrod rule. */
function buildTensorGKRule(
  rule: GaussKronrodRule,
  ndim: number
): { nodes: Float64Array[]; wHigh: Float64Array; wLow: Float64Array } {
  const m = rule.order;
  const total = Math.pow(m, ndim);
  if (total > 200_000) {
    throw new RangeError(
      `cubature: tensor-product rule has ${total} nodes per region in ${ndim} dimensions; use rule: 'genz-malik' for high dimensions`
    );
  }
  const nodes: Float64Array[] = new Array<Float64Array>(total);
  const wHigh = new Float64Array(total);
  const wLow = new Float64Array(total);
  const idx = new Int32Array(ndim);

  for (let p = 0; p < total; p++) {
    const pt = new Float64Array(ndim);
    let wh = 1;
    let wl = 1;
    for (let d = 0; d < ndim; d++) {
      const k = idx[d];
      pt[d] = rule.nodes[k];
      wh *= rule.kronrodWeights[k];
      wl *= rule.gaussWeights[k];
    }
    nodes[p] = pt;
    wHigh[p] = wh;
    wLow[p] = wl;

    // Increment multi-index
    for (let d = ndim - 1; d >= 0; d--) {
      idx[d]++;
      if (idx[d] < m) break;
      idx[d] = 0;
    }
  }
  return { nodes, wHigh, wLow };
}

/** Build Genz-Malik degree-7 (high) and degree-5 (low) symmetric nodes and weights on `[-1, 1]^d`. */
function buildGenzMalikRule(ndim: number): {
  nodes: Float64Array[];
  wHigh: Float64Array;
  wLow: Float64Array;
  axisPlusL2: Int32Array;
  axisMinusL2: Int32Array;
  axisPlusL3: Int32Array;
  axisMinusL3: Int32Array;
} {
  if (ndim < 2) {
    throw new RangeError("cubature: rule 'genz-malik' requires ndim >= 2");
  }
  if (ndim > 14) {
    throw new RangeError(`cubature: rule 'genz-malik' supports up to 14 dimensions (got ${ndim})`);
  }
  const twoPowD = 1 << ndim;
  const nodes: Float64Array[] = [];
  const wHighArr: number[] = [];
  const wLowArr: number[] = [];

  const wh1 = (twoPowD * (12824 - 9120 * ndim + 400 * ndim * ndim)) / 19683;
  const wh2 = (twoPowD * 980) / 6561;
  const wh3 = (twoPowD * (1820 - 400 * ndim)) / 19683;
  const wh4 = (twoPowD * 200) / 19683;
  const wh5 = 6859 / 19683;

  const wl1 = (twoPowD * (729 - 950 * ndim + 50 * ndim * ndim)) / 729;
  const wl2 = (twoPowD * 245) / 486;
  const wl3 = (twoPowD * (265 - 100 * ndim)) / 1458;
  const wl4 = (twoPowD * 25) / 729;

  // 1. Center (0, ..., 0)
  nodes.push(new Float64Array(ndim));
  wHighArr.push(wh1);
  wLowArr.push(wl1);

  const axisPlusL2 = new Int32Array(ndim);
  const axisMinusL2 = new Int32Array(ndim);
  const axisPlusL3 = new Int32Array(ndim);
  const axisMinusL3 = new Int32Array(ndim);

  // 2. ±l2 along each axis
  for (let d = 0; d < ndim; d++) {
    const p1 = new Float64Array(ndim);
    p1[d] = GM_L2;
    axisPlusL2[d] = nodes.length;
    nodes.push(p1);
    wHighArr.push(wh2);
    wLowArr.push(wl2);

    const p2 = new Float64Array(ndim);
    p2[d] = -GM_L2;
    axisMinusL2[d] = nodes.length;
    nodes.push(p2);
    wHighArr.push(wh2);
    wLowArr.push(wl2);
  }

  // 3. ±l3 along each axis
  for (let d = 0; d < ndim; d++) {
    const p1 = new Float64Array(ndim);
    p1[d] = GM_L3;
    axisPlusL3[d] = nodes.length;
    nodes.push(p1);
    wHighArr.push(wh3);
    wLowArr.push(wl3);

    const p2 = new Float64Array(ndim);
    p2[d] = -GM_L3;
    axisMinusL3[d] = nodes.length;
    nodes.push(p2);
    wHighArr.push(wh3);
    wLowArr.push(wl3);
  }

  // 4. (±l4, ±l4, 0, ...) pairs
  for (let d1 = 0; d1 < ndim; d1++) {
    for (let d2 = d1 + 1; d2 < ndim; d2++) {
      for (const s1 of [GM_L4, -GM_L4]) {
        for (const s2 of [GM_L4, -GM_L4]) {
          const pt = new Float64Array(ndim);
          pt[d1] = s1;
          pt[d2] = s2;
          nodes.push(pt);
          wHighArr.push(wh4);
          wLowArr.push(wl4);
        }
      }
    }
  }

  // 5. (±l5, ..., ±l5) corners (high rule only; lower weight = 0)
  for (let mask = 0; mask < twoPowD; mask++) {
    const pt = new Float64Array(ndim);
    for (let d = 0; d < ndim; d++) {
      pt[d] = (mask & (1 << d)) !== 0 ? -GM_L5 : GM_L5;
    }
    nodes.push(pt);
    wHighArr.push(wh5);
    wLowArr.push(0);
  }

  return {
    nodes,
    wHigh: Float64Array.from(wHighArr),
    wLow: Float64Array.from(wLowArr),
    axisPlusL2,
    axisMinusL2,
    axisPlusL3,
    axisMinusL3,
  };
}

/**
 * Adaptive multidimensional cubature of a scalar- or array-valued function `f` over the
 * hypercube `[a[0], b[0]] × ... × [a[d-1], b[d-1]]`, mirroring `scipy.integrate.cubature`.
 *
 * @param f - Integrand taking a point `x: number[]` (or a batch `number[][]` when `vectorized: true`)
 * @param a - Lower integration bounds (length `d >= 1`, finite or `±Infinity`)
 * @param b - Upper integration bounds (length `d >= 1`, finite or `±Infinity`)
 * @param opts - Optional `{ rule, rtol, atol, maxSubdivisions, points, vectorized }`
 * @returns `{ value, error, converged, status, subdivisions, neval }`
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on empty or mismatched bounds, NaN limits, or unsupported rule dimensions
 *
 * @example
 * cubature((x) => Math.cos(x[0]) + Math.cos(x[1]), [0, 0], [1, 1]).value // => ~2*sin(1)
 */
export function cubature(
  f: (x: number[]) => number,
  a: readonly number[],
  b: readonly number[],
  opts?: CubatureOptions & { vectorized?: false }
): CubatureResult<number>;
export function cubature(
  f: (x: number[]) => number | NDNumericInput,
  a: readonly number[],
  b: readonly number[],
  opts?: CubatureOptions & { vectorized?: false }
): CubatureResult<NDNumericArray>;
export function cubature(
  f: (xs: number[][]) => readonly (number | NDNumericInput)[],
  a: readonly number[],
  b: readonly number[],
  opts: CubatureOptions & { vectorized: true }
): CubatureResult<NDNumericArray>;
export function cubature(
  f:
    | ((x: number[]) => number | NDNumericInput)
    | ((xs: number[][]) => readonly (number | NDNumericInput)[]),
  a: readonly number[],
  b: readonly number[],
  opts: CubatureOptions = {}
): CubatureResult<NDNumericArray> {
  if (typeof f !== 'function') {
    throw new TypeError('cubature: integrand f must be a function');
  }
  if (!Array.isArray(a) || !Array.isArray(b)) {
    throw new TypeError('cubature: a and b must be arrays of numbers');
  }
  assertAllowedKeys('cubature', opts, CUBATURE_KEYS);

  const ndim = a.length;
  if (ndim === 0 || b.length !== ndim) {
    throw new RangeError('cubature: a and b must be non-empty arrays of the same length');
  }

  const ruleName: CubatureRule = opts.rule ?? 'gk21';
  const rtol = opts.rtol ?? 1e-8;
  const atol = opts.atol ?? 0;
  const maxSubdivisions = opts.maxSubdivisions ?? 10000;
  const vectorized = opts.vectorized ?? false;

  if (
    ruleName !== 'gk21' &&
    ruleName !== 'gk15' &&
    ruleName !== 'gauss-kronrod' &&
    ruleName !== 'genz-malik'
  ) {
    throw new TypeError(`cubature: unknown rule "${String(ruleName)}"`);
  }
  if (typeof rtol !== 'number' || !Number.isFinite(rtol) || rtol < 0) {
    throw new RangeError('cubature: rtol must be a finite non-negative number');
  }
  if (typeof atol !== 'number' || !Number.isFinite(atol) || atol < 0) {
    throw new RangeError('cubature: atol must be a finite non-negative number');
  }
  if (
    typeof maxSubdivisions !== 'number' ||
    !Number.isInteger(maxSubdivisions) ||
    maxSubdivisions < 1
  ) {
    throw new RangeError('cubature: maxSubdivisions must be a positive integer');
  }

  const transforms: IntervalTransform1D[] = [];
  let hasZeroWidth = false;
  for (let d = 0; d < ndim; d++) {
    const tr = makeIntervalTransform('cubature', a[d], b[d]);
    transforms.push(tr);
    if (tr.uMin === tr.uMax) hasZeroWidth = true;
  }

  const shapeBox: { shape: number[] | null } = { shape: null };
  const evalBatch = (uPoints: number[][]): Float64Array[] => {
    const xPoints: number[][] = new Array<number[]>(uPoints.length);
    const jacs = new Float64Array(uPoints.length);
    for (let i = 0; i < uPoints.length; i++) {
      const u = uPoints[i];
      const x = new Array<number>(ndim);
      let jac = 1;
      for (let d = 0; d < ndim; d++) {
        x[d] = transforms[d].toX(u[d]);
        jac *= transforms[d].jacobian(u[d]);
      }
      xPoints[i] = x;
      jacs[i] = jac;
    }

    const out: Float64Array[] = new Array<Float64Array>(uPoints.length);
    if (vectorized) {
      const batchFn = f as (xs: number[][]) => readonly (number | NDNumericInput)[];
      const rawBatch = batchFn(xPoints);
      if (!Array.isArray(rawBatch) || rawBatch.length !== uPoints.length) {
        throw new RangeError(
          'cubature: vectorized integrand must return one output per input point'
        );
      }
      for (let i = 0; i < uPoints.length; i++) {
        const flat = sampleToFlat(rawBatch[i], shapeBox);
        const jac = jacs[i];
        for (let j = 0; j < flat.length; j++) flat[j] *= jac;
        out[i] = flat;
      }
    } else {
      const pointFn = f as (x: number[]) => number | NDNumericInput;
      for (let i = 0; i < uPoints.length; i++) {
        const flat = sampleToFlat(pointFn(xPoints[i]), shapeBox);
        const jac = jacs[i];
        for (let j = 0; j < flat.length; j++) flat[j] *= jac;
        out[i] = flat;
      }
    }
    return out;
  };

  // Degenerate zero-volume domain
  if (hasZeroWidth) {
    const probe = evalBatch([transforms.map((t) => 0.5 * (t.uMin + t.uMax))])[0];
    const zeros = new Float64Array(probe.length);
    return {
      value: fromFlatND(zeros, shapeBox.shape ?? []),
      error: 0,
      converged: true,
      status: 'converged',
      subdivisions: 0,
      neval: 1,
    };
  }

  // Build rule nodes/weights
  const useGenzMalik = ruleName === 'genz-malik';
  const gmRule = useGenzMalik ? buildGenzMalikRule(ndim) : null;
  const gkTensor = !useGenzMalik
    ? buildTensorGKRule(ruleName === 'gk15' ? GK15_RULE : GK21_RULE, ndim)
    : null;

  const ruleNodes = gmRule !== null ? gmRule.nodes : gkTensor!.nodes;
  const wHigh = gmRule !== null ? gmRule.wHigh : gkTensor!.wHigh;
  const wLow = gmRule !== null ? gmRule.wLow : gkTensor!.wLow;
  const nNodes = ruleNodes.length;

  let neval = 0;

  const evalRegion = (lo: Float64Array, hi: Float64Array): CubatureRegion => {
    const mid = new Float64Array(ndim);
    const half = new Float64Array(ndim);
    let volScale = 1;
    for (let d = 0; d < ndim; d++) {
      mid[d] = 0.5 * (lo[d] + hi[d]);
      half[d] = 0.5 * (hi[d] - lo[d]);
      volScale *= half[d];
    }

    const uPoints: number[][] = new Array<number[]>(nNodes);
    for (let p = 0; p < nNodes; p++) {
      const refPt = ruleNodes[p];
      const u = new Array<number>(ndim);
      for (let d = 0; d < ndim; d++) {
        u[d] = mid[d] + half[d] * refPt[d];
      }
      uPoints[p] = u;
    }

    const samples = evalBatch(uPoints);
    neval += nNodes;
    const outLen = samples[0].length;
    const highAcc = new Float64Array(outLen);
    const lowAcc = new Float64Array(outLen);
    for (let p = 0; p < nNodes; p++) {
      const s = samples[p];
      const wh = wHigh[p];
      const wl = wLow[p];
      for (let j = 0; j < outLen; j++) {
        highAcc[j] += wh * s[j];
        if (wl !== 0) lowAcc[j] += wl * s[j];
      }
    }

    const errVec = new Float64Array(outLen);
    for (let j = 0; j < outLen; j++) {
      highAcc[j] *= volScale;
      errVec[j] = Math.abs(highAcc[j] - volScale * lowAcc[j]);
    }
    const errMax = errorNorm(errVec, 'max');

    // Choose split axis: 4th divided difference for Genz-Malik, widest axis for GK tensor product.
    let splitAxis = 0;
    if (gmRule !== null) {
      let bestDiff = -1;
      const center = samples[0];
      for (let d = 0; d < ndim; d++) {
        const sP2 = samples[gmRule.axisPlusL2[d]];
        const sM2 = samples[gmRule.axisMinusL2[d]];
        const sP3 = samples[gmRule.axisPlusL3[d]];
        const sM3 = samples[gmRule.axisMinusL3[d]];
        let axisDiff = 0;
        for (let j = 0; j < outLen; j++) {
          const d4 = Math.abs(
            sP3[j] + sM3[j] - 2 * center[j] - 7 * (sP2[j] + sM2[j] - 2 * center[j])
          );
          if (d4 > axisDiff) axisDiff = d4;
        }
        if (axisDiff > bestDiff) {
          bestDiff = axisDiff;
          splitAxis = d;
        }
      }
    } else {
      let maxWidth = -1;
      for (let d = 0; d < ndim; d++) {
        const width = hi[d] - lo[d];
        if (width > maxWidth) {
          maxWidth = width;
          splitAxis = d;
        }
      }
    }

    return {
      lo,
      hi,
      val: highAcc,
      errVec,
      errMax,
      splitAxis,
      priority: Number.isNaN(errMax) ? Infinity : errMax,
    };
  };

  // Build initial sub-box grid from optional interior `points`
  const axisCuts: number[][] = transforms.map((tr) => [tr.uMin, tr.uMax]);
  if (opts.points !== undefined) {
    if (!Array.isArray(opts.points)) {
      throw new TypeError('cubature: points must be an array of coordinate arrays');
    }
    for (const pt of opts.points) {
      if (!Array.isArray(pt) || pt.length !== ndim) {
        throw new RangeError(`cubature: each point must have length ${ndim}`);
      }
      for (let d = 0; d < ndim; d++) {
        const coord = pt[d];
        if (typeof coord !== 'number' || !Number.isFinite(coord)) {
          throw new RangeError('cubature: point coordinates must be finite numbers');
        }
        const origLo = Math.min(a[d], b[d]);
        const origHi = Math.max(a[d], b[d]);
        if (coord > origLo && coord < origHi) {
          const u = transforms[d].toU(coord);
          if (u > transforms[d].uMin && u < transforms[d].uMax) {
            axisCuts[d].push(u);
          }
        }
      }
    }
  }
  for (let d = 0; d < ndim; d++) {
    axisCuts[d].sort((x, y) => x - y);
    const dedup: number[] = [];
    for (let i = 0; i < axisCuts[d].length; i++) {
      if (i === 0 || axisCuts[d][i] !== axisCuts[d][i - 1]) dedup.push(axisCuts[d][i]);
    }
    axisCuts[d] = dedup;
  }

  // Enumerate initial sub-boxes
  const heap = new MaxHeap<CubatureRegion>();
  let totalVal: Float64Array | null = null;
  let totalErrVec: Float64Array | null = null;
  const segCounts = axisCuts.map((c) => c.length - 1);
  const segIdx = new Int32Array(ndim);
  const totalBoxes = segCounts.reduce((p, c) => p * c, 1);

  for (let box = 0; box < totalBoxes; box++) {
    const lo = new Float64Array(ndim);
    const hi = new Float64Array(ndim);
    for (let d = 0; d < ndim; d++) {
      lo[d] = axisCuts[d][segIdx[d]];
      hi[d] = axisCuts[d][segIdx[d] + 1];
    }
    const reg = evalRegion(lo, hi);
    if (totalVal === null || totalErrVec === null) {
      totalVal = new Float64Array(reg.val.length);
      totalErrVec = new Float64Array(reg.val.length);
    }
    for (let j = 0; j < reg.val.length; j++) {
      totalVal[j] += reg.val[j];
      totalErrVec[j] += reg.errVec[j];
    }
    heap.push(reg);

    for (let d = ndim - 1; d >= 0; d--) {
      segIdx[d]++;
      if (segIdx[d] < segCounts[d]) break;
      segIdx[d] = 0;
    }
  }

  const finalVal = totalVal ?? new Float64Array(1);
  const finalErrVec = totalErrVec ?? new Float64Array(1);
  let subdivisions = 0;
  let converged = false;

  while (true) {
    let allOk = true;
    let nonFinite = false;
    for (let j = 0; j < finalVal.length; j++) {
      if (!Number.isFinite(finalVal[j]) || !Number.isFinite(finalErrVec[j])) {
        nonFinite = true;
        allOk = false;
        break;
      }
      if (finalErrVec[j] > atol + rtol * Math.abs(finalVal[j])) {
        allOk = false;
      }
    }
    if (nonFinite) {
      converged = false;
      break;
    }
    if (allOk) {
      converged = true;
      break;
    }
    if (subdivisions >= maxSubdivisions) {
      converged = false;
      break;
    }
    const worst = heap.pop();
    if (!worst) break;

    // Bisect along the selected split axis (4th divided diff for Genz-Malik, widest axis for GK).
    const axis = worst.splitAxis;
    const mid = 0.5 * (worst.lo[axis] + worst.hi[axis]);
    if (mid <= worst.lo[axis] || mid >= worst.hi[axis]) {
      heap.push(worst);
      break;
    }
    const lo1 = new Float64Array(worst.lo);
    const hi1 = new Float64Array(worst.hi);
    hi1[axis] = mid;
    const lo2 = new Float64Array(worst.lo);
    const hi2 = new Float64Array(worst.hi);
    lo2[axis] = mid;

    const c1 = evalRegion(lo1, hi1);
    const c2 = evalRegion(lo2, hi2);
    for (let j = 0; j < finalVal.length; j++) {
      finalVal[j] += c1.val[j] + c2.val[j] - worst.val[j];
      finalErrVec[j] += c1.errVec[j] + c2.errVec[j] - worst.errVec[j];
    }
    heap.push(c1);
    heap.push(c2);
    subdivisions++;
  }

  return {
    value: fromFlatND(finalVal, shapeBox.shape ?? []),
    error: errorNorm(finalErrVec, 'max'),
    converged,
    status: converged ? 'converged' : 'not_converged',
    subdivisions,
    neval,
  };
}
