/**
 * Linear and quadratic assignment problems, as `scipy.optimize.linear_sum_assignment` and
 * `scipy.optimize.quadratic_assignment`.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';
import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { hungarian, type HungarianOptions } from './optimization.js';

/** Result of {@link linearSumAssignment}. */
export interface LinearSumAssignmentResult {
  /** Assigned rows, ascending. */
  rowInd: number[];
  /** Column of each entry of `rowInd`. */
  colInd: number[];
  /** Total cost of the assignment. */
  cost: number;
}

/**
 * Linear sum assignment on a rectangular cost matrix: match `min(m, n)` rows and columns with
 * the smallest (or largest) total.
 *
 * @param cost - Cost matrix. `Infinity` forbids a pair (`-Infinity` when maximizing).
 * @param opts - `{ maximize: true }` finds the largest total.
 * @returns Matching rows and columns, and the total.
 * @throws {RangeError} For a `NaN` entry, or when no complete assignment is allowed.
 * @example
 * linearSumAssignment([[4, 1, 3], [2, 0, 5]]); // { rowInd: [0, 1], colInd: [1, 0], cost: 3 }
 * linearSumAssignment([[4, 1, 3], [2, 0, 5]], { maximize: true }).cost; // 9
 */
export function linearSumAssignment(
  cost: NativeMatrixInput<number[][]>,
  opts: HungarianOptions = {}
): LinearSumAssignmentResult {
  const r = hungarian(cost, opts);
  const rowInd = r.assignment.flatMap((c, i) => (c >= 0 ? [i] : []));
  return { rowInd, colInd: rowInd.map((i) => r.assignment[i]), cost: r.cost };
}

/** Options of {@link quadraticAssignment}. */
export interface QuadraticAssignmentOptions {
  /** `'faq'` (default): fast approximate method (Vogelstein 2015); `'2opt'`: pair swaps. */
  method?: 'faq' | '2opt';
  /** Find the largest objective instead of the smallest (default `false`). */
  maximize?: boolean;
  /** Pairs `[i, j]` that fix node `i` of `A` to node `j` of `B`. */
  partialMatch?: readonly (readonly [number, number])[];
  /** `'faq'`: start matrix; the barycenter (default), a random one, or a doubly stochastic matrix. */
  P0?: 'barycenter' | 'randomized' | NativeMatrixInput<number[][]>;
  /** `'faq'`: random order of the free nodes, which breaks ties at random (default `false`). */
  shuffleInput?: boolean;
  /** `'faq'`: iteration limit (default 30). */
  maxiter?: number;
  /** `'faq'`: stop when the change of `P` is below this value (default 0.03). */
  tol?: number;
  /** `'2opt'`: pairs `[i, j]` that start the search but may change. */
  partialGuess?: readonly (readonly [number, number])[];
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

/** Result of {@link quadraticAssignment}. */
export interface QuadraticAssignmentResult {
  /** `colInd[i]` is the node of `B` that node `i` of `A` is matched to. */
  colInd: number[];
  /** Objective `Σ A[i][j] B[p(i)][p(j)]`. */
  fun: number;
  /** Iterations. */
  nit: number;
}

const QAP_ALLOWED = new Set([
  'method',
  'maximize',
  'partialMatch',
  'P0',
  'shuffleInput',
  'maxiter',
  'tol',
  'partialGuess',
  'seed',
]);

type Dense = number[][];

function multiply(A: Dense, B: Dense): Dense {
  const cols = B[0]?.length ?? 0;
  return A.map((row) => {
    const out = new Array<number>(cols).fill(0);
    row.forEach((a, k) => {
      if (a !== 0) for (let j = 0; j < cols; j++) out[j] += a * B[k][j];
    });
    return out;
  });
}

const flip = (A: Dense, columns: number): Dense =>
  Array.from({ length: columns }, (_, j) => A.map((row) => row[j]));

const dotAll = (A: Dense, B: Dense): number =>
  A.reduce((s, row, i) => s + row.reduce((t, v, j) => t + v * B[i][j], 0), 0);

function qapValue(A: Dense, B: Dense, p: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < p.length; j++) s += A[i][j] * B[p[i]][p[j]];
  }
  return s;
}

/**
 * Approximate solution of the quadratic assignment problem (graph matching): find the
 * permutation `p` with a small `Σᵢⱼ A[i][j] B[p(i)][p(j)]`.
 *
 * Both methods are heuristics, as in SciPy: they return a good permutation, not a proven
 * optimum.
 *
 * @param A - Square matrix.
 * @param B - Square matrix of the same order.
 * @param opts - Method, fixed pairs and search settings.
 * @returns Permutation, objective value and iterations.
 * @throws {RangeError} For matrices that are not square, of equal order and finite.
 * @example
 * // The second graph is the first with nodes 0 and 1 exchanged
 * quadraticAssignment([[0, 1, 2], [1, 0, 3], [2, 3, 0]], [[0, 1, 3], [1, 0, 2], [3, 2, 0]],
 *   { maximize: true }).colInd; // [1, 0, 2]
 */
export function quadraticAssignment(
  A: NativeMatrixInput<number[][]>,
  B: NativeMatrixInput<number[][]>,
  opts: QuadraticAssignmentOptions = {}
): QuadraticAssignmentResult {
  const fn = 'quadraticAssignment';
  for (const key of Object.keys(opts)) {
    if (!QAP_ALLOWED.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  const method = opts.method ?? 'faq';
  if (method !== 'faq' && method !== '2opt') {
    throw new TypeError(`${fn}: unknown method "${String(method)}"`);
  }
  const foreign = method === 'faq' ? ['partialGuess'] : ['P0', 'shuffleInput', 'maxiter', 'tol'];
  for (const key of foreign) {
    if (key in opts) throw new TypeError(`${fn}: option "${key}" does not apply to '${method}'`);
  }
  const read = (M: NativeMatrixInput<number[][]>, name: string): Dense => {
    const rows: Dense = nativeMatrixRows(M);
    const ok =
      Array.isArray(rows) &&
      rows.every((r) => r.length === rows.length && r.every(Number.isFinite));
    if (!ok) throw notSquareError(`${fn}: ${name} must be a square matrix of finite numbers`);
    return rows;
  };
  const a = read(A, 'A');
  const b = read(B, 'B');
  const n = a.length;
  if (b.length !== n) throw new RangeError(`${fn}: A and B must have the same order`);
  const pairs = (
    list: readonly (readonly [number, number])[] | undefined,
    name: string
  ): [number, number][] => {
    const out = (list ?? []).map(([i, j]): [number, number] => {
      if (![i, j].every((k) => Number.isInteger(k) && k >= 0 && k < n)) {
        throw new RangeError(`${fn}: ${name} must hold node indices from 0 to ${n - 1}`);
      }
      return [i, j];
    });
    for (const side of [0, 1]) {
      if (new Set(out.map((p) => p[side])).size !== out.length) {
        throw new RangeError(`${fn}: ${name} uses a node twice`);
      }
    }
    return out;
  };
  const fixed = pairs(opts.partialMatch, 'partialMatch');
  const random = createRng(opts.seed ?? 0);
  const shuffled = (list: number[]): number[] => {
    const p = list.slice();
    for (let i = p.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    return p;
  };
  const rest = (used: number[]): number[] =>
    Array.from({ length: n }, (_, i) => i).filter((i) => !used.includes(i));
  const sign = opts.maximize ? -1 : 1;

  if (method === '2opt') {
    const guess = pairs(opts.partialGuess, 'partialGuess');
    const start = [
      ...fixed,
      ...guess.filter(([i, j]) => !fixed.some(([k, l]) => k === i && l === j)),
    ];
    pairs(start, 'partialMatch and partialGuess together');
    const p = new Array<number>(n).fill(-1);
    for (const [i, j] of start) p[i] = j;
    const cols = shuffled(rest(start.map((q) => q[1])));
    rest(start.map((q) => q[0])).forEach((i, k) => (p[i] = cols[k]));
    const free = rest(fixed.map((q) => q[0]));
    let value = qapValue(a, b, p);
    let nit = 0;
    let improved = true;
    while (improved) {
      improved = false;
      search: for (let s = 0; s < free.length; s++) {
        for (let t = s + 1; t < free.length; t++) {
          nit++;
          const [i, j] = [free[s], free[t]];
          [p[i], p[j]] = [p[j], p[i]];
          const next = qapValue(a, b, p);
          if (sign * (next - value) < -1e-13 * Math.max(1, Math.abs(value))) {
            value = next;
            improved = true;
            break search;
          }
          [p[i], p[j]] = [p[j], p[i]];
        }
      }
    }
    return { colInd: p, fun: value, nit };
  }

  const maxiter = opts.maxiter ?? 30;
  const tol = opts.tol ?? 0.03;
  if (!Number.isInteger(maxiter) || maxiter < 1) {
    throw new RangeError(`${fn}: maxiter must be a positive integer`);
  }
  if (typeof tol !== 'number' || !(tol > 0)) throw new RangeError(`${fn}: tol must be positive`);
  const free = rest(fixed.map((q) => q[0]));
  const freeB = rest(fixed.map((q) => q[1]));
  const m = free.length;
  if (m === 0) {
    const p = new Array<number>(n);
    for (const [i, j] of fixed) p[i] = j;
    return { colInd: p, fun: qapValue(a, b, p), nit: 0 };
  }
  const orderB = opts.shuffleInput ? shuffled(freeB) : freeB;
  const block = (M: Dense, rows: number[], cols: number[]): Dense =>
    rows.map((i) => cols.map((j) => M[i][j]));
  const seedsA = fixed.map((q) => q[0]);
  const seedsB = fixed.map((q) => q[1]);
  const A22 = block(a, free, free);
  const B22 = block(b, orderB, orderB);
  const A22t = flip(A22, m);
  const B22t = flip(B22, m);
  // Terms that link a free node to the fixed nodes: linear in P.
  const outer = (X: Dense, Y: Dense): Dense =>
    X.map((r) => Y.map((c) => r.reduce((s, v, k) => s + v * c[k], 0)));
  const A21 = block(a, free, seedsA);
  const B21 = block(b, orderB, seedsB);
  const A12t = flip(block(a, seedsA, free), m);
  const B12t = flip(block(b, seedsB, orderB), m);
  const first = outer(A21, B21);
  const linear = outer(A12t, B12t).map((row, i) => row.map((v, j) => v + first[i][j]));

  let P: Dense;
  const start = opts.P0 ?? 'barycenter';
  const flat = 1 / m;
  if (start === 'barycenter') P = Array.from({ length: m }, () => new Array<number>(m).fill(flat));
  else if (start === 'randomized') {
    // Sinkhorn balancing of a random matrix, averaged with the barycenter.
    let K: Dense = Array.from({ length: m }, () => Array.from({ length: m }, () => random()));
    for (let it = 0; it < 1000; it++) {
      const cs = Array.from({ length: m }, (_, j) => K.reduce((s, r) => s + r[j], 0));
      K = K.map((r) => r.map((v, j) => v / cs[j]));
      const rs = K.map((r) => r.reduce((s, v) => s + v, 0));
      K = K.map((r, i) => r.map((v) => v / rs[i]));
      if (rs.every((s) => Math.abs(s - 1) < 1e-3)) break;
    }
    P = K.map((r) => r.map((v) => 0.5 * (v + flat)));
  } else if (typeof start === 'string') {
    throw new TypeError(`${fn}: unknown P0 "${start}"`);
  } else {
    P = nativeMatrixRows(start).map((r) => r.slice());
    const near1 = (s: number): boolean => Math.abs(s - 1) < 1e-3;
    const ok =
      P.length === m &&
      P.every(
        (r) => r.length === m && r.every((v) => v >= 0) && near1(r.reduce((s, v) => s + v, 0))
      ) &&
      P[0].every((_, j) => near1(P.reduce((s, r) => s + r[j], 0)));
    if (!ok) throw new RangeError(`${fn}: P0 must be a doubly stochastic ${m} x ${m} matrix`);
  }

  let nit = 0;
  for (; nit < maxiter;) {
    nit++;
    const g1 = multiply(multiply(A22, P), B22t);
    const g2 = multiply(multiply(A22t, P), B22);
    const grad = linear.map((row, i) => row.map((v, j) => v + g1[i][j] + g2[i][j]));
    const { assignment } = hungarian(grad, { maximize: opts.maximize ?? false });
    const Q = P.map((row, i) => row.map((_, j) => (assignment[i] === j ? 1 : 0)));
    const R = P.map((row, i) => row.map((v, j) => v - Q[i][j]));
    // f(αP + (1-α)Q) = a α² + b α + const.
    const qa = dotAll(multiply(multiply(A22t, R), B22), R);
    const qb =
      dotAll(linear, R) +
      dotAll(multiply(multiply(A22t, R), B22), Q) +
      dotAll(multiply(multiply(A22t, Q), B22), R);
    const vertex = -qb / (2 * qa);
    const alpha =
      sign * qa > 0 && vertex >= 0 && vertex <= 1 ? vertex : sign * (qa + qb) < 0 ? 1 : 0;
    const next = P.map((row, i) => row.map((v, j) => alpha * v + (1 - alpha) * Q[i][j]));
    const change = Math.sqrt(
      P.reduce((s, row, i) => s + row.reduce((t, v, j) => t + (v - next[i][j]) ** 2, 0), 0) / m
    );
    P = next;
    if (change < tol) break;
  }
  const { assignment } = hungarian(P, { maximize: true });
  const p = new Array<number>(n);
  for (const [i, j] of fixed) p[i] = j;
  free.forEach((i, k) => (p[i] = orderB[assignment[k]]));
  return { colInd: p, fun: qapValue(a, b, p), nit };
}
