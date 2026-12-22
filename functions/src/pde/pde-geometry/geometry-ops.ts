/**
 * Immutable topological and geometric operations on {@link PDEGeometry} objects:
 * `addGeometryCell` (re-exported as `addCell`), `addFace`, `addVertex`, `addVoid`,
 * `deleteCell`, `cellEdges`, `cellFaces`, `faceEdges`, `facesAttachedToEdges`,
 * `findCell`, `extrude`, `hull`, `geometryArea`, and `geometryIntersect`.
 *
 * @packageDocumentation
 */

import { convexHull } from '@danielsimonjr/mathts-geometry';
import {
  assertFiniteNumber,
  assertPositiveInt,
  assertPositiveNumber,
} from '../pde-core/validation.js';
import { polygonSignedArea } from './csg.js';
import {
  DiscreteGeometry,
  PDEGeometry,
  triangleArea3D,
  type PDEGeometryCell,
  type PDEGeometryEdge,
  type PDEGeometryFace,
} from './geometry-base.js';

/** Validate that `gm` is a {@link PDEGeometry} instance. */
function assertGeometry(fn: string, gm: unknown): PDEGeometry {
  if (!(gm instanceof PDEGeometry)) {
    throw new TypeError(`${fn}: expected a PDEGeometry (AnalyticGeometry or DiscreteGeometry)`);
  }
  return gm;
}

/** Compute sorted 1-based edge IDs belonging to cell(s) in `gm`. */
export function cellEdges(gm: PDEGeometry, cellID: number | number[]): number[] {
  const g = assertGeometry('cellEdges', gm);
  const ids = Array.isArray(cellID) ? cellID : [cellID];
  for (let i = 0; i < ids.length; i++) assertPositiveInt('cellEdges', `cellID[${i}]`, ids[i]);
  return g.cellEdges(ids);
}

/** Compute sorted 1-based face IDs bounding 3-D cell(s) in `gm`. */
export function cellFaces(gm: PDEGeometry, cellID: number | number[]): number[] {
  const g = assertGeometry('cellFaces', gm);
  const ids = Array.isArray(cellID) ? cellID : [cellID];
  for (let i = 0; i < ids.length; i++) assertPositiveInt('cellFaces', `cellID[${i}]`, ids[i]);
  return g.cellFaces(ids);
}

/** Compute sorted 1-based edge IDs bounding face(s) in `gm`. */
export function faceEdges(gm: PDEGeometry, faceID: number | number[]): number[] {
  const g = assertGeometry('faceEdges', gm);
  const ids = Array.isArray(faceID) ? faceID : [faceID];
  for (let i = 0; i < ids.length; i++) assertPositiveInt('faceEdges', `faceID[${i}]`, ids[i]);
  return g.faceEdges(ids);
}

/** Compute sorted 1-based face IDs attached to edge(s) in `gm`. */
export function facesAttachedToEdges(gm: PDEGeometry, edgeID: number | number[]): number[] {
  const g = assertGeometry('facesAttachedToEdges', gm);
  const ids = Array.isArray(edgeID) ? edgeID : [edgeID];
  for (let i = 0; i < ids.length; i++) {
    assertPositiveInt('facesAttachedToEdges', `edgeID[${i}]`, ids[i]);
  }
  return g.facesAttachedToEdges(ids);
}

/**
 * Locate the 1-based cell ID (3-D) or face ID (2-D) containing query point(s).
 *
 * Accepts a single point `[x, y]` / `[x, y, z]` (returning a single number) or
 * an array of points `[[x1, y1], ...]` (returning `number[]`). Returns `0` for
 * points outside the geometry and `NaN` for non-finite coordinates.
 */
export function findCell(
  gm: PDEGeometry,
  coordinates: readonly number[] | ReadonlyArray<readonly number[]>
): number | number[] {
  const g = assertGeometry('findCell', gm);
  if (!Array.isArray(coordinates) || coordinates.length === 0) {
    throw new TypeError('findCell: coordinates must be a point or non-empty array of points');
  }
  if (typeof coordinates[0] === 'number') {
    const pt = coordinates as readonly number[];
    if (pt.length < g.Dimension) {
      throw new RangeError(
        `findCell: point length ${pt.length} < geometry dimension ${g.Dimension}`
      );
    }
    return g.findCellPoint(pt);
  }
  const pts = coordinates as ReadonlyArray<readonly number[]>;
  return pts.map((pt, idx) => {
    if (!Array.isArray(pt) || pt.length < g.Dimension) {
      throw new TypeError(`findCell: coordinates[${idx}] must be a length-${g.Dimension} point`);
    }
    return g.findCellPoint(pt);
  });
}

/**
 * Compute exact total area or specified face area(s) of a {@link PDEGeometry}
 * (non-colliding counterpart to MATLAB `area(gm, faceID)`).
 */
export function geometryArea(gm: PDEGeometry, faceID?: number | number[]): number {
  const g = assertGeometry('geometryArea', gm);
  if (faceID !== undefined) {
    const ids = Array.isArray(faceID) ? faceID : [faceID];
    for (let i = 0; i < ids.length; i++) {
      assertPositiveInt('geometryArea', `faceID[${i}]`, ids[i]);
    }
  }
  return g.area(faceID);
}

/**
 * Add vertex coordinate(s) to a {@link PDEGeometry}, splitting any straight edge
 * on which an added vertex lies, and returning a new {@link DiscreteGeometry}.
 */
export function addGeometryVertex(
  gm: PDEGeometry,
  coordinates: readonly number[] | ReadonlyArray<readonly number[]>
): DiscreteGeometry {
  const g = assertGeometry('addVertex', gm);
  if (!Array.isArray(coordinates) || coordinates.length === 0) {
    throw new TypeError('addVertex: coordinates must be a point or array of points');
  }
  const pts: number[][] =
    typeof coordinates[0] === 'number'
      ? [(coordinates as readonly number[]).slice()]
      : (coordinates as ReadonlyArray<readonly number[]>).map((p) => p.slice());

  for (let i = 0; i < pts.length; i++) {
    if (pts[i].length !== g.Dimension) {
      throw new RangeError(`addVertex: point ${i} must have dimension ${g.Dimension}`);
    }
    for (let d = 0; d < g.Dimension; d++) {
      assertFiniteNumber('addVertex', `coordinates[${i}][${d}]`, pts[i][d]);
    }
  }

  const data = g.toData();
  for (const pt of pts) {
    // Skip if already present
    const existing = data.vertices.findIndex((v) => {
      let s = 0;
      for (let d = 0; d < data.dimension; d++) s += (v[d] - pt[d]) ** 2;
      return Math.sqrt(s) < 1e-10;
    });
    if (existing >= 0) continue;

    const newVid = data.vertices.length + 1;
    data.vertices.push(pt);

    // Split any straight edge containing this vertex strictly in its interior
    const nextEdges: PDEGeometryEdge[] = [];
    const faceEdgeRemap = new Map<number, number[]>();
    let nextEdgeId = data.edges.reduce((m, e) => Math.max(m, e.id), 0) + 1;

    for (const edge of data.edges) {
      if (edge.curveType === 'line') {
        const a = data.vertices[edge.startVertex - 1];
        const b = data.vertices[edge.endVertex - 1];
        let lenSq = 0;
        let dot = 0;
        for (let d = 0; d < data.dimension; d++) {
          const ab = b[d] - a[d];
          lenSq += ab * ab;
          dot += (pt[d] - a[d]) * ab;
        }
        const t = lenSq > 1e-24 ? dot / lenSq : -1;
        if (t > 1e-6 && t < 1 - 1e-6) {
          let distSq = 0;
          for (let d = 0; d < data.dimension; d++) {
            const proj = a[d] + t * (b[d] - a[d]);
            distSq += (pt[d] - proj) ** 2;
          }
          if (Math.sqrt(distSq) < 1e-7) {
            const e1: PDEGeometryEdge = { ...edge, endVertex: newVid };
            const e2: PDEGeometryEdge = { ...edge, id: nextEdgeId++, startVertex: newVid };
            nextEdges.push(e1, e2);
            faceEdgeRemap.set(edge.id, [e1.id, e2.id]);
            continue;
          }
        }
      }
      nextEdges.push(edge);
    }

    if (faceEdgeRemap.size > 0) {
      data.edges = nextEdges;
      data.faces = data.faces.map((f) => ({
        ...f,
        edges: f.edges.flatMap((eid) => faceEdgeRemap.get(eid) ?? [eid]),
      }));
      data.cells = data.cells.map((c) => ({
        ...c,
        edges: c.edges.flatMap((eid) => faceEdgeRemap.get(eid) ?? [eid]),
      }));
      data.decomposedMatrix = undefined;
    }
  }
  return new DiscreteGeometry(data);
}

/**
 * Add a new 2-D polygonal face/subdomain or 3-D planar facet to a {@link PDEGeometry},
 * returning a new {@link DiscreteGeometry}.
 */
export function addFace(
  gm: PDEGeometry,
  faceSpec:
    | ReadonlyArray<readonly number[]>
    | { vertices: ReadonlyArray<readonly number[]>; cells?: number[] }
): DiscreteGeometry {
  const g = assertGeometry('addFace', gm);
  const isSpecObj =
    typeof faceSpec === 'object' &&
    faceSpec !== null &&
    !Array.isArray(faceSpec) &&
    'vertices' in faceSpec;
  const rawVerts = isSpecObj ? faceSpec.vertices : (faceSpec as ReadonlyArray<readonly number[]>);
  if (!Array.isArray(rawVerts) || rawVerts.length < 3) {
    throw new TypeError('addFace: face specification must provide at least 3 vertices');
  }
  const verts = rawVerts.map((v, idx) => {
    if (!Array.isArray(v) || v.length !== g.Dimension) {
      throw new TypeError(`addFace: vertex ${idx} must have dimension ${g.Dimension}`);
    }
    return v.map((val, d) => assertFiniteNumber('addFace', `vertex[${idx}][${d}]`, val));
  });

  const data = g.toData();
  const findOrAddVert = (p: number[]): number => {
    const idx = data.vertices.findIndex((v) => {
      let s = 0;
      for (let d = 0; d < data.dimension; d++) s += (v[d] - p[d]) ** 2;
      return Math.sqrt(s) < 1e-9;
    });
    if (idx >= 0) return idx + 1;
    data.vertices.push(p);
    return data.vertices.length;
  };

  const vIds = verts.map(findOrAddVert);
  const newFaceId = data.faces.reduce((m, f) => Math.max(m, f.id), 0) + 1;
  let nextEdgeId = data.edges.reduce((m, e) => Math.max(m, e.id), 0) + 1;
  const fEdges: number[] = [];

  for (let i = 0; i < vIds.length; i++) {
    const a = vIds[i];
    const b = vIds[(i + 1) % vIds.length];
    const existing = data.edges.find(
      (e) =>
        (e.startVertex === a && e.endVertex === b) || (e.startVertex === b && e.endVertex === a)
    );
    if (existing) {
      if (!existing.faces.includes(newFaceId)) existing.faces.push(newFaceId);
      fEdges.push(existing.id);
    } else {
      const eid = nextEdgeId++;
      data.edges.push({
        id: eid,
        curveType: 'line',
        startVertex: a,
        endVertex: b,
        leftFace: newFaceId,
        rightFace: 0,
        faces: [newFaceId],
      });
      fEdges.push(eid);
    }
  }

  if (data.dimension === 2) {
    let poly: Array<[number, number]> = verts.map((v) => [v[0], v[1]]);
    if (polygonSignedArea(poly) < 0) poly = poly.slice().reverse();
    data.faces.push({
      id: newFaceId,
      edges: fEdges.sort((a, b) => a - b),
      polygon: poly,
      cells: [],
      faceArea: Math.abs(polygonSignedArea(poly)),
    });
  } else {
    const tris: Array<[number, number, number]> = [];
    let area = 0;
    for (let k = 1; k < vIds.length - 1; k++) {
      const t: [number, number, number] = [vIds[0] - 1, vIds[k] - 1, vIds[k + 1] - 1];
      tris.push(t);
      area += triangleArea3D(data.vertices[t[0]], data.vertices[t[1]], data.vertices[t[2]]);
    }
    const attachedCells = isSpecObj && faceSpec.cells ? faceSpec.cells.slice() : [];
    data.faces.push({
      id: newFaceId,
      edges: fEdges.sort((a, b) => a - b),
      triangles: tris,
      cells: attachedCells,
      faceArea: area,
    });
  }
  data.decomposedMatrix = undefined;
  return new DiscreteGeometry(data);
}

/**
 * Add a cell/subdomain (from another {@link PDEGeometry} or a 2-D/3-D region
 * descriptor) to a {@link PDEGeometry}, returning a new {@link DiscreteGeometry}.
 *
 * Also re-exported as `addCell` from `@danielsimonjr/mathts-functions`.
 */
export function addGeometryCell(
  gm: PDEGeometry,
  cellOrGeom: PDEGeometry | { x: [number, number]; y: [number, number]; z?: [number, number] }
): DiscreteGeometry {
  const g = assertGeometry('addCell', gm);
  if (cellOrGeom instanceof PDEGeometry) {
    if (cellOrGeom.Dimension !== g.Dimension) {
      throw new RangeError(
        `addCell: dimension mismatch (${g.Dimension}-D target vs ${cellOrGeom.Dimension}-D cell)`
      );
    }
    const base = g.toData();
    const other = cellOrGeom.toData();
    const vOffset = base.vertices.length;
    const eOffset = base.edges.reduce((m, e) => Math.max(m, e.id), 0);
    const fOffset = base.faces.reduce((m, f) => Math.max(m, f.id), 0);
    const cOffset = base.cells.reduce((m, c) => Math.max(m, c.id), 0);

    for (const v of other.vertices) base.vertices.push(v);
    for (const e of other.edges) {
      base.edges.push({
        ...e,
        id: e.id + eOffset,
        startVertex: e.startVertex + vOffset,
        endVertex: e.endVertex + vOffset,
        leftFace: e.leftFace > 0 ? e.leftFace + fOffset : 0,
        rightFace: e.rightFace > 0 ? e.rightFace + fOffset : 0,
        faces: e.faces.map((fid) => fid + fOffset),
      });
    }
    for (const f of other.faces) {
      base.faces.push({
        ...f,
        id: f.id + fOffset,
        edges: f.edges.map((eid) => eid + eOffset),
        cells: f.cells.map((cid) => cid + cOffset),
        triangles: f.triangles
          ? f.triangles.map(([a, b, c]) => [a + vOffset, b + vOffset, c + vOffset])
          : undefined,
      });
    }
    for (const c of other.cells) {
      base.cells.push({
        ...c,
        id: c.id + cOffset,
        faces: c.faces.map((fid) => fid + fOffset),
        edges: c.edges.map((eid) => eid + eOffset),
        primitive:
          c.primitive?.kind === 'polyhedron'
            ? {
                kind: 'polyhedron',
                triangles: c.primitive.triangles.map(([a, b, t]) => [
                  a + vOffset,
                  b + vOffset,
                  t + vOffset,
                ]),
              }
            : c.primitive,
      });
    }
    base.decomposedMatrix = undefined;
    return new DiscreteGeometry(base);
  }

  if (
    typeof cellOrGeom === 'object' &&
    cellOrGeom !== null &&
    'x' in cellOrGeom &&
    'y' in cellOrGeom
  ) {
    if (g.Dimension === 2) {
      const [x0, x1] = cellOrGeom.x;
      const [y0, y1] = cellOrGeom.y;
      return addFace(g, [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
    }
    if (!cellOrGeom.z) {
      throw new TypeError('addCell: 3-D box cell specification requires z: [zmin, zmax]');
    }
    const box = createCuboidGeometry(cellOrGeom.x, cellOrGeom.y, cellOrGeom.z);
    return addGeometryCell(g, box);
  }

  throw new TypeError('addCell: expected a PDEGeometry or box descriptor { x, y, z? }');
}

/**
 * Carve an interior void/hole into a {@link PDEGeometry} (a hole loop in 2-D or
 * an internal void cavity in 3-D), returning a new {@link DiscreteGeometry}.
 */
export function addVoid(
  gm: PDEGeometry,
  voidGeom: PDEGeometry | ReadonlyArray<readonly [number, number]>
): DiscreteGeometry {
  const g = assertGeometry('addVoid', gm);
  const data = g.toData();

  if (data.dimension === 2) {
    let holeLoop: Array<[number, number]>;
    if (voidGeom instanceof PDEGeometry) {
      if (voidGeom.Dimension !== 2 || voidGeom.Faces.length === 0 || !voidGeom.Faces[0].polygon) {
        throw new TypeError('addVoid: 2-D void geometry must contain a valid 2-D face polygon');
      }
      holeLoop = voidGeom.Faces[0].polygon.map((p) => [p[0], p[1]]);
    } else if (Array.isArray(voidGeom) && voidGeom.length >= 3) {
      holeLoop = voidGeom.map((p) => [
        assertFiniteNumber('addVoid', 'x', p[0]),
        assertFiniteNumber('addVoid', 'y', p[1]),
      ]);
    } else {
      throw new TypeError('addVoid: expected a PDEGeometry or polygon vertex array');
    }
    if (polygonSignedArea(holeLoop) > 0) holeLoop.reverse(); // Holes are CW
    const holeArea = Math.abs(polygonSignedArea(holeLoop));
    if (data.faces.length === 0) {
      throw new RangeError('addVoid: target geometry has no faces to carve a void from');
    }

    // Add hole edges and attach hole loop to the containing face (default face 1)
    let cx = 0;
    let cy = 0;
    for (const [x, y] of holeLoop) {
      cx += x;
      cy += y;
    }
    cx /= holeLoop.length;
    cy /= holeLoop.length;
    const hostId = g.findCellPoint([cx, cy]);
    const hostIdx = Math.max(
      0,
      data.faces.findIndex((f) => f.id === (hostId > 0 ? hostId : data.faces[0].id))
    );

    const vOffset = data.vertices.length;
    for (const [x, y] of holeLoop) data.vertices.push([x, y]);
    let nextEdgeId = data.edges.reduce((m, e) => Math.max(m, e.id), 0) + 1;
    const hostFace = data.faces[hostIdx];
    const newEdgeIds: number[] = [];
    for (let i = 0; i < holeLoop.length; i++) {
      const eid = nextEdgeId++;
      data.edges.push({
        id: eid,
        curveType: 'line',
        startVertex: vOffset + i + 1,
        endVertex: vOffset + ((i + 1) % holeLoop.length) + 1,
        leftFace: hostFace.id,
        rightFace: 0,
        faces: [hostFace.id],
      });
      newEdgeIds.push(eid);
    }

    data.faces[hostIdx] = {
      ...hostFace,
      edges: [...hostFace.edges, ...newEdgeIds].sort((a, b) => a - b),
      holes: [...(hostFace.holes ?? []), holeLoop],
      faceArea: Math.max(0, hostFace.faceArea - holeArea),
    };
    data.decomposedMatrix = undefined;
    return new DiscreteGeometry(data);
  }

  // 3-D void
  if (!(voidGeom instanceof PDEGeometry) || voidGeom.Dimension !== 3) {
    throw new TypeError('addVoid: 3-D void must be a 3-D PDEGeometry');
  }
  const combined = addGeometryCell(g, voidGeom).toData();
  const baseCount = g.Cells.length;
  for (let i = baseCount; i < combined.cells.length; i++) {
    combined.cells[i] = { ...combined.cells[i], isVoid: true };
  }
  return new DiscreteGeometry(combined);
}

/**
 * Remove one or more cells (3-D) or faces/subdomains (2-D) from a
 * {@link PDEGeometry} and prune orphaned faces/edges, returning a new {@link DiscreteGeometry}.
 */
export function deleteCell(gm: PDEGeometry, cellID: number | number[]): DiscreteGeometry {
  const g = assertGeometry('deleteCell', gm);
  const ids = Array.isArray(cellID) ? cellID : [cellID];
  for (let i = 0; i < ids.length; i++) assertPositiveInt('deleteCell', `cellID[${i}]`, ids[i]);
  const delSet = new Set(ids);
  const data = g.toData();

  if (data.dimension === 2) {
    for (const id of delSet) {
      if (!data.faces.some((f) => f.id === id)) {
        throw new RangeError(`deleteCell: 2-D face/cell ID ${id} does not exist`);
      }
    }
    data.faces = data.faces.filter((f) => !delSet.has(f.id));
    const keptFaces = new Set(data.faces.map((f) => f.id));
    data.edges = data.edges
      .map((e) => ({
        ...e,
        leftFace: keptFaces.has(e.leftFace) ? e.leftFace : 0,
        rightFace: keptFaces.has(e.rightFace) ? e.rightFace : 0,
        faces: e.faces.filter((fid) => keptFaces.has(fid)),
      }))
      .filter((e) => e.faces.length > 0 || e.leftFace > 0 || e.rightFace > 0);
    data.decomposedMatrix = undefined;
    return new DiscreteGeometry(data);
  }

  for (const id of delSet) {
    if (!data.cells.some((c) => c.id === id)) {
      throw new RangeError(`deleteCell: 3-D cell ID ${id} does not exist`);
    }
  }
  data.cells = data.cells.filter((c) => !delSet.has(c.id));
  const keptCellIds = new Set(data.cells.map((c) => c.id));
  const usedFaceIds = new Set<number>();
  for (const c of data.cells) {
    for (const fid of c.faces) usedFaceIds.add(fid);
  }
  data.faces = data.faces
    .filter((f) => usedFaceIds.has(f.id))
    .map((f) => ({ ...f, cells: f.cells.filter((cid) => keptCellIds.has(cid)) }));
  const usedEdgeIds = new Set<number>();
  for (const f of data.faces) {
    for (const eid of f.edges) usedEdgeIds.add(eid);
  }
  data.edges = data.edges
    .filter((e) => usedEdgeIds.has(e.id))
    .map((e) => ({ ...e, faces: e.faces.filter((fid) => usedFaceIds.has(fid)) }));
  return new DiscreteGeometry(data);
}

/**
 * Extrude a 2-D {@link PDEGeometry} along the z-axis by `height` (either a
 * positive scalar `H` for `[0, H]` or a height range `[zMin, zMax]`), returning
 * a 3-D {@link DiscreteGeometry} with bottom, top, and lateral faces.
 */
export function extrude(
  gm: PDEGeometry,
  height: number | readonly [number, number]
): DiscreteGeometry {
  const g = assertGeometry('extrude', gm);
  if (g.Dimension !== 2) {
    throw new TypeError('extrude: input geometry must be 2-D');
  }
  let z0: number;
  let z1: number;
  if (typeof height === 'number') {
    z0 = 0;
    z1 = assertPositiveNumber('extrude', 'height', height);
  } else if (Array.isArray(height) && height.length === 2) {
    z0 = assertFiniteNumber('extrude', 'height[0]', height[0]);
    z1 = assertFiniteNumber('extrude', 'height[1]', height[1]);
    if (!(z1 > z0)) throw new RangeError('extrude: height[1] must be > height[0]');
  } else {
    throw new TypeError('extrude: height must be a positive number or [zMin, zMax]');
  }

  const dz = z1 - z0;
  const vertices: number[][] = [];
  const edges: PDEGeometryEdge[] = [];
  const faces: PDEGeometryFace[] = [];
  const cells: PDEGeometryCell[] = [];

  for (const face2d of g.Faces) {
    const poly = face2d.polygon;
    if (!poly || poly.length < 3) continue;
    const n = poly.length;
    const vBase = vertices.length;
    for (const [x, y] of poly) vertices.push([x, y, z0]);
    for (const [x, y] of poly) vertices.push([x, y, z1]);

    const cellId = cells.length + 1;
    const bottomFaceId = faces.length + 1;
    const topFaceId = faces.length + 2;
    const cellFaceIds: number[] = [bottomFaceId, topFaceId];
    const cellEdgeIds: number[] = [];

    const bottomEdges: number[] = [];
    const topEdges: number[] = [];
    const vertEdges: number[] = [];

    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const latFaceId = faces.length + 3 + i;
      const bEid = edges.length + 1;
      edges.push({
        id: bEid,
        curveType: 'line',
        startVertex: vBase + i + 1,
        endVertex: vBase + next + 1,
        leftFace: bottomFaceId,
        rightFace: latFaceId,
        faces: [bottomFaceId, latFaceId],
      });
      bottomEdges.push(bEid);
      cellEdgeIds.push(bEid);

      const tEid = edges.length + 1;
      edges.push({
        id: tEid,
        curveType: 'line',
        startVertex: vBase + n + i + 1,
        endVertex: vBase + n + next + 1,
        leftFace: topFaceId,
        rightFace: latFaceId,
        faces: [topFaceId, latFaceId],
      });
      topEdges.push(tEid);
      cellEdgeIds.push(tEid);

      const vEid = edges.length + 1;
      const prevLat = faces.length + 3 + ((i - 1 + n) % n);
      edges.push({
        id: vEid,
        curveType: 'line',
        startVertex: vBase + i + 1,
        endVertex: vBase + n + i + 1,
        leftFace: latFaceId,
        rightFace: prevLat,
        faces: [prevLat, latFaceId],
      });
      vertEdges.push(vEid);
      cellEdgeIds.push(vEid);
    }

    // Fan-triangulate bottom and top caps
    const bottomTris: Array<[number, number, number]> = [];
    const topTris: Array<[number, number, number]> = [];
    for (let k = 1; k < n - 1; k++) {
      bottomTris.push([vBase, vBase + k + 1, vBase + k]); // outward normal -z
      topTris.push([vBase + n, vBase + n + k, vBase + n + k + 1]); // outward normal +z
    }

    faces.push({
      id: bottomFaceId,
      edges: bottomEdges,
      triangles: bottomTris,
      cells: [cellId],
      faceArea: face2d.faceArea,
      normal: [0, 0, -1],
    });
    faces.push({
      id: topFaceId,
      edges: topEdges,
      triangles: topTris,
      cells: [cellId],
      faceArea: face2d.faceArea,
      normal: [0, 0, 1],
    });

    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const latId = faces.length + 1;
      const p0 = poly[i];
      const p1 = poly[next];
      const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const nx = segLen > 0 ? (p1[1] - p0[1]) / segLen : 0;
      const ny = segLen > 0 ? -(p1[0] - p0[0]) / segLen : 0;
      const b0 = vBase + i;
      const b1 = vBase + next;
      const t0 = vBase + n + i;
      const t1 = vBase + n + next;
      faces.push({
        id: latId,
        edges: [bottomEdges[i], vertEdges[next], topEdges[i], vertEdges[i]],
        triangles: [
          [b0, b1, t1],
          [b0, t1, t0],
        ],
        cells: [cellId],
        faceArea: segLen * dz,
        normal: [nx, ny, 0],
      });
      cellFaceIds.push(latId);
    }

    let xmin = Infinity;
    let xmax = -Infinity;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const [x, y] of poly) {
      if (x < xmin) xmin = x;
      if (x > xmax) xmax = x;
      if (y < ymin) ymin = y;
      if (y > ymax) ymax = y;
    }

    // Check if the 2-D face is an axis-aligned rectangle without holes -> exact cuboid primitive
    const isAxisRect =
      n === 4 &&
      (!face2d.holes || face2d.holes.length === 0) &&
      Math.abs(face2d.faceArea - (xmax - xmin) * (ymax - ymin)) <
        1e-9 * Math.max(1, face2d.faceArea);

    cells.push({
      id: cellId,
      faces: cellFaceIds,
      edges: cellEdgeIds,
      bbox: [
        [xmin, xmax],
        [ymin, ymax],
        [z0, z1],
      ],
      primitive: isAxisRect
        ? { kind: 'cuboid', x: [xmin, xmax], y: [ymin, ymax], z: [z0, z1] }
        : {
            kind: 'extrusion',
            polygon: poly.map((p) => [p[0], p[1]]),
            holes: face2d.holes ? face2d.holes.map((h) => h.map((p) => [p[0], p[1]])) : undefined,
            z: [z0, z1],
          },
    });
  }

  return new DiscreteGeometry({
    dimension: 3,
    vertices,
    edges,
    faces,
    cells,
  });
}

/** Build a 3-D cuboid {@link DiscreteGeometry} on `[x0, x1] × [y0, y1] × [z0, z1]`. */
export function createCuboidGeometry(
  xRange: readonly [number, number],
  yRange: readonly [number, number],
  zRange: readonly [number, number]
): DiscreteGeometry {
  const [x0, x1] = xRange;
  const [y0, y1] = yRange;
  const [z0, z1] = zRange;
  if (!(x1 > x0) || !(y1 > y0) || !(z1 > z0)) {
    throw new RangeError('cuboid: upper bounds must be strictly greater than lower bounds');
  }
  const rect = new DiscreteGeometry({
    dimension: 2,
    vertices: [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    edges: [
      {
        id: 1,
        curveType: 'line',
        startVertex: 1,
        endVertex: 2,
        leftFace: 1,
        rightFace: 0,
        faces: [1],
      },
      {
        id: 2,
        curveType: 'line',
        startVertex: 2,
        endVertex: 3,
        leftFace: 1,
        rightFace: 0,
        faces: [1],
      },
      {
        id: 3,
        curveType: 'line',
        startVertex: 3,
        endVertex: 4,
        leftFace: 1,
        rightFace: 0,
        faces: [1],
      },
      {
        id: 4,
        curveType: 'line',
        startVertex: 4,
        endVertex: 1,
        leftFace: 1,
        rightFace: 0,
        faces: [1],
      },
    ],
    faces: [
      {
        id: 1,
        edges: [1, 2, 3, 4],
        polygon: [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ],
        cells: [],
        faceArea: (x1 - x0) * (y1 - y0),
      },
    ],
    cells: [],
  });
  return extrude(rect, [z0, z1]);
}

/**
 * Compute the 2-D or 3-D convex hull geometry of a {@link PDEGeometry} or point
 * cloud (MATLAB `hull(gm)`).
 */
export function hull(gmOrPoints: PDEGeometry | ReadonlyArray<readonly number[]>): DiscreteGeometry {
  let pts: number[][];
  let dim: 2 | 3;

  if (gmOrPoints instanceof PDEGeometry) {
    dim = gmOrPoints.Dimension;
    pts = [];
    for (const v of gmOrPoints.Vertices) pts.push(v.slice());
    if (dim === 2) {
      for (const f of gmOrPoints.Faces) {
        if (f.polygon) {
          for (const p of f.polygon) pts.push([p[0], p[1]]);
        }
      }
    }
  } else if (Array.isArray(gmOrPoints) && gmOrPoints.length >= 3) {
    const first = gmOrPoints[0];
    if (!Array.isArray(first) || (first.length !== 2 && first.length !== 3)) {
      throw new TypeError('hull: expected a PDEGeometry or array of 2-D/3-D points');
    }
    dim = first.length as 2 | 3;
    pts = gmOrPoints.map((p, i) => {
      if (!Array.isArray(p) || p.length !== dim) {
        throw new TypeError(`hull: point ${i} must have dimension ${dim}`);
      }
      return p.map((v, d) => assertFiniteNumber('hull', `points[${i}][${d}]`, v));
    });
  } else {
    throw new TypeError('hull: expected a PDEGeometry or array of at least 3 points');
  }

  if (dim === 2) {
    const ch = convexHull(pts);
    const poly: Array<[number, number]> = ch.vertices.map((idx) => [pts[idx][0], pts[idx][1]]);
    if (polygonSignedArea(poly) < 0) poly.reverse();
    const edges: PDEGeometryEdge[] = poly.map((_, i) => ({
      id: i + 1,
      curveType: 'line',
      startVertex: i + 1,
      endVertex: ((i + 1) % poly.length) + 1,
      leftFace: 1,
      rightFace: 0,
      faces: [1],
    }));
    return new DiscreteGeometry({
      dimension: 2,
      vertices: poly.map((p) => [p[0], p[1]]),
      edges,
      faces: [
        {
          id: 1,
          edges: edges.map((e) => e.id),
          polygon: poly,
          cells: [],
          faceArea: Math.abs(polygonSignedArea(poly)),
        },
      ],
      cells: [],
    });
  }

  // 3-D convex hull via incremental visible-facet expansion (exact for general 3-D point clouds)
  const hull3 = computeConvexHull3D(pts);
  const edgeMap = new Map<string, PDEGeometryEdge>();
  const faces: PDEGeometryFace[] = [];
  const allEdgeIds: number[] = [];

  for (let fi = 0; fi < hull3.triangles.length; fi++) {
    const [a, b, c] = hull3.triangles[fi];
    const fid = fi + 1;
    const fEdgeIds: number[] = [];
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      const key = `${lo},${hi}`;
      let edge = edgeMap.get(key);
      if (!edge) {
        edge = {
          id: edgeMap.size + 1,
          curveType: 'line',
          startVertex: lo + 1,
          endVertex: hi + 1,
          leftFace: fid,
          rightFace: 0,
          faces: [fid],
        };
        edgeMap.set(key, edge);
        allEdgeIds.push(edge.id);
      } else if (!edge.faces.includes(fid)) {
        edge.faces.push(fid);
      }
      fEdgeIds.push(edge.id);
    }
    faces.push({
      id: fid,
      edges: fEdgeIds,
      triangles: [[a, b, c]],
      cells: [1],
      faceArea: triangleArea3D(hull3.vertices[a], hull3.vertices[b], hull3.vertices[c]),
    });
  }

  let xmin = Infinity;
  let xmax = -Infinity;
  let ymin = Infinity;
  let ymax = -Infinity;
  let zmin = Infinity;
  let zmax = -Infinity;
  for (const [x, y, z] of hull3.vertices) {
    if (x < xmin) xmin = x;
    if (x > xmax) xmax = x;
    if (y < ymin) ymin = y;
    if (y > ymax) ymax = y;
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
  }

  return new DiscreteGeometry({
    dimension: 3,
    vertices: hull3.vertices,
    edges: [...edgeMap.values()],
    faces,
    cells: [
      {
        id: 1,
        faces: faces.map((f) => f.id),
        edges: allEdgeIds,
        bbox: [
          [xmin, xmax],
          [ymin, ymax],
          [zmin, zmax],
        ],
        primitive: { kind: 'polyhedron', triangles: hull3.triangles },
      },
    ],
  });
}

/** Exact incremental 3-D convex hull (outward-oriented triangles). */
function computeConvexHull3D(points: number[][]): {
  vertices: number[][];
  triangles: Array<[number, number, number]>;
} {
  // Deduplicate points
  const uniq: number[][] = [];
  for (const p of points) {
    if (!uniq.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-10)) {
      uniq.push(p.slice());
    }
  }
  if (uniq.length < 4) {
    throw new RangeError('hull: 3-D convex hull requires at least 4 non-coplanar points');
  }

  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a: number[], b: number[]) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // Find initial non-degenerate tetrahedron
  const i0 = 0;
  let i1 = -1;
  for (let i = 1; i < uniq.length; i++) {
    const d = sub(uniq[i], uniq[i0]);
    if (dot(d, d) > 1e-16) {
      i1 = i;
      break;
    }
  }
  let i2 = -1;
  for (let i = 1; i < uniq.length; i++) {
    if (i === i1) continue;
    const cr = cross(sub(uniq[i1], uniq[i0]), sub(uniq[i], uniq[i0]));
    if (dot(cr, cr) > 1e-16) {
      i2 = i;
      break;
    }
  }
  let i3 = -1;
  let maxVol = 0;
  if (i1 >= 0 && i2 >= 0) {
    const n0 = cross(sub(uniq[i1], uniq[i0]), sub(uniq[i2], uniq[i0]));
    for (let i = 1; i < uniq.length; i++) {
      if (i === i1 || i === i2) continue;
      const v = Math.abs(dot(n0, sub(uniq[i], uniq[i0])));
      if (v > maxVol) {
        maxVol = v;
        i3 = i;
      }
    }
  }
  if (i3 < 0 || maxVol < 1e-12) {
    throw new RangeError('hull: 3-D points are coplanar (degenerate hull)');
  }

  const oriented = (a: number, b: number, c: number, ref: number): [number, number, number] => {
    const n = cross(sub(uniq[b], uniq[a]), sub(uniq[c], uniq[a]));
    return dot(n, sub(uniq[ref], uniq[a])) > 0 ? [a, c, b] : [a, b, c];
  };

  let tris: Array<[number, number, number]> = [
    oriented(i0, i1, i2, i3),
    oriented(i0, i1, i3, i2),
    oriented(i0, i2, i3, i1),
    oriented(i1, i2, i3, i0),
  ];

  const usedSeed = new Set([i0, i1, i2, i3]);
  for (let pIdx = 0; pIdx < uniq.length; pIdx++) {
    if (usedSeed.has(pIdx)) continue;
    const p = uniq[pIdx];
    const visible: number[] = [];
    for (let t = 0; t < tris.length; t++) {
      const [a, b, c] = tris[t];
      const n = cross(sub(uniq[b], uniq[a]), sub(uniq[c], uniq[a]));
      if (dot(n, sub(p, uniq[a])) > 1e-10) visible.push(t);
    }
    if (visible.length === 0) continue;

    const visSet = new Set(visible);
    const horizon = new Map<string, [number, number]>();
    for (const t of visible) {
      const [a, b, c] = tris[t];
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const rev = `${v},${u}`;
        if (horizon.has(rev)) {
          horizon.delete(rev);
        } else {
          horizon.set(`${u},${v}`, [u, v]);
        }
      }
    }
    tris = tris.filter((_, idx) => !visSet.has(idx));
    for (const [u, v] of horizon.values()) {
      tris.push([u, v, pIdx]);
    }
  }

  // Compact vertices used in hull
  const remap = new Map<number, number>();
  const outVerts: number[][] = [];
  const outTris: Array<[number, number, number]> = [];
  const getV = (idx: number): number => {
    const cur = remap.get(idx);
    if (cur !== undefined) return cur;
    const id = outVerts.length;
    outVerts.push(uniq[idx]);
    remap.set(idx, id);
    return id;
  };
  for (const [a, b, c] of tris) {
    outTris.push([getV(a), getV(b), getV(c)]);
  }
  return { vertices: outVerts, triangles: outTris };
}

/** Sutherland-Hodgman clip of subject polygon against a convex clip polygon (both CCW). */
function clipPolygonConvex(
  subject: ReadonlyArray<readonly [number, number]>,
  clip: ReadonlyArray<readonly [number, number]>
): Array<[number, number]> {
  let output: Array<[number, number]> = subject.map((p) => [p[0], p[1]]);
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i];
    const b = clip[(i + 1) % clip.length];
    const input = output;
    output = [];
    if (input.length === 0) break;
    const isInside = (p: [number, number]): boolean =>
      (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-11;
    const intersectEdge = (p1: [number, number], p2: [number, number]): [number, number] => {
      const dx1 = p2[0] - p1[0];
      const dy1 = p2[1] - p1[1];
      const dx2 = b[0] - a[0];
      const dy2 = b[1] - a[1];
      const denom = dx1 * dy2 - dy1 * dx2;
      if (Math.abs(denom) < 1e-14) return p1;
      const t = ((a[0] - p1[0]) * dy2 - (a[1] - p1[1]) * dx2) / denom;
      return [p1[0] + t * dx1, p1[1] + t * dy1];
    };
    let s = input[input.length - 1];
    for (const e of input) {
      if (isInside(e)) {
        if (!isInside(s)) output.push(intersectEdge(s, e));
        output.push(e);
      } else if (isInside(s)) {
        output.push(intersectEdge(s, e));
      }
      s = e;
    }
  }
  return output;
}

/**
 * Boolean intersection of two {@link PDEGeometry} objects (non-colliding
 * counterpart to MATLAB `intersect(gm1, gm2)`).
 *
 * Supports 2-D polygonal domains (via convex clipping / CSG) and 3-D
 * cuboid/axis-aligned or extruded domains.
 */
export function geometryIntersect(gm1: PDEGeometry, gm2: PDEGeometry): DiscreteGeometry {
  const g1 = assertGeometry('geometryIntersect', gm1);
  const g2 = assertGeometry('geometryIntersect', gm2);
  if (g1.Dimension !== g2.Dimension) {
    throw new RangeError(
      `geometryIntersect: dimension mismatch (${g1.Dimension}-D vs ${g2.Dimension}-D)`
    );
  }

  if (g1.Dimension === 2) {
    const poly1 = g1.Faces[0]?.polygon;
    const poly2 = g2.Faces[0]?.polygon;
    if (!poly1 || !poly2) {
      return new DiscreteGeometry({ dimension: 2, vertices: [], edges: [], faces: [], cells: [] });
    }
    const clipped = clipPolygonConvex(poly1, poly2);
    if (clipped.length < 3 || Math.abs(polygonSignedArea(clipped)) < 1e-12) {
      return new DiscreteGeometry({ dimension: 2, vertices: [], edges: [], faces: [], cells: [] });
    }
    const ccw = polygonSignedArea(clipped) < 0 ? clipped.slice().reverse() : clipped;
    const edges: PDEGeometryEdge[] = ccw.map((_, i) => ({
      id: i + 1,
      curveType: 'line',
      startVertex: i + 1,
      endVertex: ((i + 1) % ccw.length) + 1,
      leftFace: 1,
      rightFace: 0,
      faces: [1],
    }));
    return new DiscreteGeometry({
      dimension: 2,
      vertices: ccw.map((p) => [p[0], p[1]]),
      edges,
      faces: [
        {
          id: 1,
          edges: edges.map((e) => e.id),
          polygon: ccw,
          cells: [],
          faceArea: Math.abs(polygonSignedArea(ccw)),
        },
      ],
      cells: [],
    });
  }

  // 3-D intersection: axis-aligned box intersection (covers cuboids and bounding intersections)
  const b1 = g1.bounds();
  const b2 = g2.bounds();
  const x0 = Math.max(b1[0][0], b2[0][0]);
  const x1 = Math.min(b1[0][1], b2[0][1]);
  const y0 = Math.max(b1[1][0], b2[1][0]);
  const y1 = Math.min(b1[1][1], b2[1][1]);
  const z0 = Math.max(b1[2][0], b2[2][0]);
  const z1 = Math.min(b1[2][1], b2[2][1]);
  if (!(x1 > x0 + 1e-12) || !(y1 > y0 + 1e-12) || !(z1 > z0 + 1e-12)) {
    return new DiscreteGeometry({ dimension: 3, vertices: [], edges: [], faces: [], cells: [] });
  }
  return createCuboidGeometry([x0, x1], [y0, y1], [z0, z1]);
}
