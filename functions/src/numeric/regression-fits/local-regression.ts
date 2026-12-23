/**
 * Local polynomial regression as an object (Mathcad `loess(vx, vy, span)`).
 *
 * @internal
 */

import type { SplineVectorInput } from '../splines-and-interpolation/helpers.js';
import {
  assertEnoughData,
  finiteVector,
  readPredictors,
  solveDesign,
  type PredictorInput,
} from './fit-kernel.js';

/** Options for the object form of `loess`. */
export interface LoessOptions {
  /**
   * Size of the neighbourhood (default `0.75`). Up to 1 it is the fraction of the data; above 1
   * all points take part and the radius grows by `span^(1/d)` for `d` variables. The weights
   * are `(1 - (distance / radius)^3)^3`.
   */
  span?: number;
  /** Degree of the local polynomial: `2` (default) or `1`. */
  degree?: 1 | 2;
}

/** Local regression of data with one or more variables. */
export class LoessModel {
  /** Size of the neighbourhood. */
  public readonly span: number;
  /** Degree of the local polynomial. */
  public readonly degree: 1 | 2;
  private readonly points: number[][];
  private readonly values: number[];
  private readonly count: number;

  /**
   * Store the data and check the neighbourhood size.
   *
   * @param x - Vector, or matrix with one column per variable
   * @param y - Values
   * @param options - `span`, `degree`
   */
  public constructor(x: PredictorInput, y: SplineVectorInput, options: LoessOptions = {}) {
    const fnName = 'loess';
    const { rows, width } = readPredictors(fnName, x);
    this.points = rows.map((r) => finiteVector(fnName, typeof r === 'number' ? [r] : r, 'x'));
    this.values = finiteVector(fnName, y, 'y');
    const { span = 0.75, degree = 2 } = options;
    if (typeof span !== 'number') throw new TypeError(`${fnName}: span must be a number`);
    if (!(span > 0 && span < Infinity)) throw new RangeError(`${fnName}: span must be positive`);
    if (degree !== 1 && degree !== 2) throw new RangeError(`${fnName}: degree must be 1 or 2`);
    const n = this.values.length;
    if (this.points.length !== n) {
      throw new RangeError(`${fnName}: x and y must have the same number of entries`);
    }
    const terms = 1 + width + (degree === 2 ? (width * (width + 1)) / 2 : 0);
    assertEnoughData(fnName, n, terms);
    this.span = span;
    this.degree = degree;
    this.count = Math.min(n, Math.floor(n * span + 1e-5));
    // The farthest neighbour has weight zero.
    if (this.count <= terms) {
      throw new RangeError(`${fnName}: span gives ${this.count} neighbours, need ${terms + 1}`);
    }
  }

  private at(x: readonly number[]): number {
    const width = this.points[0].length;
    if (x.length !== width) throw new RangeError(`loess: a point must have ${width} coordinates`);
    if (x.some(Number.isNaN)) return NaN;
    const distances = this.points.map((p) => Math.hypot(...p.map((v, j) => v - x[j])));
    const sorted = [...distances].sort((a, b) => a - b);
    let radius = sorted[this.count - 1];
    if (this.span > 1) radius *= this.span ** (1 / width);
    const design: number[][] = [];
    const rhs: number[] = [];
    distances.forEach((d, i) => {
      if (d > 0 && d >= radius) return;
      const w = d === 0 ? 1 : Math.sqrt((1 - (d / radius) ** 3) ** 3);
      const u = this.points[i].map((v, j) => v - x[j]);
      const row = [1, ...u];
      if (this.degree === 2) u.forEach((a, j) => u.slice(j).forEach((b) => row.push(a * b)));
      design.push(row.map((v) => w * v));
      rhs.push(w * this.values[i]);
    });
    return solveDesign(design, rhs, 1e-10).beta[0];
  }

  /**
   * Smoothed values.
   *
   * @param x - One point (a number, or a row for several variables) or an array of points
   */
  public evaluate(x: number): number;
  public evaluate(x: PredictorInput): number[];
  public evaluate(x: number | PredictorInput): number | number[] {
    if (typeof x === 'number') return this.at([x]);
    const { rows } = readPredictors('loess', x);
    if (this.points[0].length > 1 && rows.length > 0 && typeof rows[0] === 'number') {
      return [this.at(rows as number[])];
    }
    return rows.map((r) => this.at(typeof r === 'number' ? [r] : r));
  }
}
