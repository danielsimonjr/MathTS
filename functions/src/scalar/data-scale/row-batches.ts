/**
 * Row batches: a search that breeds on a random part of the rows.
 *
 * @packageDocumentation
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';

/** Row batches of `searchScalars` (`batching` and `batch_size` in PySR). */
export interface ScalarBatchingOptions {
  /**
   * Rows per batch. Omitted: all rows up to 1000, then 128, 256 from 5000 rows, and 512
   * from 50000 rows, as in PySR. A size of all rows or more searches without batches.
   */
  readonly size?: number;
}

/** Rows per batch for a problem with `rows` rows. */
export function resolveBatchSize({ size }: ScalarBatchingOptions, rows: number): number {
  if (size === undefined) {
    if (rows <= 1000) return rows;
    return rows < 5000 ? 128 : rows < 50_000 ? 256 : 512;
  }
  if (typeof size !== 'number') {
    throw new TypeError(`searchScalars: batching.size must be a number, got ${typeof size}`);
  }
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(`searchScalars: batching.size must be an integer >= 1, got ${size}`);
  }
  return Math.min(size, rows);
}

/**
 * The rows of the batch of one generation, in ascending order, each at most once. The
 * draw depends on `seed` and `generation` only, so a resumed search repeats it. Rows with
 * weight 0 are never drawn.
 */
export function drawBatchRows(
  size: number,
  weights: Float64Array | undefined,
  rows: number,
  seed: number,
  generation: number
): number[] {
  const rng = createSeededRng(seed).fork(`batch:${generation}`);
  const pool = Array.from({ length: rows }, (_, row) => row).filter(
    (row) => weights === undefined || weights[row]! > 0
  );
  const count = Math.min(size, pool.length);
  for (let i = 0; i < count; i += 1) {
    const j = i + rng.nextInt(pool.length - i);
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

/** The entries of `column` at `rows`. */
export function takeRows(column: Float64Array, rows: readonly number[]): Float64Array {
  return Float64Array.from(rows, (row) => column[row]!);
}
