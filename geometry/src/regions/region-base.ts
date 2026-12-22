/**
 * Core Mathematica-style `Region` interface, `RegionDimension`,
 * `SignedRegionDistance`, `surfaceArea`, and `volume`.
 *
 * Every region primitive, polyhedron, mesh, implicit region, boolean
 * combination, and transformed region implements {@link RegionObject}.
 *
 * @packageDocumentation
 */

import { type SeededRng } from '@danielsimonjr/mathts-core';
import { massProperties, type MassPropertyShape } from '../polygons-predicates/mass-properties.js';
import { Polyshape } from '../polyshape/polyshape.js';
import {
  AlphaShape,
  isAlphaShapeLike,
  toAlphaShape,
  type AlphaShapeLike,
} from '../triangulation/alpha-shape-obj.js';
import { Triangulation } from '../triangulation/triangulation.js';
import { simplexContent } from '../spatial/quickhull-nd.js';

/** Axis-aligned bounding box of a {@link RegionObject}. */
export interface RegionBounds {
  /** Per-dimension minimum coordinate. */
  min: number[];
  /** Per-dimension maximum coordinate. */
  max: number[];
}

/**
 * Common interface satisfied by all Mathematica-style geometric regions.
 */
export interface RegionObject {
  /** Region kind discriminator (e.g. `'Disk'`, `'Ball'`, `'Polygon'`, `'Polyhedron'`). */
  readonly kind: string;
  /** Intrinsic topological dimension (e.g. `1` for `Circle`, `2` for `Disk`, `3` for `Ball`). */
  readonly dimension: number;
  /** Ambient Euclidean space dimension `d`. */
  readonly embeddingDimension: number;
  /** Tests whether `point` belongs to this region (including its boundary). */
  contains(point: readonly number[]): boolean;
  /**
   * Signed distance from `point` to the region boundary: negative strictly
   * inside, `0` on the boundary, positive outside. For lower-dimensional
   * curves/surfaces (`dimension < embeddingDimension`), returns non-negative distance.
   */
  signedDistance(point: readonly number[]): number;
  /** Axis-aligned bounding box `{ min, max }` (may contain `±Infinity` for unbounded regions). */
  bounds(): RegionBounds;
  /** Intrinsic `dimension`-dimensional measure (length, area, volume, ...). */
  measure(): number;
  /** `(dimension - 1)`-dimensional measure of the region boundary (perimeter, surface area, ...). */
  boundaryMeasure(): number;
  /** Draws one uniformly distributed point from this region using `rng`. */
  sample(rng: SeededRng): number[];
}

/** Type guard checking whether `value` implements {@link RegionObject}. */
export function isRegionObject(value: unknown): value is RegionObject {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'kind' in value &&
    'dimension' in value &&
    'embeddingDimension' in value &&
    typeof Reflect.get(value, 'contains') === 'function' &&
    typeof Reflect.get(value, 'signedDistance') === 'function' &&
    typeof Reflect.get(value, 'bounds') === 'function' &&
    typeof Reflect.get(value, 'measure') === 'function' &&
    typeof Reflect.get(value, 'boundaryMeasure') === 'function' &&
    typeof Reflect.get(value, 'sample') === 'function'
  );
}

/** Type guard for {@link MassPropertyShape} descriptors. */
function isMassPropertyShape(value: unknown): value is MassPropertyShape {
  if (typeof value !== 'object' || value === null || !('type' in value)) return false;
  const t = Reflect.get(value, 'type');
  return (
    t === 'sphere' ||
    t === 'box' ||
    t === 'capsule' ||
    t === 'convexPolyhedron' ||
    t === 'circle' ||
    t === 'rectangle' ||
    t === 'capsule2d' ||
    t === 'polygon'
  );
}

/**
 * Validates or wraps a geometric region object (Mathematica `Region` parity).
 *
 * Accepts an existing {@link RegionObject} (returned unchanged) or wraps a
 * {@link Polyshape} into a 2-D {@link RegionObject}.
 *
 * @param input - A {@link RegionObject} or {@link Polyshape}.
 * @returns A {@link RegionObject}.
 * @throws TypeError when `input` is not a supported region object.
 */
export function Region(input: RegionObject | Polyshape): RegionObject {
  if (isRegionObject(input)) return input;
  if (input instanceof Polyshape) {
    return polyshapeAsRegion(input);
  }
  throw new TypeError('Region: expected a RegionObject or Polyshape');
}

function polyshapeAsRegion(ps: Polyshape): RegionObject {
  const bb = ps.boundingbox();
  const minPt = [bb.xlim[0], bb.ylim[0]];
  const maxPt = [bb.xlim[1], bb.ylim[1]];
  return {
    kind: 'PolyshapeRegion',
    dimension: 2,
    embeddingDimension: 2,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Region.contains: expected a 2-D point');
      }
      return ps.isinterior(point)[0] ?? false;
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Region.signedDistance: expected a 2-D point');
      }
      const [px, py] = [point[0]!, point[1]!];
      if (!Number.isFinite(px) || !Number.isFinite(py)) return NaN;
      let minDist = Infinity;
      for (const b of ps.boundaries) {
        const verts = b.vertices;
        const m = verts.length;
        for (let i = 0; i < m; i++) {
          const a = verts[i]!;
          const c = verts[(i + 1) % m]!;
          const dx = c[0] - a[0];
          const dy = c[1] - a[1];
          const lenSq = dx * dx + dy * dy;
          const t =
            lenSq === 0
              ? 0
              : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / lenSq));
          const d = Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
          if (d < minDist) minDist = d;
        }
      }
      if (!Number.isFinite(minDist)) return Infinity;
      const inside = ps.isinterior(point)[0] ?? false;
      return minDist <= 1e-12 ? 0 : inside ? -minDist : minDist;
    },
    bounds(): RegionBounds {
      return { min: minPt.slice(), max: maxPt.slice() };
    },
    measure(): number {
      return ps.area();
    },
    boundaryMeasure(): number {
      return ps.perimeter();
    },
    sample(rng: SeededRng): number[] {
      if (ps.boundaries.length === 0 || ps.area() <= 0) {
        throw new RangeError('Region.sample: cannot sample from an empty Polyshape');
      }
      const w = maxPt[0]! - minPt[0]!;
      const h = maxPt[1]! - minPt[1]!;
      for (let attempt = 0; attempt < 100_000; attempt++) {
        const x = minPt[0]! + rng.next() * w;
        const y = minPt[1]! + rng.next() * h;
        if (ps.isinterior([x, y])[0]) return [x, y];
      }
      return ps.centroid();
    },
  };
}

/**
 * Returns the intrinsic topological dimension of a region (Mathematica
 * `RegionDimension` parity).
 *
 * @param region - Any {@link RegionObject} or {@link Polyshape}.
 * @returns Non-negative integer dimension.
 */
export function RegionDimension(region: RegionObject | Polyshape): number {
  if (isRegionObject(region)) return region.dimension;
  if (region instanceof Polyshape) return region.boundaries.length > 0 ? 2 : -Infinity;
  throw new TypeError('RegionDimension: expected a RegionObject or Polyshape');
}

/**
 * Signed distance from a point to the boundary of a region (Mathematica
 * `SignedRegionDistance` parity).
 *
 * - `SignedRegionDistance(region, point)` returns the signed distance scalar.
 * - `SignedRegionDistance(region)` returns a reusable `(point) => number` evaluator.
 *
 * @param region - Target {@link RegionObject} or {@link Polyshape}.
 * @param point - Optional query point.
 */
export function SignedRegionDistance(
  region: RegionObject | Polyshape
): (point: readonly number[]) => number;
export function SignedRegionDistance(
  region: RegionObject | Polyshape,
  point: readonly number[]
): number;
export function SignedRegionDistance(
  region: RegionObject | Polyshape,
  point?: readonly number[]
): number | ((p: readonly number[]) => number) {
  const reg = Region(region);
  if (point !== undefined) {
    if (!Array.isArray(point)) {
      throw new TypeError('SignedRegionDistance: point must be a numeric coordinate array');
    }
    return reg.signedDistance(point);
  }
  return (p: readonly number[]): number => reg.signedDistance(p);
}

/**
 * Computes surface area for 3-D solids, 3-D surface meshes, {@link AlphaShape},
 * {@link Triangulation}, {@link MassPropertyShape}, and 2-D regions
 * (MATLAB `surfaceArea` & Mathematica `SurfaceArea` parity).
 *
 * - For 3-D solid regions (`dimension === 3`): returns `boundaryMeasure()` (3-D surface area).
 * - For 2-D regions or 3-D surface sheets (`dimension === 2`): returns `measure()` (surface area).
 * - For `MassPropertyShape` descriptors: closed-form surface area for sphere, box,
 *   capsule, convexPolyhedron, circle, rectangle, capsule2d, polygon.
 *
 * @param target - Geometric region, alpha shape, triangulation, polyshape, or mass-property shape.
 * @returns Non-negative surface area.
 */
export function surfaceArea(
  target: RegionObject | AlphaShape | AlphaShapeLike | Triangulation | Polyshape | MassPropertyShape
): number {
  if (isRegionObject(target)) {
    if (target.dimension === 3) return target.boundaryMeasure();
    if (target.dimension === 2) return target.measure();
    throw new RangeError(`surfaceArea: unsupported region dimension ${target.dimension}`);
  }
  if (isAlphaShapeLike(target)) {
    return toAlphaShape(target, 'surfaceArea').surfaceArea();
  }
  if (target instanceof Triangulation) {
    if (target.simplexDimension === 2) {
      return target.totalMeasure();
    }
    if (target.simplexDimension === 3 && target.dimension === 3) {
      const boundary = target.freeBoundary();
      let sum = 0;
      for (const f of boundary) sum += simplexContent(f.map((vi) => target.points[vi]!));
      return sum;
    }
    throw new RangeError('surfaceArea: requires a triangular or tetrahedral Triangulation');
  }
  if (target instanceof Polyshape) {
    return target.area();
  }
  if (isMassPropertyShape(target)) {
    switch (target.type) {
      case 'sphere':
        return 4 * Math.PI * target.radius * target.radius;
      case 'box': {
        const [a, b, c] = [target.halfExtents[0]!, target.halfExtents[1]!, target.halfExtents[2]!];
        return 8 * (a * b + b * c + c * a);
      }
      case 'capsule':
        return 4 * Math.PI * target.radius * (target.radius + target.halfHeight);
      case 'convexPolyhedron': {
        const verts = target.vertices;
        const faces = target.faces;
        if (!faces) {
          // Delegate via massProperties validation + hull triangles.
          massProperties(target);
          throw new Error('surfaceArea: convexPolyhedron requires faces or use Polyhedron(...)');
        }
        let area = 0;
        for (const f of faces) {
          const v0 = verts[f[0]!]!;
          for (let k = 1; k + 1 < f.length; k++) {
            area += simplexContent([v0, verts[f[k]!]!, verts[f[k + 1]!]!]);
          }
        }
        return area;
      }
      default:
        return massProperties(target).volume;
    }
  }
  throw new TypeError(
    'surfaceArea: expected a Region, AlphaShape, Triangulation, Polyshape, or MassPropertyShape'
  );
}

/**
 * Computes enclosed volume (or 2-D area for planar shapes) of a geometric
 * region, non-convex or convex polyhedron, simplicial mesh, {@link AlphaShape},
 * {@link Triangulation}, {@link Polyshape}, or {@link MassPropertyShape}
 * (MATLAB `volume` & Mathematica `Volume` parity).
 *
 * @param target - Geometric solid or mesh.
 * @returns Non-negative volume (3-D) or area (2-D).
 */
export function volume(
  target: RegionObject | AlphaShape | AlphaShapeLike | Triangulation | Polyshape | MassPropertyShape
): number {
  if (isRegionObject(target)) {
    return target.measure();
  }
  if (isAlphaShapeLike(target)) {
    return toAlphaShape(target, 'volume').volume();
  }
  if (target instanceof Triangulation) {
    if (target.simplexDimension === 3 && target.dimension === 3) {
      return target.totalMeasure();
    }
    if (target.simplexDimension === 2 && target.dimension === 2) {
      return target.totalMeasure();
    }
    if (target.simplexDimension === 2 && target.dimension === 3) {
      // Closed oriented 3-D triangle surface mesh: signed tetrahedron divergence sum.
      let vol6 = 0;
      for (const tri of target.connectivityList) {
        const a = target.points[tri[0]!]!;
        const b = target.points[tri[1]!]!;
        const c = target.points[tri[2]!]!;
        vol6 +=
          a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) -
          a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) +
          a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
      }
      return Math.abs(vol6) / 6;
    }
    return target.totalMeasure();
  }
  if (target instanceof Polyshape) {
    return target.area();
  }
  if (isMassPropertyShape(target)) {
    return massProperties(target).volume;
  }
  throw new TypeError(
    'volume: expected a Region, AlphaShape, Triangulation, Polyshape, or MassPropertyShape'
  );
}
