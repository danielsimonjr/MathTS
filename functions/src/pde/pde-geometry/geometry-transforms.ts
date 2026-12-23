/**
 * Translation, rotation and scaling of geometries (MATLAB `translate`, `rotate`,
 * `scale`; `rotate` and the arithmetic names have other meanings in this package).
 *
 * Curved edges and cell primitives keep an exact description.
 *
 * @packageDocumentation
 */

import { rootsLegendre } from '../../numeric/quadrature/gauss-nodes.js';
import { assertFiniteNumber, assertFiniteNumberArray } from '../pde-core/validation.js';
import {
  AnalyticGeometry,
  DiscreteGeometry,
  applyAffine,
  type PDEAffineMap,
  type PDECellPrimitive,
  type PDECurvedSurface,
  type PDEGeometry,
  type PDEGeometryData,
  type PDEGeometryEdge,
  type PDEGeometryFace,
} from './geometry-base.js';
import { assertGeometry } from './geometry-ops.js';

type Matrix = number[][];

const multiply = (a: Matrix, b: Matrix): Matrix =>
  a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));

/** The map `outer(inner(x))`. */
export const composeAffine = (outer: PDEAffineMap, inner: PDEAffineMap): PDEAffineMap => ({
  matrix: multiply(outer.matrix, inner.matrix),
  offset: applyAffine(outer, inner.offset),
});

/** Cofactor matrix; it maps the normal of a surface to the normal of its image. */
function cofactors(m: Matrix): Matrix {
  return m.map((_, i) =>
    m.map((__, j) => {
      const [a, b] = [(i + 1) % 3, (i + 2) % 3];
      const [c, d] = [(j + 1) % 3, (j + 2) % 3];
      return m[a][c] * m[b][d] - m[a][d] * m[b][c];
    })
  );
}

const applyMatrix = (m: Matrix, v: readonly number[]): number[] =>
  m.map((row) => row.reduce((s, x, i) => s + x * v[i], 0));

/** Scale factor of a similarity, or `0` when lengths change with the direction. */
function similarityScale(m: Matrix): number {
  const gram = multiply(
    m[0].map((_, i) => m.map((row) => row[i])),
    m
  );
  const square = gram[0][0];
  const isSimilarity = gram.every((row, i) =>
    row.every((x, j) => Math.abs(x - (i === j ? square : 0)) <= 1e-12 * square)
  );
  return isSimilarity ? Math.sqrt(square) : 0;
}

/** Image of a 2-D edge under a map that keeps the orientation of the plane. */
function transformEdge2D(edge: PDEGeometryEdge, map: PDEAffineMap): PDEGeometryEdge {
  const m = map.matrix;
  if (edge.curveType === 'line') return { ...edge };
  const a = edge.radius ?? 0;
  const b = edge.curveType === 'ellipse' ? (edge.radiusB ?? a) : a;
  const rot = edge.curveType === 'ellipse' ? (edge.rotation ?? 0) : 0;
  const [xc, yc] = applyAffine(map, [...(edge.center ?? [0, 0]), 0]);
  // Images of the two semi-axes: conjugate semi-diameters of the new ellipse
  const p = [a * Math.cos(rot), a * Math.sin(rot)];
  const q = [-b * Math.sin(rot), b * Math.cos(rot)];
  const [px, py] = [m[0][0] * p[0] + m[0][1] * p[1], m[1][0] * p[0] + m[1][1] * p[1]];
  const [qx, qy] = [m[0][0] * q[0] + m[0][1] * q[1], m[1][0] * q[0] + m[1][1] * q[1]];
  // Principal axes of S = P Pᵀ with P = [p' q']
  const sxx = px * px + qx * qx;
  const syy = py * py + qy * qy;
  const sxy = px * py + qx * qy;
  const major = Math.sqrt(0.5 * (sxx + syy + Math.hypot(sxx - syy, 2 * sxy)));
  const minor = Math.abs(px * qy - py * qx) / major;
  const base = { ...edge, center: [xc, yc] as [number, number], radius: major };
  if (major - minor <= 1e-12 * major) {
    return { ...base, curveType: 'arc', radiusB: undefined, rotation: undefined };
  }
  return {
    ...base,
    curveType: 'ellipse',
    radiusB: minor,
    rotation: 0.5 * Math.atan2(2 * sxy, sxx - syy),
  };
}

const mapLoop = (loop: ReadonlyArray<readonly [number, number]>, map: PDEAffineMap) =>
  loop.map(([x, y]): [number, number] => {
    const [u, v] = applyAffine(map, [x, y, 0]);
    return [u, v];
  });

/**
 * Image of a primitive in its own kind, or `null` when it needs an `affine` wrapper.
 * A map that keeps the z-axis vertical turns a prism into a prism.
 */
function nativeImage(prim: PDECellPrimitive, map: PDEAffineMap): PDECellPrimitive | null {
  const m = map.matrix;
  if (prim.kind === 'polyhedron') return prim;
  if (prim.kind === 'affine') {
    const total = composeAffine(map, prim.map);
    return nativeImage(prim.base, total) ?? { ...prim, map: total };
  }
  const scale = similarityScale(m);
  if (prim.kind === 'sphere') {
    if (scale === 0) return null;
    const [x, y, z] = applyAffine(map, prim.center);
    const innerRadius = prim.innerRadius === undefined ? undefined : scale * prim.innerRadius;
    return { ...prim, center: [x, y, z], radius: scale * prim.radius, innerRadius };
  }
  const keepsAxis = m[0][2] === 0 && m[1][2] === 0 && m[2][0] === 0 && m[2][1] === 0;
  if (!keepsAxis || prim.kind === 'revolution') return null;
  const ends = prim.z.map((z) => m[2][2] * z + map.offset[2]);
  const z: [number, number] = [Math.min(...ends), Math.max(...ends)];
  if (prim.kind === 'cylinder') {
    const planar = similarityScale([
      [m[0][0], m[0][1]],
      [m[1][0], m[1][1]],
    ]);
    if (planar === 0) return null;
    const [x, y] = applyAffine(map, [...prim.center, 0]);
    const innerRadius = prim.innerRadius === undefined ? undefined : planar * prim.innerRadius;
    return { ...prim, center: [x, y], radius: planar * prim.radius, innerRadius, z };
  }
  if (prim.kind === 'extrusion') {
    return {
      ...prim,
      polygon: mapLoop(prim.polygon, map),
      holes: prim.holes?.map((h) => mapLoop(h, map)),
      z,
    };
  }
  const corners = mapLoop(
    [
      [prim.x[0], prim.y[0]],
      [prim.x[1], prim.y[0]],
      [prim.x[1], prim.y[1]],
      [prim.x[0], prim.y[1]],
    ],
    map
  );
  if (m[0][1] !== 0 || m[1][0] !== 0) return { kind: 'extrusion', polygon: corners, z };
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  return {
    kind: 'cuboid',
    x: [Math.min(...xs), Math.max(...xs)],
    y: [Math.min(...ys), Math.max(...ys)],
    z,
  };
}

/** Bounding box of the image of a primitive. */
export function primitiveBounds(
  prim: PDECellPrimitive,
  map: PDEAffineMap,
  vertices: ReadonlyArray<ReadonlyArray<number>>
): [[number, number], [number, number], [number, number]] {
  const box: [[number, number], [number, number], [number, number]] = [
    [Infinity, -Infinity],
    [Infinity, -Infinity],
    [Infinity, -Infinity],
  ];
  /** Cover a point and the half extent of a disk or ball around it. */
  const cover = (
    p: readonly number[],
    halfExtent: (row: readonly number[]) => number = () => 0
  ) => {
    applyAffine(map, p).forEach((x, i) => {
      const h = halfExtent(map.matrix[i]);
      box[i] = [Math.min(box[i][0], x - h), Math.max(box[i][1], x + h)];
    });
  };
  switch (prim.kind) {
    case 'cuboid':
      for (const x of prim.x) for (const y of prim.y) for (const z of prim.z) cover([x, y, z]);
      break;
    case 'cylinder':
      for (const z of prim.z) {
        cover([...prim.center, z], (row) => prim.radius * Math.hypot(row[0], row[1]));
      }
      break;
    case 'sphere':
      cover(prim.center, (row) => prim.radius * Math.hypot(...row));
      break;
    case 'extrusion':
      for (const z of prim.z) for (const p of prim.polygon) cover([...p, z]);
      break;
    case 'polyhedron':
      for (const t of prim.triangles) for (const i of t) cover(vertices[i]);
      break;
    case 'revolution': {
      for (const [r, z] of prim.polygon) {
        cover([r, 0, z]);
        cover([r * Math.cos(prim.angle), r * Math.sin(prim.angle), z]);
        // Extreme points of the circle of this profile point along each axis
        for (const row of map.matrix) {
          const t = Math.atan2(row[1], row[0]);
          for (const s of [t, t + Math.PI]) {
            const turn = ((s % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
            if (turn < prim.angle) cover([r * Math.cos(turn), r * Math.sin(turn), z]);
          }
        }
      }
      break;
    }
    case 'affine':
      return primitiveBounds(prim.base, composeAffine(map, prim.map), vertices);
  }
  return box;
}

/** Point and derivative of the plane curve of a surface at `s` in `[0, 1]`. */
function profileAt(curve: PDECurvedSurface['curve'], s: number): { p: number[]; d: number[] } {
  if ('from' in curve) {
    const span = curve.to - curve.from;
    const t = curve.from + s * span;
    const [c, sn] = [Math.cos(t), Math.sin(t)];
    return {
      p: curve.center.map((x, i) => x + curve.u[i] * c + curve.v[i] * sn),
      d: curve.u.map((x, i) => span * (curve.v[i] * c - x * sn)),
    };
  }
  const [a, b] = curve;
  return { p: a.map((x, i) => x + s * (b[i] - x)), d: a.map((x, i) => b[i] - x) };
}

/** Area of a curved surface: `∫∫ |cof(M) n| ds dθ` by composite Gauss-Legendre quadrature. */
export function curvedSurfaceArea(surface: PDECurvedSurface): number {
  const cof = surface.frame ? cofactors(surface.frame.matrix) : null;
  const panels = 16;
  const { nodes, weights } = rootsLegendre(16);
  const width = surface.angle / panels;
  let total = 0;
  for (let k = 0; k < nodes.length; k++) {
    const { p, d } = profileAt(surface.curve, 0.5 * (1 + nodes[k]));
    if (!cof) {
      total += 0.5 * weights[k] * p[0] * Math.hypot(d[0], d[1]) * surface.angle;
      continue;
    }
    for (let q = 0; q < panels * nodes.length; q++) {
      const node = q % nodes.length;
      const t = (Math.floor(q / nodes.length) + 0.5 * (1 + nodes[node])) * width;
      const image = applyMatrix(cof, [d[1] * Math.cos(t), d[1] * Math.sin(t), -d[0]]);
      total += 0.25 * weights[k] * weights[node] * width * p[0] * Math.hypot(...image);
    }
  }
  return total;
}

/** Image of a 3-D face with its exact area for planar and analytic faces. */
function transformFace3D(face: PDEGeometryFace, map: PDEAffineMap): PDEGeometryFace {
  const cof = cofactors(map.matrix);
  const scale = similarityScale(map.matrix);
  let { faceArea, normal, surface } = face;
  if (normal) {
    const image = applyMatrix(cof, normal);
    const length = Math.hypot(...image);
    normal = [image[0] / length, image[1] / length, image[2] / length];
    faceArea *= length;
  } else if (scale > 0) {
    faceArea *= scale * scale;
  }
  if (surface) {
    surface = { ...surface, frame: surface.frame ? composeAffine(map, surface.frame) : map };
    if (!normal && scale === 0) faceArea = curvedSurfaceArea(surface);
  }
  return { ...face, faceArea, normal, surface };
}

/** Area scale of a curved face without an analytic surface, from its triangles. */
function triangleAreaRatio(
  face: PDEGeometryFace,
  before: readonly number[][],
  after: readonly number[][]
): number {
  const total = (points: readonly number[][]): number =>
    (face.triangles ?? []).reduce((sum, [a, b, c]) => {
      const u = points[b].map((x, i) => x - points[a][i]);
      const v = points[c].map((x, i) => x - points[a][i]);
      return (
        sum +
        0.5 *
          Math.hypot(
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0]
          )
      );
    }, 0);
  return total(after) / total(before);
}

/**
 * Image of a geometry under an affine map with a positive determinant. A 2-D
 * geometry uses the xy block of the matrix.
 */
export function transformGeometry(gm: PDEGeometry, map: PDEAffineMap): PDEGeometry {
  const data: PDEGeometryData = gm.toData();
  const before = data.vertices;
  data.vertices = before.map((v) =>
    applyAffine(map, v.length === 2 ? [...v, 0] : v).slice(0, v.length)
  );
  if (data.dimension === 2) {
    const m = map.matrix;
    const areaScale = Math.abs(m[0][0] * m[1][1] - m[0][1] * m[1][0]);
    data.edges = data.edges.map((e) => transformEdge2D(e, map));
    data.faces = data.faces.map((f) => {
      return {
        ...f,
        polygon: f.polygon ? mapLoop(f.polygon, map) : undefined,
        holes: f.holes?.map((h) => mapLoop(h, map)),
        faceArea: f.faceArea * areaScale,
      };
    });
    data.decomposedMatrix = undefined;
  } else {
    data.edges = data.edges.map((e) => {
      if (!e.arc) return e;
      const { center, u, v } = e.arc;
      const arc = {
        ...e.arc,
        center: applyAffine(map, center),
        u: applyMatrix(map.matrix, u),
        v: applyMatrix(map.matrix, v),
      };
      return { ...e, arc };
    });
    data.faces = data.faces.map((f) => {
      const image = transformFace3D(f, map);
      const curved = !f.normal && !f.surface && similarityScale(map.matrix) === 0;
      if (!curved || !f.triangles?.length) return image;
      return { ...image, faceArea: f.faceArea * triangleAreaRatio(f, before, data.vertices) };
    });
    // One wrapper for all cells keeps a multi-cell geometry in one common frame
    const natives = data.cells.map((c) => (c.primitive ? nativeImage(c.primitive, map) : null));
    const allNative = natives.every((p) => p !== null);
    data.cells = data.cells.map((c, i) => {
      const { primitive } = c;
      if (!primitive) {
        const used = data.faces
          .filter((f) => c.faces.includes(f.id))
          .flatMap((f) => f.triangles ?? []);
        const identity: PDEAffineMap = {
          matrix: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
          offset: [0, 0, 0],
        };
        const shape: PDECellPrimitive = { kind: 'polyhedron', triangles: used };
        return { ...c, bbox: primitiveBounds(shape, identity, data.vertices) };
      }
      const wrapped: PDECellPrimitive =
        primitive.kind === 'affine'
          ? { ...primitive, map: composeAffine(map, primitive.map) }
          : { kind: 'affine', base: primitive, map };
      const native = natives[i];
      return {
        ...c,
        bbox: primitiveBounds(primitive, map, before),
        primitive: native && (allNative || native.kind === 'polyhedron') ? native : wrapped,
      };
    });
  }
  return gm instanceof AnalyticGeometry ? new AnalyticGeometry(data) : new DiscreteGeometry(data);
}

/** Map that applies `matrix` about a fixed point. */
function aboutPoint(matrix: Matrix, fixed: readonly number[]): PDEAffineMap {
  const image = applyMatrix(matrix, fixed);
  return { matrix, offset: fixed.map((x, i) => x - image[i]) };
}

/** Validate a point and extend it to 3-D. */
function pointArgument(fn: string, name: string, value: unknown, dim: number): number[] {
  const p = assertFiniteNumberArray(fn, name, value, dim);
  if (p.length !== dim) throw new RangeError(`${fn}: ${name} must have ${dim} components`);
  return dim === 2 ? [...p, 0] : p;
}

/**
 * Translate a geometry by a displacement vector (MATLAB `translate(gm, s)`).
 *
 * @param displacement - One component per dimension
 */
export function geometryTranslate(gm: PDEGeometry, displacement: readonly number[]): PDEGeometry {
  const fn = 'geometryTranslate';
  const g = assertGeometry(fn, gm);
  const offset = pointArgument(fn, 'displacement', displacement, g.Dimension);
  const matrix = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  return transformGeometry(g, { matrix, offset });
}

/**
 * Scale a geometry (MATLAB `scale(gm, s, refPoint)`).
 *
 * @param factors - One positive factor, or one per axis
 * @param refPoint - Fixed point (default the origin)
 * @throws RangeError When a factor is not positive
 */
export function geometryScale(
  gm: PDEGeometry,
  factors: number | readonly number[],
  refPoint?: readonly number[]
): PDEGeometry {
  const fn = 'geometryScale';
  const g = assertGeometry(fn, gm);
  const dim = g.Dimension;
  const s =
    typeof factors === 'number'
      ? new Array<number>(dim).fill(assertFiniteNumber(fn, 'factors', factors))
      : pointArgument(fn, 'factors', factors, dim).slice(0, dim);
  if (s.some((x) => !(x > 0))) throw new RangeError(`${fn}: factors must be > 0`);
  const fixed = refPoint === undefined ? [0, 0, 0] : pointArgument(fn, 'refPoint', refPoint, dim);
  const diagonal = [s[0], s[1], s[2] ?? 1];
  const matrix = diagonal.map((x, i) => diagonal.map((_, j) => (i === j ? x : 0)));
  return transformGeometry(g, aboutPoint(matrix, fixed));
}

/** Rotation matrix about a unit axis (Rodrigues); multiples of 90 degrees are exact. */
export function axisRotation(axis: readonly number[], degrees: number): Matrix {
  const quarter = ((degrees % 360) + 360) % 360;
  const exact: Record<number, [number, number]> = {
    0: [1, 0],
    90: [0, 1],
    180: [-1, 0],
    270: [0, -1],
  };
  const radians = (degrees * Math.PI) / 180;
  const [c, s] = exact[quarter] ?? [Math.cos(radians), Math.sin(radians)];
  const [x, y, z] = axis;
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

/**
 * Rotate a geometry counterclockwise (MATLAB `rotate(gm, theta, ...)`).
 *
 * - 2-D: about `point1` (default the origin).
 * - 3-D: about the axis from `point1` to `point2` (right-hand rule), or about the
 *   vertical axis through `point1` (default the z-axis).
 *
 * @param degrees - Angle in degrees, as in MATLAB
 */
export function geometryRotate(
  gm: PDEGeometry,
  degrees: number,
  point1?: readonly number[],
  point2?: readonly number[]
): PDEGeometry {
  const fn = 'geometryRotate';
  const g = assertGeometry(fn, gm);
  const theta = assertFiniteNumber(fn, 'degrees', degrees);
  const dim = g.Dimension;
  if (point2 !== undefined && dim === 2) {
    throw new TypeError(`${fn}: a 2-D geometry rotates about one point`);
  }
  if (point2 !== undefined && point1 === undefined) {
    throw new TypeError(`${fn}: point2 needs point1`);
  }
  const from = point1 === undefined ? [0, 0, 0] : pointArgument(fn, 'point1', point1, dim);
  let axis = [0, 0, 1];
  if (point2 !== undefined) {
    const d = pointArgument(fn, 'point2', point2, 3).map((x, i) => x - from[i]);
    const length = Math.hypot(...d);
    if (length === 0) throw new RangeError(`${fn}: the two axis points must differ`);
    axis = d.map((x) => x / length);
  }
  return transformGeometry(g, aboutPoint(axisRotation(axis, theta), from));
}
