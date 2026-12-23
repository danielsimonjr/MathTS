/**
 * Wolfram-Style Array Operations & Symbolic Array Algebra (#1703)
 *
 * Implements:
 * - {@link ArrayFilter} — N-D sliding-window neighborhood filter (`ArrayFilter[f, array, r, padding]`)
 * - {@link ArrayRules} — sparse index-to-value rule extraction (`ArrayRules[array, default]`)
 * - {@link ArrayDot} — multi-axis contraction (`ArrayDot[a, b, depth]`)
 * - {@link ArrayResample} — N-D array resampling (`'linear'`, `'nearest'`, `'cubic'`)
 * - {@link Arrays} — array domain descriptor (`Arrays[dims, domain, symmetry]`)
 * - {@link ArraySymbol} — symbolic named array expression node
 * - {@link ArrayExpand} — algebraic expansion of symbolic array expressions
 * - {@link ArraySimplify} — algebraic & symmetry simplification of symbolic array expressions
 * - {@link ComponentExpand} — expand symbolic array expressions into explicit component nested arrays
 *
 * @packageDocumentation
 */

import {
  flatToNested,
  readNdComplex,
  readNdReal,
  pageRowMajorStrides,
  pageShapeSize,
  type PageArrayInput,
} from './tensor-bridge.js';
import { assertAllocSize } from '../../bridge/allocation.js';

/** Padding mode for {@link ArrayFilter}. */
export type ArrayFilterPadding = 'fixed' | 'periodic' | 'reversed' | number;

/** Options for {@link ArrayFilter}. */
export interface ArrayFilterOptions {
  /** Boundary padding mode: `'fixed'` (nearest edge, default), `'periodic'`, `'reversed'`, or constant number. */
  padding?: ArrayFilterPadding;
}

/** Single non-default entry in {@link ArrayRulesResult}. */
export interface ArrayRuleEntry<T = number> {
  /** Multi-index coordinate (`0`-based by default, or `1`-based when `{ oneBased: true }`). */
  index: number[];
  /** Entry value at `index`. */
  value: T;
}

/** Result of {@link ArrayRules}. */
export interface ArrayRulesResult<T = number> {
  /** List of non-default index-value rules in lexicographic order. */
  rules: ArrayRuleEntry<T>[];
  /** Default background value (default `0`). */
  defaultValue: T;
  /** Full array dimensions. */
  shape: number[];
}

/** Options for {@link ArrayRules}. */
export interface ArrayRulesOptions {
  /** When `true`, emit 1-based Wolfram indices instead of 0-based indices (default `false`). */
  oneBased?: boolean;
}

/** Interpolation method for {@link ArrayResample}. */
export type ArrayResampleMethod = 'linear' | 'nearest' | 'cubic';

/** Options for {@link ArrayResample}. */
export interface ArrayResampleOptions {
  /** Interpolation method: `'linear'` (default), `'nearest'`, or `'cubic'`. */
  method?: ArrayResampleMethod;
}

/** Domain tag for {@link Arrays} and {@link ArraySymbol}. */
export type ArrayDomainName = 'Reals' | 'Complexes' | 'Integers' | 'Rationals';

/** Symmetry tag for {@link Arrays} and {@link ArraySymbol}. */
export type ArraySymmetryName = 'None' | 'Symmetric' | 'Antisymmetric' | 'Hermitian';

/** Domain descriptor created by {@link Arrays} (Wolfram `Arrays[dims, domain, symmetry]`). */
export interface ArrayDomainSpec {
  /** Discriminant tag `'Arrays'`. */
  readonly kind: 'Arrays';
  /** Expected dimensions of array members. */
  readonly dims: readonly number[];
  /** Scalar domain (`'Reals'` default). */
  readonly domain: ArrayDomainName;
  /** Symmetry constraint (`'None'` default). */
  readonly symmetry: ArraySymmetryName;
  /** Check whether a concrete array satisfies the shape, domain, and symmetry constraints. */
  contains: (value: unknown) => boolean;
}

/** Symbolic named array expression node created by {@link ArraySymbol}. */
export interface ArraySymbolExpr {
  /** Discriminant tag `'ArraySymbol'`. */
  readonly kind: 'ArraySymbol';
  /** Symbolic name (e.g. `'A'`). */
  readonly name: string;
  /** Dimensions of the symbolic array. */
  readonly dims: readonly number[];
  /** Scalar domain. */
  readonly domain: ArrayDomainName;
  /** Declared symmetry (`'None'`, `'Symmetric'`, `'Antisymmetric'`, `'Hermitian'`). */
  readonly symmetry: ArraySymmetryName;
}

/** Zero array expression node. */
export interface ArrayZeroExpr {
  /** Discriminant tag `'ArrayZero'`. */
  readonly kind: 'ArrayZero';
  /** Dimensions of the zero array. */
  readonly dims: readonly number[];
}

/** Array of ones and zeros: 1 where the indices agree inside each group of axes (#1704). */
export interface ArrayDeltaExpr {
  /** Discriminant tag `'ArrayDelta'`. */
  readonly kind: 'ArrayDelta';
  /** Dimensions of the array. */
  readonly dims: readonly number[];
  /** Disjoint groups of axes (from 0). No groups gives the array of ones. */
  readonly groups: readonly (readonly number[])[];
}

/** Concrete array literal node inside symbolic expressions. */
export interface ArrayLiteralExpr {
  /** Discriminant tag `'ArrayLiteral'`. */
  readonly kind: 'ArrayLiteral';
  /** Concrete nested numeric array. */
  readonly value: number[] | number[][] | unknown[];
  /** Dimensions of the literal. */
  readonly dims: readonly number[];
}

/** Scalar multiple of a symbolic array expression. */
export interface ArrayScaleExpr {
  /** Discriminant tag `'ArrayScale'`. */
  readonly kind: 'ArrayScale';
  /** Real scalar factor. */
  readonly scalar: number;
  /** Inner expression. */
  readonly expr: SymbolicArrayExpr;
}

/** Sum of symbolic array expressions. */
export interface ArrayAddExpr {
  /** Discriminant tag `'ArrayAdd'`. */
  readonly kind: 'ArrayAdd';
  /** Summand terms. */
  readonly terms: readonly SymbolicArrayExpr[];
}

/** Dot/matrix product of two symbolic array expressions. */
export interface ArrayDotExpr {
  /** Discriminant tag `'ArrayDot'`. */
  readonly kind: 'ArrayDot';
  /** Left factor. */
  readonly left: SymbolicArrayExpr;
  /** Right factor. */
  readonly right: SymbolicArrayExpr;
}

/** Transpose of a rank-2 symbolic array expression. */
export interface ArrayTransposeExpr {
  /** Discriminant tag `'ArrayTranspose'`. */
  readonly kind: 'ArrayTranspose';
  /** Inner expression. */
  readonly expr: SymbolicArrayExpr;
}

/** Union of all symbolic array expression nodes handled by {@link ArrayExpand}, {@link ArraySimplify}, and {@link ComponentExpand}. */
export type SymbolicArrayExpr =
  | ArraySymbolExpr
  | ArrayZeroExpr
  | ArrayDeltaExpr
  | ArrayLiteralExpr
  | ArrayScaleExpr
  | ArrayAddExpr
  | ArrayDotExpr
  | ArrayTransposeExpr;

/** Reflect/wrap/clamp an index `idx` into `[0, len)` according to padding mode. */
function mapPaddedIndex(idx: number, len: number, padding: ArrayFilterPadding): number | null {
  if (idx >= 0 && idx < len) return idx;
  if (typeof padding === 'number') return null;
  if (padding === 'fixed') return idx < 0 ? 0 : len - 1;
  if (padding === 'periodic') {
    const r = idx % len;
    return r < 0 ? r + len : r;
  }
  if (padding === 'reversed') {
    if (len === 1) return 0;
    const period = 2 * len;
    let r = idx % period;
    if (r < 0) r += period;
    return r < len ? r : period - 1 - r;
  }
  throw new TypeError(`ArrayFilter: unknown padding "${String(padding)}"`);
}

/**
 * Apply a neighborhood function `f(patch)` to every centered window of radius `r` in a
 * 1-D, 2-D, or N-D array (Mathematica `ArrayFilter[f, array, r, padding]`).
 *
 * Each patch passed to `f` has shape `[2*r_0 + 1, 2*r_1 + 1, ...]`.
 *
 * @param f - Callback receiving the centered neighborhood sub-array and returning the filtered scalar.
 * @param array - Input 1-D, 2-D, or N-D numeric array (or `DenseMatrix` / `Tensor`).
 * @param radius - Non-negative integer radius `r` (applied to all axes) or per-axis radius array.
 * @param options - Optional `{ padding?: 'fixed' | 'periodic' | 'reversed' | number }` (default `'fixed'`).
 * @returns Filtered array of the same shape as `array`.
 */
export function ArrayFilter(
  f: (patch: unknown) => number,
  array: PageArrayInput,
  radius: number | readonly number[],
  options: ArrayFilterOptions | ArrayFilterPadding = {}
): unknown {
  if (typeof f !== 'function') {
    throw new TypeError('ArrayFilter: first argument f must be a function');
  }
  const padding: ArrayFilterPadding =
    typeof options === 'object' && options !== null ? (options.padding ?? 'fixed') : options;
  const buf = readNdReal('ArrayFilter', array);
  const shape = buf.shape;
  const ndim = shape.length;
  if (ndim === 0) return f(buf.data[0]);

  const radii: number[] = Array.isArray(radius)
    ? [...radius]
    : new Array<number>(ndim).fill(radius as number);
  if (radii.length !== ndim) {
    throw new RangeError(
      `ArrayFilter: radius tuple length (${radii.length}) must match array rank (${ndim})`
    );
  }
  for (const r of radii) {
    if (!Number.isInteger(r) || r < 0) {
      throw new RangeError(`ArrayFilter: radius must be a non-negative integer (got ${r})`);
    }
  }

  const total = pageShapeSize(shape);
  const strides = pageRowMajorStrides(shape);
  const out = new Float64Array(total);
  const coords = new Array<number>(ndim).fill(0);
  const patchShape = radii.map((r) => 2 * r + 1);
  const patchTotal = pageShapeSize(patchShape);
  const patchBuf = new Array<number>(patchTotal);
  const patchCoords = new Array<number>(ndim).fill(0);

  for (let flat = 0; flat < total; flat++) {
    let rem = flat;
    for (let d = 0; d < ndim; d++) {
      coords[d] = Math.floor(rem / strides[d]);
      rem %= strides[d];
    }

    // Build patch centered at `coords`
    for (let pi = 0; pi < patchTotal; pi++) {
      let prem = pi;
      let outOfBounds = false;
      let srcIdx = 0;
      for (let d = ndim - 1; d >= 0; d--) {
        const w = patchShape[d];
        patchCoords[d] = prem % w;
        prem = Math.floor(prem / w);
        const mapped = mapPaddedIndex(coords[d] + patchCoords[d] - radii[d], shape[d], padding);
        if (mapped === null) {
          outOfBounds = true;
        } else {
          srcIdx += mapped * strides[d];
        }
      }
      patchBuf[pi] = outOfBounds ? (padding as number) : buf.data[srcIdx];
    }

    const patchNested = flatToNested(patchShape, patchBuf);
    out[flat] = f(patchNested);
  }

  return flatToNested(shape, out);
}

/**
 * Extract sparse index-to-value rules for all entries not equal to `defaultValue`
 * (Mathematica `ArrayRules[array, default]`).
 *
 * @param array - Input 1-D, 2-D, or N-D array (`DenseMatrix`, `Tensor`, or nested array).
 * @param defaultValue - Background value omitted from rules (default `0`).
 * @param options - Optional `{ oneBased?: boolean }` (default `false`, 0-based indices).
 * @returns `{ rules, defaultValue, shape }`.
 */
export function ArrayRules<T = number>(
  array: PageArrayInput | readonly unknown[],
  defaultValue?: T,
  options: ArrayRulesOptions = {}
): ArrayRulesResult<T> {
  const oneBased = options.oneBased ?? false;
  const bg = (defaultValue === undefined ? 0 : defaultValue) as T;
  const offset = oneBased ? 1 : 0;

  let raw: unknown = array;
  if (
    typeof array === 'object' &&
    array !== null &&
    !Array.isArray(array) &&
    'toArray' in array &&
    typeof array.toArray === 'function'
  ) {
    raw = array.toArray();
  }
  if (!Array.isArray(raw)) {
    throw new TypeError('ArrayRules: input must be an array, DenseMatrix, or Tensor');
  }

  const shape: number[] = [];
  let cur: unknown = raw;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    cur = cur[0];
  }

  const rules: ArrayRuleEntry<T>[] = [];
  const walk = (node: unknown, depth: number, idxPath: number[]): void => {
    if (depth === shape.length) {
      if (!Object.is(node, bg) && node !== bg) {
        rules.push({ index: idxPath.map((i) => i + offset), value: node as T });
      }
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new TypeError('ArrayRules: input array must be rectangular');
    }
    for (let i = 0; i < node.length; i++) {
      idxPath.push(i);
      walk(node[i], depth + 1, idxPath);
      idxPath.pop();
    }
  };
  walk(raw, 0, []);

  return { rules, defaultValue: bg, shape };
}

/**
 * Multi-axis array contraction (Mathematica `ArrayDot[a, b, depth]` / generalized NumPy `dot`):
 * contracts the last `depth` axes of `a` with the first `depth` axes of `b` (default `depth = 1`).
 *
 * For `depth = 1`:
 * - 1-D · 1-D -> scalar dot product
 * - 2-D · 2-D -> standard matrix product
 * - N-D · M-D -> contracts last axis of `a` with first axis of `b`!
 * For `depth = 2`: double contraction `sum_{i, j} A[..., i, j] * B[i, j, ...]`.
 */
export function ArrayDot(a: PageArrayInput, b: PageArrayInput, depth = 1): unknown {
  if (!Number.isInteger(depth) || depth < 0) {
    throw new RangeError(`ArrayDot: depth must be a non-negative integer (got ${depth})`);
  }
  const bufA = readNdReal('ArrayDot', a);
  const bufB = readNdReal('ArrayDot', b);
  const rA = bufA.shape.length;
  const rB = bufB.shape.length;
  if (depth > rA || depth > rB) {
    throw new RangeError(
      `ArrayDot: contraction depth ${depth} exceeds operand ranks (${rA}, ${rB})`
    );
  }

  for (let d = 0; d < depth; d++) {
    const dimA = bufA.shape[rA - depth + d];
    const dimB = bufB.shape[d];
    if (dimA !== dimB) {
      throw new RangeError(
        `ArrayDot: contracted dimension mismatch at slot ${d} (${dimA} !== ${dimB})`
      );
    }
  }

  const outShapeA = bufA.shape.slice(0, rA - depth);
  const outShapeB = bufB.shape.slice(depth);
  const contractDims = bufB.shape.slice(0, depth);
  const leftSize = pageShapeSize(outShapeA);
  const rightSize = pageShapeSize(outShapeB);
  const kSize = pageShapeSize(contractDims);

  const out = new Float64Array(leftSize * rightSize);
  for (let i = 0; i < leftSize; i++) {
    const aBase = i * kSize;
    const oBase = i * rightSize;
    for (let k = 0; k < kSize; k++) {
      const aik = bufA.data[aBase + k];
      if (aik === 0) continue;
      const bBase = k * rightSize;
      for (let j = 0; j < rightSize; j++) {
        out[oBase + j] += aik * bufB.data[bBase + j];
      }
    }
  }

  const outShape = [...outShapeA, ...outShapeB];
  if (outShape.length === 0) return out[0];
  return flatToNested(outShape, out);
}

/** Catmull-Rom cubic interpolation kernel (Keys `a = -0.5`). */
function cubicWeight(t: number): number {
  const x = Math.abs(t);
  if (x <= 1) return 1.5 * x * x * x - 2.5 * x * x + 1;
  if (x < 2) return -0.5 * x * x * x + 2.5 * x * x - 4 * x + 2;
  return 0;
}

/** Resample a 1-D vector of length `nIn` to length `nOut` using `'linear' | 'nearest' | 'cubic'`. */
function resample1D(
  src: Float64Array,
  nIn: number,
  nOut: number,
  method: ArrayResampleMethod
): Float64Array {
  const dst = new Float64Array(nOut);
  if (nOut === 0 || nIn === 0) return dst;
  if (nIn === 1) {
    dst.fill(src[0]);
    return dst;
  }
  if (nOut === 1) {
    dst[0] = src[0];
    return dst;
  }

  const scale = (nIn - 1) / (nOut - 1);
  for (let i = 0; i < nOut; i++) {
    const pos = i * scale;
    if (method === 'nearest') {
      dst[i] = src[Math.min(nIn - 1, Math.round(pos))];
    } else if (method === 'linear') {
      const lo = Math.floor(pos);
      const hi = Math.min(nIn - 1, lo + 1);
      const frac = pos - lo;
      dst[i] = src[lo] * (1 - frac) + src[hi] * frac;
    } else {
      const center = Math.floor(pos);
      const frac = pos - center;
      let acc = 0;
      let wSum = 0;
      for (let k = -1; k <= 2; k++) {
        const idx = Math.max(0, Math.min(nIn - 1, center + k));
        const w = cubicWeight(frac - k);
        acc += w * src[idx];
        wSum += w;
      }
      dst[i] = wSum !== 0 ? acc / wSum : src[Math.max(0, Math.min(nIn - 1, center))];
    }
  }
  return dst;
}

/**
 * Resample a 1-D, 2-D, or N-D numeric array to target dimensions using separable
 * `'linear'` (default), `'nearest'`, or `'cubic'` interpolation (Mathematica `ArrayResample`).
 *
 * @param array - Input 1-D, 2-D, or N-D array (`DenseMatrix`, `Tensor`, or nested array).
 * @param targetDims - Target length `n` (1-D) or tuple `[n_0, n_1, ...]` matching array rank.
 * @param options - Optional `{ method?: 'linear' | 'nearest' | 'cubic' }`.
 * @returns Resampled array with shape `targetDims`.
 */
export function ArrayResample(
  array: PageArrayInput,
  targetDims: number | readonly number[],
  options: ArrayResampleOptions = {}
): unknown {
  const method = options.method ?? 'linear';
  if (method !== 'linear' && method !== 'nearest' && method !== 'cubic') {
    throw new TypeError(
      `ArrayResample: method must be 'linear', 'nearest', or 'cubic' (got "${String(method)}")`
    );
  }
  const buf = readNdReal('ArrayResample', array);
  const ndim = buf.shape.length;
  const dims = Array.isArray(targetDims) ? [...targetDims] : [targetDims as number];
  if (dims.length !== ndim) {
    throw new RangeError(
      `ArrayResample: targetDims length (${dims.length}) must match array rank (${ndim})`
    );
  }
  for (const d of dims) {
    if (!Number.isInteger(d) || d < 0) {
      throw new RangeError(
        `ArrayResample: target dimensions must be non-negative integers (got ${d})`
      );
    }
  }
  assertAllocSize('ArrayResample', dims);

  let curShape = [...buf.shape];
  let curData = buf.data;

  // Apply separable 1-D resampling along each axis in turn
  for (let axis = 0; axis < ndim; axis++) {
    const nIn = curShape[axis];
    const nOut = dims[axis];
    if (nIn === nOut) continue;

    const outer = pageShapeSize(curShape.slice(0, axis));
    const inner = pageShapeSize(curShape.slice(axis + 1));
    const nextShape = curShape.slice();
    nextShape[axis] = nOut;
    assertAllocSize('ArrayResample', nextShape);
    const nextData = new Float64Array(outer * nOut * inner);
    const lineIn = new Float64Array(nIn);

    for (let o = 0; o < outer; o++) {
      for (let inn = 0; inn < inner; inn++) {
        for (let k = 0; k < nIn; k++) {
          lineIn[k] = curData[(o * nIn + k) * inner + inn];
        }
        const lineOut = resample1D(lineIn, nIn, nOut, method);
        for (let k = 0; k < nOut; k++) {
          nextData[(o * nOut + k) * inner + inn] = lineOut[k];
        }
      }
    }
    curShape = nextShape;
    curData = nextData;
  }

  return flatToNested(curShape, curData);
}

/**
 * Construct an array domain specification (Mathematica `Arrays[dims, domain, symmetry]`)
 * with a runtime `.contains(x)` membership predicate.
 */
export function Arrays(
  dims: readonly number[],
  domain: ArrayDomainName = 'Reals',
  symmetry: ArraySymmetryName = 'None'
): ArrayDomainSpec {
  for (const d of dims) {
    if (!Number.isInteger(d) || d < 0) {
      throw new RangeError(`Arrays: dimensions must be non-negative integers (got ${d})`);
    }
  }
  const frozenDims = [...dims];

  const contains = (value: unknown): boolean => {
    try {
      const buf = readNdComplex(
        'Arrays.contains',
        value instanceof Float64Array ? Array.from(value) : value
      );
      const { re, im } = buf;
      if (buf.shape.length !== frozenDims.length) return false;
      for (let i = 0; i < frozenDims.length; i++) {
        if (buf.shape[i] !== frozenDims[i]) return false;
      }
      for (let i = 0; i < re.length; i++) {
        if (!Number.isFinite(re[i]) || !Number.isFinite(im[i])) return false;
        if (domain !== 'Complexes' && im[i] !== 0) return false;
        if (domain === 'Integers' && !Number.isInteger(re[i])) return false;
      }
      if (symmetry !== 'None') {
        if (frozenDims.length !== 2 || frozenDims[0] !== frozenDims[1]) return false;
        const n = frozenDims[0];
        // A = signRe · Re(Aᵀ) + i · signIm · Im(Aᵀ)
        const signRe = symmetry === 'Antisymmetric' ? -1 : 1;
        const signIm = symmetry === 'Symmetric' ? 1 : -1;
        for (let i = 0; i < n; i++) {
          for (let j = i; j < n; j++) {
            const a = i * n + j;
            const b = j * n + i;
            const diff = Math.hypot(re[a] - signRe * re[b], im[a] - signIm * im[b]);
            const size = Math.max(1, Math.hypot(re[a], im[a]), Math.hypot(re[b], im[b]));
            if (diff > 1e-12 * size) return false;
          }
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  return {
    kind: 'Arrays',
    dims: frozenDims,
    domain,
    symmetry,
    contains,
  };
}

/**
 * Construct a symbolic named array expression node (Mathematica `ArraySymbol[name, dims, domain, symmetry]`)
 * for use with {@link ArrayExpand}, {@link ArraySimplify}, and {@link ComponentExpand}.
 */
export function ArraySymbol(
  name: string,
  dims: readonly number[],
  domain: ArrayDomainName = 'Reals',
  symmetry: ArraySymmetryName = 'None'
): ArraySymbolExpr {
  if (typeof name !== 'string' || name.length === 0) {
    throw new TypeError('ArraySymbol: name must be a non-empty string');
  }
  for (const d of dims) {
    if (!Number.isInteger(d) || d < 0) {
      throw new RangeError(`ArraySymbol: dimensions must be non-negative integers (got ${d})`);
    }
  }
  return {
    kind: 'ArraySymbol',
    name,
    dims: [...dims],
    domain,
    symmetry,
  };
}

/** Infer dimensions of a symbolic array expression. */
function exprDims(expr: SymbolicArrayExpr): readonly number[] {
  switch (expr.kind) {
    case 'ArraySymbol':
    case 'ArrayZero':
    case 'ArrayDelta':
    case 'ArrayLiteral':
      return expr.dims;
    case 'ArrayScale':
      return exprDims(expr.expr);
    case 'ArrayAdd':
      return expr.terms.length > 0 ? exprDims(expr.terms[0]) : [];
    case 'ArrayTranspose': {
      const d = exprDims(expr.expr);
      return d.length === 2 ? [d[1], d[0]] : d;
    }
    case 'ArrayDot': {
      const dl = exprDims(expr.left);
      const dr = exprDims(expr.right);
      return [...dl.slice(0, -1), ...dr.slice(1)];
    }
  }
}

/** Whether a node is an identity matrix (#1704). */
function isIdentityMatrix(expr: SymbolicArrayExpr): boolean {
  return expr.kind === 'ArrayDelta' && expr.dims.length === 2 && expr.groups.length === 1;
}

/** Canonical string key for a monomial symbolic expression (used to collect like terms in `ArraySimplify`). */
function exprKey(expr: SymbolicArrayExpr): string {
  switch (expr.kind) {
    case 'ArraySymbol':
      return `S(${expr.name})`;
    case 'ArrayZero':
      return 'Z';
    case 'ArrayDelta':
      return `I(${JSON.stringify([expr.dims, expr.groups])})`;
    case 'ArrayLiteral':
      return `L(${JSON.stringify(expr.value)})`;
    case 'ArrayScale':
      return `K(${expr.scalar},${exprKey(expr.expr)})`;
    case 'ArrayTranspose':
      return `T(${exprKey(expr.expr)})`;
    case 'ArrayDot':
      return `D(${exprKey(expr.left)},${exprKey(expr.right)})`;
    case 'ArrayAdd':
      return `A(${expr.terms.map(exprKey).join('+')})`;
  }
}

/** Split an expression into `{ scalar, core }` where `core` has no outer `ArrayScale`. */
function peelScalar(expr: SymbolicArrayExpr): { scalar: number; core: SymbolicArrayExpr } {
  let scalar = 1;
  let cur: SymbolicArrayExpr = expr;
  while (cur.kind === 'ArrayScale') {
    scalar *= cur.scalar;
    cur = cur.expr;
  }
  return { scalar, core: cur };
}

/**
 * Algebraically expand a symbolic array expression (Mathematica `ArrayExpand`):
 * distributes `ArrayDot`, `ArrayScale`, and `ArrayTranspose` over `ArrayAdd`,
 * applies `(A · B)ᵀ -> Bᵀ · Aᵀ`, `(Aᵀ)ᵀ -> A`, and extracts scalar factors.
 */
export function ArrayExpand(expr: SymbolicArrayExpr): SymbolicArrayExpr {
  switch (expr.kind) {
    case 'ArraySymbol':
    case 'ArrayZero':
    case 'ArrayDelta':
    case 'ArrayLiteral':
      return expr;
    case 'ArrayScale': {
      const inner = ArrayExpand(expr.expr);
      if (expr.scalar === 0 || inner.kind === 'ArrayZero') {
        return { kind: 'ArrayZero', dims: exprDims(inner) };
      }
      if (inner.kind === 'ArrayAdd') {
        return {
          kind: 'ArrayAdd',
          terms: inner.terms.map((t) =>
            ArrayExpand({ kind: 'ArrayScale', scalar: expr.scalar, expr: t })
          ),
        };
      }
      if (inner.kind === 'ArrayScale') {
        const prod = expr.scalar * inner.scalar;
        return prod === 1 ? inner.expr : { kind: 'ArrayScale', scalar: prod, expr: inner.expr };
      }
      return expr.scalar === 1 ? inner : { kind: 'ArrayScale', scalar: expr.scalar, expr: inner };
    }
    case 'ArrayAdd': {
      const flat: SymbolicArrayExpr[] = [];
      for (const t of expr.terms) {
        const exp = ArrayExpand(t);
        if (exp.kind === 'ArrayAdd') flat.push(...exp.terms);
        else if (exp.kind !== 'ArrayZero') flat.push(exp);
      }
      if (flat.length === 0) return { kind: 'ArrayZero', dims: exprDims(expr) };
      if (flat.length === 1) return flat[0];
      return { kind: 'ArrayAdd', terms: flat };
    }
    case 'ArrayTranspose': {
      const inner = ArrayExpand(expr.expr);
      if (inner.kind === 'ArrayZero') return { kind: 'ArrayZero', dims: exprDims(expr) };
      if (inner.kind === 'ArrayTranspose') return inner.expr;
      if (inner.kind === 'ArrayScale') {
        return ArrayExpand({
          kind: 'ArrayScale',
          scalar: inner.scalar,
          expr: { kind: 'ArrayTranspose', expr: inner.expr },
        });
      }
      if (inner.kind === 'ArrayAdd') {
        return ArrayExpand({
          kind: 'ArrayAdd',
          terms: inner.terms.map((t) => ({ kind: 'ArrayTranspose', expr: t })),
        });
      }
      if (inner.kind === 'ArrayDot') {
        // (A · B)^T = B^T · A^T
        return ArrayExpand({
          kind: 'ArrayDot',
          left: { kind: 'ArrayTranspose', expr: inner.right },
          right: { kind: 'ArrayTranspose', expr: inner.left },
        });
      }
      return { kind: 'ArrayTranspose', expr: inner };
    }
    case 'ArrayDot': {
      const L = ArrayExpand(expr.left);
      const R = ArrayExpand(expr.right);
      if (L.kind === 'ArrayZero' || R.kind === 'ArrayZero') {
        return { kind: 'ArrayZero', dims: exprDims(expr) };
      }
      if (L.kind === 'ArrayAdd') {
        return ArrayExpand({
          kind: 'ArrayAdd',
          terms: L.terms.map((t) => ({ kind: 'ArrayDot', left: t, right: R })),
        });
      }
      if (R.kind === 'ArrayAdd') {
        return ArrayExpand({
          kind: 'ArrayAdd',
          terms: R.terms.map((t) => ({ kind: 'ArrayDot', left: L, right: t })),
        });
      }
      const pL = peelScalar(L);
      const pR = peelScalar(R);
      const s = pL.scalar * pR.scalar;
      const dotNode: SymbolicArrayExpr = { kind: 'ArrayDot', left: pL.core, right: pR.core };
      return s === 1 ? dotNode : { kind: 'ArrayScale', scalar: s, expr: dotNode };
    }
  }
}

/**
 * Simplify a symbolic array expression (Mathematica `ArraySimplify`):
 * expands, applies declared symmetries (`Symmetric`: `Aᵀ = A`, `Antisymmetric`: `Aᵀ = -A`),
 * eliminates zeros and unit scalars, and collects like terms.
 */
export function ArraySimplify(expr: SymbolicArrayExpr): SymbolicArrayExpr {
  const applySym = (node: SymbolicArrayExpr): SymbolicArrayExpr => {
    switch (node.kind) {
      case 'ArraySymbol':
      case 'ArrayZero':
      case 'ArrayDelta':
      case 'ArrayLiteral':
        return node;
      case 'ArrayScale': {
        const inner = applySym(node.expr);
        if (node.scalar === 0 || inner.kind === 'ArrayZero') {
          return { kind: 'ArrayZero', dims: exprDims(inner) };
        }
        const p = peelScalar({ kind: 'ArrayScale', scalar: node.scalar, expr: inner });
        return p.scalar === 1 ? p.core : { kind: 'ArrayScale', scalar: p.scalar, expr: p.core };
      }
      case 'ArrayTranspose': {
        const inner = applySym(node.expr);
        if (inner.kind === 'ArraySymbol') {
          if (inner.symmetry === 'Symmetric') return inner;
          if (inner.symmetry === 'Antisymmetric') {
            return { kind: 'ArrayScale', scalar: -1, expr: inner };
          }
        }
        if (inner.kind === 'ArrayDelta' && inner.dims.length === 2) {
          return { ...inner, dims: [inner.dims[1], inner.dims[0]] };
        }
        if (inner.kind === 'ArrayTranspose') return inner.expr;
        if (inner.kind === 'ArrayScale') {
          return applySym({
            kind: 'ArrayScale',
            scalar: inner.scalar,
            expr: { kind: 'ArrayTranspose', expr: inner.expr },
          });
        }
        return { kind: 'ArrayTranspose', expr: inner };
      }
      case 'ArrayDot': {
        const L = applySym(node.left);
        const R = applySym(node.right);
        if (L.kind === 'ArrayZero' || R.kind === 'ArrayZero') {
          return { kind: 'ArrayZero', dims: exprDims(node) };
        }
        const pL = peelScalar(L);
        const pR = peelScalar(R);
        const s = pL.scalar * pR.scalar;
        const d: SymbolicArrayExpr = isIdentityMatrix(pL.core)
          ? pR.core
          : isIdentityMatrix(pR.core)
            ? pL.core
            : { kind: 'ArrayDot', left: pL.core, right: pR.core };
        return s === 1 ? d : { kind: 'ArrayScale', scalar: s, expr: d };
      }
      case 'ArrayAdd': {
        const combined = new Map<string, { scalar: number; core: SymbolicArrayExpr }>();
        const order: string[] = [];
        for (const t of node.terms) {
          const st = applySym(t);
          if (st.kind === 'ArrayZero') continue;
          const { scalar, core } = peelScalar(st);
          const key = exprKey(core);
          const existing = combined.get(key);
          if (existing) {
            existing.scalar += scalar;
          } else {
            combined.set(key, { scalar, core });
            order.push(key);
          }
        }
        const surviving: SymbolicArrayExpr[] = [];
        for (const key of order) {
          const entry = combined.get(key)!;
          if (Math.abs(entry.scalar) === 0) continue;
          surviving.push(
            entry.scalar === 1
              ? entry.core
              : { kind: 'ArrayScale', scalar: entry.scalar, expr: entry.core }
          );
        }
        if (surviving.length === 0) return { kind: 'ArrayZero', dims: exprDims(node) };
        if (surviving.length === 1) return surviving[0];
        return { kind: 'ArrayAdd', terms: surviving };
      }
    }
  };

  return applySym(ArrayExpand(expr));
}

/**
 * Expand a symbolic array expression into its explicit component-by-component nested array
 * representation (Mathematica `ComponentExpand[expr]`).
 *
 * When `bindings` maps symbol names to concrete numeric arrays (or matrices), evaluates the
 * expression numerically to a concrete nested `number` array. When a symbol is unbound,
 * expands it into formal component label strings (e.g. `"A[0,0]"`) or throws if numeric
 * operations combine unbound symbols without bindings.
 *
 * @param expr - Symbolic array expression built with {@link ArraySymbol}, etc.
 * @param bindings - Optional map from symbol name to concrete nested numeric array.
 * @returns Explicit component nested array.
 */
export function ComponentExpand(
  expr: SymbolicArrayExpr,
  bindings: Readonly<Record<string, PageArrayInput>> = {}
): unknown {
  const evalConcrete = (node: SymbolicArrayExpr): { shape: number[]; data: Float64Array } => {
    switch (node.kind) {
      case 'ArrayZero': {
        const dims = [...node.dims];
        return { shape: dims, data: new Float64Array(pageShapeSize(dims)) };
      }
      case 'ArrayDelta': {
        const dims = [...node.dims];
        const data = new Float64Array(pageShapeSize(dims));
        const strides = pageRowMajorStrides(dims);
        for (let flat = 0; flat < data.length; flat++) {
          const at = (axis: number): number => Math.floor(flat / strides[axis]) % dims[axis];
          data[flat] = node.groups.every((g) => g.every((axis) => at(axis) === at(g[0]))) ? 1 : 0;
        }
        return { shape: dims, data };
      }
      case 'ArrayLiteral': {
        const buf = readNdReal('ComponentExpand', node.value);
        return { shape: buf.shape, data: buf.data };
      }
      case 'ArraySymbol': {
        if (!(node.name in bindings)) {
          throw new ReferenceError(
            `ComponentExpand: no concrete binding provided for symbol "${node.name}"`
          );
        }
        const buf = readNdReal('ComponentExpand', bindings[node.name]);
        if (buf.shape.length !== node.dims.length || buf.shape.some((d, i) => d !== node.dims[i])) {
          throw new RangeError(
            `ComponentExpand: binding for "${node.name}" has shape [${buf.shape.join(', ')}], expected [${node.dims.join(', ')}]`
          );
        }
        return { shape: buf.shape, data: buf.data };
      }
      case 'ArrayScale': {
        const inner = evalConcrete(node.expr);
        const out = new Float64Array(inner.data.length);
        for (let i = 0; i < out.length; i++) out[i] = node.scalar * inner.data[i];
        return { shape: inner.shape, data: out };
      }
      case 'ArrayAdd': {
        if (node.terms.length === 0) return { shape: [], data: Float64Array.of(0) };
        const first = evalConcrete(node.terms[0]);
        const out = new Float64Array(first.data);
        for (let t = 1; t < node.terms.length; t++) {
          const cur = evalConcrete(node.terms[t]);
          if (
            cur.shape.length !== first.shape.length ||
            cur.shape.some((d, i) => d !== first.shape[i])
          ) {
            throw new RangeError('ComponentExpand: shape mismatch in ArrayAdd');
          }
          for (let i = 0; i < out.length; i++) out[i] += cur.data[i];
        }
        return { shape: first.shape, data: out };
      }
      case 'ArrayTranspose': {
        const inner = evalConcrete(node.expr);
        if (inner.shape.length !== 2) {
          throw new RangeError('ComponentExpand: ArrayTranspose requires a rank-2 array');
        }
        const [m, n] = inner.shape;
        const out = new Float64Array(m * n);
        for (let i = 0; i < m; i++) {
          for (let j = 0; j < n; j++) out[j * m + i] = inner.data[i * n + j];
        }
        return { shape: [n, m], data: out };
      }
      case 'ArrayDot': {
        const L = evalConcrete(node.left);
        const R = evalConcrete(node.right);
        const contracted = ArrayDot(
          flatToNested(L.shape, L.data) as PageArrayInput,
          flatToNested(R.shape, R.data) as PageArrayInput,
          1
        );
        const outShape = [...L.shape.slice(0, -1), ...R.shape.slice(1)];
        if (outShape.length === 0) {
          return { shape: [], data: Float64Array.of(contracted as number) };
        }
        const buf = readNdReal('ComponentExpand', contracted);
        return { shape: buf.shape, data: buf.data };
      }
    }
  };

  // Pure unbound single symbol: return symbolic indexed component labels (Mathematica ComponentExpand[ArraySymbol[...]])
  if (expr.kind === 'ArraySymbol' && !(expr.name in bindings)) {
    const dims = [...expr.dims];
    const total = pageShapeSize(dims);
    const strides = pageRowMajorStrides(dims);
    const labels = new Array<string>(total);
    for (let flat = 0; flat < total; flat++) {
      let rem = flat;
      const coords = new Array<number>(dims.length);
      for (let d = 0; d < dims.length; d++) {
        coords[d] = Math.floor(rem / strides[d]);
        rem %= strides[d];
      }
      labels[flat] = `${expr.name}[${coords.join(',')}]`;
    }
    return flatToNested(dims, labels);
  }

  const evaluated = evalConcrete(ArraySimplify(expr));
  return flatToNested(evaluated.shape, evaluated.data);
}
