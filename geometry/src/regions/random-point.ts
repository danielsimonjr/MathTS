/**
 * Seeded uniform region sampling (`RandomPoint`) and spatial point process
 * generators (`RandomPointConfiguration`) mirroring Mathematica.
 *
 * All randomness is strictly deterministic via `createSeededRng` from
 * `@danielsimonjr/mathts-core` (never `Math.random()`).
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { Polyshape } from '../polyshape/polyshape.js';
import { Region, type RegionObject } from './region-base.js';

/** Options accepted by {@link RandomPoint} and {@link RandomPointConfiguration}. */
export interface RandomPointOptions {
  /** Seed or {@link SeededRng} instance (default `0`). */
  seed?: number | string | SeededRng;
}

/** Spatial point process specifications supported by {@link RandomPointConfiguration}. */
export type PointProcessSpec =
  | {
      /** Homogeneous Poisson point process with mean density `intensity` per unit measure. */
      type: 'poisson';
      intensity: number;
    }
  | {
      /** Binomial point process: exact `count` i.i.d. uniform points in the region. */
      type: 'binomial';
      count: number;
    }
  | {
      /** Matérn Type II hard-core inhibition process with minimum spacing `radius`. */
      type: 'hardcore';
      intensity: number;
      radius: number;
    }
  | {
      /** Thomas Gaussian cluster process clipped to the region. */
      type: 'thomas';
      parentIntensity: number;
      clusterMean: number;
      sigma: number;
    };

/** Result of {@link RandomPointConfiguration}. */
export interface PointConfigurationResult {
  /** Process kind that generated this configuration. */
  readonly process: PointProcessSpec['type'];
  /** Realized point coordinates (`N x d`). */
  readonly points: number[][];
  /** Spatial embedding dimension `d`. */
  readonly dimension: number;
}

function getRng(seed?: number | string | SeededRng): SeededRng {
  if (typeof seed === 'object' && seed !== null) {
    return seed;
  }
  return createSeededRng(seed ?? 0);
}

/** Draws a Poisson(lambda) integer using Knuth's algorithm (or normal approx for large lambda). */
function samplePoisson(lambda: number, rng: SeededRng): number {
  if (!(lambda > 0)) return 0;
  if (lambda < 30) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k += 1;
      p *= rng.next();
    } while (p > L);
    return k - 1;
  }
  // Normal approximation with continuity correction for large lambda.
  const u1 = Math.max(1e-15, rng.next());
  const u2 = rng.next();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * z));
}

function sampleNormal(rng: SeededRng): number {
  const u1 = Math.max(1e-15, rng.next());
  const u2 = rng.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Draws one or more uniformly distributed random points from a geometric region
 * (Mathematica `RandomPoint` parity).
 *
 * Uses `createSeededRng` for deterministic reproducibility.
 *
 * @param regionInput - Any {@link RegionObject} or {@link Polyshape}.
 * @param count - Optional non-negative integer count (if omitted, returns one point `number[]`).
 * @param options - Optional `{ seed }` (number, string, or {@link SeededRng}).
 */
export function RandomPoint(
  regionInput: RegionObject | Polyshape,
  count?: undefined,
  options?: RandomPointOptions
): number[];
export function RandomPoint(
  regionInput: RegionObject | Polyshape,
  count: number,
  options?: RandomPointOptions
): number[][];
export function RandomPoint(
  regionInput: RegionObject | Polyshape,
  count?: number,
  options: RandomPointOptions = {}
): number[] | number[][] {
  const reg = Region(regionInput);
  const rng = getRng(options.seed);
  if (count === undefined) {
    return reg.sample(rng);
  }
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
    throw new RangeError(
      `RandomPoint: count must be a non-negative integer (got ${String(count)})`
    );
  }
  const pts: number[][] = new Array<number[]>(count);
  for (let i = 0; i < count; i++) pts[i] = reg.sample(rng);
  return pts;
}

/**
 * Generates a spatial point pattern inside a region according to a point process
 * (Mathematica `RandomPointConfiguration` parity).
 *
 * Supports `'poisson'`, `'binomial'`, `'hardcore'` (Matérn II), and `'thomas'`
 * cluster point processes, strictly seeded via `createSeededRng`.
 *
 * @param process - Spatial point process descriptor.
 * @param regionInput - Observation window ({@link RegionObject} or {@link Polyshape}).
 * @param options - Optional `{ seed }`.
 */
export function RandomPointConfiguration(
  process: PointProcessSpec,
  regionInput: RegionObject | Polyshape,
  options: RandomPointOptions = {}
): PointConfigurationResult {
  if (typeof process !== 'object' || process === null || typeof process.type !== 'string') {
    throw new TypeError('RandomPointConfiguration: process must be a PointProcessSpec object');
  }
  const reg = Region(regionInput);
  const rng = getRng(options.seed);
  const vol = reg.measure();
  if (!Number.isFinite(vol) || vol <= 0) {
    throw new RangeError('RandomPointConfiguration: region must have finite positive measure');
  }

  let points: number[][];
  switch (process.type) {
    case 'binomial': {
      if (!Number.isInteger(process.count) || process.count < 0) {
        throw new RangeError(
          'RandomPointConfiguration: binomial count must be a non-negative integer'
        );
      }
      points = RandomPoint(reg, process.count, { seed: rng });
      break;
    }
    case 'poisson': {
      if (
        typeof process.intensity !== 'number' ||
        !Number.isFinite(process.intensity) ||
        process.intensity < 0
      ) {
        throw new RangeError('RandomPointConfiguration: poisson intensity must be finite and >= 0');
      }
      const n = samplePoisson(process.intensity * vol, rng);
      points = RandomPoint(reg, n, { seed: rng });
      break;
    }
    case 'hardcore': {
      if (
        typeof process.intensity !== 'number' ||
        !Number.isFinite(process.intensity) ||
        process.intensity < 0
      ) {
        throw new RangeError(
          'RandomPointConfiguration: hardcore intensity must be finite and >= 0'
        );
      }
      if (
        typeof process.radius !== 'number' ||
        !Number.isFinite(process.radius) ||
        process.radius < 0
      ) {
        throw new RangeError('RandomPointConfiguration: hardcore radius must be finite and >= 0');
      }
      const nCand = samplePoisson(process.intensity * vol, rng);
      const cands = RandomPoint(reg, nCand, { seed: rng });
      const marks = Array.from({ length: nCand }, () => rng.next());
      const rSq = process.radius * process.radius;
      points = [];
      for (let i = 0; i < nCand; i++) {
        let keep = true;
        const pi = cands[i]!;
        const mi = marks[i]!;
        for (let j = 0; j < nCand; j++) {
          if (i === j || marks[j]! >= mi) continue;
          let d2 = 0;
          const pj = cands[j]!;
          for (let k = 0; k < pi.length; k++) {
            const diff = pi[k]! - pj[k]!;
            d2 += diff * diff;
          }
          if (d2 < rSq) {
            keep = false;
            break;
          }
        }
        if (keep) points.push(pi);
      }
      break;
    }
    case 'thomas': {
      if (
        typeof process.parentIntensity !== 'number' ||
        !Number.isFinite(process.parentIntensity) ||
        process.parentIntensity < 0 ||
        typeof process.clusterMean !== 'number' ||
        !Number.isFinite(process.clusterMean) ||
        process.clusterMean < 0 ||
        typeof process.sigma !== 'number' ||
        !Number.isFinite(process.sigma) ||
        process.sigma < 0
      ) {
        throw new RangeError('RandomPointConfiguration: invalid Thomas process parameters');
      }
      const nParents = samplePoisson(process.parentIntensity * vol, rng);
      const parents = RandomPoint(reg, nParents, { seed: rng });
      points = [];
      for (const parent of parents) {
        const nChildren = samplePoisson(process.clusterMean, rng);
        for (let c = 0; c < nChildren; c++) {
          const child = parent.map((coord) => coord + process.sigma * sampleNormal(rng));
          if (reg.contains(child)) points.push(child);
        }
      }
      break;
    }
    default:
      throw new RangeError(`RandomPointConfiguration: unsupported process type`);
  }

  return {
    process: process.type,
    points,
    dimension: reg.embeddingDimension,
  };
}
