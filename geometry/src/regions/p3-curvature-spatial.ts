/**
 * Differential surface curvature queries and spatial point-process functions
 * (`RegionGaussianCurvature`, `RegionMeanCurvature`, `RegionMaxCurvature`,
 * `RegionMinCurvature`, `NearestFunction`, `PointDensityFunction`,
 * `PointStatisticFunction`, `RipleyRassonRegion`) for parity issue #1657.
 *
 * @packageDocumentation
 */

import { convexHull } from '../hulls-tessellation/hull.js';
import { kdTreeKNN, kdTreeRadius } from '../hulls-tessellation/point-sets.js';
import {
  p3AssertFiniteNumber,
  p3AssertPoint,
  p3AssertPointList,
  p3AssertPositiveFinite,
  p3AssertRegion,
  p3ComputePointsBounds,
  p3ComputePolyhedronVolumeAndArea,
  p3ExtractHullMesh,
  p3PointInPolygon2D,
  p3PointInPolyhedron3D,
  p3PolygonAreaND,
  p3PolygonSignedArea2D,
  p3VecAdd,
  p3VecCross3,
  p3VecDist,
  p3VecDistSq,
  p3VecDot,
  p3VecNorm,
  p3VecScale,
  p3VecSub,
  type P3PolygonObject,
  type P3PolyhedronObject,
  type P3RegionObject,
} from './p3-shared.js';

/** Distance metrics supported by {@link nearestFunction}. */
export type P3NearestMetric =
  'Euclidean' | 'SquaredEuclidean' | 'Manhattan' | 'Chebyshev' | 'Cosine';

/** Detailed nearest-neighbor match returned when `returnDetails: true`. */
export interface P3NearestMatch<TValue = number[]> {
  readonly index: number;
  readonly point: number[];
  readonly value: TValue;
  readonly distance: number;
}

/** Options for {@link nearestFunction}. */
export interface P3NearestFunctionOptions<TValue = number[]> {
  readonly metric?: P3NearestMetric;
  readonly values?: readonly TValue[];
}

/** Options for invoking a {@link P3NearestFn}. */
export interface P3NearestQueryOptions {
  readonly count?: number;
  readonly radius?: number;
  readonly returnDetails?: boolean;
}

/** Callable nearest-neighbor lookup returned by {@link nearestFunction}. */
export interface P3NearestFn<TValue = number[]> {
  (
    query: readonly number[],
    countOrOptions?: number | P3NearestQueryOptions
  ): TValue[] | P3NearestMatch<TValue>[];
  readonly _type: 'NearestFunction';
  readonly metric: P3NearestMetric;
  readonly dimension: number;
  readonly size: number;
}

/** Options for {@link pointDensityFunction}. */
export interface P3PointDensityOptions {
  readonly kernel?: 'Gaussian' | 'Epanechnikov';
  readonly bandwidth?: number | readonly number[];
  readonly normalized?: boolean;
}

/** Callable spatial intensity / density estimator returned by {@link pointDensityFunction}. */
export interface P3PointDensityFn {
  (point: readonly number[]): number;
  readonly _type: 'PointDensityFunction';
  readonly kernel: 'Gaussian' | 'Epanechnikov';
  readonly bandwidth: number[];
  readonly dimension: number;
  readonly count: number;
  readonly normalized: boolean;
  readonly evaluateMany: (points: readonly (readonly number[])[]) => number[];
}

/** Spatial point-process summary statistics supported by {@link pointStatisticFunction}. */
export type P3PointStatisticName =
  'RipleyK' | 'BesagL' | 'NearestNeighborG' | 'EmptySpaceF' | 'J' | 'PairCorrelation';

/** Options for {@link pointStatisticFunction}. */
export interface P3PointStatisticOptions {
  readonly region?: P3RegionObject;
  readonly bandwidth?: number;
  readonly emptySpaceSamples?: number;
}

/** Callable spatial summary statistic returned by {@link pointStatisticFunction}. */
export interface P3PointStatisticFn {
  (r: number): number;
  readonly _type: 'PointStatisticFunction';
  readonly statistic: P3PointStatisticName;
  readonly dimension: number;
  readonly count: number;
  readonly intensity: number;
  readonly windowMeasure: number;
}

/** Ripley-Rasson MLE convex support region returned by {@link ripleyRassonRegion}. */
export interface P3RipleyRassonRegion extends P3PolygonObject {
  readonly scaleFactor: number;
  readonly hullVertexCount: number;
  readonly sampleSize: number;
}

/** Ripley-Rasson 3-D MLE convex support polyhedron. */
export interface P3RipleyRassonPolyhedron extends P3PolyhedronObject {
  readonly scaleFactor: number;
  readonly hullVertexCount: number;
  readonly sampleSize: number;
}

/**
 * Compute principal curvatures `(kMin, kMax, K, H)` at `point` on a surface or curve region.
 *
 * Sign convention: outward-convex closed surfaces (such as `Sphere` and `Ellipsoid`) have
 * positive principal curvatures (`k1 = k2 = 1/R`, `H = 1/R`, `K = 1/R^2`), and every surface
 * satisfies `K = kMin * kMax`, `H = (kMin + kMax) / 2`, and `kMin <= kMax`.
 */
function computeRegionCurvatures(
  region: P3RegionObject,
  point: readonly number[]
): { K: number; H: number; kMin: number; kMax: number } {
  const d = region.embeddingDimension;
  const pt = p3AssertPoint(point, 'point', d);

  // 1. Circle (1-D curve in 2-D)
  if (
    d === 2 &&
    region.center &&
    typeof region.radius === 'number' &&
    region.regionDimension === 1
  ) {
    const k = 1 / region.radius;
    return { K: k, H: k, kMin: k, kMax: k };
  }

  // 2. Sphere (2-D surface in 3-D)
  if (
    d === 3 &&
    region.center &&
    typeof region.radius === 'number' &&
    (region.kind === 'Sphere' || region.kind === 'Ball' || region.kind === 'RegionBoundary')
  ) {
    const k = 1 / region.radius;
    return { K: k * k, H: k, kMin: k, kMax: k };
  }

  // 3. Torus (majorRadius R, minorRadius r)
  if (
    d === 3 &&
    region.center &&
    typeof region.majorRadius === 'number' &&
    typeof region.minorRadius === 'number'
  ) {
    const R = region.majorRadius;
    const r = region.minorRadius;
    const dx = pt[0]! - region.center[0]!;
    const dy = pt[1]! - region.center[1]!;
    const rho = Math.hypot(dx, dy);
    const cosV = Math.max(-1, Math.min(1, (rho - R) / r));
    const denom = R + r * cosV;
    if (Math.abs(denom) < 1e-14) {
      throw new RangeError('Curvature is singular at the torus axis');
    }
    const k1 = 1 / r;
    const k2 = cosV / denom;
    const kMin = Math.min(k1, k2);
    const kMax = Math.max(k1, k2);
    return { K: k1 * k2, H: 0.5 * (k1 + k2), kMin, kMax };
  }

  // 4. Ellipsoid with semiAxes [a, b, c]
  if (d === 3 && region.center && region.semiAxes && region.semiAxes.length === 3) {
    const a = region.semiAxes[0]!;
    const b = region.semiAxes[1]!;
    const c = region.semiAxes[2]!;
    const x = pt[0]! - region.center[0]!;
    const y = pt[1]! - region.center[1]!;
    const z = pt[2]! - region.center[2]!;
    const a2 = a * a;
    const b2 = b * b;
    const c2 = c * c;
    // Implicit F(x,y,z) = x^2/a^2 + y^2/b^2 + z^2/c^2 - 1 = 0
    // ∇F = 2 [x/a^2, y/b^2, z/c^2], ||∇F||^2 = 4 S where S = x^2/a^4 + y^2/b^4 + z^2/c^4
    const gx = x / a2;
    const gy = y / b2;
    const gz = z / c2;
    const S = gx * gx + gy * gy + gz * gz;
    if (S <= 1e-24) {
      throw new RangeError('Point is degenerate for Ellipsoid curvature');
    }
    const K = 1 / (a2 * b2 * c2 * S * S);
    // Exact mean curvature H = (|x|^2 - a^2 - b^2 - c^2) / (-2 a^2 b^2 c^2 S^(3/2)) simplified via Weingarten trace:
    // H = (1 / (2 S^(3/2))) * [ (1/b^2 + 1/c^2)*gx^2 + (1/a^2 + 1/c^2)*gy^2 + (1/a^2 + 1/b^2)*gz^2 ]
    const H =
      ((1 / b2 + 1 / c2) * gx * gx + (1 / a2 + 1 / c2) * gy * gy + (1 / a2 + 1 / b2) * gz * gz) /
      (2 * Math.pow(S, 1.5));
    const disc = Math.sqrt(Math.max(0, H * H - K));
    return { K, H, kMin: H - disc, kMax: H + disc };
  }

  // 5. Flat regions (planes, rectangles, parallelograms, parallelepipeds, polygons)
  if (
    region.kind === 'InfinitePlane' ||
    region.kind === 'PerpendicularBisector' ||
    region.kind === 'Rectangle' ||
    region.kind === 'Parallelogram' ||
    region.kind === 'Parallelepiped' ||
    region.kind === 'Polygon' ||
    region.kind === 'InfiniteLine'
  ) {
    return { K: 0, H: 0, kMin: 0, kMax: 0 };
  }

  // 6. ParametricRegion (1-D curve or 2-D surface in 3-D)
  if (region.parametric) {
    const fn = region.parametric.evaluate;
    const dom = region.parametric.domain;
    const pDim = dom.length;
    // Locate closest parameter u* on a coarse grid followed by coordinate refinement
    const gridN = pDim === 1 ? 64 : 24;
    let bestU = dom.map(([a, b]) => 0.5 * (a + b));
    let bestDist = Infinity;
    const search = (axis: number, cur: number[]): void => {
      if (axis === pDim) {
        const dCur = p3VecDist(pt, fn(cur));
        if (dCur < bestDist) {
          bestDist = dCur;
          bestU = cur.slice();
        }
        return;
      }
      const [lo, hi] = dom[axis]!;
      for (let i = 0; i <= gridN; i++) {
        cur[axis] = lo + ((hi - lo) * i) / gridN;
        search(axis + 1, cur);
      }
    };
    search(0, new Array<number>(pDim).fill(0));
    for (let stepScale = 0.5 / gridN; stepScale >= 1e-8; stepScale *= 0.25) {
      for (let iter = 0; iter < 6; iter++) {
        let moved = false;
        for (let axis = 0; axis < pDim; axis++) {
          const [lo, hi] = dom[axis]!;
          const delta = (hi - lo) * stepScale;
          for (const dir of [-1, 1]) {
            const cand = bestU.slice();
            cand[axis] = Math.max(lo, Math.min(hi, bestU[axis]! + dir * delta));
            const dCur = p3VecDist(pt, fn(cand));
            if (dCur < bestDist) {
              bestDist = dCur;
              bestU = cand;
              moved = true;
            }
          }
        }
        if (!moved) break;
      }
    }

    if (pDim === 1) {
      const [lo, hi] = dom[0]!;
      const h = Math.max(1e-5, 1e-4 * (hi - lo));
      const u = Math.max(lo + h, Math.min(hi - h, bestU[0]!));
      const fm = fn([u - h]);
      const f0 = fn([u]);
      const fp = fn([u + h]);
      const r1 = fp.map((v, i) => (v - fm[i]!) / (2 * h));
      const r2 = fp.map((v, i) => (v - 2 * f0[i]! + fm[i]!) / (h * h));
      const speed = p3VecNorm(r1);
      if (speed <= 1e-14) return { K: 0, H: 0, kMin: 0, kMax: 0 };
      let kVal: number;
      if (d === 2) {
        kVal = Math.abs(r1[0]! * r2[1]! - r1[1]! * r2[0]!) / (speed * speed * speed);
      } else if (d === 3) {
        kVal = p3VecNorm(p3VecCross3(r1, r2)) / (speed * speed * speed);
      } else {
        const dot12 = p3VecDot(r1, r2);
        const perpSq = Math.max(0, p3VecDot(r2, r2) - (dot12 * dot12) / (speed * speed));
        kVal = Math.sqrt(perpSq) / (speed * speed);
      }
      return { K: kVal, H: kVal, kMin: kVal, kMax: kVal };
    }

    if (pDim === 2 && d === 3) {
      const hu = Math.max(1e-4, 1e-4 * (dom[0]![1] - dom[0]![0]));
      const hv = Math.max(1e-4, 1e-4 * (dom[1]![1] - dom[1]![0]));
      const u = Math.max(dom[0]![0] + hu, Math.min(dom[0]![1] - hu, bestU[0]!));
      const v = Math.max(dom[1]![0] + hv, Math.min(dom[1]![1] - hv, bestU[1]!));
      const f00 = fn([u, v]);
      const fpu = fn([u + hu, v]);
      const fmu = fn([u - hu, v]);
      const fpv = fn([u, v + hv]);
      const fmv = fn([u, v - hv]);
      const fpp = fn([u + hu, v + hv]);
      const fpm = fn([u + hu, v - hv]);
      const fmp = fn([u - hu, v + hv]);
      const fmm = fn([u - hu, v - hv]);

      const ru = fpu.map((val, i) => (val - fmu[i]!) / (2 * hu));
      const rv = fpv.map((val, i) => (val - fmv[i]!) / (2 * hv));
      const ruu = fpu.map((val, i) => (val - 2 * f00[i]! + fmu[i]!) / (hu * hu));
      const rvv = fpv.map((val, i) => (val - 2 * f00[i]! + fmv[i]!) / (hv * hv));
      const ruv = fpp.map((val, i) => (val - fpm[i]! - fmp[i]! + fmm[i]!) / (4 * hu * hv));

      const cross = p3VecCross3(ru, rv);
      const crossNorm = p3VecNorm(cross);
      if (crossNorm <= 1e-14) {
        throw new RangeError('Parametric surface is singular at the queried point');
      }
      const n = p3VecScale(cross, 1 / crossNorm);
      const E = p3VecDot(ru, ru);
      const F = p3VecDot(ru, rv);
      const G = p3VecDot(rv, rv);
      const L = p3VecDot(ruu, n);
      const M = p3VecDot(ruv, n);
      const N = p3VecDot(rvv, n);
      const denom = E * G - F * F;
      const K = (L * N - M * M) / denom;
      const H = (E * N - 2 * F * M + G * L) / (2 * denom);
      const disc = Math.sqrt(Math.max(0, H * H - K));
      return { K, H, kMin: H - disc, kMax: H + disc };
    }
  }

  // 7. 3-D Polyhedron / Mesh discrete Gauss-Bonnet curvature at nearest vertex
  const faces = region.faces ?? region.cells?.[2];
  if (d === 3 && region.vertices && faces && faces.length > 0) {
    const verts = region.vertices;
    let nearestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < verts.length; i++) {
      const dist = p3VecDist(pt, verts[i]!);
      if (dist < bestD) {
        bestD = dist;
        nearestIdx = i;
      }
    }
    // Fan-triangulate incident faces to compute angle sum and barycentric mixed area
    let angleSum = 0;
    let mixedArea = 0;
    let meanCurvVec: [number, number, number] = [0, 0, 0];
    let avgNormal: [number, number, number] = [0, 0, 0];

    for (const f of faces) {
      if (f.length < 3) continue;
      for (let i = 1; i < f.length - 1; i++) {
        const tri = [f[0]!, f[i]!, f[i + 1]!];
        const pos = tri.indexOf(nearestIdx);
        if (pos === -1) continue;
        const v0 = verts[tri[pos]!]!;
        const v1 = verts[tri[(pos + 1) % 3]!]!;
        const v2 = verts[tri[(pos + 2) % 3]!]!;
        const e1 = p3VecSub(v1, v0);
        const e2 = p3VecSub(v2, v0);
        const l1 = p3VecNorm(e1);
        const l2 = p3VecNorm(e2);
        if (l1 <= 1e-14 || l2 <= 1e-14) continue;
        const cosTheta = Math.max(-1, Math.min(1, p3VecDot(e1, e2) / (l1 * l2)));
        angleSum += Math.acos(cosTheta);
        const triArea = p3PolygonAreaND([v0, v1, v2]);
        mixedArea += triArea / 3;
        const fn = p3VecCross3(e1, e2);
        avgNormal = [avgNormal[0] + fn[0], avgNormal[1] + fn[1], avgNormal[2] + fn[2]];

        // Cotangent Laplace-Beltrami operator contribution
        const e12 = p3VecSub(v2, v1);
        const cotAlpha =
          p3VecDot(p3VecSub(v0, v2), p3VecSub(v1, v2)) /
          Math.max(1e-14, p3VecNorm(p3VecCross3(p3VecSub(v0, v2), p3VecSub(v1, v2))));
        const cotBeta =
          p3VecDot(p3VecSub(v0, v1), e12) /
          Math.max(1e-14, p3VecNorm(p3VecCross3(p3VecSub(v0, v1), e12)));
        const term = p3VecAdd(p3VecScale(e1, cotAlpha), p3VecScale(e2, cotBeta));
        meanCurvVec = [
          meanCurvVec[0] + term[0]!,
          meanCurvVec[1] + term[1]!,
          meanCurvVec[2] + term[2]!,
        ];
      }
    }
    if (mixedArea <= 1e-14) return { K: 0, H: 0, kMin: 0, kMax: 0 };
    const K = (2 * Math.PI - angleSum) / mixedArea;
    const nNorm = p3VecNorm(avgNormal);
    const unitN = nNorm > 1e-14 ? p3VecScale(avgNormal, 1 / nNorm) : [0, 0, 1];
    // Mean curvature vector = -2 H n -> H = -(1/(4 A)) * (meanCurvVec · unitN)
    const H = -p3VecDot(meanCurvVec, unitN) / (4 * mixedArea);
    const disc = Math.sqrt(Math.max(0, H * H - K));
    return { K, H, kMin: H - disc, kMax: H + disc };
  }

  throw new RangeError(`Curvature is not defined for region kind "${region.kind}" in ${d}-D`);
}

/**
 * Compute the Gaussian curvature `K = k1 * k2` at `point` on a 2-D surface region in 3-D.
 *
 * Exact closed forms are used for spheres, tori, ellipsoids, and planes; parametric surfaces
 * use first and second fundamental forms (`(LN - M^2) / (EG - F^2)`); triangle meshes use
 * the discrete Gauss-Bonnet angle defect.
 *
 * @param region - Surface region object.
 * @param point - Point on the surface where curvature is evaluated.
 * @returns Gaussian curvature `K`.
 */
export function regionGaussianCurvature(region: P3RegionObject, point: readonly number[]): number {
  const reg = p3AssertRegion(region, 'region');
  return computeRegionCurvatures(reg, point).K;
}

/**
 * Compute the mean curvature `H = (k1 + k2) / 2` at `point` on a surface region.
 *
 * Uses the convex-outward positive convention (`H = 1/R` on a sphere of radius `R`).
 *
 * @param region - Surface region object.
 * @param point - Point on the surface where curvature is evaluated.
 * @returns Mean curvature `H`.
 */
export function regionMeanCurvature(region: P3RegionObject, point: readonly number[]): number {
  const reg = p3AssertRegion(region, 'region');
  return computeRegionCurvatures(reg, point).H;
}

/**
 * Compute the maximum principal curvature `kMax = H + sqrt(max(0, H^2 - K))` at `point`
 * on a surface (or unsigned curvature `k` on a 1-D curve).
 *
 * @param region - Curve or surface region object.
 * @param point - Point on the region where curvature is evaluated.
 * @returns Maximum principal curvature `kMax`.
 */
export function regionMaxCurvature(region: P3RegionObject, point: readonly number[]): number {
  const reg = p3AssertRegion(region, 'region');
  return computeRegionCurvatures(reg, point).kMax;
}

/**
 * Compute the minimum principal curvature `kMin = H - sqrt(max(0, H^2 - K))` at `point`
 * on a surface (or unsigned curvature `k` on a 1-D curve).
 *
 * @param region - Curve or surface region object.
 * @param point - Point on the region where curvature is evaluated.
 * @returns Minimum principal curvature `kMin`.
 */
export function regionMinCurvature(region: P3RegionObject, point: readonly number[]): number {
  const reg = p3AssertRegion(region, 'region');
  return computeRegionCurvatures(reg, point).kMin;
}

function metricDistance(
  a: readonly number[],
  b: readonly number[],
  metric: P3NearestMetric
): number {
  if (metric === 'Euclidean') return p3VecDist(a, b);
  if (metric === 'SquaredEuclidean') return p3VecDistSq(a, b);
  if (metric === 'Manhattan') {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += Math.abs(a[i]! - b[i]!);
    return s;
  }
  if (metric === 'Chebyshev') {
    let m = 0;
    for (let i = 0; i < a.length; i++) {
      const d = Math.abs(a[i]! - b[i]!);
      if (d > m) m = d;
    }
    return m;
  }
  // Cosine distance = 1 - (a · b) / (||a|| ||b||)
  const na = p3VecNorm(a);
  const nb = p3VecNorm(b);
  if (na === 0 || nb === 0) return na === nb ? 0 : 1;
  return 1 - p3VecDot(a, b) / (na * nb);
}

function buildNearestFn<TValue>(
  pts: number[][],
  dim: number,
  metric: P3NearestMetric,
  getValue: (idx: number) => TValue
): P3NearestFn<TValue> {
  const fn = (
    query: readonly number[],
    countOrOptions?: number | P3NearestQueryOptions
  ): TValue[] | P3NearestMatch<TValue>[] => {
    const q = p3AssertPoint(query, 'query', dim);
    let count = 1;
    let radius: number | undefined;
    let returnDetails = false;

    if (typeof countOrOptions === 'number') {
      if (!Number.isInteger(countOrOptions) || countOrOptions < 1) {
        throw new RangeError('count must be a positive integer');
      }
      count = countOrOptions;
    } else if (countOrOptions !== undefined) {
      if (countOrOptions.count !== undefined) {
        if (!Number.isInteger(countOrOptions.count) || countOrOptions.count < 1) {
          throw new RangeError('count must be a positive integer');
        }
        count = countOrOptions.count;
      }
      if (countOrOptions.radius !== undefined) {
        radius = p3AssertFiniteNumber(countOrOptions.radius, 'radius');
        if (radius < 0) throw new RangeError('radius must be non-negative');
      }
      returnDetails = countOrOptions.returnDetails === true;
    }

    let matches: P3NearestMatch<TValue>[];
    if (metric === 'Euclidean' && radius !== undefined) {
      const indices = kdTreeRadius(pts, q, radius);
      matches = indices
        .map((idx: number) => ({
          index: idx,
          point: pts[idx]!.slice(),
          value: getValue(idx),
          distance: p3VecDist(q, pts[idx]!),
        }))
        .sort((a, b) => a.distance - b.distance || a.index - b.index);
      if (typeof countOrOptions !== 'number' && countOrOptions?.count !== undefined) {
        matches = matches.slice(0, count);
      }
    } else if (metric === 'Euclidean') {
      const k = Math.min(count, pts.length);
      const indices = kdTreeKNN(pts, q, k);
      matches = indices.map((idx: number) => ({
        index: idx,
        point: pts[idx]!.slice(),
        value: getValue(idx),
        distance: p3VecDist(q, pts[idx]!),
      }));
    } else {
      const scored = pts.map((p, idx) => ({
        index: idx,
        point: p.slice(),
        value: getValue(idx),
        distance: metricDistance(q, p, metric),
      }));
      scored.sort((a, b) => a.distance - b.distance || a.index - b.index);
      if (radius !== undefined) {
        matches = scored.filter((m) => m.distance <= radius!);
        if (typeof countOrOptions !== 'number' && countOrOptions?.count !== undefined) {
          matches = matches.slice(0, count);
        }
      } else {
        matches = scored.slice(0, Math.min(count, scored.length));
      }
    }

    return returnDetails ? matches : matches.map((m) => m.value);
  };

  return Object.assign(fn, {
    _type: 'NearestFunction' as const,
    metric,
    dimension: dim,
    size: pts.length,
  });
}

/**
 * Construct a reusable nearest-neighbor lookup function over a point dataset (matching Wolfram
 * `NearestFunction`).
 *
 * Uses the existing KD-tree backend (`kdTreeKNN` / `kdTreeRadius`) for Euclidean queries and
 * exact metric evaluation for `'SquaredEuclidean'`, `'Manhattan'`, `'Chebyshev'`, and `'Cosine'`.
 *
 * @param points - Non-empty array of `d`-D reference points.
 * @param options - Optional {@link P3NearestFunctionOptions} (`metric`, `values`).
 * @returns A callable {@link P3NearestFn}.
 */
export function nearestFunction(
  points: readonly (readonly number[])[],
  options?: { readonly metric?: P3NearestMetric; readonly values?: undefined }
): P3NearestFn<number[]>;
export function nearestFunction<TValue>(
  points: readonly (readonly number[])[],
  options: { readonly metric?: P3NearestMetric; readonly values: readonly TValue[] }
): P3NearestFn<TValue>;
export function nearestFunction<TValue = number[]>(
  points: readonly (readonly number[])[],
  options?: P3NearestFunctionOptions<TValue>
): P3NearestFn<number[]> | P3NearestFn<TValue> {
  const pts = p3AssertPointList(points, 'points', 1);
  const dim = pts[0]!.length;
  const metric: P3NearestMetric = options?.metric ?? 'Euclidean';
  if (
    metric !== 'Euclidean' &&
    metric !== 'SquaredEuclidean' &&
    metric !== 'Manhattan' &&
    metric !== 'Chebyshev' &&
    metric !== 'Cosine'
  ) {
    throw new RangeError(`Unsupported metric: ${String(metric)}`);
  }
  if (options?.values !== undefined) {
    if (options.values.length !== pts.length) {
      throw new RangeError('options.values length must match points length');
    }
    const vals = options.values;
    return buildNearestFn<TValue>(pts, dim, metric, (idx) => vals[idx]!);
  }
  return buildNearestFn<number[]>(pts, dim, metric, (idx) => pts[idx]!.slice());
}

/**
 * Construct a kernel spatial point intensity / density estimator (matching Wolfram
 * `PointDensityFunction`).
 *
 * By default returns the point-process intensity `λ̂(x) = ∑_i K_h(x - x_i)` whose integral
 * equals the sample count `n`. Pass `{ normalized: true }` to divide by `n` (probability density).
 * When `bandwidth` is omitted, uses Scott's rule `h_k = σ_k * n^(-1/(d+4))`.
 *
 * @param points - Non-empty array of `d`-D sample points.
 * @param options - Optional {@link P3PointDensityOptions}.
 * @returns A callable {@link P3PointDensityFn}.
 */
export function pointDensityFunction(
  points: readonly (readonly number[])[],
  options?: P3PointDensityOptions
): P3PointDensityFn {
  const pts = p3AssertPointList(points, 'points', 1);
  const n = pts.length;
  const d = pts[0]!.length;
  const kernel = options?.kernel ?? 'Gaussian';
  if (kernel !== 'Gaussian' && kernel !== 'Epanechnikov') {
    throw new RangeError('kernel must be "Gaussian" or "Epanechnikov"');
  }
  const normalized = options?.normalized === true;

  const bw = new Array<number>(d);
  if (options?.bandwidth !== undefined) {
    if (typeof options.bandwidth === 'number') {
      const h = p3AssertPositiveFinite(options.bandwidth, 'bandwidth');
      bw.fill(h);
    } else {
      const arr = p3AssertPoint(options.bandwidth, 'bandwidth', d);
      for (let k = 0; k < d; k++) bw[k] = p3AssertPositiveFinite(arr[k], `bandwidth[${k}]`);
    }
  } else {
    // Scott's rule per axis
    const factor = Math.pow(n, -1 / (d + 4));
    for (let k = 0; k < d; k++) {
      let mean = 0;
      for (const p of pts) mean += p[k]!;
      mean /= n;
      let varSum = 0;
      for (const p of pts) {
        const diff = p[k]! - mean;
        varSum += diff * diff;
      }
      const std = n > 1 ? Math.sqrt(varSum / (n - 1)) : 1;
      bw[k] = Math.max(1e-6, (std > 0 ? std : 1) * factor);
    }
  }

  const bwProd = bw.reduce((acc, h) => acc * h, 1);
  const gaussNorm = 1 / (Math.pow(2 * Math.PI, d / 2) * bwProd);
  // Unit-ball volume in d dimensions for Epanechnikov kernel: c_d = pi^(d/2) / Gamma(d/2 + 1)
  const gammaHalf = (k: number): number => {
    if (k === 1) return Math.sqrt(Math.PI);
    if (k === 2) return 1;
    return ((k - 2) / 2) * gammaHalf(k - 2);
  };
  const unitBallVol = Math.pow(Math.PI, d / 2) / gammaHalf(d + 2);
  const epanNorm = (d + 2) / (2 * unitBallVol * bwProd);
  const scale = normalized ? 1 / n : 1;

  const evaluate = (point: readonly number[]): number => {
    const pt = p3AssertPoint(point, 'point', d);
    let sum = 0;
    if (kernel === 'Gaussian') {
      for (const p of pts) {
        let u2 = 0;
        for (let k = 0; k < d; k++) {
          const u = (pt[k]! - p[k]!) / bw[k]!;
          u2 += u * u;
        }
        sum += Math.exp(-0.5 * u2);
      }
      return scale * gaussNorm * sum;
    }
    for (const p of pts) {
      let u2 = 0;
      for (let k = 0; k < d; k++) {
        const u = (pt[k]! - p[k]!) / bw[k]!;
        u2 += u * u;
      }
      if (u2 < 1) sum += 1 - u2;
    }
    return scale * epanNorm * sum;
  };

  return Object.assign(evaluate, {
    _type: 'PointDensityFunction' as const,
    kernel,
    bandwidth: bw.slice(),
    dimension: d,
    count: n,
    normalized,
    evaluateMany: (queryPts: readonly (readonly number[])[]): number[] => {
      const qs = p3AssertPointList(queryPts, 'points', 0, d);
      return qs.map((q) => evaluate(q));
    },
  });
}

/** Deterministic Halton sequence value in `(0, 1)`. */
function haltonLocal(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

/**
 * Construct a spatial point-process summary statistic function (`'RipleyK'`, `'BesagL'`,
 * `'NearestNeighborG'`, `'EmptySpaceF'`, `'J'`, or `'PairCorrelation'`) matching Wolfram
 * `PointStatisticFunction`.
 *
 * @param points - Array of `2`-D or `3`-D point-process events (`>= 2`).
 * @param statistic - Summary statistic name {@link P3PointStatisticName}.
 * @param options - Optional {@link P3PointStatisticOptions} (`region`, `bandwidth`, `emptySpaceSamples`).
 * @returns A callable {@link P3PointStatisticFn} evaluated at radius `r >= 0`.
 */
export function pointStatisticFunction(
  points: readonly (readonly number[])[],
  statistic: P3PointStatisticName,
  options?: P3PointStatisticOptions
): P3PointStatisticFn {
  const pts = p3AssertPointList(points, 'points', 2);
  const n = pts.length;
  const d = pts[0]!.length;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`pointStatisticFunction supports 2-D and 3-D point patterns, got ${d}-D`);
  }
  if (
    statistic !== 'RipleyK' &&
    statistic !== 'BesagL' &&
    statistic !== 'NearestNeighborG' &&
    statistic !== 'EmptySpaceF' &&
    statistic !== 'J' &&
    statistic !== 'PairCorrelation'
  ) {
    throw new RangeError(`Unsupported point statistic: ${String(statistic)}`);
  }

  let windowMeasure: number;
  let bounds: [number, number][];
  const reg = options?.region ? p3AssertRegion(options.region, 'options.region') : undefined;
  if (reg) {
    if (reg.embeddingDimension !== d) {
      throw new RangeError('options.region dimension must match points dimension');
    }
    windowMeasure = reg.measure;
    bounds = reg.bounds.map(([a, b]) => [a, b]);
  } else {
    bounds = p3ComputePointsBounds(pts);
    windowMeasure = bounds.reduce((acc, [lo, hi]) => acc * Math.max(1e-12, hi - lo), 1);
  }
  const intensity = n / windowMeasure;

  // Precompute all pairwise distances and nearest-neighbor distances
  const pairDists: number[] = [];
  const nnDists = new Float64Array(n);
  nnDists.fill(Infinity);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dist = p3VecDist(pts[i]!, pts[j]!);
      pairDists.push(dist);
      if (dist < nnDists[i]!) nnDists[i] = dist;
      if (dist < nnDists[j]!) nnDists[j] = dist;
    }
  }
  pairDists.sort((a, b) => a - b);

  // Precompute empty-space distances on deterministic Halton probes inside the window
  const probeCount = options?.emptySpaceSamples ?? 256;
  const emptyDists: number[] = [];
  if (statistic === 'EmptySpaceF' || statistic === 'J') {
    const primes = [2, 3, 5];
    let idx = 1;
    let attempts = 0;
    while (emptyDists.length < probeCount && attempts < probeCount * 10) {
      attempts++;
      const probe = bounds.map(([lo, hi], k) => lo + (hi - lo) * haltonLocal(idx, primes[k]!));
      idx++;
      if (reg && !reg.contains(probe)) continue;
      let minD = Infinity;
      for (let i = 0; i < n; i++) {
        const dist = p3VecDist(probe, pts[i]!);
        if (dist < minD) minD = dist;
      }
      emptyDists.push(minD);
    }
    emptyDists.sort((a, b) => a - b);
  }

  const evalRipleyK = (r: number): number => {
    if (r <= 0) return 0;
    // Count ordered pairs (i != j) with dist <= r = 2 * count(unordered pairs <= r)
    let lo = 0;
    let hi = pairDists.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (pairDists[mid]! <= r) lo = mid + 1;
      else hi = mid;
    }
    const orderedPairs = 2 * lo;
    return (windowMeasure * orderedPairs) / (n * (n - 1));
  };

  const evalG = (r: number): number => {
    if (r < 0) return 0;
    let cnt = 0;
    for (let i = 0; i < n; i++) {
      if (nnDists[i]! <= r) cnt++;
    }
    return cnt / n;
  };

  const evalF = (r: number): number => {
    if (r < 0 || emptyDists.length === 0) return 0;
    let lo = 0;
    let hi = emptyDists.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (emptyDists[mid]! <= r) lo = mid + 1;
      else hi = mid;
    }
    return lo / emptyDists.length;
  };

  const pcfBw =
    options?.bandwidth !== undefined
      ? p3AssertPositiveFinite(options.bandwidth, 'bandwidth')
      : Math.max(1e-6, 0.15 / Math.pow(intensity, 1 / d));

  const fn = (r: number): number => {
    const rv = p3AssertFiniteNumber(r, 'r');
    if (rv < 0) throw new RangeError('distance r must be non-negative');

    if (statistic === 'RipleyK') return evalRipleyK(rv);
    if (statistic === 'BesagL') {
      const K = evalRipleyK(rv);
      return d === 2 ? Math.sqrt(K / Math.PI) : Math.cbrt((3 * K) / (4 * Math.PI));
    }
    if (statistic === 'NearestNeighborG') return evalG(rv);
    if (statistic === 'EmptySpaceF') return evalF(rv);
    if (statistic === 'J') {
      const fVal = evalF(rv);
      const gVal = evalG(rv);
      if (1 - fVal <= 1e-15) return 1 - gVal <= 1e-15 ? 1 : Infinity;
      return (1 - gVal) / (1 - fVal);
    }
    // PairCorrelation g(r) via Epanechnikov kernel density of pairwise distances
    if (rv <= 0) return 0;
    let kernelSum = 0;
    for (const dist of pairDists) {
      const u = (rv - dist) / pcfBw;
      if (Math.abs(u) < 1) {
        kernelSum += (0.75 * (1 - u * u)) / pcfBw;
      }
    }
    const shellMeasure = d === 2 ? 2 * Math.PI * rv : 4 * Math.PI * rv * rv;
    return (2 * windowMeasure * kernelSum) / (n * (n - 1) * shellMeasure);
  };

  return Object.assign(fn, {
    _type: 'PointStatisticFunction' as const,
    statistic,
    dimension: d,
    count: n,
    intensity,
    windowMeasure,
  });
}

/**
 * Compute the Ripley-Rasson (1977) maximum-likelihood estimate of the convex support domain
 * of a homogeneous Poisson point process from a 2-D or 3-D point sample.
 *
 * Dilates the convex hull outward from its centroid by the exact Ripley-Rasson factor:
 * - 2-D: `s = 1 / sqrt(1 - m / n)` (yielding unbiased area `A_hull / (1 - m / n)`),
 * - 3-D: `s = 1 / cbrt(1 - m / n)` (yielding unbiased volume `V_hull / (1 - m / n)`),
 * where `n` is the sample size and `m` is the number of convex-hull vertices (`n > m`).
 *
 * @param points - Array of 2-D (`>= 4`) or 3-D (`>= 5`) points containing at least one interior point.
 * @returns A dilated convex {@link P3RipleyRassonRegion} (2-D) or {@link P3RipleyRassonPolyhedron} (3-D).
 */
export function ripleyRassonRegion(
  points: readonly (readonly number[])[]
): P3RipleyRassonRegion | P3RipleyRassonPolyhedron {
  const pts = p3AssertPointList(points, 'points', 4);
  const d = pts[0]!.length;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`ripleyRassonRegion supports 2-D and 3-D point clouds, got ${d}-D`);
  }
  const n = pts.length;
  const hull = convexHull(pts);
  const m = hull.vertices.length;
  if (m >= n) {
    throw new RangeError(
      `ripleyRassonRegion requires interior points (sample size n=${n} must exceed convex hull vertices m=${m})`
    );
  }

  if (d === 2) {
    const hVerts = hull.vertices.map((idx) => pts[idx]!.slice());
    const signedA = p3PolygonSignedArea2D(hVerts);
    const ordered = signedA < 0 ? hVerts.slice().reverse() : hVerts;
    const areaH = Math.abs(signedA);
    // Exact area centroid of convex polygon
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < ordered.length; i++) {
      const a = ordered[i]!;
      const b = ordered[(i + 1) % ordered.length]!;
      const cross = a[0]! * b[1]! - b[0]! * a[1]!;
      cx += (a[0]! + b[0]!) * cross;
      cy += (a[1]! + b[1]!) * cross;
    }
    const centroid = areaH > 1e-14 ? [cx / (6 * areaH), cy / (6 * areaH)] : [0, 0];
    const scaleFactor = 1 / Math.sqrt(1 - m / n);
    const dilated = ordered.map((v) =>
      p3VecAdd(centroid, p3VecScale(p3VecSub(v, centroid), scaleFactor))
    );
    const area = Math.abs(p3PolygonSignedArea2D(dilated));
    return {
      _type: 'Region',
      kind: 'Polygon',
      embeddingDimension: 2,
      regionDimension: 2,
      bounded: true,
      convex: true,
      constant: true,
      contains: (pt: readonly number[]) => pt.length === 2 && p3PointInPolygon2D(pt, dilated),
      bounds: p3ComputePointsBounds(dilated),
      measure: area,
      vertices: dilated,
      scaleFactor,
      hullVertexCount: m,
      sampleSize: n,
    };
  }

  // 3-D Ripley-Rasson polyhedron
  const { vertices: hVerts, faces: rawFaces } = p3ExtractHullMesh(pts, hull);
  let faces = rawFaces;
  const stats = p3ComputePolyhedronVolumeAndArea(hVerts, faces);
  if (stats.signedVolume < 0) faces = faces.map((f) => f.slice().reverse());
  const centroid = [0, 0, 0];
  for (const v of hVerts) {
    centroid[0] = centroid[0]! + v[0]!;
    centroid[1] = centroid[1]! + v[1]!;
    centroid[2] = centroid[2]! + v[2]!;
  }
  centroid[0] = centroid[0]! / m;
  centroid[1] = centroid[1]! / m;
  centroid[2] = centroid[2]! / m;
  const scaleFactor = 1 / Math.cbrt(1 - m / n);
  const dilated = hVerts.map((v) =>
    p3VecAdd(centroid, p3VecScale(p3VecSub(v, centroid), scaleFactor))
  );
  const dStats = p3ComputePolyhedronVolumeAndArea(dilated, faces);
  return {
    _type: 'Region',
    kind: 'Polyhedron',
    embeddingDimension: 3,
    regionDimension: 3,
    bounded: true,
    convex: true,
    constant: true,
    contains: (pt: readonly number[]) =>
      pt.length === 3 && p3PointInPolyhedron3D(pt, dilated, faces),
    bounds: p3ComputePointsBounds(dilated),
    measure: dStats.volume,
    vertices: dilated,
    faces,
    scaleFactor,
    hullVertexCount: m,
    sampleSize: n,
  };
}
