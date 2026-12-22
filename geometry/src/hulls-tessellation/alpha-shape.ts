/**
 * Alpha shape (2-D) — a consumer of the Delaunay triangulation.
 *
 * An alpha shape generalises the convex hull: it keeps only the Delaunay
 * triangles whose circumradius is `≤ 1/alpha`, then returns the boundary of
 * that region (edges belonging to exactly one kept triangle). Large `alpha`
 * hugs the point set tightly; `alpha → 0` recovers the convex hull. With the
 * right `alpha`, an annulus-shaped point cloud yields a shape with a hole.
 *
 * Pinned on a known shape (annulus → recovers the hole: two boundary loops) in
 * `geometry/tests/geometry-consumers-oracle.test.ts`.
 *
 * @packageDocumentation
 */

import { type NativeMatrixInput } from '../native-matrix-rows.js';
import { AlphaShape } from '../triangulation/alpha-shape-obj.js';

/**
 * Structured plain-object alpha-shape result (sandbox-safe for expression
 * evaluation and accepted by `alphaSpectrum`, `alphaTriangulation`,
 * `criticalAlpha`, `boundaryFacets`, `inShape`, `numRegions`, `surfaceArea`,
 * and `volume`).
 */
export interface AlphaShapeResult {
  /** Kept Delaunay triangles/tetrahedra (circumradius ≤ 1/alpha), as vertex index tuples. */
  triangles: number[][];
  /**
   * Boundary facets of the alpha shape — edges `[i, j]` in 2-D or triangles in
   * 3-D belonging to exactly one kept simplex.
   */
  edges: number[][];
  /** Input point coordinates (`n x d`). */
  points: number[][];
  /** Active circumradius cutoff `R` (`1 / alpha` when called with inverse-radius `alpha`). */
  alphaRadius: number;
  /** Spatial dimension (`2` or `3`). */
  dimension: number;
}

/**
 * Alpha shape of a set of 2-D or 3-D points.
 *
 * When `alpha` is provided, keeps simplices with circumradius `<= 1 / alpha`
 * (preserving MathTS's inverse-radius convention; smaller `alpha` → looser
 * shape, larger `alpha` → tighter shape). When `alpha` is omitted, uses the
 * `'all-points'` critical alpha radius.
 *
 * Returns a plain {@link AlphaShapeResult} object (compatible with expression
 * evaluation and accepted by `alphaSpectrum`, `alphaTriangulation`,
 * `criticalAlpha`, `boundaryFacets`, `inShape`, `numRegions`, `surfaceArea`,
 * and `volume`). For the class-based MATLAB API with methods directly on the
 * object, construct `new AlphaShape(points, alphaRadius)`.
 *
 * @param pointsInput - Array of `[x, y]` or `[x, y, z]` points.
 * @param alpha - Optional positive inverse-radius parameter (`circumradius <= 1/alpha`).
 * @returns A plain {@link AlphaShapeResult} object.
 * @throws When given fewer than `d + 1` points, invalid dimension, or `alpha <= 0`.
 */
export function alphaShape(
  pointsInput: NativeMatrixInput<number[][]>,
  alpha?: number
): AlphaShapeResult {
  const shp =
    alpha === undefined
      ? new AlphaShape(pointsInput)
      : AlphaShape.fromInverseRadius(pointsInput, alpha);
  return {
    triangles: shp.triangles,
    edges: shp.edges,
    points: shp.points,
    alphaRadius: shp.alphaRadius,
    dimension: shp.dimension,
  };
}
