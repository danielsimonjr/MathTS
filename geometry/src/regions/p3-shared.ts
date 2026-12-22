/**
 * Shared structural types and exact geometric helper kernels for computational
 * geometry and regions parity (part 3/4, issue #1657).
 *
 * Runtime region objects share the standard MathTS Region shape
 * (`_type: 'Region'`, `kind`, `embeddingDimension`, `regionDimension`,
 * `bounded`, `convex`, `constant`, `contains`, `bounds`, `measure`) so they
 * interoperate cleanly across all region modules.
 *
 * @packageDocumentation
 */

/** Minimal structural runtime representation of a MathTS geometric region. */
export interface P3RegionObject {
  readonly _type: 'Region';
  readonly kind: string;
  readonly embeddingDimension: number;
  readonly regionDimension: number;
  readonly bounded: boolean;
  readonly convex: boolean;
  readonly constant: boolean;
  readonly contains: (point: readonly number[]) => boolean;
  readonly bounds: readonly (readonly [number, number])[];
  readonly measure: number;
  readonly center?: readonly number[];
  readonly radius?: number;
  readonly innerRadius?: number;
  readonly outerRadius?: number;
  readonly majorRadius?: number;
  readonly minorRadius?: number;
  readonly semiAxes?: readonly number[];
  readonly mins?: readonly number[];
  readonly maxes?: readonly number[];
  readonly origin?: readonly number[];
  readonly directions?: readonly (readonly number[])[];
  readonly vertices?: readonly (readonly number[])[];
  readonly faces?: readonly (readonly number[])[];
  readonly cells?: P3MeshCellMap;
  readonly holes?: readonly (readonly (readonly number[])[])[];
  readonly parametric?: {
    readonly evaluate: (params: readonly number[]) => number[];
    readonly domain: readonly (readonly [number, number])[];
    readonly condition?: (params: readonly number[]) => boolean;
  };
  readonly distanceTo?: (point: readonly number[]) => number;
  readonly nearestPoint?: (point: readonly number[]) => number[];
  readonly sampleBoundary?: (count: number) => number[][];
}

/** Cell table grouped by topological dimension. */
export interface P3MeshCellMap {
  readonly 0?: readonly (readonly number[])[];
  readonly 1?: readonly (readonly number[])[];
  readonly 2?: readonly (readonly number[])[];
  readonly 3?: readonly (readonly number[])[];
}

/** Structured mesh cell entry returned by cell queries. */
export interface P3MeshCellEntry {
  readonly dimension: number;
  readonly indices: number[];
}

/** Mesh region object compatible with MathTS regions and polyhedra. */
export interface P3MeshObject extends P3RegionObject {
  readonly kind: 'MeshRegion' | 'BoundaryMeshRegion';
  readonly vertices: number[][];
  readonly cells: P3MeshCellMap;
  readonly faces?: number[][];
  readonly metadata?: Readonly<Record<string, unknown>>;
}

/** Polyhedron region object with explicit vertices and polygonal faces. */
export interface P3PolyhedronObject extends P3RegionObject {
  readonly vertices: number[][];
  readonly faces: number[][];
  readonly cavities?: readonly {
    readonly vertices: readonly (readonly number[])[];
    readonly faces: readonly (readonly number[])[];
  }[];
}

/** Polygon region object with explicit 2-D vertex ring and optional holes. */
export interface P3PolygonObject extends P3RegionObject {
  readonly vertices: number[][];
  readonly holes?: number[][][];
}

/** Structured descriptor returned by mesh option constructors. */
export interface P3MeshOptionDescriptor<TName extends string = string, TValue = unknown> {
  readonly _type: 'MeshOption';
  readonly option: TName;
  readonly value: TValue;
}

/** Callable affine/geometric transformation object. */
export interface P3AffineTransformObject {
  readonly _type: 'TransformationFunction';
  readonly kind: string;
  readonly dimension: number;
  readonly matrix: number[][];
  readonly apply: {
    (point: readonly number[]): number[];
    (points: readonly (readonly number[])[]): number[][];
  };
  readonly inverse: () => P3AffineTransformObject;
  readonly compose: (other: P3AffineTransformObject) => P3AffineTransformObject;
}

/** Tolerance used for floating-point geometric predicates. */
export const P3_EPS = 1e-12;

/** Validate that a value is a finite number. */
export function p3AssertFiniteNumber(value: unknown, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
  return value;
}

/** Validate that a value is a strictly positive finite number. */
export function p3AssertPositiveFinite(value: unknown, name: string): number {
  const v = p3AssertFiniteNumber(value, name);
  if (v <= 0) {
    throw new RangeError(`${name} must be strictly positive`);
  }
  return v;
}

/** Validate that a value is a non-negative integer. */
export function p3AssertNonNegativeInt(value: unknown, name: string): number {
  const v = p3AssertFiniteNumber(value, name);
  if (!Number.isInteger(v) || v < 0) {
    throw new RangeError(`${name} must be a non-negative integer`);
  }
  return v;
}

/** Validate a numeric point vector and return a fresh `number[]` copy. */
export function p3AssertPoint(value: unknown, name: string, expectedDim?: number): number[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${name} must be an array of finite numbers`);
  }
  if (value.length === 0) {
    throw new RangeError(`${name} must be non-empty`);
  }
  if (expectedDim !== undefined && value.length !== expectedDim) {
    throw new RangeError(`${name} must have dimension ${expectedDim}, got ${value.length}`);
  }
  const out: number[] = [];
  for (let i = 0; i < value.length; i++) {
    out.push(p3AssertFiniteNumber(value[i], `${name}[${i}]`));
  }
  return out;
}

/** Validate a list of equal-dimension points and return fresh `number[][]` copies. */
export function p3AssertPointList(
  value: unknown,
  name: string,
  minCount = 1,
  expectedDim?: number
): number[][] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${name} must be an array of points`);
  }
  if (value.length < minCount) {
    throw new RangeError(`${name} must contain at least ${minCount} point(s)`);
  }
  let dim = expectedDim;
  const out: number[][] = [];
  for (let i = 0; i < value.length; i++) {
    const pt = p3AssertPoint(value[i], `${name}[${i}]`, dim);
    if (dim === undefined) dim = pt.length;
    out.push(pt);
  }
  return out;
}

/** Check whether an unknown value is a plain non-null object record. */
export function p3IsObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Type guard checking if an unknown value is a valid {@link P3RegionObject}. */
export function isP3RegionObject(value: unknown): value is P3RegionObject {
  if (!p3IsObjectRecord(value)) return false;
  if (value['_type'] !== 'Region') return false;
  if (typeof value['kind'] !== 'string') return false;
  const emb = value['embeddingDimension'];
  const reg = value['regionDimension'];
  if (typeof emb !== 'number' || !Number.isInteger(emb) || emb < 0) return false;
  if (typeof reg !== 'number' || !Number.isInteger(reg) || reg < -1 || reg > emb) return false;
  if (typeof value['contains'] !== 'function') return false;
  if (!Array.isArray(value['bounds'])) return false;
  if (typeof value['measure'] !== 'number') return false;
  return true;
}

/** Validate that an input is a valid region object. */
export function p3AssertRegion(value: unknown, name: string): P3RegionObject {
  if (!isP3RegionObject(value)) {
    throw new TypeError(`${name} must be a valid Region object`);
  }
  return value;
}

/** Vector subtraction `a - b`. */
export function p3VecSub(a: readonly number[], b: readonly number[]): number[] {
  const n = a.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  return out;
}

/** Vector addition `a + b`. */
export function p3VecAdd(a: readonly number[], b: readonly number[]): number[] {
  const n = a.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  return out;
}

/** Vector scaling `s * a`. */
export function p3VecScale(a: readonly number[], s: number): number[] {
  const n = a.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) * s;
  return out;
}

/** Dot product `a · b`. */
export function p3VecDot(a: readonly number[], b: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] ?? 0) * (b[i] ?? 0);
  return sum;
}

/** 3-D cross product `a × b`. */
export function p3VecCross3(a: readonly number[], b: readonly number[]): [number, number, number] {
  const ax = a[0] ?? 0;
  const ay = a[1] ?? 0;
  const az = a[2] ?? 0;
  const bx = b[0] ?? 0;
  const by = b[1] ?? 0;
  const bz = b[2] ?? 0;
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

/** Squared Euclidean norm `||a||^2`. */
export function p3VecNormSq(a: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const v = a[i] ?? 0;
    s += v * v;
  }
  return s;
}

/** Euclidean norm `||a||`. */
export function p3VecNorm(a: readonly number[]): number {
  return Math.hypot(...a);
}

/** Squared Euclidean distance `||a - b||^2`. */
export function p3VecDistSq(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    s += d * d;
  }
  return s;
}

/** Euclidean distance `||a - b||`. */
export function p3VecDist(a: readonly number[], b: readonly number[]): number {
  return Math.sqrt(p3VecDistSq(a, b));
}

/** Exact determinant of a square `n × n` matrix via partial-pivoting Gaussian elimination. */
export function p3DetN(matrix: readonly (readonly number[])[]): number {
  const n = matrix.length;
  if (n === 0) return 1;
  if (n === 1) return matrix[0]?.[0] ?? 0;
  if (n === 2) {
    const a = matrix[0]?.[0] ?? 0;
    const b = matrix[0]?.[1] ?? 0;
    const c = matrix[1]?.[0] ?? 0;
    const d = matrix[1]?.[1] ?? 0;
    return a * d - b * c;
  }
  if (n === 3) {
    const m0 = matrix[0] ?? [0, 0, 0];
    const m1 = matrix[1] ?? [0, 0, 0];
    const m2 = matrix[2] ?? [0, 0, 0];
    return (
      (m0[0] ?? 0) * ((m1[1] ?? 0) * (m2[2] ?? 0) - (m1[2] ?? 0) * (m2[1] ?? 0)) -
      (m0[1] ?? 0) * ((m1[0] ?? 0) * (m2[2] ?? 0) - (m1[2] ?? 0) * (m2[0] ?? 0)) +
      (m0[2] ?? 0) * ((m1[0] ?? 0) * (m2[1] ?? 0) - (m1[1] ?? 0) * (m2[0] ?? 0))
    );
  }
  const lu: number[][] = matrix.map((row) => row.slice());
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let pivotRow = k;
    let maxAbs = Math.abs(lu[k]?.[k] ?? 0);
    for (let i = k + 1; i < n; i++) {
      const val = Math.abs(lu[i]?.[k] ?? 0);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = i;
      }
    }
    if (maxAbs === 0) return 0;
    if (pivotRow !== k) {
      const tmp = lu[k]!;
      lu[k] = lu[pivotRow]!;
      lu[pivotRow] = tmp;
      sign = -sign;
    }
    const pivot = lu[k]![k]!;
    for (let i = k + 1; i < n; i++) {
      const factor = lu[i]![k]! / pivot;
      for (let j = k + 1; j < n; j++) {
        lu[i]![j] = lu[i]![j]! - factor * lu[k]![j]!;
      }
    }
  }
  let det = sign;
  for (let i = 0; i < n; i++) det *= lu[i]![i]!;
  return det;
}

/** Solve linear system `A x = b` via partial-pivoting Gaussian elimination; returns `null` if singular. */
export function p3SolveLinearSystem(
  A: readonly (readonly number[])[],
  b: readonly number[]
): number[] | null {
  const n = A.length;
  if (n === 0 || b.length !== n) return null;
  const aug: number[][] = A.map((row, i) => [...row, b[i] ?? 0]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(aug[r]![col]!);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-15) return null;
    if (pivotRow !== col) {
      const tmp = aug[col]!;
      aug[col] = aug[pivotRow]!;
      aug[pivotRow] = tmp;
    }
    const pivot = aug[col]![col]!;
    for (let r = col + 1; r < n; r++) {
      const f = aug[r]![col]! / pivot;
      for (let c = col; c <= n; c++) {
        aug[r]![c] = aug[r]![c]! - f * aug[col]![c]!;
      }
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = aug[i]![n]!;
    for (let j = i + 1; j < n; j++) sum -= aug[i]![j]! * x[j]!;
    x[i] = sum / aug[i]![i]!;
  }
  return x;
}

/** Invert a square `n × n` matrix via Gauss-Jordan elimination; returns `null` if singular. */
export function p3InvertMatrixN(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  if (n === 0) return [];
  const aug: number[][] = A.map((row, i) => {
    const id = new Array<number>(n).fill(0);
    id[i] = 1;
    return [...row, ...id];
  });
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(aug[r]![col]!);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-15) return null;
    if (pivotRow !== col) {
      const tmp = aug[col]!;
      aug[col] = aug[pivotRow]!;
      aug[pivotRow] = tmp;
    }
    const pivot = aug[col]![col]!;
    for (let c = 0; c < 2 * n; c++) aug[col]![c] = aug[col]![c]! / pivot;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = aug[r]![col]!;
      for (let c = 0; c < 2 * n; c++) {
        aug[r]![c] = aug[r]![c]! - f * aug[col]![c]!;
      }
    }
  }
  return aug.map((row) => row.slice(n));
}

/** Multiply two compatible matrices `A * B`. */
export function p3MatMulN(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const rows = A.length;
  const inner = B.length;
  const cols = B[0]?.length ?? 0;
  const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let k = 0; k < inner; k++) {
      const aik = A[i]?.[k] ?? 0;
      if (aik === 0) continue;
      for (let j = 0; j < cols; j++) {
        out[i]![j] = out[i]![j]! + aik * (B[k]?.[j] ?? 0);
      }
    }
  }
  return out;
}

/** Compute axis-aligned bounding box of a non-empty list of points. */
export function p3ComputePointsBounds(points: readonly (readonly number[])[]): [number, number][] {
  if (points.length === 0) return [];
  const d = points[0]!.length;
  const bounds: [number, number][] = Array.from({ length: d }, (_, k) => [
    points[0]![k] ?? 0,
    points[0]![k] ?? 0,
  ]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    for (let k = 0; k < d; k++) {
      const v = p[k] ?? 0;
      if (v < bounds[k]![0]) bounds[k]![0] = v;
      if (v > bounds[k]![1]) bounds[k]![1] = v;
    }
  }
  return bounds;
}

/** Closest point on segment `[a, b]` to `p`, returning `{ point, distance, t }`. */
export function p3ClosestPointOnSegment(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[]
): { point: number[]; distance: number; t: number } {
  const ab = p3VecSub(b, a);
  const lenSq = p3VecNormSq(ab);
  let t = 0;
  if (lenSq > 0) {
    t = p3VecDot(p3VecSub(p, a), ab) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const q = p3VecAdd(a, p3VecScale(ab, t));
  return { point: q, distance: p3VecDist(p, q), t };
}

/** Exact closest point on triangle `(a, b, c)` in any dimension `d >= 2` to `p` (Ericson algorithm). */
export function p3ClosestPointOnTriangle(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[]
): { point: number[]; distance: number } {
  const ab = p3VecSub(b, a);
  const ac = p3VecSub(c, a);
  const ap = p3VecSub(p, a);
  const d1 = p3VecDot(ab, ap);
  const d2 = p3VecDot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return { point: a.slice(), distance: p3VecDist(p, a) };

  const bp = p3VecSub(p, b);
  const d3 = p3VecDot(ab, bp);
  const d4 = p3VecDot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return { point: b.slice(), distance: p3VecDist(p, b) };

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const q = p3VecAdd(a, p3VecScale(ab, v));
    return { point: q, distance: p3VecDist(p, q) };
  }

  const cp = p3VecSub(p, c);
  const d5 = p3VecDot(ab, cp);
  const d6 = p3VecDot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return { point: c.slice(), distance: p3VecDist(p, c) };

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const q = p3VecAdd(a, p3VecScale(ac, w));
    return { point: q, distance: p3VecDist(p, q) };
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const q = p3VecAdd(b, p3VecScale(p3VecSub(c, b), w));
    return { point: q, distance: p3VecDist(p, q) };
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const q = p3VecAdd(a, p3VecAdd(p3VecScale(ab, v), p3VecScale(ac, w)));
  return { point: q, distance: p3VecDist(p, q) };
}

/** Signed area of a 2-D polygon via the shoelace formula (positive for CCW). */
export function p3PolygonSignedArea2D(vertices: readonly (readonly number[])[]): number {
  const n = vertices.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = vertices[i]!;
    const b = vertices[(i + 1) % n]!;
    sum += (a[0] ?? 0) * (b[1] ?? 0) - (b[0] ?? 0) * (a[1] ?? 0);
  }
  return 0.5 * sum;
}

/** Area of a planar polygon in 2-D or 3-D (fan from vertex 0). */
export function p3PolygonAreaND(vertices: readonly (readonly number[])[]): number {
  const n = vertices.length;
  if (n < 3) return 0;
  const d = vertices[0]!.length;
  if (d === 2) return Math.abs(p3PolygonSignedArea2D(vertices));
  if (d === 3) {
    const v0 = vertices[0]!;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let i = 1; i < n - 1; i++) {
      const e1 = p3VecSub(vertices[i]!, v0);
      const e2 = p3VecSub(vertices[i + 1]!, v0);
      const c = p3VecCross3(e1, e2);
      nx += c[0];
      ny += c[1];
      nz += c[2];
    }
    return 0.5 * Math.hypot(nx, ny, nz);
  }
  let area = 0;
  const v0 = vertices[0]!;
  for (let i = 1; i < n - 1; i++) {
    const e1 = p3VecSub(vertices[i]!, v0);
    const e2 = p3VecSub(vertices[i + 1]!, v0);
    const dot11 = p3VecDot(e1, e1);
    const dot22 = p3VecDot(e2, e2);
    const dot12 = p3VecDot(e1, e2);
    const disc = Math.max(0, dot11 * dot22 - dot12 * dot12);
    area += 0.5 * Math.sqrt(disc);
  }
  return area;
}

/** Exact signed volume of a 3-D tetrahedron `(a, b, c, d)`. */
export function p3TetrahedronSignedVolume(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[]
): number {
  const ab = p3VecSub(b, a);
  const ac = p3VecSub(c, a);
  const ad = p3VecSub(d, a);
  return p3VecDot(ab, p3VecCross3(ac, ad)) / 6;
}

/** Point-in-polygon containment test in 2-D (boundary inclusive). */
export function p3PointInPolygon2D(
  point: readonly number[],
  ring: readonly (readonly number[])[],
  tol = 1e-10
): boolean {
  const n = ring.length;
  if (n < 3) return false;
  const px = point[0] ?? 0;
  const py = point[1] ?? 0;
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i]![0] ?? 0;
    const yi = ring[i]![1] ?? 0;
    const xj = ring[j]![0] ?? 0;
    const yj = ring[j]![1] ?? 0;
    const seg = p3ClosestPointOnSegment([px, py], [xi, yi], [xj, yj]);
    if (seg.distance <= tol) return true;
    const intersects = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/** Check whether two 2-D closed segments `[a,b]` and `[c,d]` intersect (proper or improper). */
export function p3SegmentsIntersect2D(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
  tol = 1e-12
): boolean {
  const orient = (p: readonly number[], q: readonly number[], r: readonly number[]): number =>
    ((q[0] ?? 0) - (p[0] ?? 0)) * ((r[1] ?? 0) - (p[1] ?? 0)) -
    ((q[1] ?? 0) - (p[1] ?? 0)) * ((r[0] ?? 0) - (p[0] ?? 0));
  const onSeg = (p: readonly number[], q: readonly number[], r: readonly number[]): boolean =>
    (q[0] ?? 0) >= Math.min(p[0] ?? 0, r[0] ?? 0) - tol &&
    (q[0] ?? 0) <= Math.max(p[0] ?? 0, r[0] ?? 0) + tol &&
    (q[1] ?? 0) >= Math.min(p[1] ?? 0, r[1] ?? 0) - tol &&
    (q[1] ?? 0) <= Math.max(p[1] ?? 0, r[1] ?? 0) + tol;

  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);

  if (
    ((o1 > tol && o2 < -tol) || (o1 < -tol && o2 > tol)) &&
    ((o3 > tol && o4 < -tol) || (o3 < -tol && o4 > tol))
  ) {
    return true;
  }
  if (Math.abs(o1) <= tol && onSeg(a, c, b)) return true;
  if (Math.abs(o2) <= tol && onSeg(a, d, b)) return true;
  if (Math.abs(o3) <= tol && onSeg(c, a, d)) return true;
  if (Math.abs(o4) <= tol && onSeg(c, b, d)) return true;
  return false;
}

/** Point-in-closed-polyhedron test in 3-D using solid-angle winding number (boundary inclusive). */
export function p3PointInPolyhedron3D(
  point: readonly number[],
  vertices: readonly (readonly number[])[],
  faces: readonly (readonly number[])[],
  tol = 1e-9
): boolean {
  let solidAngle = 0;
  for (const face of faces) {
    if (face.length < 3) continue;
    const v0 = vertices[face[0]!]!;
    for (let i = 1; i < face.length - 1; i++) {
      const v1 = vertices[face[i]!]!;
      const v2 = vertices[face[i + 1]!]!;
      if (p3ClosestPointOnTriangle(point, v0, v1, v2).distance <= tol) {
        return true;
      }
      const a = p3VecSub(v0, point);
      const b = p3VecSub(v1, point);
      const c = p3VecSub(v2, point);
      const la = p3VecNorm(a);
      const lb = p3VecNorm(b);
      const lc = p3VecNorm(c);
      if (la <= tol || lb <= tol || lc <= tol) return true;
      const num = p3VecDot(a, p3VecCross3(b, c));
      const den = la * lb * lc + p3VecDot(a, b) * lc + p3VecDot(b, c) * la + p3VecDot(c, a) * lb;
      solidAngle += 2 * Math.atan2(num, den);
    }
  }
  return Math.abs(solidAngle) > 2 * Math.PI;
}

/** Compute volume and surface area of a closed oriented 3-D polyhedron (fan triangulation of faces). */
export function p3ComputePolyhedronVolumeAndArea(
  vertices: readonly (readonly number[])[],
  faces: readonly (readonly number[])[]
): { volume: number; surfaceArea: number; signedVolume: number } {
  let signedVol = 0;
  let area = 0;
  for (const face of faces) {
    if (face.length < 3) continue;
    const v0 = vertices[face[0]!]!;
    for (let i = 1; i < face.length - 1; i++) {
      const v1 = vertices[face[i]!]!;
      const v2 = vertices[face[i + 1]!]!;
      signedVol += p3VecDot(v0, p3VecCross3(v1, v2)) / 6;
      area += 0.5 * p3VecNorm(p3VecCross3(p3VecSub(v1, v0), p3VecSub(v2, v0)));
    }
  }
  return { volume: Math.abs(signedVol), surfaceArea: area, signedVolume: signedVol };
}

/** Extract canonical cells by dimension from a mesh object, deriving lower-dim cells as needed. */
export function p3ExtractCellsByDimension(mesh: {
  readonly vertices: readonly (readonly number[])[];
  readonly cells?: P3MeshCellMap;
  readonly faces?: readonly (readonly number[])[];
}): { 0: number[][]; 1: number[][]; 2: number[][]; 3: number[][] } {
  const c0: number[][] = [];
  const c1: number[][] = [];
  const c2: number[][] = [];
  const c3: number[][] = [];

  if (mesh.cells?.[3]) {
    for (const cell of mesh.cells[3]) c3.push(cell.slice());
  }
  if (mesh.cells?.[2]) {
    for (const cell of mesh.cells[2]) c2.push(cell.slice());
  } else if (mesh.faces) {
    for (const f of mesh.faces) c2.push(f.slice());
  } else if (c3.length > 0) {
    const faceMap = new Map<string, number[]>();
    for (const tet of c3) {
      if (tet.length === 4) {
        const tris: [number, number, number][] = [
          [tet[0]!, tet[1]!, tet[2]!],
          [tet[0]!, tet[1]!, tet[3]!],
          [tet[0]!, tet[2]!, tet[3]!],
          [tet[1]!, tet[2]!, tet[3]!],
        ];
        for (const tri of tris) {
          const key = [...tri].sort((a, b) => a - b).join(',');
          if (!faceMap.has(key)) faceMap.set(key, tri);
        }
      }
    }
    for (const f of faceMap.values()) c2.push(f);
  }

  if (mesh.cells?.[1]) {
    for (const e of mesh.cells[1]) c1.push(e.slice());
  } else if (c2.length > 0) {
    const edgeMap = new Map<string, [number, number]>();
    for (const face of c2) {
      const m = face.length;
      for (let i = 0; i < m; i++) {
        const u = face[i]!;
        const v = face[(i + 1) % m]!;
        const lo = Math.min(u, v);
        const hi = Math.max(u, v);
        const key = `${lo},${hi}`;
        if (!edgeMap.has(key)) edgeMap.set(key, [lo, hi]);
      }
    }
    for (const e of edgeMap.values()) c1.push(e);
  }

  if (mesh.cells?.[0]) {
    for (const v of mesh.cells[0]) c0.push(v.slice());
  } else {
    for (let i = 0; i < mesh.vertices.length; i++) c0.push([i]);
  }

  return { 0: c0, 1: c1, 2: c2, 3: c3 };
}

/** Build a standard {@link P3MeshObject} from vertices and cell map. */
export function p3BuildMeshObject(
  vertices: number[][],
  cells: P3MeshCellMap,
  kind: 'MeshRegion' | 'BoundaryMeshRegion' = 'MeshRegion',
  metadata?: Readonly<Record<string, unknown>>
): P3MeshObject {
  const embeddingDimension = vertices.length > 0 ? vertices[0]!.length : 2;
  const extracted = p3ExtractCellsByDimension({ vertices, cells });
  let regionDimension = 0;
  if (extracted[3].length > 0) regionDimension = 3;
  else if (extracted[2].length > 0) regionDimension = 2;
  else if (extracted[1].length > 0) regionDimension = 1;

  const bounds =
    vertices.length > 0
      ? p3ComputePointsBounds(vertices)
      : Array.from({ length: embeddingDimension }, (): [number, number] => [0, 0]);

  let measure = 0;
  if (regionDimension === 3) {
    for (const tet of extracted[3]) {
      if (tet.length === 4) {
        measure += Math.abs(
          p3TetrahedronSignedVolume(
            vertices[tet[0]!]!,
            vertices[tet[1]!]!,
            vertices[tet[2]!]!,
            vertices[tet[3]!]!
          )
        );
      }
    }
  } else if (regionDimension === 2) {
    if (embeddingDimension === 3 && kind === 'BoundaryMeshRegion') {
      const stats = p3ComputePolyhedronVolumeAndArea(vertices, extracted[2]);
      measure = stats.surfaceArea;
    } else {
      for (const face of extracted[2]) {
        const pts = face.map((idx) => vertices[idx]!);
        measure += p3PolygonAreaND(pts);
      }
    }
  } else if (regionDimension === 1) {
    for (const edge of extracted[1]) {
      if (edge.length >= 2) {
        measure += p3VecDist(vertices[edge[0]!]!, vertices[edge[1]!]!);
      }
    }
  } else {
    measure = extracted[0].length;
  }

  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== embeddingDimension) return false;
    for (let k = 0; k < embeddingDimension; k++) {
      if ((pt[k] ?? 0) < bounds[k]![0] - 1e-9 || (pt[k] ?? 0) > bounds[k]![1] + 1e-9) {
        return false;
      }
    }
    if (regionDimension === 3) {
      for (const tet of extracted[3]) {
        if (tet.length !== 4) continue;
        const a = vertices[tet[0]!]!;
        const b = vertices[tet[1]!]!;
        const c = vertices[tet[2]!]!;
        const d = vertices[tet[3]!]!;
        const vTotal = p3TetrahedronSignedVolume(a, b, c, d);
        if (Math.abs(vTotal) < 1e-15) continue;
        const s = vTotal > 0 ? 1 : -1;
        const v0 = s * p3TetrahedronSignedVolume(pt, b, c, d);
        const v1 = s * p3TetrahedronSignedVolume(a, pt, c, d);
        const v2 = s * p3TetrahedronSignedVolume(a, b, pt, d);
        const v3 = s * p3TetrahedronSignedVolume(a, b, c, pt);
        const eps = -1e-9 * Math.abs(vTotal);
        if (v0 >= eps && v1 >= eps && v2 >= eps && v3 >= eps) return true;
      }
      return false;
    }
    if (regionDimension === 2) {
      if (embeddingDimension === 2) {
        for (const face of extracted[2]) {
          const ring = face.map((idx) => vertices[idx]!);
          if (p3PointInPolygon2D(pt, ring, 1e-9)) return true;
        }
        return false;
      }
      for (const face of extracted[2]) {
        if (face.length < 3) continue;
        const v0 = vertices[face[0]!]!;
        for (let i = 1; i < face.length - 1; i++) {
          if (
            p3ClosestPointOnTriangle(pt, v0, vertices[face[i]!]!, vertices[face[i + 1]!]!)
              .distance <= 1e-9
          ) {
            return true;
          }
        }
      }
      return false;
    }
    if (regionDimension === 1) {
      for (const edge of extracted[1]) {
        if (edge.length >= 2) {
          if (
            p3ClosestPointOnSegment(pt, vertices[edge[0]!]!, vertices[edge[1]!]!).distance <= 1e-9
          ) {
            return true;
          }
        }
      }
      return false;
    }
    for (const v of vertices) {
      if (p3VecDist(pt, v) <= 1e-9) return true;
    }
    return false;
  };

  return {
    _type: 'Region',
    kind,
    embeddingDimension,
    regionDimension,
    bounded: true,
    convex: false,
    constant: true,
    contains,
    bounds,
    measure,
    vertices: vertices.map((v) => v.slice()),
    cells: {
      ...(cells[0] ? { 0: cells[0].map((c) => c.slice()) } : {}),
      ...(cells[1] ? { 1: cells[1].map((c) => c.slice()) } : {}),
      ...(cells[2] ? { 2: cells[2].map((c) => c.slice()) } : {}),
      ...(cells[3] ? { 3: cells[3].map((c) => c.slice()) } : {}),
    },
    faces: extracted[2].map((f) => f.slice()),
    ...(metadata ? { metadata } : {}),
  };
}

/** Build a callable {@link P3AffineTransformObject} from an `(d+1) × (d+1)` homogeneous matrix. */
export function p3BuildAffineTransform(matrix: number[][], kind: string): P3AffineTransformObject {
  const n = matrix.length;
  const dimension = n - 1;
  const matCopy = matrix.map((row) => row.slice());

  const applyOne = (pt: readonly number[]): number[] => {
    const p = p3AssertPoint(pt, 'point', dimension);
    const out = new Array<number>(dimension).fill(0);
    let w = matCopy[dimension]![dimension]!;
    for (let j = 0; j < dimension; j++) w += matCopy[dimension]![j]! * p[j]!;
    if (Math.abs(w) < 1e-15) {
      throw new RangeError('Transformation produced zero homogeneous coordinate');
    }
    for (let i = 0; i < dimension; i++) {
      let s = matCopy[i]![dimension]!;
      for (let j = 0; j < dimension; j++) s += matCopy[i]![j]! * p[j]!;
      out[i] = s / w;
    }
    return out;
  };

  function apply(point: readonly number[]): number[];
  function apply(points: readonly (readonly number[])[]): number[][];
  function apply(input: readonly number[] | readonly (readonly number[])[]): number[] | number[][] {
    if (!Array.isArray(input) || input.length === 0) {
      throw new TypeError('pointOrPoints must be a non-empty point or array of points');
    }
    if (Array.isArray(input[0])) {
      const out: number[][] = [];
      for (let i = 0; i < input.length; i++) {
        const entry = input[i];
        if (!Array.isArray(entry)) {
          throw new TypeError(`pointOrPoints[${i}] must be a point array`);
        }
        out.push(applyOne(entry));
      }
      return out;
    }
    const coords: number[] = [];
    for (let i = 0; i < input.length; i++) {
      coords.push(p3AssertFiniteNumber(input[i], `point[${i}]`));
    }
    return applyOne(coords);
  }

  const inverse = (): P3AffineTransformObject => {
    const inv = p3InvertMatrixN(matCopy);
    if (!inv) {
      throw new RangeError(`${kind} is singular and cannot be inverted`);
    }
    return p3BuildAffineTransform(inv, `Inverse(${kind})`);
  };

  const compose = (other: P3AffineTransformObject): P3AffineTransformObject => {
    if (!p3IsObjectRecord(other) || other['_type'] !== 'TransformationFunction') {
      throw new TypeError('other must be a TransformationFunction');
    }
    if (other.dimension !== dimension) {
      throw new RangeError(
        `Cannot compose ${dimension}-D transform with ${other.dimension}-D transform`
      );
    }
    return p3BuildAffineTransform(p3MatMulN(matCopy, other.matrix), 'Composition');
  };

  return {
    _type: 'TransformationFunction',
    kind,
    dimension,
    matrix: matCopy,
    apply,
    inverse,
    compose,
  };
}

/** Extract compact vertex coordinates and remapped facet index arrays from a `ConvexHullResult`. */
export function p3ExtractHullMesh(
  points: readonly (readonly number[])[],
  hull: { readonly vertices: readonly number[]; readonly simplices: readonly (readonly number[])[] }
): { vertices: number[][]; faces: number[][] } {
  const remap = new Map<number, number>();
  const vertices: number[][] = [];
  for (const origIdx of hull.vertices) {
    remap.set(origIdx, vertices.length);
    vertices.push(points[origIdx]!.slice());
  }
  const faces = hull.simplices.map((tri) =>
    tri.map((origIdx) => {
      let mapped = remap.get(origIdx);
      if (mapped === undefined) {
        mapped = vertices.length;
        remap.set(origIdx, mapped);
        vertices.push(points[origIdx]!.slice());
      }
      return mapped;
    })
  );
  return { vertices, faces };
}
