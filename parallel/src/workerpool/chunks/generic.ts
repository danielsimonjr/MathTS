import { compileFunctionSource } from '../compile-function-source.js';

// =============================================================================
// Generic Operations
// =============================================================================

/**
 * Map function over a chunk
 * Note: fn is passed as a string and eval'd in the worker context
 */
export function mapChunk<T, R>(chunk: T[], fnString: string): R[] {
  const fn = compileFunctionSource<(item: T) => R>(fnString);
  return chunk.map(fn);
}

/**
 * Reduce a chunk to a single value
 */
export function reduceChunk<T, R>(chunk: T[], fnString: string, initial: R): R {
  const fn = compileFunctionSource<(acc: R, item: T) => R>(fnString);
  return chunk.reduce(fn, initial);
}

/**
 * Filter a chunk based on predicate
 */
export function filterChunk<T>(chunk: T[], predicateString: string): T[] {
  const predicate = compileFunctionSource<(item: T) => boolean>(predicateString);
  return chunk.filter(predicate);
}

/**
 * Find first element matching predicate
 */
export function findChunk<T>(
  chunk: T[],
  predicateString: string,
  chunkOffset: number
): { found: boolean; value?: T; index?: number } {
  const predicate = compileFunctionSource<(item: T) => boolean>(predicateString);
  const index = chunk.findIndex(predicate);

  if (index === -1) {
    return { found: false };
  }

  return {
    found: true,
    value: chunk[index],
    index: chunkOffset + index,
  };
}

/**
 * Sort a chunk
 */
export function sortChunk<T>(chunk: T[], compareString?: string): T[] {
  if (compareString) {
    const compare = compileFunctionSource<(a: T, b: T) => number>(compareString);
    return [...chunk].sort(compare);
  }
  return [...chunk].sort();
}

// =============================================================================
// Integration Fan-out Kernel
// =============================================================================

/**
 * Evaluate a Gauss-Legendre quadrature sum on a sub-interval `[subA, subB]`
 * using a stringified integrand closure.
 *
 * Called by `ComputePool.integrateFanOut` when `workerCount > 1`.  Each worker
 * task receives one sub-domain and returns its partial integral.
 *
 * @param fnSource  - Stringified self-contained `(x: number) => number`.
 *                    Must not reference outer-scope variables (worker isolation).
 * @param subA      - Lower bound of this worker's sub-interval
 * @param subB      - Upper bound of this worker's sub-interval
 * @param nodes     - Gauss-Legendre nodes on [-1, 1]
 * @param weights   - Corresponding GL weights
 * @returns Partial integral over [subA, subB]
 */
export function integrateChunk(
  fnSource: string,
  subA: number,
  subB: number,
  nodes: number[],
  weights: number[]
): number {
  const f = compileFunctionSource<(x: number) => number>(fnSource);
  const halfWidth = (subB - subA) / 2;
  const midpoint = (subA + subB) / 2;
  let sum = 0;
  for (let i = 0; i < nodes.length; i++) {
    sum += weights[i] * f(halfWidth * nodes[i] + midpoint);
  }
  return halfWidth * sum;
}
