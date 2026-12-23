/**
 * Core Region, Mesh, Polyhedron, and Transform types plus internal linear-algebra
 * and validation utilities shared across `geometry/src/regions/*`.
 *
 * @packageDocumentation
 */

/** Discriminator for concrete geometric region kinds. */
export type RegionKind =
  | 'empty'
  | 'full'
  | 'affineSpace'
  | 'affineHalfSpace'
  | 'halfPlane'
  | 'hyperplane'
  | 'infinitePlane'
  | 'annulus'
  | 'diskSegment'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'ellipsoid'
  | 'filledTorus'
  | 'conicHull'
  | 'triangle'
  | 'circle'
  | 'ball'
  | 'sphere'
  | 'polygon'
  | 'polyhedron'
  | 'mesh'
  | 'boundaryMesh'
  | 'csg'
  | 'inverseTransformed'
  | 'transformed'
  | 'derived';

/** Base interface implemented by every geometric region in MathTS. */
export interface GeometricRegionSpec {
  /** Runtime discriminator tag (`'Region'`). */
  readonly _type: 'Region';
  /** Concrete region kind. */
  readonly kind: RegionKind;
  /** Ambient Euclidean space dimension `d >= 1`. */
  readonly embeddingDimension: number;
  /** Intrinsic topological dimension (`-Infinity` for `EmptyRegion`). */
  readonly regionDimension: number;
  /** Whether the region fits inside a finite ball. */
  readonly bounded: boolean;
  /** Whether the region is convex. */
  readonly convex: boolean;
  /** Whether all defining parameters are concrete finite numbers. */
  readonly constant: boolean;
  /** Test membership of a point `p` in `R^d`. */
  contains(point: readonly number[]): boolean;
  /** Axis-aligned bounding box `[[min_0, max_0], ...]` (empty array for `EmptyRegion`). */
  bounds(): [number, number][];
  /** Exact or discretized region measure (length/area/volume, `0` for empty, `Infinity` for unbounded). */
  measure(): number;
}

/** 2-D or 3-D cell lists grouped by topological dimension `0..3`. */
export interface MeshCells {
  /** 0-cells (vertex indices `[v]`). */
  0?: number[][];
  /** 1-cells (line segments `[u, v]`). */
  1?: number[][];
  /** 2-cells (polygonal/triangular faces `[v0, v1, ...]`). */
  2?: number[][];
  /** 3-cells (tetrahedra/hexahedra `[v0, v1, ...]`). */
  3?: number[][];
}

/** Explicit simplicial or polygonal mesh region (`MeshRegion`). */
export interface DiscreteMeshRegionObject extends GeometricRegionSpec {
  readonly kind: 'mesh' | 'boundaryMesh';
  /** Shared vertex coordinates of shape `[numVertices][embeddingDimension]`. */
  readonly vertices: number[][];
  /** Cells grouped by topological dimension. */
  readonly cells: MeshCells;
}

/** Boundary-only mesh region (`BoundaryMeshRegion`). */
export interface BoundaryMeshRegionObject extends DiscreteMeshRegionObject {
  readonly kind: 'boundaryMesh';
}

/** 2-D polygonal region (`Polygon`). */
export interface PlanarPolygonRegionObject extends GeometricRegionSpec {
  readonly kind: 'polygon';
  /** Outer ring vertices `[[x, y], ...]`. */
  readonly vertices: number[][];
  /** Optional interior hole rings. */
  readonly holes: number[][][];
  /** Fill rule (`'nonzero'` or `'evenodd'`). */
  readonly fillRule: 'nonzero' | 'evenodd';
}

/** 3-D closed or open polyhedron (`Polyhedron`). */
export interface SolidPolyhedronRegionObject extends GeometricRegionSpec {
  readonly kind: 'polyhedron';
  /** 3-D vertex coordinates `[[x, y, z], ...]`. */
  readonly vertices: number[][];
  /** Polygonal face index lists `[[i0, i1, ...], ...]`. */
  readonly faces: number[][];
}

/** 2-D triangle region returned by {@link aasTriangle} and {@link asaTriangle}. */
export interface TriangleRegion extends GeometricRegionSpec {
  readonly kind: 'triangle';
  /** Triangle vertices `[A, B, C]`. */
  readonly vertices: [[number, number], [number, number], [number, number]];
  /** Side lengths `[a, b, c]` opposite `[A, B, C]`. */
  readonly sides: [number, number, number];
  /** Interior angles `[alpha, beta, gamma]` in radians. */
  readonly angles: [number, number, number];
  /** Perimeter `a + b + c`. */
  readonly perimeter: number;
}

/** 2-D circle boundary returned by {@link circleThrough}. */
export interface CircleRegion extends GeometricRegionSpec {
  readonly kind: 'circle';
  /** Circle center `[cx, cy]`. */
  readonly center: [number, number];
  /** Circle radius `>= 0`. */
  readonly radius: number;
}

/** Closed `d`-dimensional ball (`Ball[center, r]`). */
export interface BallRegion extends GeometricRegionSpec {
  readonly kind: 'ball';
  /** Center coordinates in `R^d`. */
  readonly center: number[];
  /** Ball radius `>= 0`. */
  readonly radius: number;
}

/** `(d - 1)`-dimensional sphere boundary (`Sphere[center, r]`). */
export interface SphereRegion extends GeometricRegionSpec {
  readonly kind: 'sphere';
  /** Center coordinates in `R^d`. */
  readonly center: number[];
  /** Sphere radius `>= 0`. */
  readonly radius: number;
}

/** CSG Boolean set operation names matching Wolfram `CSGRegion`. */
export type CSGOperation = 'Union' | 'Intersection' | 'Difference' | 'SymmetricDifference';

/** Constructive Solid Geometry region (`CSGRegion`). */
export interface CSGRegionObject extends GeometricRegionSpec {
  readonly kind: 'csg';
  /** Boolean set operator. */
  readonly operation: CSGOperation;
  /** Child operand regions. */
  readonly children: readonly GeometricRegionSpec[];
}

/** Tree representation returned by {@link csgRegionTree}. */
export interface CSGTreeNode {
  /** Operator name for internal CSG nodes or region kind for leaves. */
  readonly op: CSGOperation | RegionKind;
  /** Underlying region at this node. */
  readonly region: GeometricRegionSpec;
  /** Child subtrees (empty for leaf primitives). */
  readonly children: readonly CSGTreeNode[];
  /** Tree height (`0` for a leaf). */
  readonly depth: number;
  /** Total number of nodes in this subtree. */
  readonly nodeCount: number;
  /** Number of leaf primitive regions in this subtree. */
  readonly leafCount: number;
}

/** Projective / Möbius linear fractional transformation object. */
export interface LinearFractionalTransformObject {
  /** Runtime discriminator tag. */
  readonly _type: 'LinearFractionalTransform';
  /** Input/output dimension `d >= 1`. */
  readonly dimension: number;
  /** Full `(d + 1) × (d + 1)` homogeneous matrix `[[A, b], [c^T, d]]`. */
  readonly matrix: number[][];
  /** Apply the projective transformation `x -> (A x + b) / (c^T x + d)`. */
  apply(x: number): number;
  apply(x: readonly number[]): number[];
  apply(x: number | readonly number[]): number | number[];
  /** Exact analytical inverse transformation via matrix inversion. */
  inverse(): LinearFractionalTransformObject;
  /** Composition `this ∘ other` via homogeneous matrix multiplication. */
  compose(other: LinearFractionalTransformObject): LinearFractionalTransformObject;
}

/** Runtime type guard for {@link Region} objects. */
export function isRegion(val: unknown): val is GeometricRegionSpec {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('kind' in val) || !('contains' in val)) return false;
  return (val as { _type: unknown })._type === 'Region';
}

/** Runtime type guard for {@link MeshRegion} objects. */
export function isMeshRegion(val: unknown): val is DiscreteMeshRegionObject {
  return isRegion(val) && (val.kind === 'mesh' || val.kind === 'boundaryMesh');
}

/** Runtime type guard for {@link PolyhedronRegion} objects. */
export function isPolyhedronRegion(val: unknown): val is SolidPolyhedronRegionObject {
  return isRegion(val) && val.kind === 'polyhedron';
}

/** Runtime type guard for {@link PolygonRegion} objects. */
export function isPolygonRegion(val: unknown): val is PlanarPolygonRegionObject {
  return isRegion(val) && val.kind === 'polygon';
}

/** Assert that a scalar parameter is a finite number. */
export function assertRegionFiniteScalar(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
  return value;
}

/** Assert that a scalar parameter is an integer in `[min, max]`. */
export function assertIntRange(
  fn: string,
  name: string,
  value: unknown,
  min: number,
  max: number = Number.MAX_SAFE_INTEGER
): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be an integer, got ${typeof value}`);
  }
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${fn}: ${name} must be an integer in [${min}, ${max}], got ${value}`);
  }
  return value;
}

/** Validate and copy a numeric point vector of optional required dimension. */
export function toPoint(fn: string, pt: unknown, expectedDim?: number): number[] {
  let out: number[];
  if (pt instanceof Float64Array) {
    out = Array.from(pt);
  } else if (Array.isArray(pt)) {
    out = new Array<number>(pt.length);
    for (let i = 0; i < pt.length; i++) {
      const v = pt[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: point coordinate at index ${i} must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: point coordinate at index ${i} must be finite`);
      }
      out[i] = v;
    }
  } else {
    throw new TypeError(`${fn}: expected a numeric point array`);
  }
  if (expectedDim !== undefined && out.length !== expectedDim) {
    throw new RangeError(`${fn}: expected ${expectedDim}-D point, got ${out.length}-D`);
  }
  if (out.length === 0) {
    throw new RangeError(`${fn}: point must have dimension >= 1`);
  }
  return out;
}

/** Validate a non-empty list of points sharing a common dimension. */
export function toPoints(fn: string, pts: unknown, expectedDim?: number): number[][] {
  if (!Array.isArray(pts)) {
    throw new TypeError(`${fn}: expected an array of points`);
  }
  if (pts.length === 0) return [];
  const first = toPoint(fn, pts[0], expectedDim);
  const dim = expectedDim ?? first.length;
  const out: number[][] = [first];
  for (let i = 1; i < pts.length; i++) {
    out.push(toPoint(fn, pts[i], dim));
  }
  return out;
}

/** Euclidean dot product of equal-length vectors. */
export function vecDot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Euclidean norm of a vector. */
export function vecNorm(a: readonly number[]): number {
  return Math.sqrt(vecDot(a, a));
}

/** Euclidean distance between two points. */
export function vecDist(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

/** 3-D cross product `a × b`. */
export function cross3(a: readonly number[], b: readonly number[]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Volume of the unit `d`-ball: `pi^(d/2) / Gamma(d/2 + 1)`. */
export function regionUnitBallVolume(d: number): number {
  if (d <= 0) return 1;
  // Exact recurrence: V_0 = 1, V_1 = 2, V_d = (2*pi/d) * V_{d-2}
  let v = d % 2 === 0 ? 1 : 2;
  for (let k = d % 2 === 0 ? 2 : 3; k <= d; k += 2) {
    v = (v * 2 * Math.PI) / k;
  }
  return v;
}

/** Surface area of the unit `(d - 1)`-sphere in `R^d`: `d * V_d`. */
export function unitSphereArea(d: number): number {
  return d * regionUnitBallVolume(d);
}

/** Modified Gram-Schmidt orthonormalization returning linearly independent unit basis vectors. */
export function orthonormalBasis(
  vectors: readonly (readonly number[])[],
  tol: number = 1e-12
): number[][] {
  const basis: number[][] = [];
  for (let i = 0; i < vectors.length; i++) {
    const v = vectors[i].slice();
    const origNorm = vecNorm(v);
    if (origNorm <= tol) continue;
    // Two passes of MGS for numerical stability
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < basis.length; j++) {
        const proj = vecDot(v, basis[j]);
        for (let k = 0; k < v.length; k++) v[k] -= proj * basis[j][k];
      }
    }
    const nrm = vecNorm(v);
    if (nrm > tol * Math.max(1, origNorm)) {
      for (let k = 0; k < v.length; k++) v[k] /= nrm;
      basis.push(v);
    }
  }
  return basis;
}

/** Solve square linear system `A x = b` via Gaussian elimination with partial pivoting. Returns `null` if singular. */
export function solveRegionLinearSystem(
  A: readonly (readonly number[])[],
  b: readonly number[],
  tol: number = 1e-13
): number[] | null {
  const n = A.length;
  if (n === 0) return [];
  const M: number[][] = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (pivotAbs <= tol) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const piv = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / piv;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

/** Invert a square matrix via Gauss-Jordan elimination with partial pivoting. Returns `null` if singular. */
export function invertRegionSquareMatrix(
  A: readonly (readonly number[])[],
  tol: number = 1e-13
): number[][] | null {
  const n = A.length;
  if (n === 0) return [];
  const aug: number[][] = A.map((row, i) => {
    const ext = new Array<number>(2 * n).fill(0);
    for (let j = 0; j < n; j++) ext[j] = row[j];
    ext[n + i] = 1;
    return ext;
  });
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(aug[r][col]);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (pivotAbs <= tol) return null;
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const piv = aug[col][col];
    for (let c = 0; c < 2 * n; c++) aug[col][c] /= piv;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (factor === 0) continue;
      for (let c = 0; c < 2 * n; c++) aug[r][c] -= factor * aug[col][c];
    }
  }
  return aug.map((row) => row.slice(n));
}

/** Determinant of a square matrix via LU decomposition with partial pivoting. */
export function squareMatrixDet(A: readonly (readonly number[])[]): number {
  const n = A.length;
  if (n === 0) return 1;
  const M = A.map((row) => row.slice());
  let det = 1;
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (pivotAbs === 0) return 0;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
      det = -det;
    }
    const piv = M[col][col];
    det *= piv;
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / piv;
      for (let c = col + 1; c < n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }
  return det;
}

/** Signed area of a 2-D polygon ring (positive for counter-clockwise). */
export function regionPolygonSignedArea(ring: readonly (readonly number[])[]): number {
  const n = ring.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return 0.5 * sum;
}
