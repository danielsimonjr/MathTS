/**
 * SciPy-compatible `ConvexHull` class and MATLAB-compatible `convhulln`
 * supporting arbitrary dimension `d >= 2`, facet hyperplane equations,
 * neighbor adjacency, exact `(d-1)`-area and `d`-volume, and incremental
 * point insertion.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { quickhullND, type QuickhullNDResult } from './quickhull-nd.js';

/** Options accepted by {@link ConvexHull}. */
export interface ConvexHullOptions {
  /** Allow incremental point addition via {@link ConvexHull.add_points}. Default `false`. */
  incremental?: boolean;
}

/** Result returned by {@link convhulln}. */
export interface ConvhullnResult {
  /** Facet connectivity array (each facet has `d` 0-based vertex indices). */
  simplices: number[][];
  /** Enclosed `d`-dimensional volume (area in 2-D, volume in 3-D). */
  volume: number;
  /** Surface `(d-1)`-dimensional measure (perimeter in 2-D, surface area in 3-D). */
  area: number;
  /** Indices of points lying on the hull. */
  vertices: number[];
  /** Facet hyperplane equations `[n_0, ..., n_{d-1}, offset]`. */
  equations: number[][];
}

/**
 * N-dimensional convex hull object mirroring `scipy.spatial.ConvexHull`.
 *
 * Computes vertices, facet simplices, facet neighbors, unit-normal hyperplane
 * equations (`n · x + offset <= 0` for all points in the hull), surface area
 * (`area`), and enclosed volume (`volume`). Supports incremental updates via
 * {@link add_points}.
 *
 * @example
 * const hull = new ConvexHull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]);
 * hull.volume; // 4
 * hull.area;   // 8
 */
export class ConvexHull {
  /** Spatial dimension `d >= 2`. */
  public readonly ndim: number;
  /** Stored input points (`n x d`). */
  public points: number[][];
  /** Indices of input points forming the vertices of the convex hull. */
  public vertices: number[];
  /** Indices of points forming the simplicial facets of the convex hull. */
  public simplices: number[][];
  /** Indices of neighboring facets for each facet ridge (`-1` if none). */
  public neighbors: number[][];
  /** Hyperplane equations `[n_0, ..., n_{d-1}, offset]` for each facet. */
  public equations: number[][];
  /** Surface `(d-1)`-measure of the hull (perimeter in 2-D, surface area in 3-D). */
  public area: number;
  /** Enclosed `d`-measure of the hull (area in 2-D, volume in 3-D). */
  public volume: number;
  /** Whether incremental updates were requested at construction. */
  public readonly incremental: boolean;

  constructor(pointsInput: NativeMatrixInput<number[][]>, options: ConvexHullOptions = {}) {
    const raw = nativeMatrixRows(pointsInput);
    const pts = raw.map((p) => p.slice());
    const result = quickhullND(pts);
    this.ndim = result.dimension;
    this.points = pts;
    this.vertices = result.vertices;
    this.simplices = result.simplices;
    this.neighbors = result.neighbors;
    this.equations = result.equations;
    this.area = result.area;
    this.volume = result.volume;
    this.incremental = Boolean(options.incremental);
  }

  /** Number of input points currently stored in the hull. */
  public get npoints(): number {
    return this.points.length;
  }

  /**
   * Appends new points and updates the convex hull.
   *
   * @param newPointsInput - Additional `d`-dimensional points.
   * @throws Error when incremental mode is disabled or dimensions mismatch.
   */
  public add_points(newPointsInput: NativeMatrixInput<number[][]>): void {
    if (!this.incremental) {
      throw new Error('ConvexHull.add_points: hull must be constructed with { incremental: true }');
    }
    const added = nativeMatrixRows(newPointsInput);
    if (added.length === 0) return;
    for (const p of added) {
      if (p.length !== this.ndim) {
        throw new RangeError(
          `ConvexHull.add_points: expected dimension ${this.ndim}, got ${p.length}`
        );
      }
      this.points.push(p.slice());
    }
    const result: QuickhullNDResult = quickhullND(this.points);
    this.vertices = result.vertices;
    this.simplices = result.simplices;
    this.neighbors = result.neighbors;
    this.equations = result.equations;
    this.area = result.area;
    this.volume = result.volume;
  }
}

/**
 * N-dimensional convex hull (MATLAB `convhulln` parity).
 *
 * @param pointsInput - Array of `d`-dimensional points (`d >= 2`, `n >= d + 1`).
 * @returns Facet simplices, enclosed volume, surface area, vertices, and equations.
 * @example
 * const res = convhulln([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]);
 * res.volume; // 1/6
 */
export function convhulln(pointsInput: NativeMatrixInput<number[][]>): ConvhullnResult {
  const hull = new ConvexHull(pointsInput);
  return {
    simplices: hull.simplices,
    volume: hull.volume,
    area: hull.area,
    vertices: hull.vertices,
    equations: hull.equations,
  };
}
