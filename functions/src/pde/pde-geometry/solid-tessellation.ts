/**
 * Closed triangulated surfaces of 3-D cells, with outward orientation.
 *
 * @packageDocumentation
 */

import { polygonSignedArea } from './csg.js';
import {
  applyAffine,
  determinant3,
  type PDECellPrimitive,
  type PDEGeometry,
  type PDEGeometryCell,
} from './geometry-base.js';

/** Point or vector in 3-D. */
export type Vec3 = [number, number, number];
/** Plane polygon loop. */
export type PlanarLoop = Array<[number, number]>;
/** Triangle as three points, counterclockwise seen from outside. */
export type SurfaceTriangle = [Vec3, Vec3, Vec3];

/** Default number of segments of a full circle. */
export const DEFAULT_CIRCLE_SEGMENTS = 64;

/** Copy of a loop with the wanted orientation. */
export function orientLoop(
  loop: ReadonlyArray<readonly [number, number]>,
  ccw: boolean
): PlanarLoop {
  const copy = loop.map(([x, y]): [number, number] => [x, y]);
  return polygonSignedArea(copy) > 0 === ccw ? copy : copy.reverse();
}

/** Vertices of a regular polygon inscribed in a circle, counterclockwise. */
export function circleLoop(
  center: readonly [number, number],
  radius: number,
  segments: number
): PlanarLoop {
  return Array.from({ length: segments }, (_, i) => {
    const t = (2 * Math.PI * i) / segments;
    return [center[0] + radius * Math.cos(t), center[1] + radius * Math.sin(t)];
  });
}

const cross2 = (
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number]
): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Join a clockwise hole to an outline by a double edge to a visible outline vertex. */
function bridgeHole(outline: PlanarLoop, hole: PlanarLoop): PlanarLoop {
  const start = hole.reduce((best, p, i) => (p[0] > hole[best][0] ? i : best), 0);
  const from = hole[start];
  const n = outline.length;
  const blocked = (to: readonly [number, number]): boolean => {
    const crosses = (p: readonly [number, number], q: readonly [number, number]): boolean => {
      const same = (u: readonly [number, number], v: readonly [number, number]): boolean =>
        u[0] === v[0] && u[1] === v[1];
      if (same(p, to) || same(q, to) || same(p, from) || same(q, from)) return false;
      return (
        cross2(from, to, p) * cross2(from, to, q) <= 0 && cross2(p, q, from) * cross2(p, q, to) <= 0
      );
    };
    const loopCrosses = (loop: PlanarLoop): boolean =>
      loop.some((p, i) => crosses(p, loop[(i + 1) % loop.length]));
    return loopCrosses(outline) || loopCrosses(hole);
  };
  // The bridge must leave the outline vertex into the interior angle
  const entersInterior = (i: number): boolean => {
    const prev = outline[(i + n - 1) % n];
    const at = outline[i];
    const next = outline[(i + 1) % n];
    const leftOfIn = cross2(prev, at, from) > 0;
    const leftOfOut = cross2(at, next, from) > 0;
    return cross2(prev, at, next) >= 0 ? leftOfIn && leftOfOut : leftOfIn || leftOfOut;
  };
  const candidates = outline
    .map((p, i) => ({ i, distance: Math.hypot(p[0] - from[0], p[1] - from[1]) }))
    .sort((a, b) => a.distance - b.distance);
  const target = candidates.find(({ i }) => entersInterior(i) && !blocked(outline[i]));
  if (!target) throw new RangeError('polygon triangulation: a hole crosses the outline');
  const ring = [...hole.slice(start), ...hole.slice(0, start + 1)];
  return [...outline.slice(0, target.i + 1), ...ring, ...outline.slice(target.i)];
}

/**
 * Triangulate a polygon with holes. Triangles are counterclockwise. Of the valid
 * ears, the one with the largest smallest angle is cut first, so points on a
 * straight side do not give flat triangles.
 */
export function triangulatePolygonWithHoles(
  polygon: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = []
): Array<[[number, number], [number, number], [number, number]]> {
  let loop = orientLoop(polygon, true);
  const rightmost = (h: PlanarLoop): number => Math.max(...h.map((p) => p[0]));
  const ordered = holes
    .map((h) => orientLoop(h, false))
    .sort((a, b) => rightmost(b) - rightmost(a));
  for (const hole of ordered) loop = bridgeHole(loop, hole);

  /** Sine of the smallest angle, or `-1` when the corner is not an ear. */
  const earQuality = (i: number): number => {
    const n = loop.length;
    const a = loop[(i + n - 1) % n];
    const b = loop[i];
    const c = loop[(i + 1) % n];
    const area2 = cross2(a, b, c);
    const sides = [
      Math.hypot(b[0] - a[0], b[1] - a[1]),
      Math.hypot(c[0] - b[0], c[1] - b[1]),
      Math.hypot(a[0] - c[0], a[1] - c[1]),
    ].sort((p, q) => p - q);
    if (area2 <= 1e-14 * sides[2] * sides[2]) return -1;
    for (const p of loop) {
      const isCorner = [a, b, c].some((v) => v[0] === p[0] && v[1] === p[1]);
      if (!isCorner && cross2(a, b, p) >= 0 && cross2(b, c, p) >= 0 && cross2(c, a, p) >= 0) {
        return -1;
      }
    }
    return area2 / (sides[1] * sides[2]);
  };
  const triangles: Array<[[number, number], [number, number], [number, number]]> = [];
  let quality = loop.map((_, i) => earQuality(i));
  while (loop.length >= 3) {
    const n = loop.length;
    let best = 0;
    for (let i = 1; i < n; i++) if (quality[i] > quality[best]) best = i;
    if (quality[best] < 0) break; // only points on one line are left
    triangles.push([loop[(best + n - 1) % n], loop[best], loop[(best + 1) % n]]);
    loop.splice(best, 1);
    // A cut can open an ear anywhere when points coincide (bridges), so test all again
    quality = loop.map((_, i) => earQuality(i));
  }
  return triangles;
}

/** Surface of a right prism over a polygon with holes. */
function prismSurface(
  polygon: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | undefined,
  [z0, z1]: readonly [number, number]
): SurfaceTriangle[] {
  const out: SurfaceTriangle[] = [];
  for (const [a, b, c] of triangulatePolygonWithHoles(polygon, holes)) {
    out.push([
      [a[0], a[1], z1],
      [b[0], b[1], z1],
      [c[0], c[1], z1],
    ]);
    out.push([
      [a[0], a[1], z0],
      [c[0], c[1], z0],
      [b[0], b[1], z0],
    ]);
  }
  const loops = [orientLoop(polygon, true), ...(holes ?? []).map((h) => orientLoop(h, false))];
  for (const loop of loops) {
    loop.forEach(([x1, y1], i) => {
      const [x2, y2] = loop[(i + 1) % loop.length];
      out.push(
        [
          [x1, y1, z0],
          [x2, y2, z0],
          [x2, y2, z1],
        ],
        [
          [x1, y1, z0],
          [x2, y2, z1],
          [x1, y1, z1],
        ]
      );
    });
  }
  return out;
}

/** Surface of a polygon in the `(r, z)` half-plane turned about the z-axis. */
export function revolvedSurface(
  polygon: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | undefined,
  angle: number,
  segments: number
): SurfaceTriangle[] {
  const full = angle >= 2 * Math.PI - 1e-12;
  const steps = Math.max(1, Math.ceil((segments * angle) / (2 * Math.PI)));
  const at = ([r, z]: readonly [number, number], step: number): Vec3 => {
    const t = ((full ? step % steps : step) * angle) / steps;
    return [r * Math.cos(t), r * Math.sin(t), z];
  };
  const out: SurfaceTriangle[] = [];
  if (!full) {
    for (const [a, b, c] of triangulatePolygonWithHoles(polygon, holes)) {
      out.push([at(a, 0), at(b, 0), at(c, 0)], [at(a, steps), at(c, steps), at(b, steps)]);
    }
  }
  const loops = [orientLoop(polygon, true), ...(holes ?? []).map((h) => orientLoop(h, false))];
  for (const loop of loops) {
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      for (let k = 0; k < steps; k++) {
        if (q[0] > 0) out.push([at(p, k), at(q, k + 1), at(q, k)]);
        if (p[0] > 0) out.push([at(p, k), at(p, k + 1), at(q, k + 1)]);
      }
    });
  }
  return out;
}

/** Icosphere with outward triangles; every subdivision multiplies their number by four. */
export function sphereSurface(
  center: readonly number[],
  radius: number,
  subdivisions: number
): SurfaceTriangle[] {
  const phi = (1 + Math.sqrt(5)) / 2;
  const base: Vec3[] = [
    [0, 1, phi],
    [0, -1, phi],
    [phi, 0, 1],
    [1, phi, 0],
    [-1, phi, 0],
    [-phi, 0, 1],
    [0, 1, -phi],
    [0, -1, -phi],
    [phi, 0, -1],
    [1, -phi, 0],
    [-1, -phi, 0],
    [-phi, 0, -1],
  ];
  const unit = (v: Vec3): Vec3 => {
    const n = Math.hypot(...v);
    return [v[0] / n, v[1] / n, v[2] / n];
  };
  let triangles: SurfaceTriangle[] = [];
  // Faces of the icosahedron: triples of vertices with all distances equal to 2
  const near = (a: Vec3, b: Vec3): boolean =>
    Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 1e-9;
  for (let i = 0; i < 12; i++) {
    for (let j = i + 1; j < 12; j++) {
      for (let k = j + 1; k < 12; k++) {
        const [a, b, c] = [base[i], base[j], base[k]];
        if (!near(a, b) || !near(b, c) || !near(a, c)) continue;
        const outward = determinant3([a, b, c]) > 0;
        triangles.push(outward ? [unit(a), unit(b), unit(c)] : [unit(a), unit(c), unit(b)]);
      }
    }
  }
  const middle = (a: Vec3, b: Vec3): Vec3 => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  for (let s = 0; s < subdivisions; s++) {
    triangles = triangles.flatMap(([a, b, c]): SurfaceTriangle[] => {
      const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
      return [
        [a, ab, ca],
        [ab, b, bc],
        [ca, bc, c],
        [ab, bc, ca],
      ];
    });
  }
  const place = (v: Vec3): Vec3 => [
    center[0] + radius * v[0],
    center[1] + radius * v[1],
    center[2] + radius * v[2],
  ];
  return triangles.map(([a, b, c]) => [place(a), place(b), place(c)]);
}

const flipped = (triangles: readonly SurfaceTriangle[]): SurfaceTriangle[] =>
  triangles.map(([a, b, c]) => [a, c, b]);

/** Signed volume inside a closed surface. */
export function signedSurfaceVolume(triangles: readonly SurfaceTriangle[]): number {
  return triangles.reduce((s, t) => s + determinant3(t), 0) / 6;
}

function primitiveSurface(
  prim: PDECellPrimitive,
  vertices: ReadonlyArray<ReadonlyArray<number>>,
  segments: number
): SurfaceTriangle[] {
  switch (prim.kind) {
    case 'cuboid': {
      const [x0, x1] = prim.x;
      const [y0, y1] = prim.y;
      const base: PlanarLoop = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
      return prismSurface(base, undefined, prim.z);
    }
    case 'cylinder':
      return prismSurface(
        circleLoop(prim.center, prim.radius, segments),
        prim.innerRadius ? [circleLoop(prim.center, prim.innerRadius, segments)] : undefined,
        prim.z
      );
    case 'sphere': {
      const subdivisions = Math.max(1, Math.floor(Math.log2(segments / 5)));
      const outer = sphereSurface(prim.center, prim.radius, subdivisions);
      return prim.innerRadius
        ? [...outer, ...flipped(sphereSurface(prim.center, prim.innerRadius, subdivisions))]
        : outer;
    }
    case 'extrusion':
      return prismSurface(prim.polygon, prim.holes, prim.z);
    case 'revolution':
      return revolvedSurface(prim.polygon, prim.holes, prim.angle, segments);
    case 'polyhedron': {
      const triangles = prim.triangles.map(([a, b, c]): SurfaceTriangle => {
        const point = (i: number): Vec3 => [vertices[i][0], vertices[i][1], vertices[i][2]];
        return [point(a), point(b), point(c)];
      });
      return signedSurfaceVolume(triangles) < 0 ? flipped(triangles) : triangles;
    }
    case 'affine': {
      const map = (p: Vec3): Vec3 => {
        const [x, y, z] = applyAffine(prim.map, p);
        return [x, y, z];
      };
      const image = primitiveSurface(prim.base, vertices, segments).map(
        ([a, b, c]): SurfaceTriangle => [map(a), map(b), map(c)]
      );
      return determinant3(prim.map.matrix) < 0 ? flipped(image) : image;
    }
  }
}

/** Closed outward surface of a cell; circles get `segments` segments. */
export function cellSurface(
  gm: PDEGeometry,
  cell: PDEGeometryCell,
  segments = DEFAULT_CIRCLE_SEGMENTS
): SurfaceTriangle[] {
  const primitive: PDECellPrimitive = cell.primitive ?? {
    kind: 'polyhedron',
    triangles: gm.Faces.filter((f) => cell.faces.includes(f.id)).flatMap((f) => f.triangles ?? []),
  };
  return primitiveSurface(primitive, gm.Vertices, segments);
}
