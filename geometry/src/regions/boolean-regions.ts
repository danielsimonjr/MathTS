/**
 * Boolean and transformed region combinators (Mathematica parity):
 * `RegionUnion`, `RegionDifference`, `BooleanRegion`, and `TransformedRegion`.
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { booleanPolygonOp, signedRingArea, type Ring2D } from '../polyshape/polygon-boolean.js';
import { Polyshape } from '../polyshape/polyshape.js';
import { type GeometricTransform } from '../transforms/affine-transforms.js';
import { RigidTransform, Rotation } from '../transforms/rotation.js';
import { isRegionObject, Region, type RegionBounds, type RegionObject } from './region-base.js';

/** Transform type accepted by {@link TransformedRegion}. */
export type RegionTransform = GeometricTransform | Rotation | RigidTransform;

function extract2DPolygonRings(r: RegionObject): Ring2D[] | null {
  if (r.dimension !== 2 || r.embeddingDimension !== 2) return null;
  if (r.kind === 'Polygon' || r.kind === 'Triangle') {
    const verts: unknown = Reflect.get(r, 'vertices');
    const holes: unknown = Reflect.get(r, 'holes');
    if (!Array.isArray(verts)) return null;
    const outer: Ring2D = [];
    for (const p of verts) {
      if (!Array.isArray(p) || typeof p[0] !== 'number' || typeof p[1] !== 'number') return null;
      outer.push([p[0], p[1]]);
    }
    const rings: Ring2D[] = [outer];
    if (Array.isArray(holes)) {
      for (const h of holes) {
        if (!Array.isArray(h)) continue;
        const holeRing: Ring2D = [];
        for (const p of h) {
          if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') {
            holeRing.push([p[0], p[1]]);
          }
        }
        if (holeRing.length >= 3) rings.push(holeRing);
      }
    }
    return rings;
  }
  return null;
}

function boxesDisjoint(a: RegionBounds, b: RegionBounds): boolean {
  for (let i = 0; i < a.min.length; i++) {
    if (a.max[i]! < b.min[i]! - 1e-12 || b.max[i]! < a.min[i]! - 1e-12) return true;
  }
  return false;
}

function unionBounds(list: readonly RegionBounds[]): RegionBounds {
  const d = list[0]!.min.length;
  const min = list[0]!.min.slice();
  const max = list[0]!.max.slice();
  for (let k = 1; k < list.length; k++) {
    const b = list[k]!;
    for (let i = 0; i < d; i++) {
      if (b.min[i]! < min[i]!) min[i] = b.min[i]!;
      if (b.max[i]! > max[i]!) max[i] = b.max[i]!;
    }
  }
  return { min, max };
}

function monteCarloMeasure(
  containsFn: (p: readonly number[]) => boolean,
  bb: RegionBounds,
  samples = 30_000,
  seed = 1655
): number {
  const d = bb.min.length;
  const spans = bb.max.map((hi, i) => hi - bb.min[i]!);
  if (spans.some((s) => !Number.isFinite(s))) return Infinity;
  const boxVol = spans.reduce((p, s) => p * s, 1);
  if (boxVol <= 0) return 0;
  const rng = createSeededRng(seed);
  let hits = 0;
  const pt = new Array<number>(d);
  for (let k = 0; k < samples; k++) {
    for (let i = 0; i < d; i++) pt[i] = bb.min[i]! + rng.next() * spans[i]!;
    if (containsFn(pt)) hits += 1;
  }
  return (hits / samples) * boxVol;
}

function rejectionSample(
  containsFn: (p: readonly number[]) => boolean,
  bb: RegionBounds,
  rng: SeededRng,
  fnName: string
): number[] {
  const d = bb.min.length;
  const spans = bb.max.map((hi, i) => hi - bb.min[i]!);
  if (spans.some((s) => !Number.isFinite(s))) {
    throw new RangeError(`${fnName}.sample: cannot uniformly sample an unbounded region`);
  }
  for (let attempt = 0; attempt < 250_000; attempt++) {
    const pt = new Array<number>(d);
    for (let i = 0; i < d; i++) pt[i] = bb.min[i]! + rng.next() * spans[i]!;
    if (containsFn(pt)) return pt;
  }
  throw new RangeError(`${fnName}.sample: failed to sample point (region may be empty)`);
}

function isRegionList(
  item: RegionObject | Polyshape | readonly (RegionObject | Polyshape)[]
): item is readonly (RegionObject | Polyshape)[] {
  return Array.isArray(item);
}

function normalizeRegions(
  args: readonly (RegionObject | Polyshape | readonly (RegionObject | Polyshape)[])[],
  fn: string
): RegionObject[] {
  const flat: RegionObject[] = [];
  for (const item of args) {
    if (isRegionList(item)) {
      for (const sub of item) flat.push(Region(sub));
    } else {
      flat.push(Region(item));
    }
  }
  if (flat.length === 0) {
    throw new TypeError(`${fn}: requires at least one region`);
  }
  const emb = flat[0]!.embeddingDimension;
  for (let i = 1; i < flat.length; i++) {
    if (flat[i]!.embeddingDimension !== emb) {
      throw new RangeError(
        `${fn}: all regions must share the same embedding dimension (${emb} vs ${flat[i]!.embeddingDimension})`
      );
    }
  }
  return flat;
}

/**
 * Union of two or more regions (Mathematica `RegionUnion` parity).
 *
 * Accepts either `RegionUnion(r1, r2, ...)` or `RegionUnion([r1, r2, ...])`.
 * Uses exact planar polygon union for 2-D polygonal operands and exact sums
 * when bounding boxes are pairwise disjoint.
 */
export function RegionUnion(
  ...args: (RegionObject | Polyshape | readonly (RegionObject | Polyshape)[])[]
): RegionObject {
  const regs = normalizeRegions(args, 'RegionUnion');
  const emb = regs[0]!.embeddingDimension;
  const dim = Math.max(...regs.map((r) => r.dimension));
  const bb = unionBounds(regs.map((r) => r.bounds()));

  const contains = (point: readonly number[]): boolean => regs.some((r) => r.contains(point));
  const signedDistance = (point: readonly number[]): number => {
    let best = Infinity;
    for (const r of regs) {
      const d = r.signedDistance(point);
      if (Number.isNaN(d)) return NaN;
      if (d < best) best = d;
    }
    return best;
  };

  let cachedMeasure: number | null = null;
  const measure = (): number => {
    if (cachedMeasure !== null) return cachedMeasure;
    // Exact 2-D polygon union path when all operands are polygonal.
    const polyRings = regs.map(extract2DPolygonRings);
    if (polyRings.every((r): r is Ring2D[] => r !== null)) {
      let acc = polyRings[0]!;
      for (let i = 1; i < polyRings.length; i++) {
        acc = booleanPolygonOp(acc, polyRings[i]!, 'union');
      }
      cachedMeasure = acc.reduce((s, ring) => s + signedRingArea(ring), 0);
      return cachedMeasure;
    }
    // Exact disjoint sum when bounding boxes are pairwise disjoint.
    const bbs = regs.map((r) => r.bounds());
    let allDisjoint = true;
    for (let i = 0; i < bbs.length && allDisjoint; i++) {
      for (let j = i + 1; j < bbs.length; j++) {
        if (!boxesDisjoint(bbs[i]!, bbs[j]!)) {
          allDisjoint = false;
          break;
        }
      }
    }
    if (allDisjoint) {
      cachedMeasure = regs.reduce((s, r) => s + (r.dimension === dim ? r.measure() : 0), 0);
      return cachedMeasure;
    }
    cachedMeasure = monteCarloMeasure(contains, bb);
    return cachedMeasure;
  };

  return {
    kind: 'RegionUnion',
    dimension: dim,
    embeddingDimension: emb,
    contains,
    signedDistance,
    bounds(): RegionBounds {
      return { min: bb.min.slice(), max: bb.max.slice() };
    },
    measure,
    boundaryMeasure(): number {
      const bbs = regs.map((r) => r.bounds());
      let allDisjoint = true;
      for (let i = 0; i < bbs.length && allDisjoint; i++) {
        for (let j = i + 1; j < bbs.length; j++) {
          if (!boxesDisjoint(bbs[i]!, bbs[j]!)) {
            allDisjoint = false;
            break;
          }
        }
      }
      return allDisjoint ? regs.reduce((s, r) => s + r.boundaryMeasure(), 0) : NaN;
    },
    sample(rng: SeededRng): number[] {
      return rejectionSample(contains, bb, rng, 'RegionUnion');
    },
  };
}

/**
 * Set difference `r1 \ r2` of two regions (Mathematica `RegionDifference` parity).
 *
 * Uses exact planar polygon subtraction for 2-D polygonal operands.
 *
 * @param r1Input - Base region.
 * @param r2Input - Region to subtract.
 */
export function RegionDifference(
  r1Input: RegionObject | Polyshape,
  r2Input: RegionObject | Polyshape
): RegionObject {
  const r1 = Region(r1Input);
  const r2 = Region(r2Input);
  if (r1.embeddingDimension !== r2.embeddingDimension) {
    throw new RangeError(
      `RegionDifference: embedding dimension mismatch (${r1.embeddingDimension} vs ${r2.embeddingDimension})`
    );
  }
  const bb = r1.bounds();
  const contains = (point: readonly number[]): boolean => r1.contains(point) && !r2.contains(point);
  const signedDistance = (point: readonly number[]): number => {
    const d1 = r1.signedDistance(point);
    const d2 = r2.signedDistance(point);
    if (Number.isNaN(d1) || Number.isNaN(d2)) return NaN;
    return Math.max(d1, -d2);
  };

  let cachedMeasure: number | null = null;
  const measure = (): number => {
    if (cachedMeasure !== null) return cachedMeasure;
    const p1 = extract2DPolygonRings(r1);
    const p2 = extract2DPolygonRings(r2);
    if (p1 !== null && p2 !== null) {
      const diff = booleanPolygonOp(p1, p2, 'subtract');
      cachedMeasure = Math.max(
        0,
        diff.reduce((s, ring) => s + signedRingArea(ring), 0)
      );
      return cachedMeasure;
    }
    if (boxesDisjoint(r1.bounds(), r2.bounds())) {
      cachedMeasure = r1.measure();
      return cachedMeasure;
    }
    cachedMeasure = monteCarloMeasure(contains, bb);
    return cachedMeasure;
  };

  return {
    kind: 'RegionDifference',
    dimension: r1.dimension,
    embeddingDimension: r1.embeddingDimension,
    contains,
    signedDistance,
    bounds(): RegionBounds {
      return { min: bb.min.slice(), max: bb.max.slice() };
    },
    measure,
    boundaryMeasure(): number {
      return boxesDisjoint(r1.bounds(), r2.bounds()) ? r1.boundaryMeasure() : NaN;
    },
    sample(rng: SeededRng): number[] {
      return rejectionSample(contains, bb, rng, 'RegionDifference');
    },
  };
}

/**
 * General boolean combination of regions defined by a predicate function
 * `predicate(b_1, ..., b_k)` on child membership values (Mathematica
 * `BooleanRegion` parity).
 *
 * @param predicate - Boolean combinator function `(...inRegions: boolean[]) => boolean`.
 * @param regionsInput - Non-empty array of child regions.
 */
export function BooleanRegion(
  predicate: (...memberships: boolean[]) => boolean,
  regionsInput: readonly (RegionObject | Polyshape)[]
): RegionObject {
  if (typeof predicate !== 'function') {
    throw new TypeError('BooleanRegion: first argument must be a boolean predicate function');
  }
  if (!Array.isArray(regionsInput) || regionsInput.length === 0) {
    throw new TypeError('BooleanRegion: second argument must be a non-empty array of regions');
  }
  const regs = normalizeRegions(regionsInput, 'BooleanRegion');
  const emb = regs[0]!.embeddingDimension;
  const dim = Math.max(...regs.map((r) => r.dimension));
  const bb = unionBounds(regs.map((r) => r.bounds()));

  const contains = (point: readonly number[]): boolean =>
    Boolean(predicate(...regs.map((r) => r.contains(point))));

  const signedDistance = (point: readonly number[]): number => {
    const dists = regs.map((r) => r.signedDistance(point));
    if (dists.some((d) => Number.isNaN(d))) return NaN;
    const minAbs = Math.min(...dists.map((d) => Math.abs(d)));
    if (minAbs <= 1e-12) return 0;
    return contains(point) ? -minAbs : minAbs;
  };

  let cachedMeasure: number | null = null;
  return {
    kind: 'BooleanRegion',
    dimension: dim,
    embeddingDimension: emb,
    contains,
    signedDistance,
    bounds(): RegionBounds {
      return { min: bb.min.slice(), max: bb.max.slice() };
    },
    measure(): number {
      if (cachedMeasure !== null) return cachedMeasure;
      cachedMeasure = monteCarloMeasure(contains, bb);
      return cachedMeasure;
    },
    boundaryMeasure(): number {
      return NaN;
    },
    sample(rng: SeededRng): number[] {
      return rejectionSample(contains, bb, rng, 'BooleanRegion');
    },
  };
}

function isGeometricTransform(t: unknown): t is GeometricTransform {
  return (
    typeof t === 'object' &&
    t !== null &&
    'dimension' in t &&
    'matrix' in t &&
    'vector' in t &&
    typeof Reflect.get(t, 'apply') === 'function' &&
    typeof Reflect.get(t, 'inverse') === 'function' &&
    typeof Reflect.get(t, 'determinant') === 'function'
  );
}

/**
 * Image of a region under an invertible geometric transformation
 * (`AffineTransform`, `ScalingTransform`, `TranslationTransform`, `Rotation`,
 * or `RigidTransform`; Mathematica `TransformedRegion` parity).
 *
 * Full-dimensional measure scales exactly by `|det(A)|`.
 *
 * @param regionInput - Source {@link RegionObject} or {@link Polyshape}.
 * @param transform - Invertible geometric transformation.
 */
export function TransformedRegion(
  regionInput: RegionObject | Polyshape,
  transform: RegionTransform
): RegionObject {
  const reg = Region(regionInput);
  const d = reg.embeddingDimension;

  let fwd: (p: readonly number[]) => number[];
  let inv: (p: readonly number[]) => number[];
  let det: number;
  let uniformScale: number | null = null;

  if (transform instanceof Rotation) {
    if (d !== 3) {
      throw new RangeError('TransformedRegion: Rotation requires a 3-D region');
    }
    fwd = (p) => transform.apply(p);
    inv = (p) => transform.apply(p, { inverse: true });
    det = 1;
    uniformScale = 1;
  } else if (transform instanceof RigidTransform) {
    if (d !== 3) {
      throw new RangeError('TransformedRegion: RigidTransform requires a 3-D region');
    }
    fwd = (p) => transform.apply(p);
    inv = (p) => transform.apply(p, { inverse: true });
    det = 1;
    uniformScale = 1;
  } else if (isGeometricTransform(transform)) {
    if (transform.dimension !== d) {
      throw new RangeError(
        `TransformedRegion: transform dimension (${transform.dimension}) must match region embedding dimension (${d})`
      );
    }
    const invT = transform.inverse();
    fwd = (p) => transform.apply(p);
    inv = (p) => invT.apply(p);
    det = transform.determinant();

    // Check if A^T A = s^2 I (similarity transform => exact scaled SDF and boundaryMeasure).
    const A = transform.matrix;
    const col0Sq = A.reduce((s, row) => s + row[0]! * row[0]!, 0);
    let isSim = col0Sq > 0;
    for (let c1 = 0; c1 < d && isSim; c1++) {
      for (let c2 = c1; c2 < d && isSim; c2++) {
        let dot = 0;
        for (let r = 0; r < d; r++) dot += A[r]![c1]! * A[r]![c2]!;
        const target = c1 === c2 ? col0Sq : 0;
        if (Math.abs(dot - target) > 1e-10 * Math.max(1, col0Sq)) isSim = false;
      }
    }
    if (isSim) uniformScale = Math.sqrt(col0Sq);
  } else {
    throw new TypeError(
      'TransformedRegion: transform must be an AffineTransform, ScalingTransform, TranslationTransform, Rotation, or RigidTransform'
    );
  }

  // Transform all 2^d corners of source bounding box when bounded.
  const srcBB = reg.bounds();
  const isBounded = srcBB.min.every(Number.isFinite) && srcBB.max.every(Number.isFinite);
  let cachedBounds: RegionBounds;
  if (!isBounded) {
    cachedBounds = {
      min: new Array<number>(d).fill(-Infinity),
      max: new Array<number>(d).fill(Infinity),
    };
  } else {
    const minOut = new Array<number>(d).fill(Infinity);
    const maxOut = new Array<number>(d).fill(-Infinity);
    const totalCorners = 1 << d;
    for (let mask = 0; mask < totalCorners; mask++) {
      const corner = new Array<number>(d);
      for (let j = 0; j < d; j++)
        corner[j] = (mask & (1 << j)) !== 0 ? srcBB.max[j]! : srcBB.min[j]!;
      const mapped = fwd(corner);
      for (let j = 0; j < d; j++) {
        if (mapped[j]! < minOut[j]!) minOut[j] = mapped[j]!;
        if (mapped[j]! > maxOut[j]!) maxOut[j] = mapped[j]!;
      }
    }
    cachedBounds = { min: minOut, max: maxOut };
  }

  return {
    kind: 'TransformedRegion',
    dimension: reg.dimension,
    embeddingDimension: d,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`TransformedRegion.contains: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return false;
      return reg.contains(inv(point));
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`TransformedRegion.signedDistance: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return NaN;
      const srcDist = reg.signedDistance(inv(point));
      if (uniformScale !== null) return srcDist * uniformScale;
      return srcDist * Math.pow(Math.abs(det), 1 / d);
    },
    bounds(): RegionBounds {
      return { min: cachedBounds.min.slice(), max: cachedBounds.max.slice() };
    },
    measure(): number {
      if (reg.dimension === d) return reg.measure() * Math.abs(det);
      if (uniformScale !== null) return reg.measure() * Math.pow(uniformScale, reg.dimension);
      return NaN;
    },
    boundaryMeasure(): number {
      if (uniformScale !== null) {
        return reg.boundaryMeasure() * Math.pow(uniformScale, Math.max(0, reg.dimension - 1));
      }
      return NaN;
    },
    sample(rng: SeededRng): number[] {
      return fwd(reg.sample(rng));
    },
  };
}

export { isRegionObject };
