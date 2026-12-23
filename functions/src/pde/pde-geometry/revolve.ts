/**
 * Solids of revolution ({@link revolve}).
 *
 * @packageDocumentation
 */

import { rootsLegendre } from '../../numeric/quadrature/gauss-nodes.js';
import { assertFiniteNumber, assertFiniteNumberArray } from '../pde-core/validation.js';
import { curvesToDL, evalAtomicCurve, type AtomicEdge } from './csg.js';
import type { PDEConicArc, PDECurvedSurface, PDEGeometry } from './geometry-base.js';
import { curvedSurfaceArea, transformGeometry } from './geometry-transforms.js';
import { assertGeometry } from './geometry-ops.js';
import { planarCurvesOf } from './planar-boolean.js';
import { triangulatePolygonWithHoles } from './solid-tessellation.js';
import { TopologyBuilder } from './topology-builder.js';

/** Plane curve of an edge in the `(r, z)` half-plane. */
function profileCurve(edge: AtomicEdge): PDECurvedSurface['curve'] {
  if (edge.type === 2) {
    return [
      [edge.x1, edge.y1],
      [edge.x2, edge.y2],
    ];
  }
  const { xc = 0, yc = 0, r = 1, rb = r, rot = 0, tStart = 0, tEnd = 0 } = edge;
  return {
    center: [xc, yc],
    u: [r * Math.cos(rot), r * Math.sin(rot)],
    v: [-rb * Math.sin(rot), rb * Math.cos(rot)],
    from: tStart,
    to: tEnd,
  };
}

/** First moment about the axis, `∬ r dr dz = ½ ∮ r² dz`, of one curve. */
function momentIntegral(curve: PDECurvedSurface['curve']): number {
  if (!('from' in curve)) {
    const [[r1, z1], [r2, z2]] = curve;
    return ((z2 - z1) * (r1 * r1 + r1 * r2 + r2 * r2)) / 6;
  }
  const { nodes, weights } = rootsLegendre(32);
  const half = 0.5 * (curve.to - curve.from);
  return nodes.reduce((sum, x, i) => {
    const t = curve.from + half * (1 + x);
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const r = curve.center[0] + curve.u[0] * c + curve.v[0] * s;
    return sum + 0.5 * half * weights[i] * r * r * (curve.v[1] * c - curve.u[1] * s);
  }, 0);
}

/** Frame of the axis: origin, direction, and the in-plane normal towards the domain. */
interface AxisFrame {
  origin: number[];
  axis: [number, number];
  radial: [number, number];
}

function axisFrame(fn: string, gm: PDEGeometry, axis: ReadonlyArray<readonly number[]>): AxisFrame {
  if (!Array.isArray(axis) || axis.length !== 2) {
    throw new TypeError(`${fn}: axis must be two points [[x1, y1], [x2, y2]]`);
  }
  const [a, b] = axis.map((p, i) => assertFiniteNumberArray(fn, `axis[${i}]`, p, 2));
  const d = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(d[0], d[1]);
  if (length === 0) throw new RangeError(`${fn}: the two axis points must differ`);
  const direction: [number, number] = [d[0] / length, d[1] / length];
  let lo = 0;
  let hi = 0;
  for (const { edge } of planarCurvesOf(gm)) {
    for (let k = 0; k <= 32; k++) {
      const p = evalAtomicCurve(edge, k / 32);
      const r = (p.x - a[0]) * direction[1] - (p.y - a[1]) * direction[0];
      lo = Math.min(lo, r);
      hi = Math.max(hi, r);
    }
  }
  if (lo < -1e-9 * hi && hi > -1e-9 * lo) {
    throw new RangeError(`${fn}: the axis must not cross the geometry`);
  }
  const sign = hi >= -lo ? 1 : -1;
  return { origin: a, axis: direction, radial: [sign * direction[1], -sign * direction[0]] };
}

/** Edge in axis coordinates; radii within rounding of the axis become zero. */
function toAxisPlane(edge: AtomicEdge, frame: AxisFrame, tolerance: number): AtomicEdge {
  const { origin, axis, radial } = frame;
  const map = (x: number, y: number): [number, number] => {
    const [dx, dy] = [x - origin[0], y - origin[1]];
    const r = dx * radial[0] + dy * radial[1];
    return [Math.abs(r) <= tolerance ? 0 : r, dx * axis[0] + dy * axis[1]];
  };
  const [x1, y1] = map(edge.x1, edge.y1);
  const [x2, y2] = map(edge.x2, edge.y2);
  if (edge.type === 2) return { type: 2, x1, y1, x2, y2 };
  // The map to (r, z) is a rotation for one side of the axis and a reflection for the other
  const reflects = radial[0] * axis[1] - radial[1] * axis[0] < 0;
  const turn = Math.atan2(radial[1], radial[0]);
  const [xc, yc] = map(edge.xc ?? 0, edge.yc ?? 0);
  const { r = 1, rb = r, rot = 0, tStart = 0, tEnd = 0 } = edge;
  if (!reflects) return { ...edge, x1, y1, x2, y2, xc, yc, r, rb, rot: rot - turn };
  return {
    ...edge,
    x1: x2,
    y1: y2,
    x2: x1,
    y2: y1,
    xc,
    yc,
    r,
    rb,
    rot: turn - rot,
    tStart: -tEnd,
    tEnd: -tStart,
  };
}

/**
 * Solid of revolution of a 2-D geometry (MATLAB `revolve`).
 *
 * Each 2-D face gives one cell, with exact curved faces and an exact volume. A
 * full turn has no end faces; a smaller angle has one at each end. Edges on the
 * axis give no face.
 *
 * @param gm - 2-D geometry on one side of the axis
 * @param degrees - Angle in `(0, 360]` (default a full turn), right-handed about the axis
 * @param axis - Two points in the plane (default the y-axis, `[[0, 0], [0, 1]]`)
 * @throws RangeError When the axis crosses the geometry
 */
export function revolve(
  gm: PDEGeometry,
  degrees = 360,
  axis: ReadonlyArray<readonly number[]> = [
    [0, 0],
    [0, 1],
  ]
): PDEGeometry {
  const fn = 'revolve';
  const g = assertGeometry(fn, gm);
  if (g.Dimension !== 2) throw new TypeError(`${fn}: the geometry must be 2-D`);
  if (g.Faces.length === 0) throw new RangeError(`${fn}: the geometry is empty`);
  const turn = assertFiniteNumber(fn, 'degrees', degrees);
  if (!(turn > 0 && turn <= 360)) throw new RangeError(`${fn}: degrees must be in (0, 360]`);
  const angle = (turn * Math.PI) / 180;
  const full = turn === 360;
  const frame = axisFrame(fn, g, axis);
  const extent = Math.max(...g.bounds().flat().map(Math.abs), ...frame.origin.map(Math.abs));
  const tolerance = 1e-9 * extent;
  const reflects = frame.radial[0] * frame.axis[1] - frame.radial[1] * frame.axis[0] < 0;

  const profile = planarCurvesOf(g).map((c, i) => {
    const edge = toAxisPlane(c.edge, frame, tolerance);
    const line = c.edge.type === 2;
    const { startVertex, endVertex } = g.Edges[i];
    const swapEnds = reflects && !line;
    // A reflected line keeps its direction, so its sides change places
    const swapSides = reflects && line;
    return {
      id: g.Edges[i].id,
      edge,
      curve: profileCurve(edge),
      onAxis: line && edge.x1 === 0 && edge.x2 === 0,
      start: { id: swapEnds ? endVertex : startVertex, r: edge.x1, z: edge.y1 },
      end: { id: swapEnds ? startVertex : endVertex, r: edge.x2, z: edge.y2 },
      left: swapSides ? c.right : c.left,
      right: swapSides ? c.left : c.right,
    };
  });
  type ProfileEdge = (typeof profile)[number];
  type ProfilePoint = ProfileEdge['start'];

  const profileDL = curvesToDL(profile.map(({ edge, left, right }) => ({ edge, left, right })));
  const topology = new TopologyBuilder();
  const ends = full ? [0] : [0, angle];
  const point = ({ id, r, z }: ProfilePoint, t: number): number =>
    topology.vertex(r === 0 ? `${id}` : `${id},${t}`, [r * Math.cos(t), r * Math.sin(t), z]);
  const circle = (p: ProfilePoint): number[] => {
    if (p.r === 0) return [];
    const arc: PDEConicArc = {
      center: [0, 0, p.z],
      u: [p.r, 0, 0],
      v: [0, p.r, 0],
      from: 0,
      to: angle,
    };
    const last = full ? 0 : angle;
    return [topology.edge(`circle ${p.id}`, point(p, 0), point(p, last), arc)];
  };
  const meridian = (e: ProfileEdge, t: number): number => {
    let arc: PDEConicArc | undefined;
    if ('from' in e.curve) {
      const lift = ([r, z]: number[]): number[] => [r * Math.cos(t), r * Math.sin(t), z];
      const { center, u, v, from, to } = e.curve;
      arc = { center: lift(center), u: lift(u), v: lift(v), from, to };
    }
    const key = e.onAxis ? `meridian ${e.id}` : `meridian ${e.id},${t}`;
    return topology.edge(key, point(e.start, t), point(e.end, t), arc);
  };

  for (const f of g.Faces) {
    const own = profile.filter((e) => e.left === f.id || e.right === f.id);
    const faces = own
      .filter((e) => !e.onAxis)
      .map((e) =>
        topology.face(
          `lateral ${e.id}`,
          () => [
            ...circle(e.start),
            ...circle(e.end),
            ...(full ? [] : ends.map((t) => meridian(e, t))),
          ],
          () => {
            const surface = { curve: e.curve, angle };
            return { faceArea: curvedSurfaceArea(surface), surface };
          }
        )
      );
    const toPlane = (loop: ReadonlyArray<readonly [number, number]>): Array<[number, number]> =>
      loop.map(([x, y]) => {
        const p = toAxisPlane({ type: 2, x1: x, y1: y, x2: x, y2: y }, frame, tolerance);
        return [p.x1, p.y1];
      });
    const polygon = toPlane(f.polygon ?? []);
    const holes = f.holes?.map(toPlane);
    if (!full) {
      ends.forEach((t, k) => {
        faces.push(
          topology.face(
            `end ${f.id},${k}`,
            () => own.map((e) => meridian(e, t)),
            () => ({
              faceArea: f.faceArea,
              normal: k === 0 ? [0, -1, 0] : [-Math.sin(t), Math.cos(t), 0],
              triangles: triangulatePolygonWithHoles(polygon, holes).map((corners) => {
                const [a, b, c] = corners.map(
                  ([r, z]) =>
                    topology.vertex(vertexKey(profile, r, z, t), [
                      r * Math.cos(t),
                      r * Math.sin(t),
                      z,
                    ]) - 1
                );
                return k === 0 ? [a, b, c] : [a, c, b];
              }),
            })
          )
        );
      });
    }
    const moment = own.reduce(
      (sum, e) => sum + (e.left === f.id ? 1 : -1) * momentIntegral(e.curve),
      0
    );
    const radii = polygon.map((p) => p[0]);
    const heights = polygon.map((p) => p[1]);
    const rMax = Math.max(...radii);
    topology.cell(
      faces,
      [
        [-rMax, rMax],
        [-rMax, rMax],
        [Math.min(...heights), Math.max(...heights)],
      ],
      {
        kind: 'revolution',
        polygon,
        holes,
        angle,
        volume: angle * moment,
        profile: profileDL,
        face: f.id,
      }
    );
  }
  const { origin, axis: a, radial: e } = frame;
  // Columns: radial direction, axis × radial (out of the plane), axis
  const normal = a[0] * e[1] - a[1] * e[0];
  return transformGeometry(topology.build(), {
    matrix: [
      [e[0], 0, a[0]],
      [e[1], 0, a[1]],
      [0, normal, 0],
    ],
    offset: [origin[0], origin[1], 0],
  });
}

/** Key of the vertex at a profile point: that of a 2-D vertex, or a new one on a curved edge. */
function vertexKey(
  profile: ReadonlyArray<{ start: ProfileVertex; end: ProfileVertex }>,
  r: number,
  z: number,
  t: number
): string {
  for (const { start, end } of profile) {
    for (const p of [start, end]) {
      if (Math.hypot(p.r - r, p.z - z) <= 1e-12 * (1 + Math.abs(z) + r)) {
        return r === 0 ? `${p.id}` : `${p.id},${t}`;
      }
    }
  }
  return `(${r},${z}),${t}`;
}

interface ProfileVertex {
  readonly id: number;
  readonly r: number;
  readonly z: number;
}
