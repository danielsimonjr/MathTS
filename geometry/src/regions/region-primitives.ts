/**
 * Core geometric region primitives, CSG Boolean operations, region predicates,
 * canonicalization, and preimage (`InverseTransformedRegion`) for #1656
 * (Mathematica parity).
 *
 * @packageDocumentation
 */

import {
  assertRegionFiniteScalar,
  assertIntRange,
  cross3,
  invertRegionSquareMatrix,
  isMeshRegion,
  isPolygonRegion,
  isPolyhedronRegion,
  isRegion,
  orthonormalBasis,
  solveRegionLinearSystem,
  squareMatrixDet,
  toPoint,
  toPoints,
  regionUnitBallVolume,
  vecDist,
  vecDot,
  vecNorm,
  type BallRegion,
  type CSGOperation,
  type CSGRegionObject,
  type CSGTreeNode,
  type LinearFractionalTransformObject,
  type MeshCells,
  type DiscreteMeshRegionObject,
  type GeometricRegionSpec,
} from './region-types.js';
import { canonicalizePolygon } from './triangles-spheres-predicates.js';
import { canonicalizePolyhedron, createMeshRegion } from './meshes-polyhedra.js';

// =============================================================================
// Concrete Region Interfaces
// =============================================================================

/** Empty geometric region in `R^d` (`EmptyRegion[d]`). */
export interface EmptyRegionObject extends GeometricRegionSpec {
  readonly kind: 'empty';
}

/** Full Euclidean space `R^d` (`FullRegion[d]`). */
export interface FullRegionObject extends GeometricRegionSpec {
  readonly kind: 'full';
}

/** Affine subspace `p + span(directions)` in `R^d` (`AffineSpace`). */
export interface AffineSpaceRegion extends GeometricRegionSpec {
  readonly kind: 'affineSpace';
  /** Base point on the affine subspace. */
  readonly origin: number[];
  /** Orthonormal basis vectors spanning the subspace. */
  readonly basis: number[][];
}

/** Affine half-space `p + span(basis) + R_+ * ray` in `R^d` (`AffineHalfSpace`). */
export interface AffineHalfSpaceRegion extends GeometricRegionSpec {
  readonly kind: 'affineHalfSpace';
  /** Base point on the boundary affine space. */
  readonly origin: number[];
  /** Orthonormal basis of the boundary affine space. */
  readonly basis: number[][];
  /** Unit half-space extension direction orthogonal to `basis`. */
  readonly direction: number[];
}

/** Half-plane in 2-D or 3-D (`HalfPlane`). */
export interface HalfPlaneRegion extends GeometricRegionSpec {
  readonly kind: 'halfPlane';
  /** Point on the boundary line. */
  readonly origin: number[];
  /** Unit direction vector of the boundary line. */
  readonly lineDirection: number[];
  /** Unit inward normal in the plane pointing into the half-plane. */
  readonly inwardNormal: number[];
}

/** Hyperplane `{ x in R^d : normal · x == offset }` (`Hyperplane`). */
export interface HyperplaneRegion extends GeometricRegionSpec {
  readonly kind: 'hyperplane';
  /** Normal vector `n`. */
  readonly normal: number[];
  /** Right-hand side scalar `c` in `n · x == c`. */
  readonly offset: number;
}

/** 2-D infinite plane embedded in `R^d` (`d >= 2`) (`InfinitePlane`). */
export interface InfinitePlaneRegion extends GeometricRegionSpec {
  readonly kind: 'infinitePlane';
  /** Point on the plane. */
  readonly origin: number[];
  /** Pair of orthonormal vectors spanning the plane. */
  readonly basis: [number[], number[]];
  /** Unit normal when embedded in 3-D (`null` for `d != 3`). */
  readonly normal: [number, number, number] | null;
}

/** 2-D circular annulus (`Annulus`). */
export interface AnnulusRegion extends GeometricRegionSpec {
  readonly kind: 'annulus';
  /** Center `[cx, cy]`. */
  readonly center: [number, number];
  /** Inner and outer radii `[rInner, rOuter]`. */
  readonly radii: [number, number];
  /** Start and end angles `[theta1, theta2]` in radians. */
  readonly angles: [number, number];
}

/** 2-D circular or elliptical chord-bounded segment (`DiskSegment`). */
export interface DiskSegmentRegion extends GeometricRegionSpec {
  readonly kind: 'diskSegment';
  /** Center `[cx, cy]`. */
  readonly center: [number, number];
  /** Semi-axes `[rx, ry]`. */
  readonly radii: [number, number];
  /** Start and end angles `[theta1, theta2]` in radians. */
  readonly angles: [number, number];
}

/** Axis-aligned `d`-dimensional box (`Cuboid`). */
export interface CuboidRegion extends GeometricRegionSpec {
  readonly kind: 'cuboid';
  /** Lower corner `pMin`. */
  readonly min: number[];
  /** Upper corner `pMax`. */
  readonly max: number[];
}

/** 3-D solid circular cylinder (`Cylinder`). */
export interface CylinderRegion extends GeometricRegionSpec {
  readonly kind: 'cylinder';
  /** Axis endpoints `[p1, p2]`. */
  readonly endpoints: [[number, number, number], [number, number, number]];
  /** Base radius `r >= 0`. */
  readonly radius: number;
  /** Cylinder height `||p2 - p1||`. */
  readonly height: number;
}

/** 3-D solid right circular cone (`Cone`). */
export interface ConeRegion extends GeometricRegionSpec {
  readonly kind: 'cone';
  /** `[baseCenter, apex]`. */
  readonly endpoints: [[number, number, number], [number, number, number]];
  /** Base radius `r >= 0`. */
  readonly radius: number;
  /** Cone height `||apex - baseCenter||`. */
  readonly height: number;
}

/** `d`-dimensional filled ellipsoid (`Ellipsoid`). */
export interface EllipsoidRegion extends GeometricRegionSpec {
  readonly kind: 'ellipsoid';
  /** Center in `R^d`. */
  readonly center: number[];
  /** Semi-axes when axis-aligned, or `null` when defined by a general SPD shape matrix. */
  readonly semiAxes: number[] | null;
  /** Symmetric positive-definite shape matrix `Sigma` (`(x - c)^T Sigma^{-1} (x - c) <= 1`). */
  readonly shapeMatrix: number[][];
}

/** 3-D solid torus of revolution about the z-axis (`FilledTorus`). */
export interface FilledTorusRegion extends GeometricRegionSpec {
  readonly kind: 'filledTorus';
  /** Center `[cx, cy, cz]`. */
  readonly center: [number, number, number];
  /** Inner (hole) radius and outer radius `[rInner, rOuter]`. */
  readonly radii: [number, number];
  /** Major radius `(rInner + rOuter) / 2`. */
  readonly majorRadius: number;
  /** Minor tube radius `(rOuter - rInner) / 2`. */
  readonly minorRadius: number;
}

/** Polyhedral conic hull `p + span(affineBasis) + cone(rays)` (`ConicHullRegion`). */
export interface ConicHullRegionObject extends GeometricRegionSpec {
  readonly kind: 'conicHull';
  /** Base apex / origin point `p`. */
  readonly origin: number[];
  /** Orthonormal basis of the lineality (affine) subspace. */
  readonly affineBasis: number[][];
  /** Conic generating ray vectors `{ w_j }`. */
  readonly rays: number[][];
}

/** Preimage region `{ p in R^n : f(p) in base }` (`InverseTransformedRegion`). */
export interface InverseTransformedRegionObject extends GeometricRegionSpec {
  readonly kind: 'inverseTransformed';
  /** Target region in codomain. */
  readonly base: GeometricRegionSpec;
  /** Forward map `p -> f(p)`. */
  readonly transform: (p: readonly number[]) => number[];
}

// =============================================================================
// Internal Helpers
// =============================================================================

/** Test whether angle `theta` lies in `[a0, a0 + span]` modulo `2*pi`. */
function angleInArc(theta: number, a0: number, span: number, tol: number = 1e-11): boolean {
  if (span >= 2 * Math.PI - tol) return true;
  const twoPi = 2 * Math.PI;
  let diff = (theta - a0) % twoPi;
  if (diff < 0) diff += twoPi;
  if (diff <= span + tol) return true;
  if (twoPi - diff <= tol) return true;
  return false;
}

/** Collect all angles in `[a0, a1]` including endpoints and interior cardinal multiples of `pi/2`. */
function arcExtremaAngles(a0: number, a1: number): number[] {
  const out = [a0, a1];
  const halfPi = Math.PI / 2;
  const kStart = Math.ceil(a0 / halfPi);
  const kEnd = Math.floor(a1 / halfPi);
  for (let k = kStart; k <= kEnd; k++) {
    const ang = k * halfPi;
    if (ang > a0 && ang < a1) out.push(ang);
  }
  return out;
}

/** Lower-triangular Cholesky decomposition `A = L L^T`. Returns `null` if not SPD. */
function choleskyDecompose(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= 1e-14) return null;
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/** Solve lower-triangular system `L y = b`. */
function forwardSubst(L: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = L.length;
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
    y[i] = s / L[i][i];
  }
  return y;
}

/**
 * Lawson-Hanson non-negative least squares (NNLS): solves `min_{t >= 0} ||W t - b||_2^2`
 * where `W` has columns `rays[0..m-1]` (each length `d`) and `b` has length `d`.
 * Returns the minimum residual norm `||W t* - b||_2`.
 */
function nnlsResidual(rays: readonly (readonly number[])[], b: readonly number[]): number {
  const m = rays.length;
  const d = b.length;
  if (m === 0) return vecNorm(b);

  const passive = new Array<boolean>(m).fill(false);
  const x = new Array<number>(m).fill(0);

  const computeResidual = (): number[] => {
    const r = b.slice();
    for (let j = 0; j < m; j++) {
      if (x[j] === 0) continue;
      for (let i = 0; i < d; i++) r[i] -= x[j] * rays[j][i];
    }
    return r;
  };

  const maxOuter = Math.max(20, 5 * m);
  for (let iter = 0; iter < maxOuter; iter++) {
    const r = computeResidual();
    // Gradient w = W^T (b - W x)
    let bestJ = -1;
    let bestW = 1e-12;
    for (let j = 0; j < m; j++) {
      if (passive[j]) continue;
      const wj = vecDot(rays[j], r);
      if (wj > bestW) {
        bestW = wj;
        bestJ = j;
      }
    }
    if (bestJ < 0) break;
    passive[bestJ] = true;

    for (let inner = 0; inner < maxOuter; inner++) {
      const pIdx: number[] = [];
      for (let j = 0; j < m; j++) if (passive[j]) pIdx.push(j);
      const k = pIdx.length;
      if (k === 0) break;
      // Normal equations (W_P^T W_P) s_P = W_P^T b
      const G: number[][] = Array.from({ length: k }, (_, a) =>
        Array.from({ length: k }, (_, c) => vecDot(rays[pIdx[a]], rays[pIdx[c]]))
      );
      const rhs = pIdx.map((j) => vecDot(rays[j], b));
      const sol = solveRegionLinearSystem(G, rhs, 1e-14);
      if (sol === null) {
        // Linearly dependent ray added; remove it and exit inner loop
        passive[bestJ] = false;
        break;
      }
      let allPos = true;
      for (let a = 0; a < k; a++) {
        if (sol[a] <= 0) {
          allPos = false;
          break;
        }
      }
      if (allPos) {
        for (let j = 0; j < m; j++) x[j] = 0;
        for (let a = 0; a < k; a++) x[pIdx[a]] = sol[a];
        break;
      }
      // Step to nearest boundary
      let alpha = Infinity;
      for (let a = 0; a < k; a++) {
        if (sol[a] <= 0) {
          const j = pIdx[a];
          const denom = x[j] - sol[a];
          if (denom > 0) {
            const ratio = x[j] / denom;
            if (ratio < alpha) alpha = ratio;
          }
        }
      }
      if (!Number.isFinite(alpha)) alpha = 0;
      for (let a = 0; a < k; a++) {
        const j = pIdx[a];
        x[j] += alpha * (sol[a] - x[j]);
        if (x[j] <= 1e-14) {
          x[j] = 0;
          passive[j] = false;
        }
      }
    }
  }
  return vecNorm(computeResidual());
}

/** Check if an unknown value is a `LinearFractionalTransformObject` (duck-typed to avoid cycles). */
function isLFT(val: unknown): val is LinearFractionalTransformObject {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('matrix' in val) || !('apply' in val)) return false;
  return (val as { _type: unknown })._type === 'LinearFractionalTransform';
}

/** Test if a single argument is a list of points (`number[][]`) vs a single point (`number[]`). */
function isPointList(val: unknown): val is readonly (readonly number[])[] {
  return (
    Array.isArray(val) &&
    val.length > 0 &&
    (Array.isArray(val[0]) || val[0] instanceof Float64Array)
  );
}

// =============================================================================
// EmptyRegion & FullRegion
// =============================================================================

/**
 * Create an empty geometric region in `R^dim`, matching Mathematica `EmptyRegion[dim]`.
 *
 * @param dim - Embedding dimension (`integer >= 1`)
 * @returns Resulting {@link EmptyRegionObject}
 */
export function emptyRegion(dim: number): EmptyRegionObject {
  const d = assertIntRange('emptyRegion', 'dim', dim, 1);
  return {
    _type: 'Region',
    kind: 'empty',
    embeddingDimension: d,
    regionDimension: -Infinity,
    bounded: true,
    convex: true,
    constant: true,
    contains(point: readonly number[]): boolean {
      toPoint('emptyRegion.contains', point, d);
      return false;
    },
    bounds(): [number, number][] {
      return [];
    },
    measure(): number {
      return 0;
    },
  };
}

/**
 * Create the full Euclidean space `R^dim`, matching Mathematica `FullRegion[dim]`.
 *
 * @param dim - Embedding dimension (`integer >= 1`)
 * @returns Resulting {@link FullRegionObject}
 */
export function fullRegion(dim: number): FullRegionObject {
  const d = assertIntRange('fullRegion', 'dim', dim, 1);
  return {
    _type: 'Region',
    kind: 'full',
    embeddingDimension: d,
    regionDimension: d,
    bounded: false,
    convex: true,
    constant: true,
    contains(point: readonly number[]): boolean {
      toPoint('fullRegion.contains', point, d);
      return true;
    },
    bounds(): [number, number][] {
      return Array.from({ length: d }, (): [number, number] => [-Infinity, Infinity]);
    },
    measure(): number {
      return Infinity;
    },
  };
}

// =============================================================================
// AffineSpace, AffineHalfSpace, HalfPlane, Hyperplane, InfinitePlane
// =============================================================================

/**
 * Create an affine subspace matching Mathematica `AffineSpace[{p0, ..., pk}]`
 * or `AffineSpace[p, {v1, ..., vk}]`.
 *
 * @param pointsOrOrigin - Array of points `[p0, ..., pk]` or a single origin point `p`
 * @param directions - Optional direction vectors `[v1, ..., vk]` when first arg is `p`
 * @returns Resulting {@link AffineSpaceRegion}
 */
export function affineSpace(
  pointsOrOrigin: readonly number[] | readonly (readonly number[])[],
  directions?: readonly (readonly number[])[]
): AffineSpaceRegion {
  let origin: number[];
  let dirs: number[][];
  if (directions !== undefined) {
    origin = toPoint('affineSpace', pointsOrOrigin);
    dirs = toPoints('affineSpace', directions, origin.length);
  } else {
    const pts = toPoints('affineSpace', pointsOrOrigin);
    if (pts.length === 0) {
      throw new RangeError('affineSpace: expected at least one point');
    }
    origin = pts[0];
    dirs = pts.slice(1).map((q) => q.map((v, j) => v - origin[j]));
  }
  const d = origin.length;
  const basis = orthonormalBasis(dirs);
  const k = basis.length;

  return {
    _type: 'Region',
    kind: 'affineSpace',
    embeddingDimension: d,
    regionDimension: k,
    bounded: k === 0,
    convex: true,
    constant: true,
    origin,
    basis,
    contains(point: readonly number[]): boolean {
      const p = toPoint('affineSpace.contains', point, d);
      const diff = p.map((v, j) => v - origin[j]);
      const origNorm = vecNorm(diff);
      const rem = diff.slice();
      for (const u of basis) {
        const proj = vecDot(rem, u);
        for (let j = 0; j < d; j++) rem[j] -= proj * u[j];
      }
      return vecNorm(rem) <= 1e-9 * Math.max(1, origNorm);
    },
    bounds(): [number, number][] {
      return origin.map((c, j): [number, number] => {
        for (const u of basis) {
          if (Math.abs(u[j]) > 1e-12) return [-Infinity, Infinity];
        }
        return [c, c];
      });
    },
    measure(): number {
      return k === 0 ? 1 : Infinity;
    },
  };
}

/**
 * Create an affine half-space matching Mathematica `AffineHalfSpace[{p0, ..., pk}, w]`
 * or `AffineHalfSpace[p, {v1, ..., vk}, w]`.
 *
 * Represents `{ p + sum s_i v_i + t w : s_i in R, t >= 0 }`.
 *
 * @param pointsOrOrigin - Points `[p0, ..., pk]` on boundary or origin point `p`
 * @param directionsOrW - Extension ray `w` (2-arg form) or boundary directions `[v1, ..., vk]` (3-arg form)
 * @param w - Extension ray `w` (3-arg form)
 * @returns Resulting {@link AffineHalfSpaceRegion}
 */
export function affineHalfSpace(
  pointsOrOrigin: readonly number[] | readonly (readonly number[])[],
  directionsOrW: readonly number[] | readonly (readonly number[])[],
  w?: readonly number[]
): AffineHalfSpaceRegion {
  let origin: number[];
  let dirs: number[][];
  let ray: number[];

  if (w !== undefined) {
    origin = toPoint('affineHalfSpace', pointsOrOrigin);
    dirs = toPoints('affineHalfSpace', directionsOrW, origin.length);
    ray = toPoint('affineHalfSpace', w, origin.length);
  } else {
    const pts = toPoints('affineHalfSpace', pointsOrOrigin);
    if (pts.length === 0) {
      throw new RangeError('affineHalfSpace: expected at least one boundary point');
    }
    origin = pts[0];
    dirs = pts.slice(1).map((q) => q.map((v, j) => v - origin[j]));
    ray = toPoint('affineHalfSpace', directionsOrW, origin.length);
  }

  const d = origin.length;
  const basis = orthonormalBasis(dirs);
  const wPerp = ray.slice();
  for (const u of basis) {
    const proj = vecDot(wPerp, u);
    for (let j = 0; j < d; j++) wPerp[j] -= proj * u[j];
  }
  const wNorm = vecNorm(wPerp);
  if (wNorm <= 1e-12) {
    throw new RangeError(
      'affineHalfSpace: extension vector w must be linearly independent of boundary directions'
    );
  }
  const direction = wPerp.map((v) => v / wNorm);
  const regDim = basis.length + 1;

  return {
    _type: 'Region',
    kind: 'affineHalfSpace',
    embeddingDimension: d,
    regionDimension: regDim,
    bounded: false,
    convex: true,
    constant: true,
    origin,
    basis,
    direction,
    contains(point: readonly number[]): boolean {
      const p = toPoint('affineHalfSpace.contains', point, d);
      const diff = p.map((v, j) => v - origin[j]);
      const diffNorm = vecNorm(diff);
      const rem = diff.slice();
      for (const u of basis) {
        const proj = vecDot(rem, u);
        for (let j = 0; j < d; j++) rem[j] -= proj * u[j];
      }
      const t = vecDot(rem, direction);
      if (t < -1e-9 * Math.max(1, diffNorm)) return false;
      for (let j = 0; j < d; j++) rem[j] -= t * direction[j];
      return vecNorm(rem) <= 1e-9 * Math.max(1, diffNorm);
    },
    bounds(): [number, number][] {
      return origin.map((c, j): [number, number] => {
        for (const u of basis) {
          if (Math.abs(u[j]) > 1e-12) return [-Infinity, Infinity];
        }
        if (direction[j] > 1e-12) return [c, Infinity];
        if (direction[j] < -1e-12) return [-Infinity, c];
        return [c, c];
      });
    },
    measure(): number {
      return Infinity;
    },
  };
}

/**
 * Create a closed half-plane in 2-D or 3-D matching Mathematica `HalfPlane[{p1, p2}, w]`
 * or `HalfPlane[p, v, w]`.
 *
 * @param pOrPair - Pair of boundary points `[p1, p2]` or a single boundary point `p`
 * @param vOrW - Extension direction `w` (2-arg form) or boundary line direction `v` (3-arg form)
 * @param w - Extension direction `w` (3-arg form)
 * @returns Resulting {@link HalfPlaneRegion}
 */
export function halfPlane(
  pOrPair: readonly number[] | readonly [readonly number[], readonly number[]],
  vOrW: readonly number[],
  w?: readonly number[]
): HalfPlaneRegion {
  let origin: number[];
  let lineDir: number[];
  let extDir: number[];

  if (w !== undefined) {
    origin = toPoint('halfPlane', pOrPair);
    lineDir = toPoint('halfPlane', vOrW, origin.length);
    extDir = toPoint('halfPlane', w, origin.length);
  } else if (isPointList(pOrPair)) {
    const pts = toPoints('halfPlane', pOrPair);
    if (pts.length !== 2) {
      throw new RangeError(`halfPlane: expected 2 boundary points, got ${pts.length}`);
    }
    origin = pts[0];
    lineDir = pts[1].map((val, j) => val - origin[j]);
    extDir = toPoint('halfPlane', vOrW, origin.length);
  } else {
    throw new TypeError('halfPlane: expected HalfPlane([p1, p2], w) or HalfPlane(p, v, w)');
  }

  const d = origin.length;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`halfPlane: expected 2-D or 3-D coordinates, got ${d}-D`);
  }
  const lineNorm = vecNorm(lineDir);
  if (lineNorm <= 1e-12) {
    throw new RangeError('halfPlane: boundary line direction must be non-zero');
  }
  const uLine = lineDir.map((v) => v / lineNorm);
  const wProj = vecDot(extDir, uLine);
  const wPerp = extDir.map((v, j) => v - wProj * uLine[j]);
  const wNorm = vecNorm(wPerp);
  if (wNorm <= 1e-12) {
    throw new RangeError('halfPlane: extension direction w must not be parallel to boundary line');
  }
  const inwardNormal = wPerp.map((v) => v / wNorm);

  return {
    _type: 'Region',
    kind: 'halfPlane',
    embeddingDimension: d,
    regionDimension: 2,
    bounded: false,
    convex: true,
    constant: true,
    origin,
    lineDirection: uLine,
    inwardNormal,
    contains(point: readonly number[]): boolean {
      const p = toPoint('halfPlane.contains', point, d);
      const diff = p.map((v, j) => v - origin[j]);
      const diffNorm = vecNorm(diff);
      const s = vecDot(diff, uLine);
      const t = vecDot(diff, inwardNormal);
      if (t < -1e-9 * Math.max(1, diffNorm)) return false;
      if (d === 2) return true;
      let resSq = 0;
      for (let j = 0; j < 3; j++) {
        const rj = diff[j] - s * uLine[j] - t * inwardNormal[j];
        resSq += rj * rj;
      }
      return Math.sqrt(resSq) <= 1e-9 * Math.max(1, diffNorm);
    },
    bounds(): [number, number][] {
      return origin.map((c, j): [number, number] => {
        if (Math.abs(uLine[j]) > 1e-12) return [-Infinity, Infinity];
        if (inwardNormal[j] > 1e-12) return [c, Infinity];
        if (inwardNormal[j] < -1e-12) return [-Infinity, c];
        return [c, c];
      });
    },
    measure(): number {
      return Infinity;
    },
  };
}

/**
 * Create a hyperplane `{ x in R^d : normal · x == c }` or `{ x : normal · (x - p) == 0 }`,
 * matching Mathematica `Hyperplane[n, c]` and `Hyperplane[n, p]`.
 *
 * @param normal - Non-zero normal vector in `R^d`
 * @param offsetOrPoint - Optional scalar offset `c` (default `0`) or point `p` on the hyperplane
 * @returns Resulting {@link HyperplaneRegion}
 */
export function hyperplane(
  normal: readonly number[],
  offsetOrPoint?: number | readonly number[]
): HyperplaneRegion {
  const n = toPoint('hyperplane', normal);
  const d = n.length;
  const nNorm = vecNorm(n);
  if (nNorm <= 1e-12) {
    throw new RangeError('hyperplane: normal vector must be non-zero');
  }
  let offset = 0;
  if (typeof offsetOrPoint === 'number') {
    offset = assertRegionFiniteScalar('hyperplane', 'offset', offsetOrPoint);
  } else if (offsetOrPoint !== undefined) {
    const pt = toPoint('hyperplane', offsetOrPoint, d);
    offset = vecDot(n, pt);
  }
  const unitN = n.map((v) => v / nNorm);

  return {
    _type: 'Region',
    kind: 'hyperplane',
    embeddingDimension: d,
    regionDimension: d - 1,
    bounded: d === 1,
    convex: true,
    constant: true,
    normal: n,
    offset,
    contains(point: readonly number[]): boolean {
      const p = toPoint('hyperplane.contains', point, d);
      const residual = Math.abs(vecDot(n, p) - offset);
      return residual <= 1e-9 * nNorm * Math.max(1, vecNorm(p));
    },
    bounds(): [number, number][] {
      if (d === 1) {
        const val = offset / n[0];
        return [[val, val]];
      }
      return unitN.map((un, j): [number, number] => {
        if (Math.abs(un) > 1 - 1e-12) {
          const val = offset / n[j];
          return [val, val];
        }
        return [-Infinity, Infinity];
      });
    },
    measure(): number {
      return d === 1 ? 1 : Infinity;
    },
  };
}

/**
 * Create a 2-D infinite plane embedded in `R^d` (`d >= 2`), matching Mathematica
 * `InfinitePlane[{p1, p2, p3}]` or `InfinitePlane[p, {v1, v2}]`.
 *
 * @param pointsOrOrigin - Three non-collinear points `[p1, p2, p3]` or origin point `p`
 * @param directions - Optional pair of linearly independent direction vectors `[v1, v2]`
 * @returns Resulting {@link InfinitePlaneRegion}
 */
export function infinitePlane(
  pointsOrOrigin: readonly number[] | readonly (readonly number[])[],
  directions?: readonly [readonly number[], readonly number[]]
): InfinitePlaneRegion {
  let origin: number[];
  let dirs: number[][];
  if (directions !== undefined) {
    origin = toPoint('infinitePlane', pointsOrOrigin);
    dirs = toPoints('infinitePlane', directions, origin.length);
    if (dirs.length !== 2) {
      throw new RangeError(`infinitePlane: expected 2 direction vectors, got ${dirs.length}`);
    }
  } else {
    const pts = toPoints('infinitePlane', pointsOrOrigin);
    if (pts.length !== 3) {
      throw new RangeError(`infinitePlane: expected 3 points, got ${pts.length}`);
    }
    origin = pts[0];
    dirs = [pts[1].map((v, j) => v - origin[j]), pts[2].map((v, j) => v - origin[j])];
  }
  const d = origin.length;
  if (d < 2) {
    throw new RangeError(`infinitePlane: embedding dimension must be >= 2, got ${d}`);
  }
  const basis = orthonormalBasis(dirs);
  if (basis.length < 2) {
    throw new RangeError('infinitePlane: points or directions are collinear/degenerate');
  }
  const u1 = basis[0];
  const u2 = basis[1];
  let normal3: [number, number, number] | null = null;
  if (d === 3) {
    const c = cross3(u1, u2);
    const cn = vecNorm(c);
    normal3 = [c[0] / cn, c[1] / cn, c[2] / cn];
  }

  return {
    _type: 'Region',
    kind: 'infinitePlane',
    embeddingDimension: d,
    regionDimension: 2,
    bounded: false,
    convex: true,
    constant: true,
    origin,
    basis: [u1, u2],
    normal: normal3,
    contains(point: readonly number[]): boolean {
      const p = toPoint('infinitePlane.contains', point, d);
      const diff = p.map((v, j) => v - origin[j]);
      const diffNorm = vecNorm(diff);
      const s1 = vecDot(diff, u1);
      const s2 = vecDot(diff, u2);
      let resSq = 0;
      for (let j = 0; j < d; j++) {
        const rj = diff[j] - s1 * u1[j] - s2 * u2[j];
        resSq += rj * rj;
      }
      return Math.sqrt(resSq) <= 1e-9 * Math.max(1, diffNorm);
    },
    bounds(): [number, number][] {
      return origin.map((c, j): [number, number] => {
        if (Math.abs(u1[j]) <= 1e-12 && Math.abs(u2[j]) <= 1e-12) return [c, c];
        return [-Infinity, Infinity];
      });
    },
    measure(): number {
      return Infinity;
    },
  };
}

// =============================================================================
// Annulus & DiskSegment
// =============================================================================

/**
 * Create a 2-D circular annulus (or annular sector) matching Mathematica
 * `Annulus[{x, y}, {rInner, rOuter}, {theta1, theta2}]`.
 *
 * Defaults match Wolfram: `center = [0, 0]`, `radii = [0.5, 1]`, `angles = [0, 2*pi]`.
 *
 * @param center - Center `[cx, cy]` (default `[0, 0]`)
 * @param radii - `[rInner, rOuter]` or scalar `r` (equivalent to `[r / 2, r]`, default `[0.5, 1]`)
 * @param angles - Optional angular interval `[theta1, theta2]` in radians (default `[0, 2 * Math.PI]`)
 * @returns Resulting {@link AnnulusRegion}
 */
export function annulus(
  center: readonly number[] = [0, 0],
  radii: number | readonly [number, number] = [0.5, 1],
  angles: readonly [number, number] = [0, 2 * Math.PI]
): AnnulusRegion {
  const c = toPoint('annulus', center, 2);
  let r1: number;
  let r2: number;
  if (typeof radii === 'number') {
    const r = assertRegionFiniteScalar('annulus', 'radius', radii);
    if (r < 0) throw new RangeError(`annulus: radius must be >= 0, got ${r}`);
    r1 = r / 2;
    r2 = r;
  } else if (Array.isArray(radii) && radii.length === 2) {
    r1 = assertRegionFiniteScalar('annulus', 'rInner', radii[0]);
    r2 = assertRegionFiniteScalar('annulus', 'rOuter', radii[1]);
    if (r1 < 0 || r2 < r1) {
      throw new RangeError(`annulus: radii must satisfy 0 <= rInner <= rOuter, got [${r1}, ${r2}]`);
    }
  } else {
    throw new TypeError('annulus: radii must be a number or [rInner, rOuter]');
  }
  if (!Array.isArray(angles) || angles.length !== 2) {
    throw new TypeError('annulus: angles must be [theta1, theta2]');
  }
  const t1 = assertRegionFiniteScalar('annulus', 'theta1', angles[0]);
  const t2 = assertRegionFiniteScalar('annulus', 'theta2', angles[1]);
  const a0 = Math.min(t1, t2);
  const a1 = Math.max(t1, t2);
  const span = Math.min(2 * Math.PI, a1 - a0);
  const full = span >= 2 * Math.PI - 1e-12;
  const cx = c[0];
  const cy = c[1];

  const area = 0.5 * (r2 * r2 - r1 * r1) * span;
  const isConvex =
    (r1 === 0 && (full || span <= Math.PI + 1e-12)) || (r1 === r2 && span === 0) || r2 === 0;

  return {
    _type: 'Region',
    kind: 'annulus',
    embeddingDimension: 2,
    regionDimension: area > 0 ? 2 : r2 > r1 || (r2 > 0 && span > 0) ? 1 : 0,
    bounded: true,
    convex: isConvex,
    constant: true,
    center: [cx, cy],
    radii: [r1, r2],
    angles: [a0, a0 + span],
    contains(point: readonly number[]): boolean {
      const p = toPoint('annulus.contains', point, 2);
      const dx = p[0] - cx;
      const dy = p[1] - cy;
      const dist = Math.hypot(dx, dy);
      const tol = 1e-11 * Math.max(1, r2);
      if (dist < r1 - tol || dist > r2 + tol) return false;
      if (full || dist <= tol) return true;
      return angleInArc(Math.atan2(dy, dx), a0, span);
    },
    bounds(): [number, number][] {
      if (full) {
        return [
          [cx - r2, cx + r2],
          [cy - r2, cy + r2],
        ];
      }
      const angs = arcExtremaAngles(a0, a0 + span);
      let xMin = Infinity;
      let xMax = -Infinity;
      let yMin = Infinity;
      let yMax = -Infinity;
      for (const th of angs) {
        const ct = Math.cos(th);
        const st = Math.sin(th);
        for (const r of [r1, r2]) {
          const x = cx + r * ct;
          const y = cy + r * st;
          if (x < xMin) xMin = x;
          if (x > xMax) xMax = x;
          if (y < yMin) yMin = y;
          if (y > yMax) yMax = y;
        }
      }
      return [
        [xMin, xMax],
        [yMin, yMax],
      ];
    },
    measure(): number {
      return area;
    },
  };
}

/**
 * Create a 2-D circular or elliptical chord-bounded segment matching Mathematica
 * `DiskSegment[{x, y}, r, {theta1, theta2}]` or `DiskSegment[{x, y}, {rx, ry}, {theta1, theta2}]`.
 *
 * Represents the convex region bounded by the arc from `theta1` to `theta2` and the
 * straight chord joining its endpoints. Area is `0.5 * rx * ry * (deltaTheta - sin(deltaTheta))`.
 *
 * @param center - Center `[cx, cy]` (default `[0, 0]`)
 * @param radii - Scalar radius `r` or ellipse semi-axes `[rx, ry]` (default `[1, 1]`)
 * @param angles - Angular interval `[theta1, theta2]` in radians (default `[0, Math.PI / 2]`)
 * @returns Resulting {@link DiskSegmentRegion}
 */
export function diskSegment(
  center: readonly number[] = [0, 0],
  radii: number | readonly [number, number] = [1, 1],
  angles: readonly [number, number] = [0, Math.PI / 2]
): DiskSegmentRegion {
  const c = toPoint('diskSegment', center, 2);
  let rx: number;
  let ry: number;
  if (typeof radii === 'number') {
    const r = assertRegionFiniteScalar('diskSegment', 'radius', radii);
    if (r < 0) throw new RangeError(`diskSegment: radius must be >= 0, got ${r}`);
    rx = r;
    ry = r;
  } else if (Array.isArray(radii) && radii.length === 2) {
    rx = assertRegionFiniteScalar('diskSegment', 'rx', radii[0]);
    ry = assertRegionFiniteScalar('diskSegment', 'ry', radii[1]);
    if (rx < 0 || ry < 0) {
      throw new RangeError(`diskSegment: radii must be >= 0, got [${rx}, ${ry}]`);
    }
  } else {
    throw new TypeError('diskSegment: radii must be a number or [rx, ry]');
  }
  if (!Array.isArray(angles) || angles.length !== 2) {
    throw new TypeError('diskSegment: angles must be [theta1, theta2]');
  }
  const t1 = assertRegionFiniteScalar('diskSegment', 'theta1', angles[0]);
  const t2 = assertRegionFiniteScalar('diskSegment', 'theta2', angles[1]);
  const a0 = Math.min(t1, t2);
  const a1 = Math.max(t1, t2);
  const span = Math.min(2 * Math.PI, a1 - a0);
  const full = span >= 2 * Math.PI - 1e-12;
  const cx = c[0];
  const cy = c[1];

  const area = 0.5 * rx * ry * (span - Math.sin(span));
  const mid = a0 + 0.5 * span;
  const nx = Math.cos(mid);
  const ny = Math.sin(mid);
  const cosHalf = Math.cos(0.5 * span);

  return {
    _type: 'Region',
    kind: 'diskSegment',
    embeddingDimension: 2,
    regionDimension: area > 0 ? 2 : rx > 0 || ry > 0 ? (span > 0 ? 1 : 0) : 0,
    bounded: true,
    convex: true,
    constant: true,
    center: [cx, cy],
    radii: [rx, ry],
    angles: [a0, a0 + span],
    contains(point: readonly number[]): boolean {
      const p = toPoint('diskSegment.contains', point, 2);
      const dx = p[0] - cx;
      const dy = p[1] - cy;
      if (rx === 0 && ry === 0) return Math.hypot(dx, dy) <= 1e-12;
      const ux = rx > 0 ? dx / rx : Math.abs(dx) <= 1e-12 ? 0 : Infinity;
      const uy = ry > 0 ? dy / ry : Math.abs(dy) <= 1e-12 ? 0 : Infinity;
      const rSq = ux * ux + uy * uy;
      if (rSq > 1 + 1e-11) return false;
      if (full) return true;
      return nx * ux + ny * uy >= cosHalf - 1e-11;
    },
    bounds(): [number, number][] {
      if (full) {
        return [
          [cx - rx, cx + rx],
          [cy - ry, cy + ry],
        ];
      }
      const angs = arcExtremaAngles(a0, a0 + span);
      let xMin = Infinity;
      let xMax = -Infinity;
      let yMin = Infinity;
      let yMax = -Infinity;
      for (const th of angs) {
        const x = cx + rx * Math.cos(th);
        const y = cy + ry * Math.sin(th);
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
      return area;
    },
  };
}

// =============================================================================
// Cuboid, Cylinder, Cone, Ellipsoid, FilledTorus
// =============================================================================

/**
 * Create an axis-aligned `d`-dimensional cuboid `[pMin, pMax]`, matching Mathematica
 * `Cuboid[]`, `Cuboid[pMin]`, or `Cuboid[pMin, pMax]`.
 *
 * @param pMin - Lower corner (default `[0, 0, 0]`)
 * @param pMax - Upper corner (default `pMin.map(v => v + 1)`)
 * @returns Resulting {@link CuboidRegion}
 */
export function cuboid(
  pMin: readonly number[] = [0, 0, 0],
  pMax?: readonly number[]
): CuboidRegion {
  const lo = toPoint('cuboid', pMin);
  const d = lo.length;
  const hi = pMax !== undefined ? toPoint('cuboid', pMax, d) : lo.map((v) => v + 1);
  let regDim = 0;
  let vol = 1;
  for (let i = 0; i < d; i++) {
    if (hi[i] < lo[i]) {
      throw new RangeError(`cuboid: pMax[${i}] (${hi[i]}) must be >= pMin[${i}] (${lo[i]})`);
    }
    const len = hi[i] - lo[i];
    if (len > 0) {
      regDim++;
      vol *= len;
    }
  }
  return {
    _type: 'Region',
    kind: 'cuboid',
    embeddingDimension: d,
    regionDimension: regDim,
    bounded: true,
    convex: true,
    constant: true,
    min: lo,
    max: hi,
    contains(point: readonly number[]): boolean {
      const p = toPoint('cuboid.contains', point, d);
      for (let i = 0; i < d; i++) {
        const tol = 1e-12 * Math.max(1, Math.abs(lo[i]), Math.abs(hi[i]));
        if (p[i] < lo[i] - tol || p[i] > hi[i] + tol) return false;
      }
      return true;
    },
    bounds(): [number, number][] {
      return lo.map((v, i): [number, number] => [v, hi[i]]);
    },
    measure(): number {
      return vol;
    },
  };
}

/**
 * Create a 3-D solid circular cylinder matching Mathematica `Cylinder[{{x1, y1, z1}, {x2, y2, z2}}, r]`.
 *
 * Defaults match Wolfram: `endpoints = [[0, 0, -1], [0, 0, 1]]`, `radius = 1`.
 *
 * @param endpoints - Axis endpoints `[p1, p2]` in 3-D
 * @param radius - Cylinder radius `r >= 0` (default `1`)
 * @returns Resulting {@link CylinderRegion}
 */
export function cylinder(
  endpoints: readonly [readonly number[], readonly number[]] = [
    [0, 0, -1],
    [0, 0, 1],
  ],
  radius: number = 1
): CylinderRegion {
  const pts = toPoints('cylinder', endpoints, 3);
  if (pts.length !== 2) {
    throw new RangeError(`cylinder: expected 2 endpoints, got ${pts.length}`);
  }
  const r = assertRegionFiniteScalar('cylinder', 'radius', radius);
  if (r < 0) throw new RangeError(`cylinder: radius must be >= 0, got ${r}`);
  const p1: [number, number, number] = [pts[0][0], pts[0][1], pts[0][2]];
  const p2: [number, number, number] = [pts[1][0], pts[1][1], pts[1][2]];
  const ax = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
  const h = vecNorm(ax);
  const u = h > 0 ? [ax[0] / h, ax[1] / h, ax[2] / h] : [0, 0, 1];
  const regDim = h > 0 && r > 0 ? 3 : h === 0 && r > 0 ? 2 : h > 0 && r === 0 ? 1 : 0;
  const vol =
    h > 0 && r > 0 ? Math.PI * r * r * h : h === 0 && r > 0 ? Math.PI * r * r : h > 0 ? h : 1;

  return {
    _type: 'Region',
    kind: 'cylinder',
    embeddingDimension: 3,
    regionDimension: regDim,
    bounded: true,
    convex: true,
    constant: true,
    endpoints: [p1, p2],
    radius: r,
    height: h,
    contains(point: readonly number[]): boolean {
      const p = toPoint('cylinder.contains', point, 3);
      const dx = p[0] - p1[0];
      const dy = p[1] - p1[1];
      const dz = p[2] - p1[2];
      const t = dx * u[0] + dy * u[1] + dz * u[2];
      const tol = 1e-11 * Math.max(1, h, r);
      if (t < -tol || t > h + tol) return false;
      const rx = dx - t * u[0];
      const ry = dy - t * u[1];
      const rz = dz - t * u[2];
      return Math.hypot(rx, ry, rz) <= r + tol;
    },
    bounds(): [number, number][] {
      const out: [number, number][] = [];
      for (let j = 0; j < 3; j++) {
        const ext = r * Math.sqrt(Math.max(0, 1 - u[j] * u[j]));
        out.push([Math.min(p1[j], p2[j]) - ext, Math.max(p1[j], p2[j]) + ext]);
      }
      return out;
    },
    measure(): number {
      return vol;
    },
  };
}

/**
 * Create a 3-D solid right circular cone matching Mathematica `Cone[{{x1, y1, z1}, {x2, y2, z2}}, r]`,
 * with base disk centered at `p1` of radius `r` and apex at `p2`.
 *
 * Defaults match Wolfram: `endpoints = [[0, 0, -1], [0, 0, 1]]`, `radius = 1`.
 *
 * @param endpoints - `[baseCenter, apex]` in 3-D
 * @param radius - Base radius `r >= 0` (default `1`)
 * @returns Resulting {@link ConeRegion}
 */
export function cone(
  endpoints: readonly [readonly number[], readonly number[]] = [
    [0, 0, -1],
    [0, 0, 1],
  ],
  radius: number = 1
): ConeRegion {
  const pts = toPoints('cone', endpoints, 3);
  if (pts.length !== 2) {
    throw new RangeError(`cone: expected 2 endpoints [base, apex], got ${pts.length}`);
  }
  const r = assertRegionFiniteScalar('cone', 'radius', radius);
  if (r < 0) throw new RangeError(`cone: radius must be >= 0, got ${r}`);
  const p1: [number, number, number] = [pts[0][0], pts[0][1], pts[0][2]];
  const p2: [number, number, number] = [pts[1][0], pts[1][1], pts[1][2]];
  const ax = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
  const h = vecNorm(ax);
  const u = h > 0 ? [ax[0] / h, ax[1] / h, ax[2] / h] : [0, 0, 1];
  const regDim = h > 0 && r > 0 ? 3 : h === 0 && r > 0 ? 2 : h > 0 && r === 0 ? 1 : 0;
  const vol =
    h > 0 && r > 0 ? (Math.PI * r * r * h) / 3 : h === 0 && r > 0 ? Math.PI * r * r : h > 0 ? h : 1;

  return {
    _type: 'Region',
    kind: 'cone',
    embeddingDimension: 3,
    regionDimension: regDim,
    bounded: true,
    convex: true,
    constant: true,
    endpoints: [p1, p2],
    radius: r,
    height: h,
    contains(point: readonly number[]): boolean {
      const p = toPoint('cone.contains', point, 3);
      const dx = p[0] - p1[0];
      const dy = p[1] - p1[1];
      const dz = p[2] - p1[2];
      const t = dx * u[0] + dy * u[1] + dz * u[2];
      const tol = 1e-11 * Math.max(1, h, r);
      if (t < -tol || t > h + tol) return false;
      const frac = h > 0 ? Math.max(0, Math.min(1, t / h)) : 0;
      const localR = r * (1 - frac);
      const rx = dx - t * u[0];
      const ry = dy - t * u[1];
      const rz = dz - t * u[2];
      return Math.hypot(rx, ry, rz) <= localR + tol;
    },
    bounds(): [number, number][] {
      const out: [number, number][] = [];
      for (let j = 0; j < 3; j++) {
        const ext = r * Math.sqrt(Math.max(0, 1 - u[j] * u[j]));
        out.push([Math.min(p1[j] - ext, p2[j]), Math.max(p1[j] + ext, p2[j])]);
      }
      return out;
    },
    measure(): number {
      return vol;
    },
  };
}

/**
 * Create a `d`-dimensional filled ellipsoid matching Mathematica `Ellipsoid[center, {r1, ..., rd}]`
 * (axis-aligned semi-axes) or `Ellipsoid[center, Sigma]` (symmetric positive-definite shape matrix
 * defining `{ x : (x - center)^T Sigma^{-1} (x - center) <= 1 }`).
 *
 * @param center - Center point in `R^d`
 * @param semiAxesOrMatrix - Semi-axis lengths `[r1, ..., rd]` or `d x d` SPD shape matrix `Sigma`
 * @returns Resulting {@link EllipsoidRegion}
 */
export function ellipsoid(
  center: readonly number[],
  semiAxesOrMatrix: readonly number[] | readonly (readonly number[])[]
): EllipsoidRegion {
  const c = toPoint('ellipsoid', center);
  const d = c.length;

  if (!Array.isArray(semiAxesOrMatrix) || semiAxesOrMatrix.length !== d) {
    throw new RangeError(`ellipsoid: expected ${d} semi-axes or a ${d}x${d} shape matrix`);
  }

  if (typeof semiAxesOrMatrix[0] === 'number') {
    const axes: number[] = [];
    let prod = 1;
    for (let i = 0; i < d; i++) {
      const r = assertRegionFiniteScalar('ellipsoid', `semiAxes[${i}]`, semiAxesOrMatrix[i]);
      if (r <= 0) throw new RangeError(`ellipsoid: semi-axes must be > 0, got ${r}`);
      axes.push(r);
      prod *= r;
    }
    const shapeMatrix: number[][] = Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (_, j) => (i === j ? axes[i] * axes[i] : 0))
    );
    const vol = regionUnitBallVolume(d) * prod;
    return {
      _type: 'Region',
      kind: 'ellipsoid',
      embeddingDimension: d,
      regionDimension: d,
      bounded: true,
      convex: true,
      constant: true,
      center: c,
      semiAxes: axes,
      shapeMatrix,
      contains(point: readonly number[]): boolean {
        const p = toPoint('ellipsoid.contains', point, d);
        let q = 0;
        for (let i = 0; i < d; i++) {
          const u = (p[i] - c[i]) / axes[i];
          q += u * u;
        }
        return q <= 1 + 1e-11;
      },
      bounds(): [number, number][] {
        return c.map((ci, i): [number, number] => [ci - axes[i], ci + axes[i]]);
      },
      measure(): number {
        return vol;
      },
    };
  }

  // General SPD shape matrix Sigma
  const Sigma: number[][] = [];
  for (let i = 0; i < d; i++) {
    const row = semiAxesOrMatrix[i];
    if (!Array.isArray(row) || row.length !== d) {
      throw new RangeError(`ellipsoid: shape matrix must be ${d}x${d}`);
    }
    Sigma.push(row.map((v, j) => assertRegionFiniteScalar('ellipsoid', `Sigma[${i}][${j}]`, v)));
  }
  for (let i = 0; i < d; i++) {
    for (let j = i + 1; j < d; j++) {
      const tol = 1e-9 * Math.max(1, Math.abs(Sigma[i][j]), Math.abs(Sigma[j][i]));
      if (Math.abs(Sigma[i][j] - Sigma[j][i]) > tol) {
        throw new RangeError('ellipsoid: shape matrix must be symmetric');
      }
      const avg = 0.5 * (Sigma[i][j] + Sigma[j][i]);
      Sigma[i][j] = avg;
      Sigma[j][i] = avg;
    }
  }
  const L = choleskyDecompose(Sigma);
  if (L === null) {
    throw new RangeError('ellipsoid: shape matrix must be symmetric positive definite');
  }
  let detSqrt = 1;
  for (let i = 0; i < d; i++) detSqrt *= L[i][i];
  const vol = regionUnitBallVolume(d) * detSqrt;

  return {
    _type: 'Region',
    kind: 'ellipsoid',
    embeddingDimension: d,
    regionDimension: d,
    bounded: true,
    convex: true,
    constant: true,
    center: c,
    semiAxes: null,
    shapeMatrix: Sigma,
    contains(point: readonly number[]): boolean {
      const p = toPoint('ellipsoid.contains', point, d);
      const diff = p.map((v, i) => v - c[i]);
      const y = forwardSubst(L, diff);
      return vecDot(y, y) <= 1 + 1e-11;
    },
    bounds(): [number, number][] {
      return c.map((ci, i): [number, number] => {
        const ext = Math.sqrt(Sigma[i][i]);
        return [ci - ext, ci + ext];
      });
    },
    measure(): number {
      return vol;
    },
  };
}

/**
 * Create a 3-D solid torus centered at `[cx, cy, cz]` with inner (hole) radius `rInner`
 * and outer radius `rOuter`, matching Mathematica `FilledTorus[{x, y, z}, {rInner, rOuter}]`.
 *
 * Major radius is `R = (rInner + rOuter) / 2`, minor tube radius is `r = (rOuter - rInner) / 2`,
 * and exact volume is `2 * pi^2 * R * r^2`. Defaults match Wolfram: `[0, 0, 0]`, `[0.5, 1]`.
 *
 * @param center - 3-D center `[cx, cy, cz]` (default `[0, 0, 0]`)
 * @param radii - `[rInner, rOuter]` or scalar `r` (equivalent to `[r / 2, r]`, default `[0.5, 1]`)
 * @returns Resulting {@link FilledTorusRegion}
 */
export function filledTorus(
  center: readonly number[] = [0, 0, 0],
  radii: number | readonly [number, number] = [0.5, 1]
): FilledTorusRegion {
  const c = toPoint('filledTorus', center, 3);
  let r1: number;
  let r2: number;
  if (typeof radii === 'number') {
    const r = assertRegionFiniteScalar('filledTorus', 'radius', radii);
    if (r < 0) throw new RangeError(`filledTorus: radius must be >= 0, got ${r}`);
    r1 = r / 2;
    r2 = r;
  } else if (Array.isArray(radii) && radii.length === 2) {
    r1 = assertRegionFiniteScalar('filledTorus', 'rInner', radii[0]);
    r2 = assertRegionFiniteScalar('filledTorus', 'rOuter', radii[1]);
    if (r1 < 0 || r2 < r1) {
      throw new RangeError(
        `filledTorus: radii must satisfy 0 <= rInner <= rOuter, got [${r1}, ${r2}]`
      );
    }
  } else {
    throw new TypeError('filledTorus: radii must be a number or [rInner, rOuter]');
  }
  const cx = c[0];
  const cy = c[1];
  const cz = c[2];
  const majorR = 0.5 * (r1 + r2);
  const minorR = 0.5 * (r2 - r1);
  const vol = 2 * Math.PI * Math.PI * majorR * minorR * minorR;

  return {
    _type: 'Region',
    kind: 'filledTorus',
    embeddingDimension: 3,
    regionDimension: minorR > 0 ? 3 : majorR > 0 ? 1 : 0,
    bounded: true,
    convex: r1 === 0 && r2 === 0,
    constant: true,
    center: [cx, cy, cz],
    radii: [r1, r2],
    majorRadius: majorR,
    minorRadius: minorR,
    contains(point: readonly number[]): boolean {
      const p = toPoint('filledTorus.contains', point, 3);
      const rho = Math.hypot(p[0] - cx, p[1] - cy);
      const dz = p[2] - cz;
      const dTube = Math.hypot(rho - majorR, dz);
      return dTube <= minorR + 1e-11 * Math.max(1, r2);
    },
    bounds(): [number, number][] {
      return [
        [cx - r2, cx + r2],
        [cy - r2, cy + r2],
        [cz - minorR, cz + minorR],
      ];
    },
    measure(): number {
      return vol;
    },
  };
}

// =============================================================================
// ConicHullRegion
// =============================================================================

/**
 * Create a polyhedral conic hull region matching Mathematica `ConicHullRegion`:
 * - `conicHullRegion([p0, ..., pm])`: affine hull of points
 * - `conicHullRegion([p0, ..., pm], [w1, ..., wn])`: affine hull + conic hull of rays `w_j`
 * - `conicHullRegion(p, [v1, ..., vm], [w1, ..., wn])`: `p + span(v_i) + cone(w_j)`
 *
 * @param pointsOrOrigin - Points `[p0, ..., pm]` or apex point `p`
 * @param dirsOrRays - Optional ray vectors (2-arg) or affine direction vectors (3-arg)
 * @param rays - Optional conic ray vectors (3-arg form)
 * @returns Resulting {@link ConicHullRegionObject}
 */
export function conicHullRegion(
  pointsOrOrigin: readonly number[] | readonly (readonly number[])[],
  dirsOrRays?: readonly (readonly number[])[],
  rays?: readonly (readonly number[])[]
): ConicHullRegionObject {
  let origin: number[];
  let affineDirs: number[][];
  let conicRays: number[][];

  if (rays !== undefined) {
    origin = toPoint('conicHullRegion', pointsOrOrigin);
    affineDirs = toPoints('conicHullRegion', dirsOrRays ?? [], origin.length);
    conicRays = toPoints('conicHullRegion', rays, origin.length);
  } else if (isPointList(pointsOrOrigin)) {
    const pts = toPoints('conicHullRegion', pointsOrOrigin);
    if (pts.length === 0) {
      throw new RangeError('conicHullRegion: expected at least one point');
    }
    origin = pts[0];
    affineDirs = pts.slice(1).map((q) => q.map((v, j) => v - origin[j]));
    conicRays =
      dirsOrRays !== undefined ? toPoints('conicHullRegion', dirsOrRays, origin.length) : [];
  } else {
    origin = toPoint('conicHullRegion', pointsOrOrigin);
    affineDirs = [];
    conicRays =
      dirsOrRays !== undefined ? toPoints('conicHullRegion', dirsOrRays, origin.length) : [];
  }

  const d = origin.length;
  const affineBasis = orthonormalBasis(affineDirs);
  // Project rays orthogonal to affineBasis for membership testing
  const perpRays: number[][] = [];
  for (const w of conicRays) {
    const wp = w.slice();
    for (const u of affineBasis) {
      const proj = vecDot(wp, u);
      for (let j = 0; j < d; j++) wp[j] -= proj * u[j];
    }
    const nrm = vecNorm(wp);
    if (nrm > 1e-12) {
      perpRays.push(wp.map((v) => v / nrm));
    }
  }
  const totalBasis = orthonormalBasis([...affineBasis, ...perpRays]);
  const regDim = totalBasis.length;
  const isBounded = affineBasis.length === 0 && perpRays.length === 0;

  return {
    _type: 'Region',
    kind: 'conicHull',
    embeddingDimension: d,
    regionDimension: regDim,
    bounded: isBounded,
    convex: true,
    constant: true,
    origin,
    affineBasis,
    rays: conicRays,
    contains(point: readonly number[]): boolean {
      const p = toPoint('conicHullRegion.contains', point, d);
      const diff = p.map((v, j) => v - origin[j]);
      const diffNorm = vecNorm(diff);
      const rem = diff.slice();
      for (const u of affineBasis) {
        const proj = vecDot(rem, u);
        for (let j = 0; j < d; j++) rem[j] -= proj * u[j];
      }
      const res = nnlsResidual(perpRays, rem);
      return res <= 1e-8 * Math.max(1, diffNorm);
    },
    bounds(): [number, number][] {
      return origin.map((c, j): [number, number] => {
        for (const u of affineBasis) {
          if (Math.abs(u[j]) > 1e-12) return [-Infinity, Infinity];
        }
        let hasPos = false;
        let hasNeg = false;
        for (const w of conicRays) {
          if (w[j] > 1e-12) hasPos = true;
          if (w[j] < -1e-12) hasNeg = true;
        }
        if (hasPos && hasNeg) return [-Infinity, Infinity];
        if (hasPos) return [c, Infinity];
        if (hasNeg) return [-Infinity, c];
        return [c, c];
      });
    },
    measure(): number {
      return isBounded ? 1 : Infinity;
    },
  };
}

// =============================================================================
// CSGRegion, CSGRegionQ, CSGRegionTree
// =============================================================================

const VALID_CSG_OPS = new Set<CSGOperation>([
  'Union',
  'Intersection',
  'Difference',
  'SymmetricDifference',
]);

/** Deterministic midpoint quadrature estimate for bounded CSG regions (1-D / 2-D / 3-D). */
function estimateBoundedMeasure(reg: GeometricRegionSpec): number {
  const b = reg.bounds();
  if (b.length === 0) return 0;
  const d = b.length;
  for (const [lo, hi] of b) {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return Infinity;
    if (hi <= lo) return 0;
  }
  const nPerAxis = d === 1 ? 4096 : d === 2 ? 128 : d === 3 ? 32 : 8;
  let cellVol = 1;
  const steps: number[] = [];
  for (let i = 0; i < d; i++) {
    const h = (b[i][1] - b[i][0]) / nPerAxis;
    steps.push(h);
    cellVol *= h;
  }
  let inside = 0;
  const pt = new Array<number>(d).fill(0);
  const recurse = (axis: number): void => {
    if (axis === d) {
      if (reg.contains(pt)) inside++;
      return;
    }
    const lo = b[axis][0];
    const h = steps[axis];
    for (let k = 0; k < nPerAxis; k++) {
      pt[axis] = lo + (k + 0.5) * h;
      recurse(axis + 1);
    }
  };
  recurse(0);
  return inside * cellVol;
}

/**
 * Construct a Constructive Solid Geometry (CSG) Boolean combination of regions,
 * matching Mathematica `CSGRegion[op, {r1, r2, ...}]`.
 *
 * Supported operations: `'Union'`, `'Intersection'`, `'Difference'`, `'SymmetricDifference'`.
 *
 * @param operation - CSG Boolean operation
 * @param regions - Non-empty array of {@link Region} objects sharing one embedding dimension
 * @returns Resulting {@link CSGRegionObject}
 */
export function csgRegion(
  operation: CSGOperation,
  regions: readonly GeometricRegionSpec[]
): CSGRegionObject {
  if (typeof operation !== 'string' || !VALID_CSG_OPS.has(operation)) {
    throw new RangeError(
      `csgRegion: operation must be 'Union', 'Intersection', 'Difference', or 'SymmetricDifference', got '${String(operation)}'`
    );
  }
  if (!Array.isArray(regions) || regions.length === 0) {
    throw new RangeError('csgRegion: expected a non-empty array of Region objects');
  }
  for (let i = 0; i < regions.length; i++) {
    if (!isRegion(regions[i])) {
      throw new TypeError(`csgRegion: element at index ${i} is not a Region`);
    }
  }
  const d = regions[0].embeddingDimension;
  for (let i = 1; i < regions.length; i++) {
    if (regions[i].embeddingDimension !== d) {
      throw new RangeError(
        `csgRegion: all regions must share embedding dimension ${d}, got ${regions[i].embeddingDimension}`
      );
    }
  }

  const children = regions.slice();
  const isBounded =
    operation === 'Intersection'
      ? children.some((c) => c.bounded)
      : operation === 'Difference'
        ? children[0].bounded
        : children.every((c) => c.bounded);
  const isConvex =
    children.length === 1
      ? children[0].convex
      : operation === 'Intersection'
        ? children.every((c) => c.convex)
        : false;
  const isConstant = children.every((c) => c.constant);
  const regDim = Math.max(...children.map((c) => c.regionDimension));

  const computeBounds = (): [number, number][] => {
    if (operation === 'Difference') return children[0].bounds();
    if (operation === 'Intersection') {
      const out: [number, number][] = Array.from({ length: d }, (): [number, number] => [
        -Infinity,
        Infinity,
      ]);
      for (const ch of children) {
        const cb = ch.bounds();
        if (cb.length === 0) return [];
        for (let i = 0; i < d; i++) {
          out[i][0] = Math.max(out[i][0], cb[i][0]);
          out[i][1] = Math.min(out[i][1], cb[i][1]);
          if (out[i][0] > out[i][1]) return [];
        }
      }
      return out;
    }
    // Union or SymmetricDifference
    const nonEmpty = children.map((c) => c.bounds()).filter((b) => b.length === d);
    if (nonEmpty.length === 0) return [];
    return Array.from({ length: d }, (_, i): [number, number] => [
      Math.min(...nonEmpty.map((b) => b[i][0])),
      Math.max(...nonEmpty.map((b) => b[i][1])),
    ]);
  };

  const csg: CSGRegionObject = {
    _type: 'Region',
    kind: 'csg',
    embeddingDimension: d,
    regionDimension: regDim,
    bounded: isBounded,
    convex: isConvex,
    constant: isConstant,
    operation,
    children,
    contains(point: readonly number[]): boolean {
      const p = toPoint('csgRegion.contains', point, d);
      if (operation === 'Union') return children.some((c) => c.contains(p));
      if (operation === 'Intersection') return children.every((c) => c.contains(p));
      if (operation === 'Difference') {
        if (!children[0].contains(p)) return false;
        for (let i = 1; i < children.length; i++) {
          if (children[i].contains(p)) return false;
        }
        return true;
      }
      let count = 0;
      for (const c of children) {
        if (c.contains(p)) count++;
      }
      return count % 2 === 1;
    },
    bounds: computeBounds,
    measure(): number {
      if (!isBounded) return Infinity;
      if (children.length === 1) return children[0].measure();
      return estimateBoundedMeasure(csg);
    },
  };
  return csg;
}

/**
 * Test whether a value is a valid {@link CSGRegionObject}, matching Mathematica `CSGRegionQ[expr]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a `CSGRegionObject`, `false` otherwise
 */
export function csgRegionQ(val: unknown): val is CSGRegionObject {
  return isRegion(val) && val.kind === 'csg';
}

/**
 * Extract the expression tree of a {@link CSGRegionObject} (or any {@link Region} as a leaf),
 * matching Mathematica `CSGRegionTree[reg]`.
 *
 * @param reg - CSG or primitive {@link Region}
 * @returns Resulting {@link CSGTreeNode} with `{ op, region, children, depth, nodeCount, leafCount }`
 */
export function csgRegionTree(reg: GeometricRegionSpec): CSGTreeNode {
  if (!isRegion(reg)) {
    throw new TypeError('csgRegionTree: expected a Region');
  }
  if (!csgRegionQ(reg)) {
    return {
      op: reg.kind,
      region: reg,
      children: [],
      depth: 0,
      nodeCount: 1,
      leafCount: 1,
    };
  }
  const childNodes = reg.children.map((ch) => csgRegionTree(ch));
  const depth = childNodes.length === 0 ? 0 : 1 + Math.max(...childNodes.map((n) => n.depth));
  const nodeCount = 1 + childNodes.reduce((s, n) => s + n.nodeCount, 0);
  const leafCount = childNodes.reduce((s, n) => s + n.leafCount, 0);
  return {
    op: reg.operation,
    region: reg,
    children: childNodes,
    depth,
    nodeCount,
    leafCount,
  };
}

// =============================================================================
// Region Predicates (BoundedRegionQ, ConstantRegionQ, ConvexRegionQ, BoundaryMeshRegionQ)
// =============================================================================

/**
 * Test whether a value is a bounded {@link Region}, matching Mathematica `BoundedRegionQ[reg]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a bounded region, `false` otherwise
 */
export function boundedRegionQ(val: unknown): boolean {
  return isRegion(val) && val.bounded;
}

/**
 * Test whether a value is a constant (fully concrete numeric) {@link Region},
 * matching Mathematica `ConstantRegionQ[reg]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a constant region, `false` otherwise
 */
export function constantRegionQ(val: unknown): boolean {
  return isRegion(val) && val.constant;
}

/**
 * Test whether a value is a convex {@link Region}, matching Mathematica `ConvexRegionQ[reg]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a convex region, `false` otherwise
 */
export function convexRegionQ(val: unknown): boolean {
  return isRegion(val) && val.convex;
}

/**
 * Test whether a value is a {@link BoundaryMeshRegion}, matching Mathematica `BoundaryMeshRegionQ[reg]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a boundary mesh region, `false` otherwise
 */
export function boundaryMeshRegionQ(val: unknown): boolean {
  return isRegion(val) && val.kind === 'boundaryMesh';
}

// =============================================================================
// CanonicalizeRegion
// =============================================================================

/** Deduplicate identical vertices and drop empty cell dimension entries in a MeshRegion. */
function canonicalizeMesh(mesh: DiscreteMeshRegionObject): DiscreteMeshRegionObject {
  const newVerts: number[][] = [];
  const remap = new Array<number>(mesh.vertices.length).fill(-1);
  for (let i = 0; i < mesh.vertices.length; i++) {
    const v = mesh.vertices[i];
    let found = -1;
    for (let j = 0; j < newVerts.length; j++) {
      if (vecDist(v, newVerts[j]) <= 1e-12) {
        found = j;
        break;
      }
    }
    if (found >= 0) {
      remap[i] = found;
    } else {
      remap[i] = newVerts.length;
      newVerts.push(v.slice());
    }
  }
  const newCells: MeshCells = {};
  for (const dim of [0, 1, 2, 3] as const) {
    const list = mesh.cells[dim];
    if (!list || list.length === 0) continue;
    const seen = new Set<string>();
    const cleaned: number[][] = [];
    for (const cell of list) {
      const mapped = cell.map((idx) => remap[idx]);
      if (dim >= 1 && new Set(mapped).size <= 1) continue;
      const key = mapped
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      if (!seen.has(key)) {
        seen.add(key);
        cleaned.push(mapped);
      }
    }
    if (cleaned.length > 0) newCells[dim] = cleaned;
  }
  return createMeshRegion(newVerts, newCells, mesh.kind, mesh.embeddingDimension);
}

/**
 * Simplify and canonicalize a geometric {@link Region} into a clean standard form,
 * matching Mathematica `CanonicalizeRegion[reg]`.
 *
 * - Polygons delegate to {@link canonicalizePolygon}
 * - Polyhedra delegate to {@link canonicalizePolyhedron}
 * - Meshes deduplicate coincident vertices and degenerate cells
 * - CSG trees flatten associative `Union`/`Intersection`, eliminate `EmptyRegion`
 *   identities, short-circuit empty intersections, and unwrap single-operand nodes
 * - Full-disk `Annulus` with `rInner === 0` simplifies to a 2-D `BallRegion`
 *
 * @param reg - Input {@link Region}
 * @returns Canonicalized {@link Region}
 */
export function canonicalizeRegion(reg: GeometricRegionSpec): GeometricRegionSpec {
  if (!isRegion(reg)) {
    throw new TypeError('canonicalizeRegion: expected a Region');
  }
  if (isPolygonRegion(reg)) return canonicalizePolygon(reg);
  if (isPolyhedronRegion(reg)) return canonicalizePolyhedron(reg);
  if (isMeshRegion(reg)) return canonicalizeMesh(reg);

  if (reg.kind === 'annulus' && 'center' in reg && 'radii' in reg && 'angles' in reg) {
    const ann = reg as AnnulusRegion;
    const [r1, r2] = ann.radii;
    const span = ann.angles[1] - ann.angles[0];
    if (r1 === 0 && span >= 2 * Math.PI - 1e-12) {
      const [cx, cy] = ann.center;
      const disk: BallRegion = {
        _type: 'Region',
        kind: 'ball',
        embeddingDimension: 2,
        regionDimension: r2 > 0 ? 2 : 0,
        bounded: true,
        convex: true,
        constant: true,
        center: [cx, cy],
        radius: r2,
        contains(point: readonly number[]): boolean {
          const p = toPoint('ball.contains', point, 2);
          return Math.hypot(p[0] - cx, p[1] - cy) <= r2 + 1e-11 * Math.max(1, r2);
        },
        bounds(): [number, number][] {
          return [
            [cx - r2, cx + r2],
            [cy - r2, cy + r2],
          ];
        },
        measure(): number {
          return Math.PI * r2 * r2;
        },
      };
      return disk;
    }
    return reg;
  }

  if (csgRegionQ(reg)) {
    const op = reg.operation;
    const d = reg.embeddingDimension;
    const kids: GeometricRegionSpec[] = [];
    for (const ch of reg.children) {
      const c = canonicalizeRegion(ch);
      if ((op === 'Union' || op === 'Intersection') && csgRegionQ(c) && c.operation === op) {
        kids.push(...c.children);
      } else {
        kids.push(c);
      }
    }
    if (op === 'Union') {
      const filtered = kids.filter((c) => c.kind !== 'empty');
      if (filtered.length === 0) return emptyRegion(d);
      if (filtered.some((c) => c.kind === 'full')) return fullRegion(d);
      if (filtered.length === 1) return filtered[0];
      return csgRegion('Union', filtered);
    }
    if (op === 'Intersection') {
      if (kids.some((c) => c.kind === 'empty')) return emptyRegion(d);
      const filtered = kids.filter((c) => c.kind !== 'full');
      if (filtered.length === 0) return fullRegion(d);
      if (filtered.length === 1) return filtered[0];
      return csgRegion('Intersection', filtered);
    }
    if (op === 'Difference') {
      if (kids[0].kind === 'empty') return emptyRegion(d);
      const tail = kids.slice(1).filter((c) => c.kind !== 'empty');
      if (tail.some((c) => c.kind === 'full')) return emptyRegion(d);
      if (tail.length === 0) return kids[0];
      return csgRegion('Difference', [kids[0], ...tail]);
    }
    // SymmetricDifference
    const filtered = kids.filter((c) => c.kind !== 'empty');
    if (filtered.length === 0) return emptyRegion(d);
    if (filtered.length === 1) return filtered[0];
    return csgRegion('SymmetricDifference', filtered);
  }

  return reg;
}

// =============================================================================
// InverseTransformedRegion
// =============================================================================

/**
 * Create the preimage (inverse image) of a region under a mapping `f`, matching
 * Mathematica `InverseTransformedRegion[reg, f, n]`:
 * `{ p in R^n : f(p) in reg }`.
 *
 * When `f` is an invertible affine {@link LinearFractionalTransformObject}, `bounds()`,
 * `bounded`, `convex`, and `measure()` are computed analytically via `f^{-1}` and `|det(A)|`.
 *
 * @param reg - Target {@link Region}
 * @param fn - Forward transformation function `p -> f(p)` or {@link LinearFractionalTransformObject}
 * @param inputDim - Optional domain dimension `n` (defaults to `reg.embeddingDimension`)
 * @returns Resulting {@link InverseTransformedRegionObject}
 */
export function inverseTransformedRegion(
  reg: GeometricRegionSpec,
  fn: ((p: readonly number[]) => number[]) | LinearFractionalTransformObject,
  inputDim?: number
): InverseTransformedRegionObject {
  if (!isRegion(reg)) {
    throw new TypeError('inverseTransformedRegion: first argument must be a Region');
  }
  const n =
    inputDim !== undefined
      ? assertIntRange('inverseTransformedRegion', 'inputDim', inputDim, 1)
      : isLFT(fn)
        ? fn.dimension
        : reg.embeddingDimension;

  let forward: (p: readonly number[]) => number[];
  let affineInv: LinearFractionalTransformObject | null = null;
  let absDetA: number | null = null;

  if (isLFT(fn)) {
    if (fn.dimension !== n || fn.dimension !== reg.embeddingDimension) {
      throw new RangeError(
        `inverseTransformedRegion: transform dimension (${fn.dimension}) must match domain (${n}) and codomain (${reg.embeddingDimension})`
      );
    }
    forward = (p: readonly number[]): number[] => fn.apply(p);
    // Check whether LFT is affine: last row is [0, ..., 0, d] with d != 0
    const M = fn.matrix;
    const last = M[n];
    const isAffine =
      Math.abs(last[n]) > 1e-13 && last.slice(0, n).every((v) => Math.abs(v) <= 1e-13);
    if (isAffine) {
      const dScale = last[n];
      const A = M.slice(0, n).map((row) => row.slice(0, n).map((v) => v / dScale));
      const det = Math.abs(squareMatrixDet(A));
      if (det > 1e-13 && invertRegionSquareMatrix(M) !== null) {
        affineInv = fn.inverse();
        absDetA = det;
      }
    }
  } else if (typeof fn === 'function') {
    forward = fn;
  } else {
    throw new TypeError(
      'inverseTransformedRegion: second argument must be a function or LinearFractionalTransform'
    );
  }

  const isBounded = affineInv !== null ? reg.bounded : false;
  const isConvex = affineInv !== null ? reg.convex : false;

  const invObj: InverseTransformedRegionObject = {
    _type: 'Region',
    kind: 'inverseTransformed',
    embeddingDimension: n,
    regionDimension: affineInv !== null ? reg.regionDimension : n,
    bounded: isBounded,
    convex: isConvex,
    constant: reg.constant,
    base: reg,
    transform: forward,
    contains(point: readonly number[]): boolean {
      const p = toPoint('inverseTransformedRegion.contains', point, n);
      const q = forward(p);
      if (!Array.isArray(q) || q.length !== reg.embeddingDimension) return false;
      for (let i = 0; i < q.length; i++) {
        if (typeof q[i] !== 'number' || !Number.isFinite(q[i])) return false;
      }
      return reg.contains(q);
    },
    bounds(): [number, number][] {
      if (affineInv !== null) {
        const rb = reg.bounds();
        if (rb.length === 0) return [];
        if (rb.every(([lo, hi]) => Number.isFinite(lo) && Number.isFinite(hi))) {
          const corners = 1 << n;
          const mins = new Array<number>(n).fill(Infinity);
          const maxs = new Array<number>(n).fill(-Infinity);
          for (let mask = 0; mask < corners; mask++) {
            const c = new Array<number>(n);
            for (let i = 0; i < n; i++) c[i] = (mask & (1 << i)) === 0 ? rb[i][0] : rb[i][1];
            const pre = affineInv.apply(c);
            for (let i = 0; i < n; i++) {
              if (pre[i] < mins[i]) mins[i] = pre[i];
              if (pre[i] > maxs[i]) maxs[i] = pre[i];
            }
          }
          return mins.map((lo, i): [number, number] => [lo, maxs[i]]);
        }
      }
      return Array.from({ length: n }, (): [number, number] => [-Infinity, Infinity]);
    },
    measure(): number {
      if (affineInv !== null && absDetA !== null) {
        const baseMeas = reg.measure();
        if (baseMeas === 0) return 0;
        if (!Number.isFinite(baseMeas)) return Infinity;
        return baseMeas / absDetA;
      }
      return isBounded ? estimateBoundedMeasure(invObj) : Infinity;
    },
  };
  return invObj;
}
