/**
 * Linear fractional (projective/Möbius) transformations, numerical/exact
 * function inversion, geometric annotations, assertions, tests, constructions,
 * constraint solving, and geometric transformations for #1656 (Mathematica parity).
 *
 * @packageDocumentation
 */

import {
  assertRegionFiniteScalar,
  assertIntRange,
  invertRegionSquareMatrix,
  isMeshRegion,
  isPolygonRegion,
  isPolyhedronRegion,
  isRegion,
  regionPolygonSignedArea,
  solveRegionLinearSystem,
  squareMatrixDet,
  toPoint,
  toPoints,
  vecDist,
  vecDot,
  vecNorm,
  type LinearFractionalTransformObject,
  type DiscreteMeshRegionObject,
  type PlanarPolygonRegionObject,
  type SolidPolyhedronRegionObject,
  type GeometricRegionSpec,
} from './region-types.js';
import { circleThrough, collinearPoints, coplanarPoints } from './triangles-spheres-predicates.js';
import { createMeshRegion, createPolyhedronRegion, convexPolyhedronQ } from './meshes-polyhedra.js';
import { polygonIsConvex } from '../polygons-predicates/predicates.js';

// =============================================================================
// Types
// =============================================================================

/** Block specification `[A, b, c, d]` for {@link linearFractionalTransform}. */
export interface LinearFractionalBlocks {
  /** Linear block `A` (`d x d` matrix, or scalar for 1-D). */
  readonly a: number | readonly (readonly number[])[];
  /** Translation vector `b` (length `d`, or scalar for 1-D). */
  readonly b: number | readonly number[];
  /** Projective covector `c` (length `d`, or scalar for 1-D). */
  readonly c: number | readonly number[];
  /** Homogeneous denominator scalar `d`. */
  readonly d: number;
}

/** Options for numerical scalar inversion in {@link inverseFunction}. */
export interface InverseFunctionOptions {
  /** Search bracket `[lo, hi]` for scalar root-finding (auto-expanded when omitted). */
  domain?: readonly [number, number];
  /** Initial guess for scalar root-finding (default `0`). */
  initialGuess?: number;
  /** Convergence tolerance (default `1e-12`). */
  tolerance?: number;
  /** Maximum iterations (default `100`). */
  maxIterations?: number;
}

/** Metadata wrapper returned by {@link annotation}. */
export interface AnnotationObject<T, M = unknown> {
  /** Runtime discriminator tag (`'Annotation'`). */
  readonly _type: 'Annotation';
  /** Annotated value or geometric object. */
  readonly value: T;
  /** Attached metadata payload. */
  readonly data: M;
  /** Optional annotation channel / tag name. */
  readonly name?: string;
}

/** Supported built-in predicate names for {@link geometricAssertion} and {@link geometricTest}. */
export type GeometricPropertyName =
  | 'Collinear'
  | 'Coplanar'
  | 'Concyclic'
  | 'Concurrent'
  | 'Parallel'
  | 'Perpendicular'
  | 'Congruent'
  | 'Similar'
  | 'Equilateral'
  | 'Isosceles'
  | 'RightAngled'
  | 'Convex'
  | 'Regular'
  | 'Clockwise'
  | 'Counterclockwise'
  | 'Inside';

/** Options for {@link geometricAssertion} and {@link geometricTest}. */
export interface GeometricAssertionOptions {
  /** Relative numerical tolerance (default `1e-9`). */
  tolerance?: number;
}

/** Structured geometric assertion returned by {@link geometricAssertion}. */
export interface GeometricAssertionObject {
  /** Runtime discriminator tag (`'GeometricAssertion'`). */
  readonly _type: 'GeometricAssertion';
  /** Geometric target object(s) under test. */
  readonly objects: unknown;
  /** Assertion property name or custom predicate function. */
  readonly property: GeometricPropertyName | ((objects: unknown) => boolean);
  /** Numerical tolerance used when checking. */
  readonly tolerance: number;
  /** Evaluate the assertion and return a boolean verdict. */
  check(): boolean;
}

/** Named-point geometric scene dictionary accepted by scene functions. */
export interface GeometricSceneState {
  /** Named point coordinates `name -> [x, y, ...]`. */
  readonly points: Record<string, readonly number[]>;
  /** Optional auxiliary named objects (circles, regions, scalars, etc.). */
  readonly objects?: Record<string, unknown>;
}

/** Built-in Euclidean construction kinds for {@link geometricStep}. */
export type GeometricConstructionSpec =
  | { readonly type: 'midpoint'; readonly output: string; readonly from: readonly [string, string] }
  | { readonly type: 'centroid'; readonly output: string; readonly from: readonly string[] }
  | {
      readonly type: 'circumcenter';
      readonly output: string;
      readonly from: readonly [string, string, string];
    }
  | {
      readonly type: 'incenter';
      readonly output: string;
      readonly from: readonly [string, string, string];
    }
  | {
      readonly type: 'orthocenter';
      readonly output: string;
      readonly from: readonly [string, string, string];
    }
  | {
      readonly type: 'lineIntersection';
      readonly output: string;
      readonly line1: readonly [string, string];
      readonly line2: readonly [string, string];
    }
  | {
      readonly type: 'reflection';
      readonly output: string;
      readonly point: string;
      readonly line: readonly [string, string];
    }
  | {
      readonly type: 'perpendicularFoot';
      readonly output: string;
      readonly point: string;
      readonly line: readonly [string, string];
    };

/** Immutable geometric construction step returned by {@link geometricStep}. */
export interface GeometricStepObject {
  /** Runtime discriminator tag (`'GeometricStep'`). */
  readonly _type: 'GeometricStep';
  /** Input scene state. */
  readonly state: GeometricSceneState;
  /** Declarative construction spec or custom state transformer. */
  readonly construction:
    GeometricConstructionSpec | ((state: GeometricSceneState) => GeometricSceneState);
  /** Optional human-readable description. */
  readonly description: string;
  /** Execute the step and return the updated immutable scene state. */
  apply(): GeometricSceneState;
}

/** Constraint problem input for {@link geometricSolveValues}. */
export interface GeometricSolveScene {
  /** Known fixed point coordinates `name -> [x, y, ...]`. */
  readonly known?: Record<string, readonly number[]>;
  /** Unknown point initial guesses `name -> [x0, y0, ...]`. */
  readonly unknowns?: Record<string, readonly number[]>;
  /** Residual constraint functions `f_k(allPoints) == 0`. */
  readonly constraints?: readonly ((points: Record<string, number[]>) => number)[];
}

/** Options for {@link geometricSolveValues}. */
export interface GeometricSolveOptions {
  /** Convergence tolerance on constraint residuals (default `1e-11`). */
  tolerance?: number;
  /** Maximum Levenberg-Marquardt iterations (default `200`). */
  maxIterations?: number;
}

/** Affine matrix-plus-translation descriptor for {@link geometricTransformation}. */
export interface AffineTransformSpec {
  /** Linear matrix `M` (`d x d`). */
  readonly matrix: readonly (readonly number[])[];
  /** Translation vector `v` (length `d`). */
  readonly translation: readonly number[];
}

/** Custom invertible transform descriptor for {@link geometricTransformation} on general regions. */
export interface InvertibleTransformSpec {
  /** Forward point map `x -> T(x)`. */
  readonly forward: (p: readonly number[]) => number[];
  /** Inverse point map `y -> T^{-1}(y)`. */
  readonly inverse: (p: readonly number[]) => number[];
  /** Optional constant absolute Jacobian determinant `|det(DT)|`. */
  readonly jacobianDet?: number;
}

/** General transform input accepted by {@link geometricTransformation}. */
export type GeometricTransformInput =
  | LinearFractionalTransformObject
  | readonly (readonly number[])[]
  | AffineTransformSpec
  | InvertibleTransformSpec
  | ((p: readonly number[]) => number[]);

/** Forward-transformed general geometric region (`GeometricTransformation[reg, t]`). */
export interface TransformedRegionObject extends GeometricRegionSpec {
  readonly kind: 'transformed';
  /** Original pre-transformation region. */
  readonly base: GeometricRegionSpec;
  /** Forward point map `x -> T(x)`. */
  readonly forward: (p: readonly number[]) => number[];
  /** Inverse point map `y -> T^{-1}(y)`. */
  readonly inverse: (p: readonly number[]) => number[];
}

// =============================================================================
// Internal Helpers
// =============================================================================

function isLFT(val: unknown): val is LinearFractionalTransformObject {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('matrix' in val) || !('apply' in val)) return false;
  return (val as { _type: unknown })._type === 'LinearFractionalTransform';
}

function isAssertionObject(val: unknown): val is GeometricAssertionObject {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('check' in val)) return false;
  return (val as { _type: unknown })._type === 'GeometricAssertion';
}

function isSceneState(val: unknown): val is GeometricSceneState {
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return false;
  if (!('points' in val)) return false;
  const pts = (val as { points: unknown }).points;
  return typeof pts === 'object' && pts !== null && !Array.isArray(pts);
}

function isBlockSpec(val: unknown): val is LinearFractionalBlocks {
  return (
    typeof val === 'object' &&
    val !== null &&
    !Array.isArray(val) &&
    'a' in val &&
    'b' in val &&
    'c' in val &&
    'd' in val
  );
}

function isAffineSpec(val: unknown): val is AffineTransformSpec {
  return (
    typeof val === 'object' &&
    val !== null &&
    !Array.isArray(val) &&
    'matrix' in val &&
    'translation' in val
  );
}

function isInvertibleSpec(val: unknown): val is InvertibleTransformSpec {
  return (
    typeof val === 'object' &&
    val !== null &&
    !Array.isArray(val) &&
    'forward' in val &&
    'inverse' in val &&
    typeof (val as { forward: unknown }).forward === 'function' &&
    typeof (val as { inverse: unknown }).inverse === 'function'
  );
}

function matMulSquare(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const n = A.length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const aik = A[i][k];
      if (aik === 0) continue;
      for (let j = 0; j < n; j++) out[i][j] += aik * B[k][j];
    }
  }
  return out;
}

function makeLFTFromHomogeneous(M: number[][]): LinearFractionalTransformObject {
  const size = M.length;
  const dim = size - 1;

  function applyImpl(x: number): number;
  function applyImpl(x: readonly number[]): number[];
  function applyImpl(x: number | readonly number[]): number | number[];
  function applyImpl(x: number | readonly number[]): number | number[] {
    if (typeof x === 'number') {
      if (dim !== 1) {
        throw new RangeError(
          `linearFractionalTransform.apply: scalar input requires 1-D transform, got ${dim}-D`
        );
      }
      if (Number.isNaN(x)) return NaN;
      const num = M[0][0] * x + M[0][1];
      const den = M[1][0] * x + M[1][1];
      return num / den;
    }
    const p = toPoint('linearFractionalTransform.apply', x, dim);
    let den = M[dim][dim];
    for (let j = 0; j < dim; j++) den += M[dim][j] * p[j];
    const out = new Array<number>(dim);
    for (let i = 0; i < dim; i++) {
      let num = M[i][dim];
      for (let j = 0; j < dim; j++) num += M[i][j] * p[j];
      out[i] = num / den;
    }
    return out;
  }

  return {
    _type: 'LinearFractionalTransform',
    dimension: dim,
    matrix: M.map((row) => row.slice()),
    apply: applyImpl,
    inverse(): LinearFractionalTransformObject {
      const inv = invertRegionSquareMatrix(M);
      if (inv === null) {
        throw new RangeError(
          'linearFractionalTransform.inverse: transformation matrix is singular'
        );
      }
      return makeLFTFromHomogeneous(inv);
    },
    compose(other: LinearFractionalTransformObject): LinearFractionalTransformObject {
      if (!isLFT(other)) {
        throw new TypeError(
          'linearFractionalTransform.compose: expected a LinearFractionalTransform'
        );
      }
      if (other.dimension !== dim) {
        throw new RangeError(
          `linearFractionalTransform.compose: dimension mismatch (${dim} vs ${other.dimension})`
        );
      }
      return makeLFTFromHomogeneous(matMulSquare(M, other.matrix));
    },
  };
}

// =============================================================================
// LinearFractionalTransform
// =============================================================================

/**
 * Create a projective / linear fractional transformation matching Mathematica
 * `LinearFractionalTransform[m]` or `LinearFractionalTransform[{A, b, c, d}]`.
 *
 * Maps `x in R^d` to `(A x + b) / (c^T x + d)` using the `(d + 1) x (d + 1)`
 * homogeneous matrix `[[A, b], [c^T, d]]`.
 *
 * @param spec - `(d + 1) x (d + 1)` homogeneous matrix `m` or block object `{ a, b, c, d }`
 * @returns Resulting {@link LinearFractionalTransformObject}
 */
export function linearFractionalTransform(
  spec: readonly (readonly number[])[] | LinearFractionalBlocks
): LinearFractionalTransformObject {
  if (isBlockSpec(spec)) {
    const dScalar = assertRegionFiniteScalar('linearFractionalTransform', 'd', spec.d);
    if (typeof spec.a === 'number') {
      const a = assertRegionFiniteScalar('linearFractionalTransform', 'a', spec.a);
      const b = assertRegionFiniteScalar('linearFractionalTransform', 'b', spec.b);
      const c = assertRegionFiniteScalar('linearFractionalTransform', 'c', spec.c);
      return makeLFTFromHomogeneous([
        [a, b],
        [c, dScalar],
      ]);
    }
    if (!Array.isArray(spec.a) || spec.a.length === 0) {
      throw new RangeError('linearFractionalTransform: block A must be a non-empty square matrix');
    }
    const dim = spec.a.length;
    const A: number[][] = [];
    for (let i = 0; i < dim; i++) {
      const row = spec.a[i];
      if (!Array.isArray(row) || row.length !== dim) {
        throw new RangeError(`linearFractionalTransform: block A must be ${dim}x${dim}`);
      }
      A.push(
        row.map((v, j) => assertRegionFiniteScalar('linearFractionalTransform', `a[${i}][${j}]`, v))
      );
    }
    const b = toPoint('linearFractionalTransform', spec.b, dim);
    const c = toPoint('linearFractionalTransform', spec.c, dim);
    const M: number[][] = [];
    for (let i = 0; i < dim; i++) M.push([...A[i], b[i]]);
    M.push([...c, dScalar]);
    return makeLFTFromHomogeneous(M);
  }

  if (!Array.isArray(spec) || spec.length < 2) {
    throw new TypeError(
      'linearFractionalTransform: expected a (d+1)x(d+1) matrix (size >= 2) or { a, b, c, d } blocks'
    );
  }
  const size = spec.length;
  const M: number[][] = [];
  for (let i = 0; i < size; i++) {
    const row = spec[i];
    if (!Array.isArray(row) || row.length !== size) {
      throw new RangeError(`linearFractionalTransform: matrix must be square (${size}x${size})`);
    }
    M.push(
      row.map((v, j) => assertRegionFiniteScalar('linearFractionalTransform', `m[${i}][${j}]`, v))
    );
  }
  return makeLFTFromHomogeneous(M);
}

// =============================================================================
// InverseFunction
// =============================================================================

/** Brent's method root-finder for `g(x) = f(x) - y = 0` on a bracket `[a, b]` with `g(a)*g(b) <= 0`. */
function brentRoot(
  g: (x: number) => number,
  a0: number,
  b0: number,
  tol: number,
  maxIter: number
): number {
  let a = a0;
  let b = b0;
  let fa = g(a);
  let fb = g(b);
  if (Math.abs(fa) <= tol) return a;
  if (Math.abs(fb) <= tol) return b;
  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;

  for (let iter = 0; iter < maxIter; iter++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol1 = 2 * Number.EPSILON * Math.abs(b) + 0.5 * tol;
    const xm = 0.5 * (c - b);
    if (Math.abs(xm) <= tol1 || fb === 0) return b;
    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        q = fa / fc;
        const r = fb / fc;
        p = s * (2 * xm * q * (q - r) - (b - a) * (r - 1));
        q = (q - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      else p = -p;
      if (2 * p < Math.min(3 * xm * q - Math.abs(tol1 * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }
    a = b;
    fa = fb;
    if (Math.abs(d) > tol1) b += d;
    else b += xm >= 0 ? tol1 : -tol1;
    fb = g(b);
  }
  return b;
}

/**
 * Compute the inverse of a transformation or real-valued univariate function,
 * matching Mathematica `InverseFunction[f]`.
 *
 * - For a {@link LinearFractionalTransformObject}, returns its exact analytical inverse
 *   via homogeneous matrix inversion.
 * - For a univariate numeric function `f: (x: number) => number`, returns a callable
 *   numerical inverse `f^{-1}(y)` using bracketed Brent root-finding with damped
 *   Newton-secant fallback.
 *
 * @param fn - {@link LinearFractionalTransformObject} or univariate function `(x: number) => number`
 * @param opts - Optional `{ domain?, initialGuess?, tolerance?, maxIterations? }` for scalar functions
 * @returns Exact inverse transform or callable numerical inverse function
 */
export function inverseFunction(
  fn: LinearFractionalTransformObject
): LinearFractionalTransformObject;
export function inverseFunction(
  fn: (x: number) => number,
  opts?: InverseFunctionOptions
): (y: number) => number;
export function inverseFunction(
  fn: LinearFractionalTransformObject | ((x: number) => number),
  opts?: InverseFunctionOptions
): LinearFractionalTransformObject | ((y: number) => number) {
  if (isLFT(fn)) {
    return fn.inverse();
  }
  if (typeof fn !== 'function') {
    throw new TypeError('inverseFunction: expected a function or LinearFractionalTransform');
  }

  const tol = opts?.tolerance ?? 1e-12;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol <= 0) {
    throw new RangeError('inverseFunction: tolerance must be a finite positive number');
  }
  const maxIter =
    opts?.maxIterations !== undefined
      ? assertIntRange('inverseFunction', 'maxIterations', opts.maxIterations, 1, 10000)
      : 100;
  const guess = opts?.initialGuess ?? 0;
  assertRegionFiniteScalar('inverseFunction', 'initialGuess', guess);
  let domain: [number, number] | null = null;
  if (opts?.domain !== undefined) {
    if (!Array.isArray(opts.domain) || opts.domain.length !== 2) {
      throw new TypeError('inverseFunction: domain must be [lo, hi]');
    }
    const lo = assertRegionFiniteScalar('inverseFunction', 'domain[0]', opts.domain[0]);
    const hi = assertRegionFiniteScalar('inverseFunction', 'domain[1]', opts.domain[1]);
    if (lo >= hi) throw new RangeError('inverseFunction: domain must satisfy lo < hi');
    domain = [lo, hi];
  }

  return (y: number): number => {
    if (typeof y !== 'number') {
      throw new TypeError(`inverseFunction: target y must be a number, got ${typeof y}`);
    }
    if (Number.isNaN(y)) return NaN;
    if (!Number.isFinite(y)) {
      throw new RangeError(`inverseFunction: target y must be finite, got ${y}`);
    }
    const g = (x: number): number => fn(x) - y;

    // 1. Explicit domain bracket
    if (domain !== null) {
      const [lo, hi] = domain;
      const glo = g(lo);
      const ghi = g(hi);
      if (Math.abs(glo) <= tol) return lo;
      if (Math.abs(ghi) <= tol) return hi;
      if (Number.isFinite(glo) && Number.isFinite(ghi) && glo * ghi <= 0) {
        return brentRoot(g, lo, hi, tol, maxIter);
      }
      // Subdivide domain to find a sign change
      const steps = 64;
      let prevX = lo;
      let prevG = glo;
      for (let i = 1; i <= steps; i++) {
        const curX = lo + ((hi - lo) * i) / steps;
        const curG = g(curX);
        if (Math.abs(curG) <= tol) return curX;
        if (Number.isFinite(prevG) && Number.isFinite(curG) && prevG * curG <= 0) {
          return brentRoot(g, prevX, curX, tol, maxIter);
        }
        prevX = curX;
        prevG = curG;
      }
      throw new RangeError(`inverseFunction: no root found for y = ${y} in domain [${lo}, ${hi}]`);
    }

    // 2. Auto-bracket outward from initialGuess
    let x = guess;
    const gx0 = g(x);
    if (Math.abs(gx0) <= tol) return x;

    let step = 0.5;
    for (let k = 0; k < 40; k++) {
      const lo = guess - step;
      const hi = guess + step;
      const glo = g(lo);
      const ghi = g(hi);
      if (Number.isFinite(glo) && Number.isFinite(gx0) && glo * gx0 <= 0) {
        return brentRoot(g, lo, guess, tol, maxIter);
      }
      if (Number.isFinite(ghi) && Number.isFinite(gx0) && gx0 * ghi <= 0) {
        return brentRoot(g, guess, hi, tol, maxIter);
      }
      if (Number.isFinite(glo) && Number.isFinite(ghi) && glo * ghi <= 0) {
        return brentRoot(g, lo, hi, tol, maxIter);
      }
      step *= 2;
    }

    // 3. Fallback: damped Newton-Raphson with central finite difference
    for (let iter = 0; iter < maxIter; iter++) {
      const fx = g(x);
      if (Math.abs(fx) <= tol) return x;
      const h = 1e-6 * Math.max(1, Math.abs(x));
      const df = (g(x + h) - g(x - h)) / (2 * h);
      if (!Number.isFinite(df) || Math.abs(df) <= 1e-15) break;
      const next = x - fx / df;
      if (!Number.isFinite(next)) break;
      if (Math.abs(next - x) <= tol * Math.max(1, Math.abs(next))) return next;
      x = next;
    }
    throw new RangeError(`inverseFunction: failed to invert function at y = ${y}`);
  };
}

// =============================================================================
// Annotation
// =============================================================================

/**
 * Attach structured metadata to any geometric object or value, matching Mathematica
 * `Annotation[expr, data]` or `Annotation[expr, data, name]`.
 *
 * @param value - Value, region, mesh, or geometric object to annotate
 * @param data - Arbitrary metadata payload
 * @param name - Optional annotation tag name
 * @returns Immutable {@link AnnotationObject}
 */
export function annotation<T, M = unknown>(
  value: T,
  data: M,
  name?: string
): AnnotationObject<T, M> {
  if (name !== undefined && typeof name !== 'string') {
    throw new TypeError(`annotation: name must be a string, got ${typeof name}`);
  }
  const obj: AnnotationObject<T, M> =
    name !== undefined
      ? { _type: 'Annotation', value, data, name }
      : { _type: 'Annotation', value, data };
  return Object.freeze(obj);
}

// =============================================================================
// GeometricAssertion & GeometricTest
// =============================================================================

const VALID_GEOMETRIC_PROPS = new Set<GeometricPropertyName>([
  'Collinear',
  'Coplanar',
  'Concyclic',
  'Concurrent',
  'Parallel',
  'Perpendicular',
  'Congruent',
  'Similar',
  'Equilateral',
  'Isosceles',
  'RightAngled',
  'Convex',
  'Regular',
  'Clockwise',
  'Counterclockwise',
  'Inside',
]);

/** Extract direction vector of a segment `[p1, p2]` or raw vector `v`. */
function extractDirection(item: unknown): number[] {
  if (
    Array.isArray(item) &&
    item.length === 2 &&
    Array.isArray(item[0]) &&
    Array.isArray(item[1])
  ) {
    const p1 = toPoint('geometricAssertion', item[0]);
    const p2 = toPoint('geometricAssertion', item[1], p1.length);
    return p2.map((v, i) => v - p1[i]);
  }
  return toPoint('geometricAssertion', item);
}

/** Sorted side lengths of a triangle `[A, B, C]`. */
function triangleSortedSides(tri: unknown): [number, number, number] {
  const pts = toPoints('geometricAssertion', tri);
  if (pts.length !== 3) {
    throw new RangeError(`geometricAssertion: expected 3 triangle vertices, got ${pts.length}`);
  }
  const sides = [vecDist(pts[0], pts[1]), vecDist(pts[1], pts[2]), vecDist(pts[2], pts[0])].sort(
    (a, b) => a - b
  );
  return [sides[0], sides[1], sides[2]];
}

function evaluateProperty(
  objects: unknown,
  property: GeometricPropertyName | ((objects: unknown) => boolean),
  tol: number
): boolean {
  if (typeof property === 'function') return Boolean(property(objects));

  switch (property) {
    case 'Collinear': {
      const pts = toPoints('geometricAssertion', objects);
      return collinearPoints(pts, tol);
    }
    case 'Coplanar': {
      const pts = toPoints('geometricAssertion', objects);
      return coplanarPoints(pts, tol);
    }
    case 'Concyclic': {
      const pts = toPoints('geometricAssertion', objects, 2);
      if (pts.length <= 3) return pts.length < 3 || !collinearPoints(pts, tol);
      const circ = circleThrough(pts.slice(0, 3));
      for (let i = 3; i < pts.length; i++) {
        const d = vecDist(pts[i], circ.center);
        if (Math.abs(d - circ.radius) > tol * Math.max(1, circ.radius)) return false;
      }
      return true;
    }
    case 'Concurrent': {
      if (!Array.isArray(objects) || objects.length < 2) {
        throw new RangeError('geometricAssertion(Concurrent): expected >= 2 lines [[p1, p2], ...]');
      }
      const lines = objects.map((ln) => {
        const pair = toPoints('geometricAssertion', ln, 2);
        if (pair.length !== 2)
          throw new RangeError('geometricAssertion(Concurrent): each line must be [p1, p2]');
        return pair;
      });
      if (lines.length === 2) return true;
      // Solve intersection of first two non-parallel lines
      const [[x1, y1], [x2, y2]] = lines[0];
      const [[x3, y3], [x4, y4]] = lines[1];
      const a1 = y2 - y1;
      const b1 = x1 - x2;
      const c1 = a1 * x1 + b1 * y1;
      const a2 = y4 - y3;
      const b2 = x3 - x4;
      const c2 = a2 * x3 + b2 * y3;
      const inter = solveRegionLinearSystem(
        [
          [a1, b1],
          [a2, b2],
        ],
        [c1, c2],
        tol
      );
      if (inter === null) return false;
      for (let i = 2; i < lines.length; i++) {
        const [[px, py], [qx, qy]] = lines[i];
        const len = Math.hypot(qx - px, qy - py);
        if (len <= tol) return false;
        const dist =
          Math.abs((qy - py) * inter[0] - (qx - px) * inter[1] + qx * py - qy * px) / len;
        if (dist > tol * Math.max(1, vecNorm(inter))) return false;
      }
      return true;
    }
    case 'Parallel': {
      if (!Array.isArray(objects) || objects.length < 2) {
        throw new RangeError('geometricAssertion(Parallel): expected >= 2 segments or vectors');
      }
      const dirs = objects.map(extractDirection);
      const d0 = dirs[0];
      const n0 = vecNorm(d0);
      if (n0 <= tol) return false;
      for (let i = 1; i < dirs.length; i++) {
        const di = dirs[i];
        if (di.length !== d0.length) return false;
        const ni = vecNorm(di);
        if (ni <= tol) return false;
        const cosAbs = Math.abs(vecDot(d0, di)) / (n0 * ni);
        if (1 - cosAbs > tol) return false;
      }
      return true;
    }
    case 'Perpendicular': {
      if (!Array.isArray(objects) || objects.length !== 2) {
        throw new RangeError('geometricAssertion(Perpendicular): expected 2 segments or vectors');
      }
      const d0 = extractDirection(objects[0]);
      const d1 = extractDirection(objects[1]);
      if (d0.length !== d1.length) return false;
      const n0 = vecNorm(d0);
      const n1 = vecNorm(d1);
      if (n0 <= tol || n1 <= tol) return false;
      return Math.abs(vecDot(d0, d1)) <= tol * n0 * n1;
    }
    case 'Congruent': {
      if (!Array.isArray(objects) || objects.length !== 2) {
        throw new RangeError('geometricAssertion(Congruent): expected 2 segments or triangles');
      }
      const aPts = toPoints('geometricAssertion', objects[0]);
      const bPts = toPoints('geometricAssertion', objects[1]);
      if (aPts.length === 2 && bPts.length === 2) {
        const la = vecDist(aPts[0], aPts[1]);
        const lb = vecDist(bPts[0], bPts[1]);
        return Math.abs(la - lb) <= tol * Math.max(1, la, lb);
      }
      if (aPts.length === 3 && bPts.length === 3) {
        const sa = triangleSortedSides(aPts);
        const sb = triangleSortedSides(bPts);
        const scale = Math.max(1, sa[2], sb[2]);
        return (
          Math.abs(sa[0] - sb[0]) <= tol * scale &&
          Math.abs(sa[1] - sb[1]) <= tol * scale &&
          Math.abs(sa[2] - sb[2]) <= tol * scale
        );
      }
      throw new RangeError(
        'geometricAssertion(Congruent): supports pairs of segments (2 pts) or triangles (3 pts)'
      );
    }
    case 'Similar': {
      if (!Array.isArray(objects) || objects.length !== 2) {
        throw new RangeError('geometricAssertion(Similar): expected 2 triangles');
      }
      const sa = triangleSortedSides(objects[0]);
      const sb = triangleSortedSides(objects[1]);
      if (sa[0] <= tol || sb[0] <= tol) return false;
      const r0 = sa[0] / sb[0];
      const r1 = sa[1] / sb[1];
      const r2 = sa[2] / sb[2];
      const scale = Math.max(1, r0, r1, r2);
      return Math.abs(r0 - r1) <= tol * scale && Math.abs(r1 - r2) <= tol * scale;
    }
    case 'Equilateral': {
      const [s0, s1, s2] = triangleSortedSides(objects);
      const scale = Math.max(1, s2);
      return s0 > tol && Math.abs(s0 - s1) <= tol * scale && Math.abs(s1 - s2) <= tol * scale;
    }
    case 'Isosceles': {
      const [s0, s1, s2] = triangleSortedSides(objects);
      const scale = Math.max(1, s2);
      return s0 > tol && (Math.abs(s0 - s1) <= tol * scale || Math.abs(s1 - s2) <= tol * scale);
    }
    case 'RightAngled': {
      const [s0, s1, s2] = triangleSortedSides(objects);
      const scale = Math.max(1, s2 * s2);
      return s0 > tol && Math.abs(s0 * s0 + s1 * s1 - s2 * s2) <= tol * scale;
    }
    case 'Convex': {
      if (isRegion(objects)) {
        if (isPolyhedronRegion(objects)) return convexPolyhedronQ(objects);
        return objects.convex;
      }
      const pts = toPoints('geometricAssertion', objects, 2);
      return pts.length >= 3 && polygonIsConvex(pts);
    }
    case 'Regular': {
      const pts = isPolygonRegion(objects)
        ? objects.vertices
        : toPoints('geometricAssertion', objects, 2);
      const n = pts.length;
      if (n < 3) return false;
      const d0 = vecDist(pts[0], pts[1]);
      if (d0 <= tol) return false;
      const cx = pts.reduce((s, p) => s + p[0], 0) / n;
      const cy = pts.reduce((s, p) => s + p[1], 0) / n;
      const r0 = Math.hypot(pts[0][0] - cx, pts[0][1] - cy);
      if (r0 <= tol) return false;
      for (let i = 0; i < n; i++) {
        const edgeLen = vecDist(pts[i], pts[(i + 1) % n]);
        if (Math.abs(edgeLen - d0) > tol * Math.max(1, d0)) return false;
        const rad = Math.hypot(pts[i][0] - cx, pts[i][1] - cy);
        if (Math.abs(rad - r0) > tol * Math.max(1, r0)) return false;
      }
      return true;
    }
    case 'Clockwise': {
      const pts = isPolygonRegion(objects)
        ? objects.vertices
        : toPoints('geometricAssertion', objects, 2);
      return regionPolygonSignedArea(pts) < -tol;
    }
    case 'Counterclockwise': {
      const pts = isPolygonRegion(objects)
        ? objects.vertices
        : toPoints('geometricAssertion', objects, 2);
      return regionPolygonSignedArea(pts) > tol;
    }
    case 'Inside': {
      if (!Array.isArray(objects) || objects.length !== 2 || !isRegion(objects[1])) {
        throw new TypeError('geometricAssertion(Inside): expected [point, Region]');
      }
      const pt = toPoint('geometricAssertion(Inside)', objects[0], objects[1].embeddingDimension);
      return objects[1].contains(pt);
    }
  }
}

/**
 * Create a verifiable geometric assertion descriptor matching Mathematica
 * `GeometricAssertion[objs, prop]`.
 *
 * @param objects - Points, segments, triangles, polygons, or regions to test
 * @param property - Built-in {@link GeometricPropertyName} or custom predicate `(objects) => boolean`
 * @param opts - Optional `{ tolerance?: number }`
 * @returns Resulting {@link GeometricAssertionObject} with `.check(): boolean`
 */
export function geometricAssertion(
  objects: unknown,
  property: GeometricPropertyName | ((objects: unknown) => boolean),
  opts?: GeometricAssertionOptions
): GeometricAssertionObject {
  if (typeof property !== 'function') {
    if (typeof property !== 'string' || !VALID_GEOMETRIC_PROPS.has(property)) {
      throw new RangeError(`geometricAssertion: unsupported property '${String(property)}'`);
    }
  }
  const tol = opts?.tolerance ?? 1e-9;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`geometricAssertion: tolerance must be finite and >= 0, got ${tol}`);
  }
  return {
    _type: 'GeometricAssertion',
    objects,
    property,
    tolerance: tol,
    check(): boolean {
      return evaluateProperty(objects, property, tol);
    },
  };
}

/**
 * Evaluate a geometric property or {@link GeometricAssertionObject} to a boolean verdict,
 * matching Mathematica `GeometricTest[scene, prop]` / `GeometricTest[objs, prop]`.
 *
 * @param targetOrAssertion - A {@link GeometricAssertionObject}, geometric objects, or {@link GeometricSceneState}
 * @param property - Property name, custom predicate, or assertion when testing objects or a scene
 * @param opts - Optional `{ tolerance?: number }`
 * @returns `true` if the geometric property holds, `false` otherwise
 */
export function geometricTest(
  targetOrAssertion: unknown,
  property?: GeometricPropertyName | ((objects: unknown) => boolean) | GeometricAssertionObject,
  opts?: GeometricAssertionOptions
): boolean {
  if (isAssertionObject(targetOrAssertion) && property === undefined) {
    return targetOrAssertion.check();
  }
  if (isSceneState(targetOrAssertion) && isAssertionObject(property)) {
    // Resolve string point names inside assertion.objects if present
    const resolved = Array.isArray(property.objects)
      ? property.objects.map((item) =>
          typeof item === 'string' && Object.hasOwn(targetOrAssertion.points, item)
            ? targetOrAssertion.points[item]
            : item
        )
      : property.objects;
    return evaluateProperty(resolved, property.property, opts?.tolerance ?? property.tolerance);
  }
  if (property === undefined) {
    throw new TypeError('geometricTest: expected a GeometricAssertion or (objects, property)');
  }
  if (isAssertionObject(property)) {
    return property.check();
  }
  return geometricAssertion(targetOrAssertion, property, opts).check();
}

// =============================================================================
// GeometricStep
// =============================================================================

function requireScenePoint(state: GeometricSceneState, name: string): number[] {
  if (!Object.hasOwn(state.points, name)) {
    throw new RangeError(`geometricStep: point '${name}' not found in scene state`);
  }
  return toPoint(`geometricStep(${name})`, state.points[name]);
}

function executeConstruction(
  state: GeometricSceneState,
  spec: GeometricConstructionSpec
): GeometricSceneState {
  const nextPoints: Record<string, readonly number[]> = { ...state.points };

  switch (spec.type) {
    case 'midpoint': {
      const a = requireScenePoint(state, spec.from[0]);
      const b = requireScenePoint(state, spec.from[1]);
      if (a.length !== b.length)
        throw new RangeError('geometricStep(midpoint): point dimensions must match');
      nextPoints[spec.output] = a.map((v, i) => 0.5 * (v + b[i]));
      break;
    }
    case 'centroid': {
      if (spec.from.length === 0)
        throw new RangeError('geometricStep(centroid): expected >= 1 point');
      const pts = spec.from.map((nm) => requireScenePoint(state, nm));
      const d = pts[0].length;
      const c = new Array<number>(d).fill(0);
      for (const p of pts) {
        if (p.length !== d)
          throw new RangeError('geometricStep(centroid): point dimensions must match');
        for (let i = 0; i < d; i++) c[i] += p[i];
      }
      nextPoints[spec.output] = c.map((v) => v / pts.length);
      break;
    }
    case 'circumcenter': {
      const pts = spec.from.map((nm) => requireScenePoint(state, nm));
      const circ = circleThrough(pts);
      nextPoints[spec.output] = circ.center.slice();
      break;
    }
    case 'incenter': {
      const A = requireScenePoint(state, spec.from[0]);
      const B = requireScenePoint(state, spec.from[1]);
      const C = requireScenePoint(state, spec.from[2]);
      const a = vecDist(B, C);
      const b = vecDist(A, C);
      const c = vecDist(A, B);
      const perim = a + b + c;
      if (perim <= 1e-12) throw new RangeError('geometricStep(incenter): degenerate triangle');
      nextPoints[spec.output] = A.map((_, i) => (a * A[i] + b * B[i] + c * C[i]) / perim);
      break;
    }
    case 'orthocenter': {
      const A = requireScenePoint(state, spec.from[0]);
      const B = requireScenePoint(state, spec.from[1]);
      const C = requireScenePoint(state, spec.from[2]);
      if (A.length !== 2 || B.length !== 2 || C.length !== 2) {
        throw new RangeError('geometricStep(orthocenter): requires 2-D points');
      }
      // Altitude from A perpendicular to BC: (C - B) · (H - A) = 0
      // Altitude from B perpendicular to CA: (A - C) · (H - B) = 0
      const sol = solveRegionLinearSystem(
        [
          [C[0] - B[0], C[1] - B[1]],
          [A[0] - C[0], A[1] - C[1]],
        ],
        [(C[0] - B[0]) * A[0] + (C[1] - B[1]) * A[1], (A[0] - C[0]) * B[0] + (A[1] - C[1]) * B[1]]
      );
      if (sol === null)
        throw new RangeError('geometricStep(orthocenter): collinear triangle vertices');
      nextPoints[spec.output] = sol;
      break;
    }
    case 'lineIntersection': {
      const p1 = requireScenePoint(state, spec.line1[0]);
      const p2 = requireScenePoint(state, spec.line1[1]);
      const p3 = requireScenePoint(state, spec.line2[0]);
      const p4 = requireScenePoint(state, spec.line2[1]);
      if (p1.length !== 2 || p2.length !== 2 || p3.length !== 2 || p4.length !== 2) {
        throw new RangeError('geometricStep(lineIntersection): requires 2-D points');
      }
      const a1 = p2[1] - p1[1];
      const b1 = p1[0] - p2[0];
      const c1 = a1 * p1[0] + b1 * p1[1];
      const a2 = p4[1] - p3[1];
      const b2 = p3[0] - p4[0];
      const c2 = a2 * p3[0] + b2 * p3[1];
      const sol = solveRegionLinearSystem(
        [
          [a1, b1],
          [a2, b2],
        ],
        [c1, c2]
      );
      if (sol === null) throw new RangeError('geometricStep(lineIntersection): lines are parallel');
      nextPoints[spec.output] = sol;
      break;
    }
    case 'perpendicularFoot': {
      const p = requireScenePoint(state, spec.point);
      const a = requireScenePoint(state, spec.line[0]);
      const b = requireScenePoint(state, spec.line[1]);
      const dir = b.map((v, i) => v - a[i]);
      const lenSq = vecDot(dir, dir);
      if (lenSq <= 1e-14) throw new RangeError('geometricStep(perpendicularFoot): degenerate line');
      const t =
        vecDot(
          p.map((v, i) => v - a[i]),
          dir
        ) / lenSq;
      nextPoints[spec.output] = a.map((v, i) => v + t * dir[i]);
      break;
    }
    case 'reflection': {
      const p = requireScenePoint(state, spec.point);
      const a = requireScenePoint(state, spec.line[0]);
      const b = requireScenePoint(state, spec.line[1]);
      const dir = b.map((v, i) => v - a[i]);
      const lenSq = vecDot(dir, dir);
      if (lenSq <= 1e-14) throw new RangeError('geometricStep(reflection): degenerate mirror line');
      const t =
        vecDot(
          p.map((v, i) => v - a[i]),
          dir
        ) / lenSq;
      const foot = a.map((v, i) => v + t * dir[i]);
      nextPoints[spec.output] = foot.map((v, i) => 2 * v - p[i]);
      break;
    }
  }

  return state.objects !== undefined
    ? { points: nextPoints, objects: { ...state.objects } }
    : { points: nextPoints };
}

/**
 * Create an immutable step-by-step geometric construction descriptor matching
 * Mathematica `GeometricStep[expr, desc]`.
 *
 * @param state - Input {@link GeometricSceneState} containing named points
 * @param construction - Declarative {@link GeometricConstructionSpec} or custom transformer function
 * @param description - Optional human-readable description of the construction step
 * @returns Resulting {@link GeometricStepObject} with `.apply(): GeometricSceneState`
 */
export function geometricStep(
  state: GeometricSceneState,
  construction: GeometricConstructionSpec | ((state: GeometricSceneState) => GeometricSceneState),
  description: string = ''
): GeometricStepObject {
  if (!isSceneState(state)) {
    throw new TypeError('geometricStep: state must be a GeometricSceneState with a points record');
  }
  if (
    typeof construction !== 'function' &&
    (typeof construction !== 'object' || construction === null || !('type' in construction))
  ) {
    throw new TypeError(
      'geometricStep: construction must be a spec object or transformer function'
    );
  }
  if (typeof description !== 'string') {
    throw new TypeError('geometricStep: description must be a string');
  }
  return {
    _type: 'GeometricStep',
    state,
    construction,
    description,
    apply(): GeometricSceneState {
      if (typeof construction === 'function') return construction(state);
      return executeConstruction(state, construction);
    },
  };
}

// =============================================================================
// GeometricSolveValues
// =============================================================================

/**
 * Solve geometric constraints on a scene via damped Levenberg-Marquardt and evaluate
 * a target expression on the solved coordinates, matching Mathematica
 * `GeometricSolveValues[expr, scene]`.
 *
 * @param target - Callback computing the desired scalar/vector/object quantity from resolved point coordinates
 * @param scene - {@link GeometricSolveScene} with `known` points, `unknowns` initial guesses, and `constraints`
 * @param opts - Optional `{ tolerance?: number; maxIterations?: number }`
 * @returns Value returned by `target` on the solved configuration
 */
export function geometricSolveValues<T>(
  target: (points: Record<string, number[]>) => T,
  scene: GeometricSolveScene,
  opts?: GeometricSolveOptions
): T {
  if (typeof target !== 'function') {
    throw new TypeError('geometricSolveValues: target must be a function');
  }
  if (typeof scene !== 'object' || scene === null) {
    throw new TypeError('geometricSolveValues: scene must be an object');
  }
  const tol = opts?.tolerance ?? 1e-11;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol <= 0) {
    throw new RangeError('geometricSolveValues: tolerance must be finite and > 0');
  }
  const maxIter =
    opts?.maxIterations !== undefined
      ? assertIntRange('geometricSolveValues', 'maxIterations', opts.maxIterations, 1, 5000)
      : 200;

  const points: Record<string, number[]> = {};
  if (scene.known !== undefined) {
    for (const [k, pt] of Object.entries(scene.known)) {
      points[k] = toPoint(`geometricSolveValues(known.${k})`, pt);
    }
  }
  const unknownKeys: string[] = [];
  const unknownDims: number[] = [];
  const x: number[] = [];
  if (scene.unknowns !== undefined) {
    for (const [k, pt] of Object.entries(scene.unknowns)) {
      const p = toPoint(`geometricSolveValues(unknowns.${k})`, pt);
      unknownKeys.push(k);
      unknownDims.push(p.length);
      points[k] = p.slice();
      for (const coord of p) x.push(coord);
    }
  }

  const constraints = scene.constraints ?? [];
  if (x.length === 0 || constraints.length === 0) {
    return target(points);
  }

  const unpack = (vec: readonly number[]): Record<string, number[]> => {
    const out: Record<string, number[]> = {};
    for (const [k, pt] of Object.entries(points)) out[k] = pt.slice();
    let offset = 0;
    for (let i = 0; i < unknownKeys.length; i++) {
      const d = unknownDims[i];
      out[unknownKeys[i]] = vec.slice(offset, offset + d);
      offset += d;
    }
    return out;
  };

  const evalResiduals = (vec: readonly number[]): number[] => {
    const pts = unpack(vec);
    return constraints.map((fn) => {
      const r = fn(pts);
      if (typeof r !== 'number' || !Number.isFinite(r)) {
        throw new RangeError(
          'geometricSolveValues: constraint function returned a non-finite value'
        );
      }
      return r;
    });
  };

  const n = x.length;
  const m = constraints.length;
  let r = evalResiduals(x);
  let cost = 0.5 * vecDot(r, r);
  let lambda = 1e-4;

  for (let iter = 0; iter < maxIter; iter++) {
    if (vecNorm(r) <= tol) break;
    // Central-difference Jacobian J (m x n)
    const J: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
    for (let j = 0; j < n; j++) {
      const h = 1e-7 * Math.max(1, Math.abs(x[j]));
      const xPlus = x.slice();
      const xMinus = x.slice();
      xPlus[j] += h;
      xMinus[j] -= h;
      const rPlus = evalResiduals(xPlus);
      const rMinus = evalResiduals(xMinus);
      for (let i = 0; i < m; i++) {
        J[i][j] = (rPlus[i] - rMinus[i]) / (2 * h);
      }
    }
    // Normal equations (J^T J + lambda * I) delta = -J^T r
    const JtJ: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const negJtr = new Array<number>(n).fill(0);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        negJtr[j] -= J[i][j] * r[i];
        for (let k = j; k < n; k++) {
          JtJ[j][k] += J[i][j] * J[i][k];
        }
      }
    }
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < j; k++) JtJ[j][k] = JtJ[k][j];
      JtJ[j][j] += lambda * Math.max(1, JtJ[j][j]);
    }
    const delta = solveRegionLinearSystem(JtJ, negJtr, 1e-15);
    if (delta === null) {
      lambda *= 10;
      continue;
    }
    const xTrial = x.map((v, j) => v + delta[j]);
    const rTrial = evalResiduals(xTrial);
    const costTrial = 0.5 * vecDot(rTrial, rTrial);
    if (costTrial < cost) {
      for (let j = 0; j < n; j++) x[j] = xTrial[j];
      r = rTrial;
      const stepNorm = vecNorm(delta);
      cost = costTrial;
      lambda = Math.max(1e-12, lambda * 0.3);
      if (stepNorm <= tol * Math.max(1, vecNorm(x)) && vecNorm(r) <= tol * 10) break;
    } else {
      lambda *= 5;
      if (lambda > 1e12) break;
    }
  }

  const finalPoints = unpack(x);
  return target(finalPoints);
}

// =============================================================================
// GeometricTransformation
// =============================================================================

interface NormalizedTransform {
  readonly forward: (p: readonly number[]) => number[];
  readonly inverse: ((p: readonly number[]) => number[]) | null;
  readonly jacobianDet: number | null;
  readonly isAffine: boolean;
}

function normalizeTransform(t: GeometricTransformInput): NormalizedTransform {
  if (isLFT(t)) {
    const dim = t.dimension;
    const M = t.matrix;
    const last = M[dim];
    const isAffine =
      Math.abs(last[dim]) > 1e-13 && last.slice(0, dim).every((v) => Math.abs(v) <= 1e-13);
    let invFn: ((p: readonly number[]) => number[]) | null = null;
    let absDet: number | null = null;
    if (invertRegionSquareMatrix(M) !== null) {
      const invObj = t.inverse();
      invFn = (p: readonly number[]): number[] => invObj.apply(p);
      if (isAffine) {
        const dScale = last[dim];
        const A = M.slice(0, dim).map((row) => row.slice(0, dim).map((v) => v / dScale));
        absDet = Math.abs(squareMatrixDet(A));
      }
    }
    return {
      forward: (p: readonly number[]): number[] => t.apply(p),
      inverse: invFn,
      jacobianDet: absDet,
      isAffine,
    };
  }
  if (isAffineSpec(t)) {
    const d = t.matrix.length;
    if (d === 0) throw new RangeError('geometricTransformation: matrix must be non-empty');
    const A = t.matrix.map((row, i) => {
      if (!Array.isArray(row) || row.length !== d) {
        throw new RangeError(`geometricTransformation: matrix must be ${d}x${d}`);
      }
      return row.map((v, j) =>
        assertRegionFiniteScalar('geometricTransformation', `matrix[${i}][${j}]`, v)
      );
    });
    const b = toPoint('geometricTransformation', t.translation, d);
    const invA = invertRegionSquareMatrix(A);
    const det = Math.abs(squareMatrixDet(A));
    return {
      forward: (p: readonly number[]): number[] => {
        const pt = toPoint('geometricTransformation', p, d);
        return A.map((row, i) => vecDot(row, pt) + b[i]);
      },
      inverse:
        invA !== null
          ? (p: readonly number[]): number[] => {
              const pt = toPoint('geometricTransformation.inverse', p, d);
              const shifted = pt.map((v, i) => v - b[i]);
              return invA.map((row) => vecDot(row, shifted));
            }
          : null,
      jacobianDet: det,
      isAffine: true,
    };
  }
  if (isInvertibleSpec(t)) {
    return {
      forward: t.forward,
      inverse: t.inverse,
      jacobianDet: t.jacobianDet ?? null,
      isAffine: false,
    };
  }
  if (typeof t === 'function') {
    return { forward: t, inverse: null, jacobianDet: null, isAffine: false };
  }
  if (Array.isArray(t) && t.length > 0 && Array.isArray(t[0])) {
    const d = t.length;
    const A = t.map((row, i) => {
      if (!Array.isArray(row) || row.length !== d) {
        throw new RangeError(`geometricTransformation: matrix must be ${d}x${d}`);
      }
      return row.map((v, j) =>
        assertRegionFiniteScalar('geometricTransformation', `m[${i}][${j}]`, v)
      );
    });
    const invA = invertRegionSquareMatrix(A);
    const det = Math.abs(squareMatrixDet(A));
    return {
      forward: (p: readonly number[]): number[] => {
        const pt = toPoint('geometricTransformation', p, d);
        return A.map((row) => vecDot(row, pt));
      },
      inverse:
        invA !== null
          ? (p: readonly number[]): number[] => {
              const pt = toPoint('geometricTransformation.inverse', p, d);
              return invA.map((row) => vecDot(row, pt));
            }
          : null,
      jacobianDet: det,
      isAffine: true,
    };
  }
  throw new TypeError(
    'geometricTransformation: transform must be a LinearFractionalTransform, matrix, { matrix, translation }, or function'
  );
}

/**
 * Apply a geometric transformation to a point, point list, mesh, polygon, polyhedron,
 * or general {@link Region}, matching Mathematica `GeometricTransformation[g, tfun]`.
 *
 * @param target - Point, list of points, {@link MeshRegion}, {@link PolygonRegion}, {@link PolyhedronRegion}, or {@link Region}
 * @param transform - {@link LinearFractionalTransformObject}, linear matrix, `{ matrix, translation }`, `{ forward, inverse }`, or function
 * @returns Transformed geometric object of the matching type
 */
export function geometricTransformation(
  target: DiscreteMeshRegionObject,
  transform: GeometricTransformInput
): DiscreteMeshRegionObject;
export function geometricTransformation(
  target: PlanarPolygonRegionObject,
  transform: GeometricTransformInput
): PlanarPolygonRegionObject;
export function geometricTransformation(
  target: SolidPolyhedronRegionObject,
  transform: GeometricTransformInput
): SolidPolyhedronRegionObject;
export function geometricTransformation(
  target: GeometricRegionSpec,
  transform: GeometricTransformInput
):
  | TransformedRegionObject
  | DiscreteMeshRegionObject
  | PlanarPolygonRegionObject
  | SolidPolyhedronRegionObject;
export function geometricTransformation(
  target: readonly number[],
  transform: GeometricTransformInput
): number[];
export function geometricTransformation(
  target: readonly (readonly number[])[],
  transform: GeometricTransformInput
): number[][];
export function geometricTransformation(
  target: GeometricRegionSpec | readonly number[] | readonly (readonly number[])[],
  transform: GeometricTransformInput
): GeometricRegionSpec | number[] | number[][] {
  const norm = normalizeTransform(transform);

  // 1. Mesh / BoundaryMeshRegion -> transform vertices directly
  if (isMeshRegion(target)) {
    const newVerts = target.vertices.map((v) => norm.forward(v));
    const dim = newVerts.length > 0 ? newVerts[0].length : target.embeddingDimension;
    return createMeshRegion(newVerts, target.cells, target.kind, dim);
  }

  // 2. PolyhedronRegion -> transform vertices directly
  if (isPolyhedronRegion(target)) {
    const newVerts = target.vertices.map((v) => norm.forward(v));
    return createPolyhedronRegion(newVerts, target.faces);
  }

  // 3. PolygonRegion -> transform outer ring and holes
  if (isPolygonRegion(target)) {
    const verts = target.vertices.map((v) => norm.forward(v));
    const holes = target.holes.map((h) => h.map((v) => norm.forward(v)));
    const area =
      Math.abs(regionPolygonSignedArea(verts)) -
      holes.reduce((s, h) => s + Math.abs(regionPolygonSignedArea(h)), 0);
    const poly: PlanarPolygonRegionObject = {
      _type: 'Region',
      kind: 'polygon',
      embeddingDimension: 2,
      regionDimension: area > 0 ? 2 : 1,
      bounded: true,
      convex: holes.length === 0 && polygonIsConvex(verts),
      constant: true,
      vertices: verts,
      holes,
      fillRule: target.fillRule,
      contains(point: readonly number[]): boolean {
        if (norm.inverse !== null) {
          const pre = norm.inverse(toPoint('polygon.contains', point, 2));
          return target.contains(pre);
        }
        const p = toPoint('polygon.contains', point, 2);
        // Standard ray-casting fallback on transformed vertices
        const inRing = (ring: readonly (readonly number[])[]): boolean => {
          let inside = false;
          for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const xi = ring[i][0];
            const yi = ring[i][1];
            const xj = ring[j][0];
            const yj = ring[j][1];
            const intersect =
              yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi;
            if (intersect) inside = !inside;
          }
          return inside;
        };
        return inRing(verts) && !holes.some(inRing);
      },
      bounds(): [number, number][] {
        if (verts.length === 0) return [];
        let xMin = Infinity;
        let xMax = -Infinity;
        let yMin = Infinity;
        let yMax = -Infinity;
        for (const [x, y] of verts) {
          if (x < xMin) xMin = x;
          if (x > xMax) xMax = x;
          if (y < yMin) yMin = y;
          if (y > yMax) yMax = y;
        }
        return [
          [xMin, xMax],
          [yMin, yMax],
        ];
      },
      measure(): number {
        return Math.max(0, area);
      },
    };
    return poly;
  }

  // 4. General Region -> TransformedRegionObject (requires invertible transform)
  if (isRegion(target)) {
    if (norm.inverse === null) {
      throw new RangeError(
        'geometricTransformation: transforming a general Region requires an invertible transform'
      );
    }
    const inv = norm.inverse;
    const d = target.embeddingDimension;
    const transformed: TransformedRegionObject = {
      _type: 'Region',
      kind: 'transformed',
      embeddingDimension: d,
      regionDimension: target.regionDimension,
      bounded: norm.isAffine ? target.bounded : false,
      convex: norm.isAffine ? target.convex : false,
      constant: target.constant,
      base: target,
      forward: norm.forward,
      inverse: inv,
      contains(point: readonly number[]): boolean {
        const p = toPoint('geometricTransformation.contains', point, d);
        const pre = inv(p);
        if (!Array.isArray(pre) || pre.length !== d) return false;
        for (let i = 0; i < d; i++) {
          if (typeof pre[i] !== 'number' || !Number.isFinite(pre[i])) return false;
        }
        return target.contains(pre);
      },
      bounds(): [number, number][] {
        const rb = target.bounds();
        if (rb.length === 0) return [];
        if (norm.isAffine && rb.every(([lo, hi]) => Number.isFinite(lo) && Number.isFinite(hi))) {
          const corners = 1 << d;
          const mins = new Array<number>(d).fill(Infinity);
          const maxs = new Array<number>(d).fill(-Infinity);
          for (let mask = 0; mask < corners; mask++) {
            const c = new Array<number>(d);
            for (let i = 0; i < d; i++) c[i] = (mask & (1 << i)) === 0 ? rb[i][0] : rb[i][1];
            const img = norm.forward(c);
            for (let i = 0; i < d; i++) {
              if (img[i] < mins[i]) mins[i] = img[i];
              if (img[i] > maxs[i]) maxs[i] = img[i];
            }
          }
          return mins.map((lo, i): [number, number] => [lo, maxs[i]]);
        }
        return Array.from({ length: d }, (): [number, number] => [-Infinity, Infinity]);
      },
      measure(): number {
        if (norm.jacobianDet !== null) {
          const baseM = target.measure();
          if (baseM === 0) return 0;
          if (!Number.isFinite(baseM)) return Infinity;
          return baseM * norm.jacobianDet;
        }
        return target.measure();
      },
    };
    return transformed;
  }

  // 5. Point list vs single point
  if (Array.isArray(target)) {
    if (target.length === 0) return [];
    if (Array.isArray(target[0]) || target[0] instanceof Float64Array) {
      const pts = toPoints('geometricTransformation', target);
      return pts.map((p) => norm.forward(p));
    }
    const pt = toPoint('geometricTransformation', target);
    return norm.forward(pt);
  }

  throw new TypeError('geometricTransformation: target must be a point, list of points, or Region');
}
