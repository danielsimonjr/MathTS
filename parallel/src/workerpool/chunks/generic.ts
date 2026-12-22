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

// =============================================================================
// Multi-Start Optimization Fan-out Kernel (Wave 4.3)
// =============================================================================

/** Best candidate returned by a single multi-start Nelder-Mead worker chunk. */
export interface MultiStartMinimizeChunkResult {
  /** Best coordinate vector discovered in this chunk. */
  bestX: number[];
  /** Objective value at `bestX`. */
  bestF: number;
}

/**
 * Run absolute-step Nelder-Mead simplex minimization from each starting point
 * in `starts` using a stringified objective closure, returning the lowest-value
 * minimizer found in this worker chunk.
 *
 * Matches `minimizeArray` (`nelderMead` with `stepRule: 'absolute'`,
 * `tolRule: 'absolute'`) so parallel and serial multi-start runs agree
 * bit-for-bit on identical starting points.
 *
 * @param fnSource - Stringified self-contained `(x: number[]) => number`.
 * @param starts - Array of initial coordinate vectors assigned to this worker.
 * @param tol - Absolute tolerance on function spread and vertex coordinate spread.
 * @param maxIter - Maximum Nelder-Mead iterations per start.
 * @param step - Absolute initial simplex step per coordinate.
 * @returns The lowest-objective `{ bestX, bestF }` across `starts`.
 */
export function multiStartNelderMeadChunk(
  fnSource: string,
  starts: number[][],
  tol: number,
  maxIter: number,
  step: number
): MultiStartMinimizeChunkResult {
  const f = compileFunctionSource<(x: number[]) => number>(fnSource);

  const runStart = (x0: number[]): { x: number[]; fx: number } => {
    const n = x0.length;
    let simplex: number[][] = [Array.from(x0)];
    for (let i = 0; i < n; i++) {
      const p = Array.from(x0);
      p[i] += step;
      simplex.push(p);
    }
    let fv = simplex.map(f);

    for (let iter = 0; iter < maxIter; iter++) {
      const order = fv.map((_, i) => i).sort((i, j) => fv[i] - fv[j]);
      simplex = order.map((i) => simplex[i]);
      fv = order.map((i) => fv[i]);

      const best = simplex[0];
      let xSpread = 0;
      for (let i = 0; i <= n; i++) {
        const v = simplex[i];
        for (let j = 0; j < n; j++) {
          const d = Math.abs(v[j] - best[j]);
          if (d > xSpread) xSpread = d;
        }
      }
      let maxDiff = 0;
      for (let i = 1; i <= n; i++) {
        const d = Math.abs(fv[i] - fv[0]);
        if (d > maxDiff) maxDiff = d;
      }
      if (maxDiff < tol && xSpread < tol) break;

      const c = new Array<number>(n).fill(0);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) c[j] += simplex[i][j] / n;
      }
      const worst = simplex[n];
      const xr = new Array<number>(n);
      for (let j = 0; j < n; j++) xr[j] = c[j] + (c[j] - worst[j]);
      const fr = f(xr);

      if (fr < fv[0]) {
        const xe = new Array<number>(n);
        for (let j = 0; j < n; j++) xe[j] = c[j] + 2 * (c[j] - worst[j]);
        const fe = f(xe);
        if (fe < fr) {
          simplex[n] = xe;
          fv[n] = fe;
        } else {
          simplex[n] = xr;
          fv[n] = fr;
        }
      } else if (fr < fv[n - 1]) {
        simplex[n] = xr;
        fv[n] = fr;
      } else {
        const xc = new Array<number>(n);
        for (let j = 0; j < n; j++) xc[j] = c[j] + 0.5 * (worst[j] - c[j]);
        const fc = f(xc);
        if (fc < fv[n]) {
          simplex[n] = xc;
          fv[n] = fc;
        } else {
          for (let i = 1; i <= n; i++) {
            const nextV = new Array<number>(n);
            for (let j = 0; j < n; j++) nextV[j] = best[j] + 0.5 * (simplex[i][j] - best[j]);
            simplex[i] = nextV;
            fv[i] = f(nextV);
          }
        }
      }
    }

    const bestIdx = fv.map((_, i) => i).sort((i, j) => fv[i] - fv[j])[0];
    return { x: simplex[bestIdx], fx: fv[bestIdx] };
  };

  let bestX = starts[0] ? Array.from(starts[0]) : [];
  let bestF = Number.POSITIVE_INFINITY;
  for (let i = 0; i < starts.length; i++) {
    const res = runStart(starts[i]);
    const evaluated = f(res.x);
    if (evaluated < bestF) {
      bestF = evaluated;
      bestX = res.x;
    }
  }
  return { bestX, bestF };
}
