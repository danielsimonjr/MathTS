/**
 * MATLAB-compatible `Triangulation`, `triangulation`, `DelaunayTriangulation`,
 * and all standalone triangulation query functions:
 * `edges`, `freeBoundary`, `faceNormal`, `vertexNormal`, `incenter`,
 * `circumcenter`, `featureEdges`, `pointLocation`, `tsearchn`, `nearestvertex`,
 * `vertexAttachments`, `edgeAttachments`, `barycentricToCartesian`, and
 * `triangulationIsConnected`.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { circumcircle } from '../polygons-predicates/circumcircle.js';
import { earClipping } from '../polygons-predicates/polygon-ops.js';
import { orient2D } from '../polygons-predicates/predicates.js';
import { Delaunay, barycentricFromTransform } from '../spatial/delaunay-nd.js';
import { KDTree } from '../spatial/kdtree.js';
import {
  circumsphereND,
  dotVec,
  invertSquareMatrix,
  normVec,
  simplexContent,
} from '../spatial/quickhull-nd.js';

/** Result of {@link incenter} and {@link circumcenter} on a triangulation. */
export interface CentersAndRadii {
  /** Center coordinates per simplex (`m x d`). */
  centers: number[][];
  /** Radius per simplex (`m`). */
  radii: number[];
}

/** Result of {@link pointLocation}. */
export interface PointLocationResult {
  /** 0-based simplex index containing each query point (`NaN` when outside). */
  ids: number[];
  /** Barycentric coordinates for each query point (all-`NaN` row when outside). */
  barycentric: number[][];
}

/** Result of {@link tsearchn}. */
export interface TsearchnResult {
  /** 0-based simplex index containing each query point (`NaN` when outside). */
  indices: number[];
  /** Barycentric coordinates for each query point (all-`NaN` row when outside). */
  barycentric: number[][];
}

/** Result of {@link nearestvertex}. */
export interface NearestVertexResult {
  /** 0-based nearest vertex index for each query point. */
  ids: number[];
  /** Euclidean distance to the nearest vertex for each query point. */
  distances: number[];
}

function edgeKey(u: number, v: number): string {
  return u < v ? `${u},${v}` : `${v},${u}`;
}

function facetKey(verts: readonly number[]): string {
  return verts
    .slice()
    .sort((a, b) => a - b)
    .join(',');
}

function cross3(a: readonly number[], b: readonly number[]): [number, number, number] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

function subVec(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i]! - b[i]!;
  return out;
}

function isReadonlyArray(v: unknown): v is readonly unknown[] {
  return Array.isArray(v);
}

function isBatchOfPoints(
  q: readonly number[] | readonly (readonly number[])[]
): q is readonly (readonly number[])[] {
  return q.length > 0 && isReadonlyArray(q[0]);
}

function normalizeQueryPoints(
  queryPoints: readonly number[] | readonly (readonly number[])[],
  dim: number,
  fn: string
): number[][] {
  if (!isReadonlyArray(queryPoints) || queryPoints.length === 0) {
    throw new TypeError(`${fn}: queryPoints must be a non-empty point or point list`);
  }
  const rows: number[][] = isBatchOfPoints(queryPoints)
    ? queryPoints.map((p) => p.slice())
    : [queryPoints.slice()];
  for (const r of rows) {
    if (!Array.isArray(r) || r.length !== dim) {
      throw new RangeError(`${fn}: every query point must have dimension ${dim}`);
    }
  }
  return rows;
}

/**
 * Computes the circumcenter and circumradius of a 3-D triangle `(a, b, c)` in
 * its supporting plane. Returns `null` when degenerate (collinear).
 */
function circumcircle3DTriangle(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[]
): { center: number[]; radius: number } | null {
  const ab = subVec(b, a);
  const ac = subVec(c, a);
  const abCrossAc = cross3(ab, ac);
  const denom = 2 * dotVec(abCrossAc, abCrossAc);
  if (!(denom > 1e-30)) return null;
  const ab2 = dotVec(ab, ab);
  const ac2 = dotVec(ac, ac);
  const t1 = cross3(abCrossAc, ab);
  const t2 = cross3(ac, abCrossAc);
  const rel = [
    (ac2 * t1[0] + ab2 * t2[0]) / denom,
    (ac2 * t1[1] + ab2 * t2[1]) / denom,
    (ac2 * t1[2] + ab2 * t2[2]) / denom,
  ];
  return {
    center: [a[0]! + rel[0]!, a[1]! + rel[1]!, a[2]! + rel[2]!],
    radius: Math.hypot(rel[0]!, rel[1]!, rel[2]!),
  };
}

/**
 * Computes barycentric coordinates of point `p` with respect to simplex vertices
 * `verts` (`k + 1` vertices in `R^d`, `k === d`). Returns `null` if degenerate.
 */
function simplexBarycentricFull(
  verts: readonly (readonly number[])[],
  p: readonly number[]
): number[] | null {
  const d = p.length;
  const vd = verts[d]!;
  const T: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (let col = 0; col < d; col++) {
    const vc = verts[col]!;
    for (let row = 0; row < d; row++) T[row]![col] = vc[row]! - vd[row]!;
  }
  const Tinv = invertSquareMatrix(T);
  if (Tinv === null) return null;
  Tinv.push(vd.slice());
  return barycentricFromTransform(Tinv, p);
}

/**
 * Simplicial triangulation object mirroring MATLAB's `triangulation` class.
 *
 * Represents triangles in 2-D or 3-D (surface meshes), tetrahedra in 3-D, or
 * general `k`-simplices in `R^d`.
 *
 * @example
 * const tr = triangulation([[0, 1, 2], [0, 2, 3]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
 * tr.edges(); // [[0,1], [0,2], [0,3], [1,2], [2,3]]
 */
export class Triangulation {
  /** Simplex connectivity list (`m x (k + 1)` 0-based vertex indices). */
  public readonly connectivityList: number[][];
  /** Vertex coordinates (`n x d`). */
  public readonly points: number[][];
  /** Embedding spatial dimension `d`. */
  public readonly dimension: number;
  /** Topological simplex dimension `k` (`connectivityList[0].length - 1`). */
  public readonly simplexDimension: number;

  private edgeSetCache: Set<string> | null = null;
  private kdTreeCache: KDTree | null = null;
  private transformCache: (number[][] | null)[] | null = null;

  constructor(
    connectivityInput: NativeMatrixInput<number[][]>,
    pointsInput: NativeMatrixInput<number[][]>
  ) {
    const conn = nativeMatrixRows(connectivityInput);
    const pts = nativeMatrixRows(pointsInput);
    if (!Array.isArray(conn) || !Array.isArray(pts) || pts.length === 0) {
      throw new TypeError(
        'Triangulation: requires a connectivity list and a non-empty array of points'
      );
    }
    const firstPt = pts[0];
    if (!Array.isArray(firstPt) || firstPt.length < 2) {
      throw new TypeError('Triangulation: points must have dimension >= 2');
    }
    const d = firstPt.length;
    const cleanPts: number[][] = new Array<number[]>(pts.length);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!Array.isArray(p) || p.length !== d) {
        throw new TypeError(`Triangulation: every point must have length ${d}`);
      }
      const copy = new Array<number>(d);
      for (let j = 0; j < d; j++) {
        if (typeof p[j] !== 'number' || !Number.isFinite(p[j])) {
          throw new RangeError('Triangulation: point coordinates must be finite');
        }
        copy[j] = p[j]!;
      }
      cleanPts[i] = copy;
    }

    const vertsPerSimplex = conn.length > 0 ? (conn[0]?.length ?? 0) : d + 1;
    if (conn.length > 0 && vertsPerSimplex < 2) {
      throw new RangeError('Triangulation: each simplex must have at least 2 vertices');
    }
    const cleanConn: number[][] = new Array<number[]>(conn.length);
    for (let i = 0; i < conn.length; i++) {
      const s = conn[i];
      if (!Array.isArray(s) || s.length !== vertsPerSimplex) {
        throw new TypeError(`Triangulation: every simplex must have ${vertsPerSimplex} vertices`);
      }
      const row = new Array<number>(vertsPerSimplex);
      for (let j = 0; j < vertsPerSimplex; j++) {
        const vi = s[j];
        if (typeof vi !== 'number' || !Number.isInteger(vi) || vi < 0 || vi >= cleanPts.length) {
          throw new RangeError(`Triangulation: vertex index ${String(vi)} out of range`);
        }
        row[j] = vi;
      }
      cleanConn[i] = row;
    }

    this.connectivityList = cleanConn;
    this.points = cleanPts;
    this.dimension = d;
    this.simplexDimension = vertsPerSimplex - 1;
  }

  /** Number of simplices in the triangulation. */
  public get size(): number {
    return this.connectivityList.length;
  }

  /** Unique undirected edges `[u, v]` (`u < v`) sorted lexicographically. */
  public edges(): [number, number][] {
    const map = new Map<string, [number, number]>();
    for (const s of this.connectivityList) {
      for (let i = 0; i < s.length; i++) {
        for (let j = i + 1; j < s.length; j++) {
          const u = Math.min(s[i]!, s[j]!);
          const v = Math.max(s[i]!, s[j]!);
          const key = `${u},${v}`;
          if (!map.has(key)) map.set(key, [u, v]);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  /**
   * Boundary facets belonging to exactly one simplex (boundary edges for 2-D
   * triangles or open 3-D surfaces; boundary triangles for 3-D tetrahedra).
   */
  public freeBoundary(): number[][] {
    const counts = new Map<string, { facet: number[]; count: number }>();
    for (const s of this.connectivityList) {
      const m = s.length;
      if (m === 3) {
        // Preserve directed edge order (s0->s1, s1->s2, s2->s0).
        const triEdges: [number, number][] = [
          [s[0]!, s[1]!],
          [s[1]!, s[2]!],
          [s[2]!, s[0]!],
        ];
        for (const e of triEdges) {
          const key = edgeKey(e[0], e[1]);
          const cur = counts.get(key);
          if (cur) cur.count += 1;
          else counts.set(key, { facet: [e[0], e[1]], count: 1 });
        }
      } else {
        for (let opp = 0; opp < m; opp++) {
          const f: number[] = [];
          for (let k = 0; k < m; k++) {
            if (k !== opp) f.push(s[k]!);
          }
          const key = facetKey(f);
          const cur = counts.get(key);
          if (cur) cur.count += 1;
          else counts.set(key, { facet: f, count: 1 });
        }
      }
    }
    const boundary: number[][] = [];
    for (const entry of counts.values()) {
      if (entry.count === 1) boundary.push(entry.facet);
    }
    return boundary;
  }

  /** Unit normal vector per 3-D triangular face (`ids` defaults to all faces). */
  public faceNormal(ids?: readonly number[]): number[][] {
    if (this.dimension !== 3 || this.simplexDimension !== 2) {
      throw new Error('faceNormal: requires a 3-D triangular surface triangulation');
    }
    const targetIds = ids ?? Array.from({ length: this.connectivityList.length }, (_, i) => i);
    const out: number[][] = new Array<number[]>(targetIds.length);
    for (let k = 0; k < targetIds.length; k++) {
      const id = targetIds[k]!;
      const tri = this.connectivityList[id];
      if (!tri) throw new RangeError(`faceNormal: triangle index ${id} out of range`);
      const a = this.points[tri[0]!]!;
      const b = this.points[tri[1]!]!;
      const c = this.points[tri[2]!]!;
      const n = cross3(subVec(b, a), subVec(c, a));
      const len = Math.hypot(n[0], n[1], n[2]);
      out[k] = len > 0 ? [n[0] / len, n[1] / len, n[2] / len] : [NaN, NaN, NaN];
    }
    return out;
  }

  /** Corner-angle-weighted unit normal per vertex of a 3-D triangular surface mesh. */
  public vertexNormal(ids?: readonly number[]): number[][] {
    if (this.dimension !== 3 || this.simplexDimension !== 2) {
      throw new Error('vertexNormal: requires a 3-D triangular surface triangulation');
    }
    const acc: [number, number, number][] = Array.from({ length: this.points.length }, () => [
      0, 0, 0,
    ]);
    for (const tri of this.connectivityList) {
      const i0 = tri[0]!;
      const i1 = tri[1]!;
      const i2 = tri[2]!;
      const a = this.points[i0]!;
      const b = this.points[i1]!;
      const c = this.points[i2]!;
      const n = cross3(subVec(b, a), subVec(c, a));
      const nLen = Math.hypot(n[0], n[1], n[2]);
      if (!(nLen > 0)) continue;
      const ux = n[0] / nLen;
      const uy = n[1] / nLen;
      const uz = n[2] / nLen;

      const corners: [number, readonly number[], readonly number[], readonly number[]][] = [
        [i0, a, b, c],
        [i1, b, c, a],
        [i2, c, a, b],
      ];
      for (const [vi, v, p1, p2] of corners) {
        const e1 = subVec(p1, v);
        const e2 = subVec(p2, v);
        const l1 = normVec(e1);
        const l2 = normVec(e2);
        const cosA = l1 > 0 && l2 > 0 ? Math.max(-1, Math.min(1, dotVec(e1, e2) / (l1 * l2))) : 1;
        const angle = Math.acos(cosA);
        acc[vi]![0] += ux * angle;
        acc[vi]![1] += uy * angle;
        acc[vi]![2] += uz * angle;
      }
    }
    const targetIds = ids ?? Array.from({ length: this.points.length }, (_, i) => i);
    return targetIds.map((vi) => {
      const v = acc[vi];
      if (!v) throw new RangeError(`vertexNormal: vertex index ${vi} out of range`);
      const len = Math.hypot(v[0], v[1], v[2]);
      return len > 0 ? [v[0] / len, v[1] / len, v[2] / len] : [NaN, NaN, NaN];
    });
  }

  /**
   * Sharp feature edges `[u, v]` (`u < v`) of a 3-D triangular surface mesh
   * whose dihedral normal angle strictly exceeds `filterAngle` radians
   * (default `Math.PI / 6` = 30°, matching MATLAB).
   */
  public featureEdges(filterAngle = Math.PI / 6): [number, number][] {
    if (this.dimension !== 3 || this.simplexDimension !== 2) {
      throw new Error('featureEdges: requires a 3-D triangular surface triangulation');
    }
    if (typeof filterAngle !== 'number' || !Number.isFinite(filterAngle) || filterAngle < 0) {
      throw new RangeError('featureEdges: filterAngle must be a finite non-negative number');
    }
    const normals = this.faceNormal();
    const edgeFaces = new Map<string, { edge: [number, number]; faces: number[] }>();
    for (let fi = 0; fi < this.connectivityList.length; fi++) {
      const tri = this.connectivityList[fi]!;
      const pairs: [number, number][] = [
        [tri[0]!, tri[1]!],
        [tri[1]!, tri[2]!],
        [tri[2]!, tri[0]!],
      ];
      for (const [a, b] of pairs) {
        const u = Math.min(a, b);
        const v = Math.max(a, b);
        const key = `${u},${v}`;
        let entry = edgeFaces.get(key);
        if (!entry) {
          entry = { edge: [u, v], faces: [] };
          edgeFaces.set(key, entry);
        }
        entry.faces.push(fi);
      }
    }

    const sharp: [number, number][] = [];
    for (const { edge, faces } of edgeFaces.values()) {
      if (faces.length !== 2) continue;
      const n1 = normals[faces[0]!]!;
      const n2 = normals[faces[1]!]!;
      const cosAng = Math.max(-1, Math.min(1, dotVec(n1, n2)));
      const angle = Math.acos(cosAng);
      if (angle > filterAngle) sharp.push(edge);
    }
    sharp.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return sharp;
  }

  /** Incenter and inradius of triangles (2-D/3-D) or tetrahedra (3-D). */
  public incenter(ids?: readonly number[]): CentersAndRadii {
    const targetIds = ids ?? Array.from({ length: this.connectivityList.length }, (_, i) => i);
    const centers: number[][] = [];
    const radii: number[] = [];

    for (const id of targetIds) {
      const s = this.connectivityList[id];
      if (!s) throw new RangeError(`incenter: simplex index ${id} out of range`);
      if (s.length === 3) {
        const A = this.points[s[0]!]!;
        const B = this.points[s[1]!]!;
        const C = this.points[s[2]!]!;
        const a = normVec(subVec(C, B));
        const b = normVec(subVec(A, C));
        const c = normVec(subVec(B, A));
        const perim = a + b + c;
        if (!(perim > 0)) {
          centers.push(new Array<number>(this.dimension).fill(NaN));
          radii.push(NaN);
          continue;
        }
        const ctr = new Array<number>(this.dimension);
        for (let j = 0; j < this.dimension; j++) {
          ctr[j] = (a * A[j]! + b * B[j]! + c * C[j]!) / perim;
        }
        const triArea = simplexContent([A, B, C]);
        centers.push(ctr);
        radii.push((2 * triArea) / perim);
      } else if (s.length === 4 && this.dimension === 3) {
        const A = this.points[s[0]!]!;
        const B = this.points[s[1]!]!;
        const C = this.points[s[2]!]!;
        const D = this.points[s[3]!]!;
        const a0 = simplexContent([B, C, D]);
        const a1 = simplexContent([A, C, D]);
        const a2 = simplexContent([A, B, D]);
        const a3 = simplexContent([A, B, C]);
        const areaSum = a0 + a1 + a2 + a3;
        if (!(areaSum > 0)) {
          centers.push([NaN, NaN, NaN]);
          radii.push(NaN);
          continue;
        }
        const ctr = [0, 1, 2].map(
          (j) => (a0 * A[j]! + a1 * B[j]! + a2 * C[j]! + a3 * D[j]!) / areaSum
        );
        const vol = simplexContent([A, B, C, D]);
        centers.push(ctr);
        radii.push((3 * vol) / areaSum);
      } else {
        throw new Error('incenter: supported for 2-D/3-D triangles and 3-D tetrahedra');
      }
    }
    return { centers, radii };
  }

  /** Circumcenter and circumradius of simplices (2-D/3-D triangles or N-D simplices). */
  public circumcenter(ids?: readonly number[]): CentersAndRadii {
    const targetIds = ids ?? Array.from({ length: this.connectivityList.length }, (_, i) => i);
    const centers: number[][] = [];
    const radii: number[] = [];

    for (const id of targetIds) {
      const s = this.connectivityList[id];
      if (!s) throw new RangeError(`circumcenter: simplex index ${id} out of range`);
      if (s.length === 3 && this.dimension === 2) {
        const a = this.points[s[0]!]!;
        const b = this.points[s[1]!]!;
        const c = this.points[s[2]!]!;
        const cc = circumcircle(a, b, c);
        if (cc === null) {
          centers.push([NaN, NaN]);
          radii.push(NaN);
        } else {
          centers.push([cc.ux, cc.uy]);
          radii.push(Math.hypot(a[0]! - cc.ux, a[1]! - cc.uy));
        }
      } else if (s.length === 3 && this.dimension === 3) {
        const res = circumcircle3DTriangle(
          this.points[s[0]!]!,
          this.points[s[1]!]!,
          this.points[s[2]!]!
        );
        if (res === null) {
          centers.push([NaN, NaN, NaN]);
          radii.push(NaN);
        } else {
          centers.push(res.center);
          radii.push(res.radius);
        }
      } else if (s.length === this.dimension + 1) {
        const res = circumsphereND(s.map((vi) => this.points[vi]!));
        if (res === null) {
          centers.push(new Array<number>(this.dimension).fill(NaN));
          radii.push(NaN);
        } else {
          centers.push(res.center);
          radii.push(res.radius);
        }
      } else {
        throw new Error(
          `circumcenter: unsupported simplex of ${s.length} vertices in ${this.dimension}-D`
        );
      }
    }
    return { centers, radii };
  }

  /** Lists simplex indices incident to each requested vertex (default all vertices). */
  public vertexAttachments(vertexIds?: readonly number[]): number[][] {
    const map: number[][] = Array.from({ length: this.points.length }, () => []);
    for (let si = 0; si < this.connectivityList.length; si++) {
      for (const vi of this.connectivityList[si]!) map[vi]!.push(si);
    }
    if (vertexIds === undefined) return map;
    return vertexIds.map((vi) => {
      if (!Number.isInteger(vi) || vi < 0 || vi >= this.points.length) {
        throw new RangeError(`vertexAttachments: vertex index ${vi} out of range`);
      }
      return map[vi]!.slice();
    });
  }

  /** Lists simplex indices sharing each queried edge `[v1, v2]`. */
  public edgeAttachments(
    edgesInput: readonly number[] | readonly (readonly number[])[]
  ): number[][] {
    if (!isReadonlyArray(edgesInput) || edgesInput.length === 0) {
      throw new TypeError('edgeAttachments: expected an edge [v1, v2] or list of edges');
    }
    const queryEdges: [number, number][] = isBatchOfPoints(edgesInput)
      ? edgesInput.map((e) => {
          if (e.length !== 2)
            throw new RangeError('edgeAttachments: every edge must have 2 vertices');
          return [e[0]!, e[1]!];
        })
      : (() => {
          if (edgesInput.length !== 2) {
            throw new RangeError('edgeAttachments: edge must have 2 vertices');
          }
          return [[edgesInput[0]!, edgesInput[1]!]];
        })();

    const edgeMap = new Map<string, number[]>();
    for (let si = 0; si < this.connectivityList.length; si++) {
      const s = this.connectivityList[si]!;
      for (let i = 0; i < s.length; i++) {
        for (let j = i + 1; j < s.length; j++) {
          const key = edgeKey(s[i]!, s[j]!);
          let arr = edgeMap.get(key);
          if (!arr) {
            arr = [];
            edgeMap.set(key, arr);
          }
          arr.push(si);
        }
      }
    }

    return queryEdges.map(([u, v]) => (edgeMap.get(edgeKey(u, v)) ?? []).slice());
  }

  /** Returns `true` if vertices `v1` and `v2` share an edge in this triangulation. */
  public isConnected(v1: number, v2: number): boolean;
  public isConnected(pairs: readonly (readonly [number, number])[]): boolean[];
  public isConnected(
    v1OrPairs: number | readonly (readonly [number, number])[],
    v2?: number
  ): boolean | boolean[] {
    if (this.edgeSetCache === null) {
      this.edgeSetCache = new Set<string>();
      for (const [u, v] of this.edges()) this.edgeSetCache.add(edgeKey(u, v));
    }
    if (Array.isArray(v1OrPairs)) {
      return v1OrPairs.map(([a, b]) => this.edgeSetCache!.has(edgeKey(a, b)));
    }
    if (typeof v1OrPairs !== 'number' || typeof v2 !== 'number') {
      throw new TypeError(
        'Triangulation.isConnected: expected vertex indices (v1, v2) or pair list'
      );
    }
    return this.edgeSetCache.has(edgeKey(v1OrPairs, v2));
  }

  /** Nearest triangulation vertex and Euclidean distance for each query point. */
  public nearestvertex(
    queryPoints: readonly number[] | readonly (readonly number[])[]
  ): NearestVertexResult {
    const qs = normalizeQueryPoints(queryPoints, this.dimension, 'nearestvertex');
    if (this.kdTreeCache === null) {
      this.kdTreeCache = new KDTree(this.points);
    }
    const ids: number[] = new Array<number>(qs.length);
    const distances: number[] = new Array<number>(qs.length);
    for (let i = 0; i < qs.length; i++) {
      const res = this.kdTreeCache.query(qs[i]!, 1);
      if ('index' in res) {
        ids[i] = res.index;
        distances[i] = res.distance;
      } else {
        ids[i] = NaN;
        distances[i] = NaN;
      }
    }
    return { ids, distances };
  }

  /**
   * Locates the enclosing simplex and barycentric coordinates for each query
   * point (returns `NaN` when a query point lies outside all simplices).
   */
  public pointLocation(
    queryPoints: readonly number[] | readonly (readonly number[])[],
    tol = 1e-11
  ): PointLocationResult {
    if (this.simplexDimension !== this.dimension) {
      throw new Error(
        `pointLocation: requires full-dimensional simplices (simplexDim=${this.simplexDimension}, dim=${this.dimension})`
      );
    }
    const qs = normalizeQueryPoints(queryPoints, this.dimension, 'pointLocation');
    const d = this.dimension;

    if (this.transformCache === null) {
      this.transformCache = this.connectivityList.map((s) => {
        const vd = this.points[s[d]!]!;
        const T: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
        for (let col = 0; col < d; col++) {
          const vc = this.points[s[col]!]!;
          for (let row = 0; row < d; row++) T[row]![col] = vc[row]! - vd[row]!;
        }
        const Tinv = invertSquareMatrix(T);
        if (Tinv === null) return null;
        Tinv.push(vd.slice());
        return Tinv;
      });
    }

    const ids: number[] = new Array<number>(qs.length).fill(NaN);
    const barycentric: number[][] = new Array<number[]>(qs.length);

    for (let qi = 0; qi < qs.length; qi++) {
      const q = qs[qi]!;
      let foundId = NaN;
      let foundBary: number[] = new Array<number>(d + 1).fill(NaN);

      if (q.every((v) => Number.isFinite(v))) {
        for (let si = 0; si < this.connectivityList.length; si++) {
          const tr = this.transformCache[si];
          if (tr === null || tr === undefined) continue;
          const b = barycentricFromTransform(tr, q);
          let inside = true;
          for (let k = 0; k <= d; k++) {
            if (!(b[k]! >= -tol)) {
              inside = false;
              break;
            }
          }
          if (inside) {
            foundId = si;
            foundBary = b;
            break;
          }
        }
      }
      ids[qi] = foundId;
      barycentric[qi] = foundBary;
    }
    return { ids, barycentric };
  }

  /**
   * Converts barycentric coordinates relative to simplex ID(s) into Cartesian
   * coordinates.
   */
  public barycentricToCartesian(
    simplexIds: number | readonly number[],
    baryCoords: readonly number[] | readonly (readonly number[])[]
  ): number[][] {
    const idList = typeof simplexIds === 'number' ? [simplexIds] : Array.from(simplexIds);
    const baryList = isBatchOfPoints(baryCoords)
      ? baryCoords.map((r) => r.slice())
      : [baryCoords.slice()];
    if (idList.length !== baryList.length) {
      throw new RangeError(
        `barycentricToCartesian: simplexIds length (${idList.length}) must match baryCoords length (${baryList.length})`
      );
    }
    const kVerts = this.simplexDimension + 1;
    const out: number[][] = new Array<number[]>(idList.length);
    for (let i = 0; i < idList.length; i++) {
      const sid = idList[i]!;
      const s = this.connectivityList[sid];
      if (!s) throw new RangeError(`barycentricToCartesian: simplex index ${sid} out of range`);
      const b = baryList[i]!;
      if (b.length !== kVerts) {
        throw new RangeError(`barycentricToCartesian: expected ${kVerts} barycentric weights`);
      }
      const pt = new Array<number>(this.dimension).fill(0);
      for (let v = 0; v < kVerts; v++) {
        const w = b[v]!;
        const pv = this.points[s[v]!]!;
        for (let j = 0; j < this.dimension; j++) pt[j]! += w * pv[j]!;
      }
      out[i] = pt;
    }
    return out;
  }

  /** Total `k`-dimensional content (area of 2-D triangles, volume of 3-D tetrahedra). */
  public totalMeasure(): number {
    let sum = 0;
    for (const s of this.connectivityList) {
      sum += simplexContent(s.map((vi) => this.points[vi]!));
    }
    return sum;
  }
}

/**
 * Checks whether open segment `(p1, p2)` properly intersects open segment `(p3, p4)`.
 */
function segmentsStrictlyCross2D(
  p1: readonly number[],
  p2: readonly number[],
  p3: readonly number[],
  p4: readonly number[]
): boolean {
  const o1 = orient2D(p1, p2, p3);
  const o2 = orient2D(p1, p2, p4);
  const o3 = orient2D(p3, p4, p1);
  const o4 = orient2D(p3, p4, p2);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

/**
 * Enforces constrained edges in a 2-D triangle mesh via cavity removal and
 * ear-clipping retriangulation of the upper and lower cavities on each side of
 * the constrained edge.
 */
function enforceConstraints2D(
  points: readonly (readonly number[])[],
  initialTris: number[][],
  constraints: readonly (readonly [number, number])[]
): number[][] {
  let tris = initialTris.map((t) => t.slice());

  for (const [u, v] of constraints) {
    if (u === v) continue;
    const keyUV = edgeKey(u, v);
    const hasEdge = tris.some(
      (t) =>
        edgeKey(t[0]!, t[1]!) === keyUV ||
        edgeKey(t[1]!, t[2]!) === keyUV ||
        edgeKey(t[2]!, t[0]!) === keyUV
    );
    if (hasEdge) continue;

    const pu = points[u]!;
    const pv = points[v]!;

    // Collect all triangles that have an edge strictly crossing segment (u, v).
    const intersectingIndices = new Set<number>();
    for (let ti = 0; ti < tris.length; ti++) {
      const t = tris[ti]!;
      if (t.includes(u) && t.includes(v)) continue;
      const es: [number, number][] = [
        [t[0]!, t[1]!],
        [t[1]!, t[2]!],
        [t[2]!, t[0]!],
      ];
      for (const [ea, eb] of es) {
        if (ea === u || ea === v || eb === u || eb === v) continue;
        if (segmentsStrictlyCross2D(pu, pv, points[ea]!, points[eb]!)) {
          intersectingIndices.add(ti);
          break;
        }
      }
    }
    if (intersectingIndices.size === 0) continue;

    // Extract directed boundary edges of the removed cavity.
    const edgeCounts = new Map<string, { a: number; b: number; count: number }>();
    for (const ti of intersectingIndices) {
      const t = tris[ti]!;
      // Ensure CCW orientation so cavity boundary runs CCW.
      const oriented =
        orient2D(points[t[0]!]!, points[t[1]!]!, points[t[2]!]!) < 0 ? [t[0]!, t[2]!, t[1]!] : t;
      const es: [number, number][] = [
        [oriented[0]!, oriented[1]!],
        [oriented[1]!, oriented[2]!],
        [oriented[2]!, oriented[0]!],
      ];
      for (const [a, b] of es) {
        const k = edgeKey(a, b);
        const cur = edgeCounts.get(k);
        if (cur) cur.count += 1;
        else edgeCounts.set(k, { a, b, count: 1 });
      }
    }

    const nextMap = new Map<number, number>();
    for (const entry of edgeCounts.values()) {
      if (entry.count === 1) nextMap.set(entry.a, entry.b);
    }
    if (!nextMap.has(u) || !nextMap.has(v)) continue;

    // Trace the two half-cavities: u -> ... -> v and v -> ... -> u.
    const traceChain = (start: number, end: number): number[] | null => {
      const chain: number[] = [start];
      let cur = start;
      for (let guard = 0; guard <= nextMap.size; guard++) {
        const nxt = nextMap.get(cur);
        if (nxt === undefined) return null;
        chain.push(nxt);
        if (nxt === end) return chain;
        cur = nxt;
      }
      return null;
    };

    const chain1 = traceChain(u, v);
    const chain2 = traceChain(v, u);
    if (!chain1 || !chain2) continue;

    const triangulateCavity = (loop: number[]): number[][] => {
      if (loop.length < 3) return [];
      if (loop.length === 3) {
        const a = loop[0]!;
        const b = loop[1]!;
        const c = loop[2]!;
        return orient2D(points[a]!, points[b]!, points[c]!) < 0 ? [[a, c, b]] : [[a, b, c]];
      }
      const polyPts = loop.map((idx) => points[idx]!);
      const localTris = earClipping(polyPts);
      return localTris.map(([i, j, k]) => {
        const a = loop[i]!;
        const b = loop[j]!;
        const c = loop[k]!;
        return orient2D(points[a]!, points[b]!, points[c]!) < 0 ? [a, c, b] : [a, b, c];
      });
    };

    const newTris = [...triangulateCavity(chain1), ...triangulateCavity(chain2)];
    if (newTris.length > 0) {
      tris = tris.filter((_, idx) => !intersectingIndices.has(idx));
      tris.push(...newTris);
    }
  }
  return tris;
}

/**
 * Constrained / N-D Delaunay triangulation object mirroring MATLAB's
 * `delaunayTriangulation` class (extends {@link Triangulation}).
 *
 * For backward compatibility, the lowercase function `delaunayTriangulation(points)`
 * continues returning `number[][]`; construct `new DelaunayTriangulation(points, constraints?)`
 * for the full object API including `constraints` and `isInterior()`.
 */
export class DelaunayTriangulation extends Triangulation {
  /** Constrained edge pairs `[u, v]` (empty when unconstrained). */
  public readonly constraints: [number, number][];

  constructor(
    pointsInput: NativeMatrixInput<number[][]>,
    constraintsInput?: readonly (readonly [number, number])[]
  ) {
    const rawPts = nativeMatrixRows(pointsInput).map((p) => p.slice());
    const del = new Delaunay(rawPts);
    let simplices = del.simplices.map((s) => s.slice());
    const constraints: [number, number][] = constraintsInput
      ? constraintsInput.map(([u, v]) => [u, v])
      : [];

    if (constraints.length > 0) {
      if (del.ndim !== 2) {
        throw new Error('DelaunayTriangulation: edge constraints are supported in 2-D only');
      }
      for (const [u, v] of constraints) {
        if (
          !Number.isInteger(u) ||
          !Number.isInteger(v) ||
          u < 0 ||
          v < 0 ||
          u >= rawPts.length ||
          v >= rawPts.length
        ) {
          throw new RangeError(`DelaunayTriangulation: constraint edge [${u}, ${v}] out of range`);
        }
      }
      simplices = enforceConstraints2D(rawPts, simplices, constraints);
    }

    super(simplices, rawPts);
    this.constraints = constraints;
  }

  /**
   * Returns a boolean per triangle indicating whether it lies inside the
   * constrained boundary polygon(s) (matching MATLAB `delaunayTriangulation.isInterior`).
   * When no constraints are set, returns all `true`.
   */
  public isInterior(): boolean[] {
    if (this.constraints.length === 0) {
      return new Array<boolean>(this.connectivityList.length).fill(true);
    }
    // Ray-cast from each triangle centroid against the constraint edges (even-odd rule).
    return this.connectivityList.map((tri) => {
      const a = this.points[tri[0]!]!;
      const b = this.points[tri[1]!]!;
      const c = this.points[tri[2]!]!;
      const cx = (a[0]! + b[0]! + c[0]!) / 3;
      const cy = (a[1]! + b[1]! + c[1]!) / 3;
      let crossings = 0;
      for (const [u, v] of this.constraints) {
        const pu = this.points[u]!;
        const pv = this.points[v]!;
        const y1 = pu[1]!;
        const y2 = pv[1]!;
        if (y1 > cy !== y2 > cy) {
          const xCross = pu[0]! + ((cy - y1) * (pv[0]! - pu[0]!)) / (y2 - y1);
          if (cx < xCross) crossings += 1;
        }
      }
      return crossings % 2 === 1;
    });
  }
}

/**
 * Creates a {@link Triangulation} object (MATLAB `triangulation(T, P)` parity).
 *
 * @param connectivityList - Simplex connectivity matrix (`m x (k + 1)`).
 * @param points - Vertex coordinate matrix (`n x d`).
 * @returns A {@link Triangulation} instance.
 */
export function triangulation(
  connectivityList: NativeMatrixInput<number[][]>,
  points: NativeMatrixInput<number[][]>
): Triangulation {
  return new Triangulation(connectivityList, points);
}

/** Returns unique sorted edges `[u, v]` (`u < v`) of a {@link Triangulation}. */
export function edges(tr: Triangulation): [number, number][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('edges: expected a Triangulation instance');
  }
  return tr.edges();
}

/** Returns boundary facets shared by only one simplex in a {@link Triangulation}. */
export function freeBoundary(tr: Triangulation): number[][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('freeBoundary: expected a Triangulation instance');
  }
  return tr.freeBoundary();
}

/** Returns unit face normals of a 3-D triangular {@link Triangulation}. */
export function faceNormal(tr: Triangulation, ids?: readonly number[]): number[][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('faceNormal: expected a Triangulation instance');
  }
  return tr.faceNormal(ids);
}

/** Returns area-weighted unit vertex normals of a 3-D triangular {@link Triangulation}. */
export function vertexNormal(tr: Triangulation, ids?: readonly number[]): number[][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('vertexNormal: expected a Triangulation instance');
  }
  return tr.vertexNormal(ids);
}

/** Returns sharp feature edges `[u, v]` of a 3-D triangular {@link Triangulation}. */
export function featureEdges(tr: Triangulation, filterAngle = Math.PI / 6): [number, number][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('featureEdges: expected a Triangulation instance');
  }
  return tr.featureEdges(filterAngle);
}

/** Returns incenters and inradii of simplices in a {@link Triangulation}. */
export function incenter(tr: Triangulation, ids?: readonly number[]): CentersAndRadii {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('incenter: expected a Triangulation instance');
  }
  return tr.incenter(ids);
}

/**
 * Computes circumcenters and circumradii for a {@link Triangulation}, or for a
 * single triangle/tetrahedron passed directly as vertex coordinates.
 *
 * @param trOrA - Either a {@link Triangulation}, or first vertex coordinate array.
 * @param idsOrB - Optional simplex IDs (for `Triangulation`), or second vertex `b`.
 * @param c - Third vertex `c` (when passing vertices directly).
 * @param d - Optional fourth vertex `d` for a 3-D tetrahedron.
 */
export function circumcenter(tr: Triangulation, ids?: readonly number[]): CentersAndRadii;
export function circumcenter(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d?: readonly number[]
): { center: number[]; radius: number } | null;
export function circumcenter(
  trOrA: Triangulation | readonly number[],
  idsOrB?: readonly number[],
  c?: readonly number[],
  d?: readonly number[]
): CentersAndRadii | { center: number[]; radius: number } | null {
  if (trOrA instanceof Triangulation) {
    return trOrA.circumcenter(idsOrB);
  }
  if (!Array.isArray(trOrA) || !Array.isArray(idsOrB) || !Array.isArray(c)) {
    throw new TypeError(
      'circumcenter: expected a Triangulation instance or 3 (or 4) vertex coordinate arrays'
    );
  }
  if (d !== undefined) {
    if (!Array.isArray(d)) throw new TypeError('circumcenter: fourth vertex must be an array');
    return circumsphereND([trOrA, idsOrB, c, d]);
  }
  if (trOrA.length === 2 && idsOrB.length === 2 && c.length === 2) {
    const cc = circumcircle(trOrA.slice(), idsOrB.slice(), c.slice());
    if (cc === null) return null;
    return {
      center: [cc.ux, cc.uy],
      radius: Math.hypot(trOrA[0]! - cc.ux, trOrA[1]! - cc.uy),
    };
  }
  if (trOrA.length === 3 && idsOrB.length === 3 && c.length === 3) {
    return circumcircle3DTriangle(trOrA, idsOrB, c);
  }
  throw new RangeError('circumcenter: unsupported vertex dimensions');
}

/** Locates simplex IDs and barycentric coordinates for query points in a {@link Triangulation}. */
export function pointLocation(
  tr: Triangulation,
  queryPoints: readonly number[] | readonly (readonly number[])[],
  tol = 1e-11
): PointLocationResult {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('pointLocation: expected a Triangulation instance');
  }
  return tr.pointLocation(queryPoints, tol);
}

/**
 * N-dimensional enclosing simplex search (MATLAB `tsearchn(X, TRI, XI)` parity).
 *
 * @param points - Vertex coordinates (`n x d`).
 * @param simplices - Simplex connectivity array (`m x (d + 1)`).
 * @param queryPoints - Single point `number[]` or point array `number[][]`.
 * @returns `{ indices, barycentric }` with `NaN` for points outside all simplices.
 */
export function tsearchn(
  points: NativeMatrixInput<number[][]>,
  simplices: NativeMatrixInput<number[][]>,
  queryPoints: readonly number[] | readonly (readonly number[])[],
  tol = 1e-11
): TsearchnResult {
  const tr = new Triangulation(simplices, points);
  const { ids, barycentric } = tr.pointLocation(queryPoints, tol);
  return { indices: ids, barycentric };
}

/** Finds nearest vertex ID and Euclidean distance for query points in a {@link Triangulation}. */
export function nearestvertex(
  tr: Triangulation,
  queryPoints: readonly number[] | readonly (readonly number[])[]
): NearestVertexResult {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('nearestvertex: expected a Triangulation instance');
  }
  return tr.nearestvertex(queryPoints);
}

/** Returns simplex indices attached to each vertex of a {@link Triangulation}. */
export function vertexAttachments(tr: Triangulation, vertexIds?: readonly number[]): number[][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('vertexAttachments: expected a Triangulation instance');
  }
  return tr.vertexAttachments(vertexIds);
}

/** Returns simplex indices sharing each queried edge `[u, v]` of a {@link Triangulation}. */
export function edgeAttachments(
  tr: Triangulation,
  edgesInput: readonly number[] | readonly (readonly number[])[]
): number[][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('edgeAttachments: expected a Triangulation instance');
  }
  return tr.edgeAttachments(edgesInput);
}

/** Converts barycentric coordinates to Cartesian coordinates in a {@link Triangulation}. */
export function barycentricToCartesian(
  tr: Triangulation,
  simplexIds: number | readonly number[],
  baryCoords: readonly number[] | readonly (readonly number[])[]
): number[][] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('barycentricToCartesian: expected a Triangulation instance');
  }
  return tr.barycentricToCartesian(simplexIds, baryCoords);
}

/**
 * Checks whether vertex pairs are connected by an edge in a {@link Triangulation}
 * (MATLAB `isConnected` for triangulations; named `triangulationIsConnected` to
 * avoid colliding with graph connectivity `isConnected`).
 */
export function triangulationIsConnected(tr: Triangulation, v1: number, v2: number): boolean;
export function triangulationIsConnected(
  tr: Triangulation,
  pairs: readonly (readonly [number, number])[]
): boolean[];
export function triangulationIsConnected(
  tr: Triangulation,
  v1OrPairs: number | readonly (readonly [number, number])[],
  v2?: number
): boolean | boolean[] {
  if (!(tr instanceof Triangulation)) {
    throw new TypeError('triangulationIsConnected: expected a Triangulation instance');
  }
  if (typeof v1OrPairs === 'number') {
    if (typeof v2 !== 'number') {
      throw new TypeError(
        'triangulationIsConnected: expected vertex indices (v1, v2) or pair list'
      );
    }
    return tr.isConnected(v1OrPairs, v2);
  }
  if (Array.isArray(v1OrPairs)) {
    return tr.isConnected(v1OrPairs);
  }
  throw new TypeError('triangulationIsConnected: expected vertex indices (v1, v2) or pair list');
}

export { simplexBarycentricFull };
