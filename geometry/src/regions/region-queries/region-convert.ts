/**
 * Representation changes of regions, matching Mathematica `RegionConvert`, `RegionResize`
 * and `RegionSymmetricDifference`.
 *
 * @packageDocumentation
 */

import { arcSymmetricDifference } from '../region-offsets/arc-regions.js';
import { createBoundaryMeshRegion } from '../meshes-polyhedra.js';
import {
  assertRegionFiniteScalar,
  toPoint,
  toPoints,
  vecDist,
  type DiscreteMeshRegionObject,
  type GeometricRegionSpec,
} from '../region-types.js';
import { vecAxpy } from './cell-numerics.js';
import {
  affineImage,
  derivedRegion,
  modelCharts,
  regionFromModel,
  type DerivedRegionObject,
} from './derived-region.js';
import { refineMesh } from './mesh-refinement.js';
import {
  attachRegionModel,
  booleanPl,
  genericModel,
  indexSimplices,
  modelBoundaryNearest,
  modelPl,
  modelSignedDistance,
  plModel,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from './region-model.js';

/** Region with an explicit membership condition, from `regionConvert(reg, 'Implicit')`. */
export interface ImplicitFormRegion extends DerivedRegionObject {
  /** Function that is at most 0 exactly on the region (signed distance, or distance). */
  readonly levelFunction: (point: readonly number[]) => number;
}

/** Region with explicit parametrizations, from `regionConvert(reg, 'Parametric')`. */
export interface ParametricFormRegion extends DerivedRegionObject {
  /** Maps from parameter boxes whose images cover the region without overlap. */
  readonly patches: readonly {
    /** Parameter bounds (infinite for unbounded directions). */
    readonly domain: readonly (readonly [number, number])[];
    /** Parametrization. */
    readonly map: (u: readonly number[]) => number[];
  }[];
}

/**
 * Converts a region to another representation, matching Mathematica
 * `RegionConvert[reg, form]`.
 *
 * - `'Implicit'`: adds a level function that is at most 0 on the region
 * - `'Parametric'`: adds parametrizations that cover the region. They are exact for the
 *   basic kinds; regions bounded by arcs and grid-meshed regions use their mesh
 * - `'Mesh'`: conforming simplex mesh; curved kinds are inscribed
 * - `'BoundaryMesh'`: mesh of the boundary of a full-dimensional region in 2-D or 3-D
 *
 * @param region - Region
 * @param form - Target representation
 */
export function regionConvert(region: RegionInput, form: 'Implicit'): ImplicitFormRegion;
export function regionConvert(region: RegionInput, form: 'Parametric'): ParametricFormRegion;
export function regionConvert(
  region: RegionInput,
  form: 'Mesh' | 'BoundaryMesh'
): DiscreteMeshRegionObject;
export function regionConvert(
  region: RegionInput,
  form: 'Implicit' | 'Parametric' | 'Mesh' | 'BoundaryMesh'
): ImplicitFormRegion | ParametricFormRegion | DiscreteMeshRegionObject {
  const fn = 'regionConvert';
  const m = toRegionModel(fn, region);
  const keep = <T extends object>(reg: T): T => {
    attachRegionModel(reg, m);
    return reg;
  };
  if (form === 'Implicit') {
    return keep({
      ...derivedRegion('ImplicitRegion', m),
      levelFunction: (p: readonly number[]) => {
        const q = toPoint(fn, p, m.emb);
        return m.dim === -Infinity
          ? Infinity
          : m.contains(q) && m.dim < m.emb
            ? 0
            : modelSignedDistance(m, q);
      },
    });
  }
  if (form === 'Parametric') {
    return keep({ ...derivedRegion('ParametricRegion', m), patches: patchesOf(m) });
  }
  if (form === 'Mesh') return refineMesh(region);
  if (form !== 'BoundaryMesh') throw new RangeError(`${fn}: unknown form '${String(form)}'`);
  if (m.dim !== m.emb || (m.emb !== 2 && m.emb !== 3)) {
    throw new RangeError(`${fn}: 'BoundaryMesh' needs a full-dimensional region in 2-D or 3-D`);
  }
  const { points, cells } = indexSimplices(modelPl(m).simplices);
  return createBoundaryMeshRegion(points, { [m.emb - 1]: cells }, m.emb);
}

function patchesOf(m: RegionModel): ParametricFormRegion['patches'] {
  if (m.dim === -Infinity) return [];
  const f = m.flat?.frame;
  if (f !== undefined && f.rays.length <= 1) {
    const dirs = [...f.basis, ...f.rays];
    return [
      {
        domain: dirs.map((_, i): [number, number] => [
          i < f.basis.length ? -Infinity : 0,
          Infinity,
        ]),
        map: (u) => u.reduce<number[]>((s, x, i) => vecAxpy(s, x, dirs[i]), f.origin.slice()),
      },
    ];
  }
  if (!m.bounded)
    throw new RangeError(`regionConvert: no parametrization for an unbounded '${m.kind}' region`);
  const source =
    m.pl === null && (m.smooth === null || m.smooth.charts.length === 0)
      ? plModel('mesh', modelPl(m))
      : m;
  return modelCharts(source).inner.map(({ domain, map }) => ({ domain, map }));
}

/**
 * Scales a region to a given size, matching Mathematica `RegionResize`.
 *
 * - number: scales uniformly so that the longest side of the bounding box gets this length;
 *   the centre of the box stays
 * - list of side lengths: scales each axis on its own; the centre of the box stays
 * - list of ranges `[lo, hi]`: maps the bounding box onto the given box
 *
 * An axis along which the region has no extent keeps its position and accepts only the
 * length 0 (or a range of zero length).
 *
 * @param region - Bounded region
 * @param size - New size
 */
export function regionResize(
  region: RegionInput,
  size: number | readonly number[] | readonly (readonly [number, number])[]
): GeometricRegionSpec {
  const fn = 'regionResize';
  const m = toRegionModel(fn, region);
  if (!m.bounded || m.dim === -Infinity)
    throw new RangeError(`${fn}: expected a bounded non-empty region`);
  const b = m.box();
  const side = b.min.map((lo, i) => b.max[i] - lo);
  const mid = b.min.map((lo, i) => 0.5 * (lo + b.max[i]));
  let target: number[];
  let centre = mid;
  if (typeof size === 'number') {
    const l = assertRegionFiniteScalar(fn, 'size', size);
    const longest = Math.max(...side);
    if (longest === 0) throw new RangeError(`${fn}: a single point cannot be resized`);
    target = side.map((s) => (s === longest ? l : (s * l) / longest));
  } else if (Array.isArray(size) && Array.isArray(size[0])) {
    const r = toPoints(fn, size, 2);
    if (r.length !== m.emb)
      throw new RangeError(`${fn}: expected ${m.emb} ranges, got ${r.length}`);
    target = r.map(([lo, hi]) => hi - lo);
    centre = r.map(([lo, hi]) => 0.5 * (lo + hi));
  } else target = toPoint(fn, size, m.emb);
  const tiny = 1e-14 * Math.max(...side);
  const f = target.map((t, i) => {
    if (side[i] <= tiny) {
      if (Math.abs(t) > tiny)
        throw new RangeError(`${fn}: the region has no extent along axis ${i}`);
      return typeof size === 'number' ? size / Math.max(...side) : 1;
    }
    if (!(t > 0)) throw new RangeError(`${fn}: sizes must be positive, got ${t} for axis ${i}`);
    return t / side[i];
  });
  const matrix = f.map((x, i) => f.map((_, j) => (i === j ? x : 0)));
  return regionFromModel(
    'RegionResize',
    affineImage(
      m,
      matrix,
      centre.map((c, i) => c - f[i] * mid[i])
    )
  );
}

/**
 * Points that lie in an odd number of the regions, matching Mathematica
 * `RegionSymmetricDifference[r1, r2, ...]`; the result is closed.
 *
 * Polygons, polyhedra and boxes give exact polygons, polyhedra or meshes, and a disk with a
 * polygon or another disk gives an exact region with circular arcs. Other solids keep exact
 * membership, with measure and distances from a grid mesh (relative error about `1e-3` in
 * 2-D and `1e-2` in 3-D).
 *
 * @param regions - Two or more bounded full-dimensional regions
 */
export function regionSymmetricDifference(...regions: RegionInput[]): GeometricRegionSpec {
  const fn = 'regionSymmetricDifference';
  if (regions.length < 2) throw new RangeError(`${fn}: expected at least 2 regions`);
  const ms = regions.map((r) => toRegionModel(fn, r)).filter((m) => m.dim !== -Infinity);
  for (const m of ms) {
    if (m.emb !== ms[0].emb)
      throw new RangeError(`${fn}: the regions have different embedding dimensions`);
    if (!m.bounded || m.dim !== m.emb)
      throw new RangeError(`${fn}: expected bounded full-dimensional regions`);
  }
  if (ms.length === 0)
    return regionFromModel('RegionSymmetricDifference', toRegionModel(fn, regions[0]));
  if (ms.every((m) => m.pl !== null) && ms[0].emb <= 3) {
    const pl = ms
      .slice(1)
      .reduce((s, m) => booleanPl(s, modelPl(m), 'SymmetricDifference'), modelPl(ms[0]));
    return regionFromModel('RegionSymmetricDifference', plModel('derived', pl));
  }
  if (ms.length === 2) {
    const exact = arcSymmetricDifference(ms[0], ms[1]);
    if (exact !== null) return derivedRegion('RegionSymmetricDifference', exact);
  }
  const contains = (p: readonly number[]): boolean => {
    let odd = false;
    let edge = false;
    for (const m of ms) {
      if (!m.contains(p)) continue;
      odd = !odd;
      edge ||= vecDist(p, modelBoundaryNearest(m, p)) === 0;
    }
    return odd || edge;
  };
  const boxes = ms.map((m) => m.box());
  const box = {
    min: boxes[0].min.map((_, i) => Math.min(...boxes.map((b) => b.min[i]))),
    max: boxes[0].max.map((_, i) => Math.max(...boxes.map((b) => b.max[i]))),
  };
  const d = ms[0].emb;
  return derivedRegion(
    'RegionSymmetricDifference',
    genericModel('derived', d, d, contains, () => box)
  );
}
