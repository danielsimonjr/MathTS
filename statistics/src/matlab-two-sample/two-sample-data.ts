import { validateSpatialMatrix } from '../spatial-clustering/validation.js';

/** Two samples of the same variables, joined: the first `m` rows are those of `X`. */
export interface JoinedSamples {
  rows: number[][];
  m: number;
  n: number;
  /** `true` for a variable whose values are only labels. */
  categorical: boolean[];
}

/** Largest joined sample: the tests hold all pairs. */
const MAX_ROWS = 10_000;

/** Read the two data sets of a test. Rows with a NaN are left out. */
export function joinSamples(
  fn: string,
  x: readonly (readonly number[])[],
  y: readonly (readonly number[])[],
  categoricalVariables: readonly number[] | undefined
): JoinedSamples {
  const complete = (row: readonly number[]): boolean => !row.some(Number.isNaN);
  const read = (value: unknown, name: string): number[][] =>
    validateSpatialMatrix(value, fn, name).filter(complete);
  const [a, b] = [read(x, 'X'), read(y, 'Y')];
  if (a.length < 2 || b.length < 2) {
    throw new RangeError(`${fn}: X and Y must have at least 2 complete rows each`);
  }
  const p = a[0].length;
  if (b[0].length !== p)
    throw new RangeError(`${fn}: X and Y must have the same number of columns`);
  const rows = [...a, ...b];
  if (rows.length > MAX_ROWS) throw new RangeError(`${fn}: more than ${MAX_ROWS} rows`);
  if (!rows.every((r) => r.every(Number.isFinite))) {
    throw new RangeError(`${fn}: the data must be finite`);
  }
  const categorical = new Array<boolean>(p).fill(false);
  for (const j of categoricalVariables ?? []) {
    if (!Number.isInteger(j) || j < 0 || j >= p) {
      throw new RangeError(`${fn}: a categorical variable must be a column index below ${p}`);
    }
    categorical[j] = true;
  }
  return { rows, m: a.length, n: b.length, categorical };
}

/** Mean and standard deviation (divisor `n - 1`) of a column; a constant column has the scale 1. */
export function columnScale(rows: readonly number[][], j: number): { mean: number; scale: number } {
  const mean = rows.reduce((s, r) => s + r[j], 0) / rows.length;
  const square = rows.reduce((s, r) => s + (r[j] - mean) ** 2, 0) / (rows.length - 1);
  return { mean, scale: square > 0 ? Math.sqrt(square) : 1 };
}

/** Read an optional positive integer. */
export function readCountUpTo(fn: string, name: string, value: unknown, max: number): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new RangeError(`${fn}: ${name} must be an integer from 1 to ${max}`);
  }
  return value;
}

/** Shuffle `a` in place (Fisher-Yates). */
export function shuffle(a: Float64Array, random: () => number): void {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
}
