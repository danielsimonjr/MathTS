/**
 * Geometry factory constructors: {@link fegeometry}, {@link geometryFromEdges},
 * {@link geometryFromMesh}, and {@link importGeometry} (ASCII STL, Binary STL,
 * Wavefront OBJ, mesh arrays, `dl` edge matrices, analytical shapes, and
 * `BoundaryMeshRegion` / duck-typed `MeshRegion` inputs).
 *
 * Completely browser-safe (uses pure `DataView` / `Uint8Array` / string parsing
 * with zero Node.js builtin imports).
 *
 * @packageDocumentation
 */

import type { DuckMeshRegion } from '../pde-core/types.js';
import { assertFiniteNumber, assertPositiveNumber } from '../pde-core/validation.js';
import { decsg, polygonSignedArea } from './csg.js';
import {
  AnalyticGeometry,
  DiscreteGeometry,
  PDEGeometry,
  buildAnalyticGeometryFromDL,
  triangleArea3D,
  type PDEGeometryCell,
  type PDEGeometryEdge,
  type PDEGeometryFace,
} from './geometry-base.js';
import { createCuboidGeometry, extrude } from './geometry-ops.js';
import { BoundaryMeshRegion } from './boundary-mesh-region.js';

/** Analytical shape descriptor accepted by {@link fegeometry}. */
export type PDEShapeDescriptor =
  | { shape: 'rectangle'; x: [number, number]; y: [number, number] }
  | { shape: 'circle'; center?: [number, number]; radius: number }
  | { shape: 'ellipse'; center?: [number, number]; rx: number; ry: number; rotation?: number }
  | { shape: 'polygon'; vertices: Array<[number, number]> }
  | { shape: 'cuboid'; x: [number, number]; y: [number, number]; z: [number, number] }
  | {
      shape: 'cylinder';
      center?: [number, number];
      radius: number;
      height?: number;
      z?: [number, number];
    }
  | { shape: 'sphere'; center?: [number, number, number]; radius: number };

/** Union of inputs accepted by {@link fegeometry}. */
export type PDEGeometryInput =
  | PDEGeometry
  | BoundaryMeshRegion
  | DuckMeshRegion
  | PDEShapeDescriptor
  | number[][]
  | string
  | Uint8Array
  | ArrayBuffer
  | { Nodes: number[][]; Elements: number[][] }
  | { nodes: number[][]; elements: number[][] };

/** Structural view of a model that accepts a geometry attachment (`PDEModel` / `FEModel`). */
interface GeometryAttachableModel {
  Geometry?: PDEGeometry;
  _attachGeometry?: (g: PDEGeometry) => void;
}

function isAttachableModel(x: unknown): x is GeometryAttachableModel {
  return (
    typeof x === 'object' &&
    x !== null &&
    ('_attachGeometry' in x || ('Geometry' in x && ('PDESystemSize' in x || 'AnalysisType' in x)))
  );
}

/** Build a 3-D cylinder {@link AnalyticGeometry}. */
function createCylinderGeometry(
  center: [number, number],
  radius: number,
  z: [number, number],
  nSeg = 32
): AnalyticGeometry {
  const r = assertPositiveNumber('fegeometry', 'radius', radius);
  const [z0, z1] = z;
  if (!(z1 > z0)) throw new RangeError('fegeometry: cylinder z[1] must be > z[0]');
  const poly: Array<[number, number]> = [];
  for (let i = 0; i < nSeg; i++) {
    const a = (2 * Math.PI * i) / nSeg;
    poly.push([center[0] + r * Math.cos(a), center[1] + r * Math.sin(a)]);
  }
  const base2d = createPolygonGeometry(poly);
  const extruded = extrude(base2d, [z0, z1]).toData();
  // Replace primitive with exact analytic cylinder and exact face areas
  const dz = z1 - z0;
  const capArea = Math.PI * r * r;
  extruded.faces[0] = { ...extruded.faces[0], faceArea: capArea };
  extruded.faces[1] = { ...extruded.faces[1], faceArea: capArea };
  const latArcArea = (2 * Math.PI * r * dz) / nSeg;
  for (let i = 2; i < extruded.faces.length; i++) {
    extruded.faces[i] = { ...extruded.faces[i], faceArea: latArcArea };
  }
  extruded.cells[0] = {
    ...extruded.cells[0],
    bbox: [
      [center[0] - r, center[0] + r],
      [center[1] - r, center[1] + r],
      [z0, z1],
    ],
    primitive: { kind: 'cylinder', center: [center[0], center[1]], radius: r, z: [z0, z1] },
  };
  return new AnalyticGeometry(extruded);
}

/** Build a 3-D sphere {@link AnalyticGeometry} with icosphere boundary facets. */
function createSphereGeometry(center: [number, number, number], radius: number): AnalyticGeometry {
  const r = assertPositiveNumber('fegeometry', 'radius', radius);
  const [cx, cy, cz] = center;
  // Regular icosahedron vertices projected to radius r
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw: Array<[number, number, number]> = [
    [-1, phi, 0],
    [1, phi, 0],
    [-1, -phi, 0],
    [1, -phi, 0],
    [0, -1, phi],
    [0, 1, phi],
    [0, -1, -phi],
    [0, 1, -phi],
    [phi, 0, -1],
    [phi, 0, 1],
    [-phi, 0, -1],
    [-phi, 0, 1],
  ];
  const vertices = raw.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return [cx + (r * x) / len, cy + (r * y) / len, cz + (r * z) / len];
  });
  const triangles: Array<[number, number, number]> = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  const edgeMap = new Map<string, PDEGeometryEdge>();
  for (const [a, b, c] of triangles) {
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      const k = `${lo},${hi}`;
      if (!edgeMap.has(k)) {
        edgeMap.set(k, {
          id: edgeMap.size + 1,
          curveType: 'line',
          startVertex: lo + 1,
          endVertex: hi + 1,
          leftFace: 1,
          rightFace: 0,
          faces: [1],
        });
      }
    }
  }
  const edgeIds = [...edgeMap.values()].map((e) => e.id);
  const face: PDEGeometryFace = {
    id: 1,
    edges: edgeIds,
    triangles,
    cells: [1],
    faceArea: 4 * Math.PI * r * r,
  };
  const cell: PDEGeometryCell = {
    id: 1,
    faces: [1],
    edges: edgeIds,
    bbox: [
      [cx - r, cx + r],
      [cy - r, cy + r],
      [cz - r, cz + r],
    ],
    primitive: { kind: 'sphere', center: [cx, cy, cz], radius: r },
  };
  return new AnalyticGeometry({
    dimension: 3,
    vertices,
    edges: [...edgeMap.values()],
    faces: [face],
    cells: [cell],
  });
}

/** Build a 2-D polygonal {@link AnalyticGeometry} via `decsg`. */
function createPolygonGeometry(pts: ReadonlyArray<readonly [number, number]>): AnalyticGeometry {
  if (pts.length < 3) throw new RangeError('fegeometry: polygon requires at least 3 vertices');
  const ccw: Array<[number, number]> = pts.map(([x, y]) => [
    assertFiniteNumber('fegeometry', 'x', x),
    assertFiniteNumber('fegeometry', 'y', y),
  ]);
  if (polygonSignedArea(ccw) < 0) ccw.reverse();
  const gd: number[] = [2, ccw.length, ...ccw.map((p) => p[0]), ...ccw.map((p) => p[1])];
  const { dl } = decsg(gd);
  return buildAnalyticGeometryFromDL(dl);
}

/**
 * Create a 2-D {@link AnalyticGeometry} from a MATLAB decomposed geometry matrix
 * `dl` (or from a CSG edge callback).
 *
 * Accepts either `geometryFromEdges(model, dl)` (attaching to `model` and
 * returning the geometry) or `geometryFromEdges(dl)` standalone.
 */
export function geometryFromEdges(
  modelOrDl: GeometryAttachableModel | number[][],
  dlArg?: number[][]
): AnalyticGeometry {
  let model: GeometryAttachableModel | undefined;
  let dl: number[][];
  if (isAttachableModel(modelOrDl)) {
    model = modelOrDl;
    if (!dlArg) throw new TypeError('geometryFromEdges: decomposed geometry matrix dl is required');
    dl = dlArg;
  } else {
    dl = modelOrDl;
  }
  const geom = buildAnalyticGeometryFromDL(dl);
  if (model) {
    if (model._attachGeometry) model._attachGeometry(geom);
    else model.Geometry = geom;
  }
  return geom;
}

/**
 * Normalize node/element arrays in either MATLAB (`dim × Np`, 1-based) or
 * row-major (`Np × dim`, 0-based or 1-based) conventions.
 */
function normalizeMeshArrays(
  fn: string,
  rawNodes: number[][],
  rawElements: number[][]
): { vertices: number[][]; elements0: number[][]; dim: 2 | 3 } {
  if (!Array.isArray(rawNodes) || rawNodes.length === 0 || !Array.isArray(rawNodes[0])) {
    throw new TypeError(`${fn}: nodes must be a non-empty 2-D numeric array`);
  }
  if (!Array.isArray(rawElements) || rawElements.length === 0 || !Array.isArray(rawElements[0])) {
    throw new TypeError(`${fn}: elements must be a non-empty 2-D numeric array`);
  }

  // Detect dim × Np (MATLAB) vs Np × dim (row-major)
  let vertices: number[][];
  let dim: 2 | 3;
  if ((rawNodes.length === 2 || rawNodes.length === 3) && rawNodes[0].length > 3) {
    dim = rawNodes.length as 2 | 3;
    const nPts = rawNodes[0].length;
    vertices = Array.from({ length: nPts }, (_, j) =>
      Array.from({ length: dim }, (_, d) =>
        assertFiniteNumber(fn, `nodes[${d}][${j}]`, rawNodes[d][j])
      )
    );
  } else if (rawNodes[0].length === 2 || rawNodes[0].length === 3) {
    dim = rawNodes[0].length as 2 | 3;
    vertices = rawNodes.map((row, i) =>
      row.map((v, d) => assertFiniteNumber(fn, `nodes[${i}][${d}]`, v))
    );
  } else if (rawNodes.length === 2 || rawNodes.length === 3) {
    dim = rawNodes.length as 2 | 3;
    const nPts = rawNodes[0].length;
    vertices = Array.from({ length: nPts }, (_, j) =>
      Array.from({ length: dim }, (_, d) =>
        assertFiniteNumber(fn, `nodes[${d}][${j}]`, rawNodes[d][j])
      )
    );
  } else {
    throw new RangeError(`${fn}: nodes must have dimension 2 or 3`);
  }

  const minElemVerts = dim === 2 ? 3 : 4;
  // Detect nodesPerElem × Nt (MATLAB) vs Nt × nodesPerElem (row-major)
  let elemRows: number[][];
  if (
    (rawElements.length === 3 ||
      rawElements.length === 4 ||
      rawElements.length === 6 ||
      rawElements.length === 10) &&
    rawElements[0].length > rawElements.length &&
    rawElements[0].length !== minElemVerts
  ) {
    const nEl = rawElements[0].length;
    elemRows = Array.from({ length: nEl }, (_, j) =>
      rawElements.map((row) => Math.round(assertFiniteNumber(fn, `elements[*][${j}]`, row[j])))
    );
  } else if (rawElements[0].length >= minElemVerts) {
    elemRows = rawElements.map((row, i) =>
      row.map((v, k) => Math.round(assertFiniteNumber(fn, `elements[${i}][${k}]`, v)))
    );
  } else if (rawElements.length >= minElemVerts) {
    const nEl = rawElements[0].length;
    elemRows = Array.from({ length: nEl }, (_, j) =>
      rawElements.map((row) => Math.round(assertFiniteNumber(fn, `elements[*][${j}]`, row[j])))
    );
  } else {
    throw new RangeError(`${fn}: elements must have at least ${minElemVerts} vertices per element`);
  }

  // Detect 0-based vs 1-based indexing
  let minIdx = Infinity;
  let maxIdx = -Infinity;
  for (const el of elemRows) {
    for (const v of el) {
      if (v < minIdx) minIdx = v;
      if (v > maxIdx) maxIdx = v;
    }
  }
  const nPts = vertices.length;
  const oneBased = minIdx >= 1 && maxIdx <= nPts;
  const offset = oneBased ? 1 : 0;
  const elements0 = elemRows.map((el) =>
    el.map((v) => {
      const idx = v - offset;
      if (idx < 0 || idx >= nPts) {
        throw new RangeError(`${fn}: element vertex index ${v} out of range`);
      }
      return idx;
    })
  );

  return { vertices, elements0, dim };
}

/**
 * Create a {@link DiscreteGeometry} from 2-D triangular or 3-D tetrahedral mesh
 * `nodes` and `elements` (MATLAB `geometryFromMesh`).
 *
 * Automatically classifies exterior boundary edges (2-D) or boundary faces
 * (3-D, grouping coplanar triangles by normal angle) and attaches to `model`
 * when a model is passed as the first argument.
 */
export function geometryFromMesh(
  modelOrNodes: GeometryAttachableModel | number[][],
  nodesOrElements: number[][],
  elementsArg?: number[][]
): DiscreteGeometry {
  let model: GeometryAttachableModel | undefined;
  let rawNodes: number[][];
  let rawElements: number[][];

  if (isAttachableModel(modelOrNodes)) {
    model = modelOrNodes;
    rawNodes = nodesOrElements;
    if (!elementsArg) {
      throw new TypeError('geometryFromMesh: elements array is required');
    }
    rawElements = elementsArg;
  } else {
    rawNodes = modelOrNodes;
    rawElements = nodesOrElements;
  }

  const { vertices, elements0, dim } = normalizeMeshArrays(
    'geometryFromMesh',
    rawNodes,
    rawElements
  );

  let geom: DiscreteGeometry;
  if (dim === 2) {
    // Extract boundary edges (directed edges whose reverse does not appear)
    const dirCount = new Map<string, [number, number]>();
    let totalArea = 0;
    for (const el of elements0) {
      const [i, j, k] = el;
      const a = vertices[i];
      const b = vertices[j];
      const c = vertices[k];
      const area2 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      totalArea += 0.5 * Math.abs(area2);
      const tri = area2 >= 0 ? [i, j, k] : [i, k, j];
      for (const [u, v] of [
        [tri[0], tri[1]],
        [tri[1], tri[2]],
        [tri[2], tri[0]],
      ]) {
        const rev = `${v},${u}`;
        if (dirCount.has(rev)) dirCount.delete(rev);
        else dirCount.set(`${u},${v}`, [u, v]);
      }
    }

    // Group collinear boundary segments into geometric edges
    const bSegs = [...dirCount.values()];
    const nextMap = new Map<number, number>();
    for (const [u, v] of bSegs) nextMap.set(u, v);

    const loopIdx: number[] = [];
    if (bSegs.length > 0) {
      const start = bSegs[0][0];
      let cur: number | undefined = start;
      let guard = bSegs.length + 2;
      while (cur !== undefined && guard-- > 0) {
        loopIdx.push(cur);
        const nxt = nextMap.get(cur);
        if (nxt === start) break;
        cur = nxt;
      }
    }
    const poly: Array<[number, number]> = loopIdx.map((idx) => [
      vertices[idx][0],
      vertices[idx][1],
    ]);

    // Identify corner vertices (direction change > 1 degree) to form geometric edges
    const edges: PDEGeometryEdge[] = [];
    if (loopIdx.length >= 3) {
      const corners: number[] = [];
      for (let i = 0; i < loopIdx.length; i++) {
        const pPrev = vertices[loopIdx[(i - 1 + loopIdx.length) % loopIdx.length]];
        const pCur = vertices[loopIdx[i]];
        const pNext = vertices[loopIdx[(i + 1) % loopIdx.length]];
        const ux = pCur[0] - pPrev[0];
        const uy = pCur[1] - pPrev[1];
        const vx = pNext[0] - pCur[0];
        const vy = pNext[1] - pCur[1];
        const lu = Math.hypot(ux, uy);
        const lv = Math.hypot(vx, vy);
        const cosA = lu > 0 && lv > 0 ? (ux * vx + uy * vy) / (lu * lv) : -1;
        if (cosA < 0.999) corners.push(i);
      }
      if (corners.length < 3) {
        for (let i = 0; i < loopIdx.length; i++) {
          edges.push({
            id: i + 1,
            curveType: 'line',
            startVertex: loopIdx[i] + 1,
            endVertex: loopIdx[(i + 1) % loopIdx.length] + 1,
            leftFace: 1,
            rightFace: 0,
            faces: [1],
          });
        }
      } else {
        for (let c = 0; c < corners.length; c++) {
          const i0 = corners[c];
          const i1 = corners[(c + 1) % corners.length];
          edges.push({
            id: c + 1,
            curveType: 'line',
            startVertex: loopIdx[i0] + 1,
            endVertex: loopIdx[i1] + 1,
            leftFace: 1,
            rightFace: 0,
            faces: [1],
          });
        }
      }
    }

    const face: PDEGeometryFace = {
      id: 1,
      edges: edges.map((e) => e.id),
      polygon: poly,
      cells: [],
      faceArea: totalArea,
    };

    geom = new DiscreteGeometry({
      dimension: 2,
      vertices,
      edges,
      faces: [face],
      cells: [],
      sourceElements: elements0.map((el) => el.map((v) => v + 1)),
      sourceElementRegions: new Array<number>(elements0.length).fill(1),
    });
  } else {
    // 3-D tetrahedral mesh: extract exterior boundary triangles (faces occurring once)
    const faceCount = new Map<string, { count: number; tri: [number, number, number] }>();
    const addTetFace = (a: number, b: number, c: number, opp: number) => {
      const key = [a, b, c].sort((x, y) => x - y).join(',');
      const existing = faceCount.get(key);
      if (existing) {
        existing.count++;
        return;
      }
      // Orient outward away from opposite vertex `opp`
      const va = vertices[a];
      const vb = vertices[b];
      const vc = vertices[c];
      const vo = vertices[opp];
      const e1x = vb[0] - va[0];
      const e1y = vb[1] - va[1];
      const e1z = vb[2] - va[2];
      const e2x = vc[0] - va[0];
      const e2y = vc[1] - va[1];
      const e2z = vc[2] - va[2];
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      const dot = nx * (vo[0] - va[0]) + ny * (vo[1] - va[1]) + nz * (vo[2] - va[2]);
      faceCount.set(key, { count: 1, tri: dot > 0 ? [a, c, b] : [a, b, c] });
    };

    for (const el of elements0) {
      const [v0, v1, v2, v3] = el;
      addTetFace(v0, v1, v2, v3);
      addTetFace(v0, v1, v3, v2);
      addTetFace(v0, v2, v3, v1);
      addTetFace(v1, v2, v3, v0);
    }

    const boundaryTris: Array<[number, number, number]> = [];
    for (const entry of faceCount.values()) {
      if (entry.count === 1) boundaryTris.push(entry.tri);
    }
    geom = buildDiscrete3DFromSurface(
      vertices,
      boundaryTris,
      elements0.map((el) => el.map((v) => v + 1))
    );
  }

  if (model) {
    if (model._attachGeometry) model._attachGeometry(geom);
    else model.Geometry = geom;
  }
  return geom;
}

/** Group 3-D boundary triangles into smooth/coplanar geometric faces by dihedral normal angle. */
export function buildDiscrete3DFromSurface(
  vertices: number[][],
  triangles: Array<[number, number, number]>,
  sourceElements?: number[][]
): DiscreteGeometry {
  const nTris = triangles.length;
  const normals: Array<[number, number, number]> = triangles.map(([a, b, c]) => {
    const va = vertices[a];
    const vb = vertices[b];
    const vc = vertices[c];
    const e1x = vb[0] - va[0];
    const e1y = vb[1] - va[1];
    const e1z = vb[2] - va[2];
    const e2x = vc[0] - va[0];
    const e2y = vc[1] - va[1];
    const e2z = vc[2] - va[2];
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz);
    return len > 0 ? [nx / len, ny / len, nz / len] : [0, 0, 1];
  });

  // Build triangle adjacency across shared edges
  const edgeToTris = new Map<string, number[]>();
  for (let t = 0; t < nTris; t++) {
    const [a, b, c] = triangles[t];
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = u < v ? `${u},${v}` : `${v},${u}`;
      if (!edgeToTris.has(k)) edgeToTris.set(k, []);
      edgeToTris.get(k)!.push(t);
    }
  }

  // BFS flood-fill grouping triangles whose normals agree within 30 degrees (cos > 0.866)
  const cosThresh = Math.cos((30 * Math.PI) / 180);
  const groupOf = new Int32Array(nTris).fill(-1);
  let nGroups = 0;
  for (let start = 0; start < nTris; start++) {
    if (groupOf[start] >= 0) continue;
    const gid = nGroups++;
    groupOf[start] = gid;
    const queue = [start];
    let qHead = 0;
    while (qHead < queue.length) {
      const cur = queue[qHead++];
      const nc = normals[cur];
      const [a, b, c] = triangles[cur];
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const k = u < v ? `${u},${v}` : `${v},${u}`;
        for (const nb of edgeToTris.get(k) ?? []) {
          if (groupOf[nb] >= 0) continue;
          const nn = normals[nb];
          if (nc[0] * nn[0] + nc[1] * nn[1] + nc[2] * nn[2] >= cosThresh) {
            groupOf[nb] = gid;
            queue.push(nb);
          }
        }
      }
    }
  }

  // Collect sharp feature edges (edges separating two different face groups)
  const edgeMap = new Map<string, PDEGeometryEdge>();
  for (const [key, tList] of edgeToTris) {
    const groups = [...new Set(tList.map((t) => groupOf[t] + 1))].sort((a, b) => a - b);
    if (groups.length >= 2 || tList.length === 1) {
      const [uStr, vStr] = key.split(',');
      const u = Number(uStr);
      const v = Number(vStr);
      edgeMap.set(key, {
        id: edgeMap.size + 1,
        curveType: 'line',
        startVertex: u + 1,
        endVertex: v + 1,
        leftFace: groups[0] ?? 1,
        rightFace: groups[1] ?? 0,
        faces: groups,
      });
    }
  }
  const edges = [...edgeMap.values()];

  const faces: PDEGeometryFace[] = [];
  for (let gid = 0; gid < nGroups; gid++) {
    const fid = gid + 1;
    const fTris: Array<[number, number, number]> = [];
    let area = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let t = 0; t < nTris; t++) {
      if (groupOf[t] !== gid) continue;
      fTris.push(triangles[t]);
      const ta = triangleArea3D(
        vertices[triangles[t][0]],
        vertices[triangles[t][1]],
        vertices[triangles[t][2]]
      );
      area += ta;
      nx += ta * normals[t][0];
      ny += ta * normals[t][1];
      nz += ta * normals[t][2];
    }
    const nLen = Math.hypot(nx, ny, nz);
    const fEdges = edges.filter((e) => e.faces.includes(fid)).map((e) => e.id);
    faces.push({
      id: fid,
      edges: fEdges,
      triangles: fTris,
      cells: [1],
      faceArea: area,
      normal: nLen > 0 ? [nx / nLen, ny / nLen, nz / nLen] : [0, 0, 1],
    });
  }

  let xmin = Infinity;
  let xmax = -Infinity;
  let ymin = Infinity;
  let ymax = -Infinity;
  let zmin = Infinity;
  let zmax = -Infinity;
  for (const [x, y, z] of vertices) {
    if (x < xmin) xmin = x;
    if (x > xmax) xmax = x;
    if (y < ymin) ymin = y;
    if (y > ymax) ymax = y;
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
  }

  return new DiscreteGeometry({
    dimension: 3,
    vertices,
    edges,
    faces,
    cells: [
      {
        id: 1,
        faces: faces.map((f) => f.id),
        edges: edges.map((e) => e.id),
        bbox: [
          [xmin, xmax],
          [ymin, ymax],
          [zmin, zmax],
        ],
        primitive: { kind: 'polyhedron', triangles },
      },
    ],
    sourceElements,
    sourceElementRegions: sourceElements
      ? new Array<number>(sourceElements.length).fill(1)
      : undefined,
  });
}

/** Parse ASCII STL text into deduplicated vertices and triangles. */
function parseAsciiSTL(text: string): {
  vertices: number[][];
  triangles: Array<[number, number, number]>;
} {
  const vertices: number[][] = [];
  const vertMap = new Map<string, number>();
  const triangles: Array<[number, number, number]> = [];
  const getV = (x: number, y: number, z: number): number => {
    const k = `${Math.round(x * 1e6)},${Math.round(y * 1e6)},${Math.round(z * 1e6)}`;
    const existing = vertMap.get(k);
    if (existing !== undefined) return existing;
    const id = vertices.length;
    vertices.push([x, y, z]);
    vertMap.set(k, id);
    return id;
  };

  const triBuf: number[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('vertex ')) {
      const parts = line.split(/\s+/);
      if (parts.length < 4)
        throw new SyntaxError(`importGeometry: malformed STL vertex line: ${line}`);
      const x = Number(parts[1]);
      const y = Number(parts[2]);
      const z = Number(parts[3]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        throw new RangeError('importGeometry: non-finite vertex in ASCII STL');
      }
      triBuf.push(getV(x, y, z));
      if (triBuf.length === 3) {
        triangles.push([triBuf[0], triBuf[1], triBuf[2]]);
        triBuf.length = 0;
      }
    }
  }
  if (triangles.length === 0) {
    throw new SyntaxError('importGeometry: no facets found in ASCII STL input');
  }
  return { vertices, triangles };
}

/** Parse Binary STL (`Uint8Array` or `ArrayBuffer`) into deduplicated vertices and triangles. */
function parseBinarySTL(buffer: ArrayBuffer | Uint8Array): {
  vertices: number[][];
  triangles: Array<[number, number, number]>;
} {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < 84) {
    throw new RangeError('importGeometry: binary STL buffer too short (< 84 bytes)');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const nTris = view.getUint32(80, true);
  if (bytes.byteLength < 84 + nTris * 50) {
    throw new RangeError(
      `importGeometry: binary STL truncated (expected ${84 + nTris * 50} bytes for ${nTris} triangles)`
    );
  }
  const vertices: number[][] = [];
  const vertMap = new Map<string, number>();
  const triangles: Array<[number, number, number]> = [];
  const getV = (x: number, y: number, z: number): number => {
    const k = `${Math.round(x * 1e6)},${Math.round(y * 1e6)},${Math.round(z * 1e6)}`;
    const existing = vertMap.get(k);
    if (existing !== undefined) return existing;
    const id = vertices.length;
    vertices.push([x, y, z]);
    vertMap.set(k, id);
    return id;
  };
  let offset = 84;
  for (let i = 0; i < nTris; i++) {
    // Skip 12-byte normal
    offset += 12;
    const a = getV(
      view.getFloat32(offset, true),
      view.getFloat32(offset + 4, true),
      view.getFloat32(offset + 8, true)
    );
    offset += 12;
    const b = getV(
      view.getFloat32(offset, true),
      view.getFloat32(offset + 4, true),
      view.getFloat32(offset + 8, true)
    );
    offset += 12;
    const c = getV(
      view.getFloat32(offset, true),
      view.getFloat32(offset + 4, true),
      view.getFloat32(offset + 8, true)
    );
    offset += 12;
    offset += 2; // attribute byte count
    triangles.push([a, b, c]);
  }
  if (triangles.length === 0) {
    throw new RangeError('importGeometry: binary STL contains 0 triangles');
  }
  return { vertices, triangles };
}

/** Parse Wavefront OBJ surface mesh text into vertices and triangulated faces. */
function parseOBJ(text: string): {
  vertices: number[][];
  triangles: Array<[number, number, number]>;
} {
  const vertices: number[][] = [];
  const triangles: Array<[number, number, number]> = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('v ')) {
      const parts = line.split(/\s+/);
      if (parts.length < 4) throw new SyntaxError(`importGeometry: malformed OBJ vertex: ${line}`);
      vertices.push([
        assertFiniteNumber('importGeometry', 'vx', Number(parts[1])),
        assertFiniteNumber('importGeometry', 'vy', Number(parts[2])),
        assertFiniteNumber('importGeometry', 'vz', Number(parts[3])),
      ]);
    } else if (line.startsWith('f ')) {
      const parts = line.split(/\s+/).slice(1);
      const idxs = parts.map((tok) => {
        const raw = Number(tok.split('/')[0]);
        if (!Number.isInteger(raw) || raw === 0) {
          throw new SyntaxError(`importGeometry: invalid OBJ face index '${tok}'`);
        }
        return raw > 0 ? raw - 1 : vertices.length + raw;
      });
      for (let k = 1; k < idxs.length - 1; k++) {
        triangles.push([idxs[0], idxs[k], idxs[k + 1]]);
      }
    }
  }
  if (vertices.length === 0 || triangles.length === 0) {
    throw new SyntaxError('importGeometry: OBJ input contains no valid vertices or faces');
  }
  return { vertices, triangles };
}

/**
 * Import a 3-D surface geometry from ASCII STL text, Binary STL (`Uint8Array` /
 * `ArrayBuffer`), Wavefront OBJ text, or a `{ vertices, triangles }` surface
 * mesh descriptor (MATLAB `importGeometry`).
 *
 * Accepts either `importGeometry(model, source)` or `importGeometry(source)`.
 */
export function importGeometry(
  modelOrSource:
    | GeometryAttachableModel
    | string
    | Uint8Array
    | ArrayBuffer
    | { vertices: number[][]; triangles: Array<[number, number, number]> },
  sourceArg?:
    | string
    | Uint8Array
    | ArrayBuffer
    | { vertices: number[][]; triangles: Array<[number, number, number]> }
): DiscreteGeometry {
  let model: GeometryAttachableModel | undefined;
  let source:
    | string
    | Uint8Array
    | ArrayBuffer
    | { vertices: number[][]; triangles: Array<[number, number, number]> };

  if (isAttachableModel(modelOrSource)) {
    model = modelOrSource;
    if (sourceArg === undefined) {
      throw new TypeError('importGeometry: geometry source is required');
    }
    source = sourceArg;
  } else {
    source = modelOrSource;
  }

  let parsed: { vertices: number[][]; triangles: Array<[number, number, number]> };
  if (typeof source === 'string') {
    const trimmed = source.trim();
    if (trimmed.includes('facet normal') || trimmed.startsWith('solid')) {
      parsed = parseAsciiSTL(trimmed);
    } else if (/^\s*v\s+/m.test(trimmed) && /^\s*f\s+/m.test(trimmed)) {
      parsed = parseOBJ(trimmed);
    } else {
      throw new SyntaxError(
        'importGeometry: unrecognized geometry string (expected ASCII STL or OBJ)'
      );
    }
  } else if (source instanceof Uint8Array || source instanceof ArrayBuffer) {
    parsed = parseBinarySTL(source);
  } else if (
    typeof source === 'object' &&
    source !== null &&
    'vertices' in source &&
    'triangles' in source
  ) {
    const verts = source.vertices.map((v, i) => [
      assertFiniteNumber('importGeometry', `vertices[${i}][0]`, v[0]),
      assertFiniteNumber('importGeometry', `vertices[${i}][1]`, v[1]),
      assertFiniteNumber('importGeometry', `vertices[${i}][2]`, v[2]),
    ]);
    const tris: Array<[number, number, number]> = source.triangles.map((t, i) => {
      const a = Math.round(assertFiniteNumber('importGeometry', `triangles[${i}][0]`, t[0]));
      const b = Math.round(assertFiniteNumber('importGeometry', `triangles[${i}][1]`, t[1]));
      const c = Math.round(assertFiniteNumber('importGeometry', `triangles[${i}][2]`, t[2]));
      if (a < 0 || b < 0 || c < 0 || a >= verts.length || b >= verts.length || c >= verts.length) {
        throw new RangeError(`importGeometry: triangle ${i} vertex index out of range`);
      }
      return [a, b, c];
    });
    parsed = { vertices: verts, triangles: tris };
  } else {
    throw new TypeError(
      'importGeometry: expected ASCII/Binary STL, OBJ string, or { vertices, triangles }'
    );
  }

  const geom = buildDiscrete3DFromSurface(parsed.vertices, parsed.triangles);
  if (model) {
    if (model._attachGeometry) model._attachGeometry(geom);
    else model.Geometry = geom;
  }
  return geom;
}

/**
 * Create a 2-D or 3-D {@link PDEGeometry} (`AnalyticGeometry` or
 * {@link DiscreteGeometry}) from any supported representation (MATLAB `fegeometry`).
 *
 * Supported inputs:
 * - Existing {@link PDEGeometry} (returns a fresh copy)
 * - {@link BoundaryMeshRegion} or duck-typed `MeshRegion` (`{ coordinates, cells }`)
 * - MATLAB decomposed geometry matrix `dl` (`>= 7` rows)
 * - 2-D polygon vertex list `[[x0, y0], [x1, y1], ...]`
 * - Analytical shape descriptor (`rectangle`, `circle`, `ellipse`, `polygon`, `cuboid`, `cylinder`, `sphere`)
 * - Mesh pair `fegeometry(nodes, elements)` or `{ Nodes, Elements }` / `{ nodes, elements }`
 * - ASCII STL, Binary STL (`Uint8Array`/`ArrayBuffer`), or OBJ string
 */
export function fegeometry(source: PDEGeometryInput, elements?: number[][]): PDEGeometry {
  if (elements !== undefined) {
    if (!Array.isArray(source)) {
      throw new TypeError('fegeometry: nodes must be a 2-D array when elements are provided');
    }
    return geometryFromMesh(source as number[][], elements);
  }

  if (source instanceof PDEGeometry) {
    return source instanceof AnalyticGeometry
      ? new AnalyticGeometry(source.toData())
      : new DiscreteGeometry(source.toData());
  }

  if (source instanceof BoundaryMeshRegion) {
    return source.toGeometry();
  }

  if (typeof source === 'string' || source instanceof Uint8Array || source instanceof ArrayBuffer) {
    return importGeometry(source);
  }

  if (Array.isArray(source)) {
    if (source.length === 0 || !Array.isArray(source[0])) {
      throw new TypeError('fegeometry: array source must be a non-empty 2-D numeric array');
    }
    // Distinguish polygon vertices (N × 2) vs MATLAB dl matrix (>= 7 rows with type codes 1/2/4 in row 0)
    const isDL =
      source.length >= 7 &&
      source[0].length >= 1 &&
      source[0].every((v) => v === 1 || v === 2 || v === 4);
    if (isDL) {
      return buildAnalyticGeometryFromDL(source);
    }
    if (source.length >= 3 && source[0].length === 2) {
      return createPolygonGeometry(source.map((p) => [p[0], p[1]]));
    }
    throw new TypeError(
      'fegeometry: unrecognized 2-D array format (expected dl matrix or polygon vertices)'
    );
  }

  if (typeof source === 'object' && source !== null) {
    if ('Nodes' in source && 'Elements' in source) {
      return geometryFromMesh(source.Nodes, source.Elements);
    }
    if ('nodes' in source && 'elements' in source) {
      return geometryFromMesh(source.nodes, source.elements);
    }
    if ('coordinates' in source && 'cells' in source) {
      // Duck-typed MeshRegion (from geometry/src/regions/ or external caller)
      const coords = source.coordinates.map((p) => [...p]);
      const cells = source.cells.map((c) => [...c]);
      if (coords.length === 0 || cells.length === 0) {
        throw new RangeError('fegeometry: mesh region must have non-empty coordinates and cells');
      }
      const dim = coords[0].length;
      if (dim === 2 && cells[0].length === 2) {
        return new BoundaryMeshRegion(coords, cells).toGeometry();
      }
      if (dim === 3 && cells[0].length === 3) {
        return new BoundaryMeshRegion(coords, cells).toGeometry();
      }
      return geometryFromMesh(coords, cells);
    }
    if ('shape' in source) {
      const desc = source as PDEShapeDescriptor;
      switch (desc.shape) {
        case 'rectangle': {
          const [x0, x1] = desc.x;
          const [y0, y1] = desc.y;
          if (!(x1 > x0) || !(y1 > y0)) {
            throw new RangeError('fegeometry: rectangle requires x[1] > x[0] and y[1] > y[0]');
          }
          const { dl } = decsg([3, 4, x0, x1, x1, x0, y0, y0, y1, y1]);
          return buildAnalyticGeometryFromDL(dl);
        }
        case 'circle': {
          const [cx, cy] = desc.center ?? [0, 0];
          const r = assertPositiveNumber('fegeometry', 'radius', desc.radius);
          const { dl } = decsg([1, cx, cy, r]);
          return buildAnalyticGeometryFromDL(dl);
        }
        case 'ellipse': {
          const [cx, cy] = desc.center ?? [0, 0];
          const rx = assertPositiveNumber('fegeometry', 'rx', desc.rx);
          const ry = assertPositiveNumber('fegeometry', 'ry', desc.ry);
          const rot = desc.rotation ?? 0;
          const { dl } = decsg([4, cx, cy, rx, ry, rot]);
          return buildAnalyticGeometryFromDL(dl);
        }
        case 'polygon':
          return createPolygonGeometry(desc.vertices);
        case 'cuboid':
          return createCuboidGeometry(desc.x, desc.y, desc.z);
        case 'cylinder': {
          const center = desc.center ?? [0, 0];
          const zRange: [number, number] = desc.z ?? [
            0,
            assertPositiveNumber('fegeometry', 'height', desc.height ?? 1),
          ];
          return createCylinderGeometry(center, desc.radius, zRange);
        }
        case 'sphere':
          return createSphereGeometry(desc.center ?? [0, 0, 0], desc.radius);
      }
    }
  }

  throw new TypeError('fegeometry: unsupported geometry source');
}
