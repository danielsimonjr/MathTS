/**
 * Geometries of several cuboid, cylindrical or spherical cells:
 * {@link multicuboid}, {@link multicylinder}, {@link multisphere} (MATLAB names).
 *
 * Neighbouring cells share their common faces. Cylinders and spheres keep exact
 * curved faces.
 *
 * @packageDocumentation
 */

import {
  assertFiniteNumberArray,
  assertObject,
  assertPositiveNumber,
} from '../pde-core/validation.js';
import type { AnalyticGeometry, PDECellPrimitive, PDEConicArc } from './geometry-base.js';
import { triangulatePolygonWithHoles, type PlanarLoop } from './solid-tessellation.js';
import { TopologyBuilder } from './topology-builder.js';

/** Options of {@link multisphere}. */
export interface PDEMultisphereOptions {
  /** `true` for a cell that is empty: one value, or one per cell (default `false`). */
  Void?: boolean | readonly boolean[];
}

/** Options of {@link multicuboid} and {@link multicylinder}. */
export interface PDEMultiSolidOptions extends PDEMultisphereOptions {
  /** Height of the bottom of each cell: one value, or one per cell (default `0`). */
  ZOffset?: number | readonly number[];
}

const TURN = 2 * Math.PI;

/** Value for each of `count` cells. */
function perCell<T>(fn: string, name: string, values: readonly T[], count: number): T[] {
  if (values.length !== 1 && values.length !== count) {
    throw new RangeError(`${fn}: ${name} must have 1 or ${count} elements (got ${values.length})`);
  }
  return Array.from({ length: count }, (_, i) => values[values.length === 1 ? 0 : i]);
}

function sizes(fn: string, name: string, value: unknown): number[] {
  const list = assertFiniteNumberArray(fn, name, typeof value === 'number' ? [value] : value);
  return list.map((x, i) => assertPositiveNumber(fn, `${name}[${i}]`, x));
}

function voidFlags(fn: string, options: PDEMultisphereOptions, count: number): boolean[] {
  const value: unknown = options.Void ?? false;
  const flags: unknown[] = Array.isArray(value) ? value : [value];
  const checked = flags.map((f) => {
    if (typeof f !== 'boolean') throw new TypeError(`${fn}: Void must contain booleans`);
    return f;
  });
  const all = perCell(fn, 'Void', checked, count);
  if (all.every(Boolean)) throw new RangeError(`${fn}: at least one cell must not be void`);
  return all;
}

/** Cell of a coaxial arrangement: between two cross-sections and between two heights. */
interface CoaxialCell {
  /** Index of the outer cross-section. */
  outer: number;
  /** Index of the inner cross-section, or `-1`. */
  inner: number;
  z: [number, number];
}

/**
 * Divide the volume into cells. Either all cells have one height range and nested
 * cross-sections, or one cross-section and different height ranges. Cells that
 * start at one height are nested boxes: each is the part outside the smaller one.
 */
function arrange(
  fn: string,
  nested: boolean,
  equalSections: boolean,
  order: readonly number[],
  z: ReadonlyArray<readonly [number, number]>
): CoaxialCell[] {
  const sameHeights = z.every(([a, b]) => a === z[0][0] && b === z[0][1]);
  if (z.length === 1) return [{ outer: 0, inner: -1, z: [z[0][0], z[0][1]] }];
  if (sameHeights) {
    if (!nested) throw new RangeError(`${fn}: cells of one height must be nested strictly`);
    const cells: CoaxialCell[] = [];
    order.forEach((cell, k) => {
      cells[cell] = { outer: cell, inner: k > 0 ? order[k - 1] : -1, z: [z[0][0], z[0][1]] };
    });
    return cells;
  }
  if (!equalSections) {
    throw new RangeError(`${fn}: cells must have one common height or one common cross-section`);
  }
  const byBottom = z.map((_, i) => i).sort((a, b) => z[a][0] - z[b][0] || z[a][1] - z[b][1]);
  const oneBottom = z.every(([a]) => a === z[0][0]);
  const cells: CoaxialCell[] = [];
  byBottom.forEach((cell, k) => {
    const previousTop = k > 0 ? z[byBottom[k - 1]][1] : -Infinity;
    const bottom = oneBottom && k > 0 ? previousTop : z[cell][0];
    if (bottom >= z[cell][1] || bottom < previousTop) {
      throw new RangeError(`${fn}: the height ranges of the cells overlap`);
    }
    cells[cell] = { outer: 0, inner: -1, z: [bottom, z[cell][1]] };
  });
  return cells;
}

/** Validated heights and flags of a coaxial arrangement. */
function heightRanges(
  fn: string,
  heights: readonly number[],
  options: PDEMultiSolidOptions,
  count: number
): Array<[number, number]> {
  const raw = options.ZOffset ?? 0;
  const offsets = perCell(
    fn,
    'ZOffset',
    assertFiniteNumberArray(fn, 'ZOffset', typeof raw === 'number' ? [raw] : raw),
    count
  );
  return heights.map((h, i) => [offsets[i], offsets[i] + h]);
}

/**
 * Geometry of cuboid cells centered on the z-axis (MATLAB `multicuboid(W,D,H)`).
 *
 * The bottom is at `z = 0`, or at `ZOffset`. Cells of one height are nested; cells
 * of one width and depth are stacked. A void cell is left out of the geometry.
 *
 * @param width - Width along x: one value, or one per cell
 * @param depth - Depth along y: one value, or one per cell
 * @param height - Height along z: one value, or one per cell
 * @throws RangeError When cells overlap or are not nested
 */
export function multicuboid(
  width: number | readonly number[],
  depth: number | readonly number[],
  height: number | readonly number[],
  options: PDEMultiSolidOptions = {}
): AnalyticGeometry {
  const fn = 'multicuboid';
  assertObject(fn, 'options', options);
  const raw = [sizes(fn, 'width', width), sizes(fn, 'depth', depth), sizes(fn, 'height', height)];
  const count = Math.max(...raw.map((r) => r.length));
  const [W, D, H] = ['width', 'depth', 'height'].map((n, i) => perCell(fn, n, raw[i], count));
  const z = heightRanges(fn, H, options, count);
  const flags = voidFlags(fn, options, count);
  const order = W.map((_, i) => i).sort((a, b) => W[a] - W[b] || D[a] - D[b]);
  const nested = order.every(
    (c, k) => k === 0 || (W[c] > W[order[k - 1]] && D[c] > D[order[k - 1]])
  );
  const equal = W.every((w, i) => w === W[0] && D[i] === D[0]);
  const cells = arrange(fn, nested, equal, order, z);

  const loops = W.map((w, i): PlanarLoop => [
    [-w / 2, -D[i] / 2],
    [w / 2, -D[i] / 2],
    [w / 2, D[i] / 2],
    [-w / 2, D[i] / 2],
  ]);
  const topology = new TopologyBuilder();
  const corner = (loop: number, i: number, height0: number): number =>
    topology.vertex(`${loop},${i % 4},${height0}`, [...loops[loop][i % 4], height0]);
  const side = (loop: number, i: number, height0: number): number =>
    topology.edge(
      `${loop},${i % 4},${height0}`,
      corner(loop, i, height0),
      corner(loop, i + 1, height0)
    );
  const post = (loop: number, i: number, [a, b]: [number, number]): number =>
    topology.edge(`${loop},${i % 4},${a},${b}`, corner(loop, i, a), corner(loop, i, b));

  const cap = ({ outer, inner }: CoaxialCell, at: number, up: boolean): number => {
    const rings = inner >= 0 ? [outer, inner] : [outer];
    return topology.face(
      `cap ${outer},${at}`,
      () => rings.flatMap((r) => [0, 1, 2, 3].map((i) => side(r, i, at))),
      () => {
        const ids = new Map(
          rings.flatMap((r) => loops[r].map((p, i) => [p.join(','), corner(r, i, at) - 1]))
        );
        const holes = rings.slice(1).map((r) => loops[r]);
        return {
          faceArea: W[outer] * D[outer] - (inner >= 0 ? W[inner] * D[inner] : 0),
          normal: [0, 0, up ? 1 : -1],
          triangles: triangulatePolygonWithHoles(loops[outer], holes).map((t) => {
            const [a, b, c] = t.map((p) => ids.get(p.join(',')) ?? 0);
            return up ? [a, b, c] : [a, c, b];
          }),
        };
      }
    );
  };
  const lateral = (loop: number, span: [number, number]): number[] =>
    [0, 1, 2, 3].map((i) =>
      topology.face(
        `side ${loop},${i},${span[0]}`,
        () => [
          side(loop, i, span[0]),
          post(loop, i + 1, span),
          side(loop, i, span[1]),
          post(loop, i, span),
        ],
        () => {
          const [a, b, c, d] = [
            corner(loop, i, span[0]) - 1,
            corner(loop, i + 1, span[0]) - 1,
            corner(loop, i + 1, span[1]) - 1,
            corner(loop, i, span[1]) - 1,
          ];
          const normal: Array<[number, number, number]> = [
            [0, -1, 0],
            [1, 0, 0],
            [0, 1, 0],
            [-1, 0, 0],
          ];
          return {
            faceArea: (i % 2 === 0 ? W[loop] : D[loop]) * (span[1] - span[0]),
            normal: normal[i],
            triangles: [
              [a, b, c],
              [a, c, d],
            ],
          };
        }
      )
    );
  cells.forEach((cell, i) => {
    if (flags[i]) return;
    const { outer, inner, z: span } = cell;
    const faces = [
      cap(cell, span[0], false),
      cap(cell, span[1], true),
      ...lateral(outer, span),
      ...(inner >= 0 ? lateral(inner, span) : []),
    ];
    const x: [number, number] = [-W[outer] / 2, W[outer] / 2];
    const y: [number, number] = [-D[outer] / 2, D[outer] / 2];
    const primitive: PDECellPrimitive =
      inner >= 0
        ? { kind: 'extrusion', polygon: loops[outer], holes: [loops[inner]], z: span }
        : { kind: 'cuboid', x, y, z: span };
    topology.cell(faces, [x, y, [...span]], primitive);
  });
  return topology.build();
}

/**
 * Geometry of cylindrical cells around the z-axis (MATLAB `multicylinder(R,H)`).
 *
 * The bottom is at `z = 0`, or at `ZOffset`. Cells of one height are nested; cells
 * of one radius are stacked. A void cell is left out of the geometry.
 *
 * @param radius - Radius: one value, or one per cell
 * @param height - Height: one value, or one per cell
 * @throws RangeError When cells overlap or are not nested
 */
export function multicylinder(
  radius: number | readonly number[],
  height: number | readonly number[],
  options: PDEMultiSolidOptions = {}
): AnalyticGeometry {
  const fn = 'multicylinder';
  assertObject(fn, 'options', options);
  const raw = [sizes(fn, 'radius', radius), sizes(fn, 'height', height)];
  const count = Math.max(...raw.map((r) => r.length));
  const [R, H] = ['radius', 'height'].map((n, i) => perCell(fn, n, raw[i], count));
  const z = heightRanges(fn, H, options, count);
  const flags = voidFlags(fn, options, count);
  const order = R.map((_, i) => i).sort((a, b) => R[a] - R[b]);
  const nested = order.every((c, k) => k === 0 || R[c] > R[order[k - 1]]);
  const cells = arrange(
    fn,
    nested,
    R.every((r) => r === R[0]),
    order,
    z
  );

  const topology = new TopologyBuilder();
  const circle = (ring: number, at: number): number => {
    const r = R[ring];
    const arc: PDEConicArc = { center: [0, 0, at], u: [r, 0, 0], v: [0, r, 0], from: 0, to: TURN };
    const start = topology.vertex(`${ring},${at}`, [r, 0, at]);
    return topology.edge(`${ring},${at}`, start, start, arc);
  };
  const cap = ({ outer, inner }: CoaxialCell, at: number, up: boolean): number => {
    const hole = inner >= 0 ? R[inner] : 0;
    return topology.face(
      `cap ${outer},${at}`,
      () => (inner >= 0 ? [circle(outer, at), circle(inner, at)] : [circle(outer, at)]),
      () => ({
        faceArea: Math.PI * (R[outer] ** 2 - hole ** 2),
        normal: [0, 0, up ? 1 : -1],
        surface: {
          curve: [
            [hole, at],
            [R[outer], at],
          ],
          angle: TURN,
        },
      })
    );
  };
  const lateral = (ring: number, [z0, z1]: [number, number]): number =>
    topology.face(
      `side ${ring},${z0}`,
      () => [circle(ring, z0), circle(ring, z1)],
      () => ({
        faceArea: TURN * R[ring] * (z1 - z0),
        surface: {
          curve: [
            [R[ring], z0],
            [R[ring], z1],
          ],
          angle: TURN,
        },
      })
    );
  cells.forEach((cell, i) => {
    if (flags[i]) return;
    const { outer, inner, z: span } = cell;
    const faces = [cap(cell, span[0], false), cap(cell, span[1], true), lateral(outer, span)];
    if (inner >= 0) faces.push(lateral(inner, span));
    const r = R[outer];
    topology.cell(faces, [[-r, r], [-r, r], [...span]], {
      kind: 'cylinder',
      center: [0, 0],
      radius: r,
      innerRadius: inner >= 0 ? R[inner] : undefined,
      z: span,
    });
  });
  return topology.build();
}

/**
 * Geometry of concentric spherical cells around the origin (MATLAB `multisphere(R)`).
 * Every cell is the shell outside the next smaller sphere. A void cell is left out
 * of the geometry.
 *
 * @param radius - One radius, or different radii, one per cell
 * @throws RangeError When two radii are equal
 */
export function multisphere(
  radius: number | readonly number[],
  options: PDEMultisphereOptions = {}
): AnalyticGeometry {
  const fn = 'multisphere';
  assertObject(fn, 'options', options);
  const R = sizes(fn, 'radius', radius);
  const flags = voidFlags(fn, options, R.length);
  const order = R.map((_, i) => i).sort((a, b) => R[a] - R[b]);
  if (order.some((c, k) => k > 0 && R[c] === R[order[k - 1]])) {
    throw new RangeError(`${fn}: the radii must be different`);
  }
  const topology = new TopologyBuilder();
  const shell = (r: number): number =>
    topology.face(
      String(r),
      () => [],
      () => ({
        faceArea: 4 * Math.PI * r * r,
        surface: {
          curve: { center: [0, 0], u: [r, 0], v: [0, r], from: -Math.PI / 2, to: Math.PI / 2 },
          angle: TURN,
        },
      })
    );
  R.forEach((r, i) => {
    if (flags[i]) return;
    const k = order.indexOf(i);
    const innerRadius = k > 0 ? R[order[k - 1]] : undefined;
    const faces = innerRadius === undefined ? [shell(r)] : [shell(r), shell(innerRadius)];
    topology.cell(
      faces,
      [
        [-r, r],
        [-r, r],
        [-r, r],
      ],
      {
        kind: 'sphere',
        center: [0, 0, 0],
        radius: r,
        innerRadius,
      }
    );
  });
  return topology.build();
}
