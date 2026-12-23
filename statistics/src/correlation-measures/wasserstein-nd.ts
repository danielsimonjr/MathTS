/**
 * N-dimensional 1-Wasserstein (Earth Mover's) distance between discrete
 * distributions (`scipy.stats.wasserstein_distance_nd`, `#1685` / STAT-4-p3).
 *
 * Solves the exact optimal-transport linear program under the Euclidean ground
 * metric using the spanning-tree Transportation Simplex (MODI u–v method) with
 * Bland's anti-cycling rule. For 1-D inputs, delegates directly to
 * {@link wassersteinDistance}.
 *
 * @packageDocumentation
 */
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { wassersteinDistance } from './distances.js';

/** Accepted 1-D or 2-D point-cloud input for {@link wasserstein_distance_nd}. */
export type PointCloudInput =
  readonly number[] | Float64Array | readonly (readonly number[])[] | NativeMatrixInput<number[][]>;

/** Optional 1-D weight vector for {@link wasserstein_distance_nd}. */
export type WeightVectorInput = readonly number[] | Float64Array | VectorMatrix;

function isMatrixLike(x: unknown): x is { toArray: () => unknown } {
  return typeof x === 'object' && x !== null && 'toArray' in x && typeof x.toArray === 'function';
}

function parsePoints(name: string, label: string, input: PointCloudInput): number[][] {
  if (input === null || input === undefined) {
    throw new TypeError(`${name}: ${label} must be a 1-D or 2-D numeric array`);
  }
  if (input instanceof Float64Array) {
    if (input.length === 0) throw new RangeError(`${name}: ${label} must not be empty`);
    const rows = new Array<number[]>(input.length);
    for (let i = 0; i < input.length; i++) {
      const v = input[i];
      if (!Number.isFinite(v))
        throw new RangeError(`${name}: ${label} must contain finite numbers`);
      rows[i] = [v];
    }
    return rows;
  }
  if (isMatrixLike(input)) {
    const raw = input.toArray();
    if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === 'number') {
      return parsePoints(name, label, raw as number[]);
    }
    const mat = nativeMatrixRows(input);
    return parsePoints(name, label, mat);
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${name}: ${label} must be a 1-D or 2-D numeric array`);
  }
  if (input.length === 0) {
    throw new RangeError(`${name}: ${label} must not be empty`);
  }
  const first = input[0];
  if (typeof first === 'number') {
    const rows = new Array<number[]>(input.length);
    for (let i = 0; i < input.length; i++) {
      const v = input[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${name}: ${label} elements must be numbers`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${name}: ${label} must contain finite numbers`);
      }
      rows[i] = [v];
    }
    return rows;
  }
  if (!Array.isArray(first) && !ArrayBuffer.isView(first)) {
    throw new TypeError(`${name}: ${label} rows must be numeric arrays`);
  }
  const d = Array.isArray(first) ? first.length : (first as Float64Array).length;
  if (d === 0) {
    throw new RangeError(`${name}: ${label} points must have positive dimension`);
  }
  const rows = new Array<number[]>(input.length);
  for (let i = 0; i < input.length; i++) {
    const row = input[i];
    if (!Array.isArray(row) && !ArrayBuffer.isView(row)) {
      throw new TypeError(`${name}: ${label} rows must be numeric arrays`);
    }
    const len = Array.isArray(row) ? row.length : (row as Float64Array).length;
    if (len !== d) {
      throw new RangeError(`${name}: ${label} rows must all have the same dimension`);
    }
    const copy = new Array<number>(d);
    for (let k = 0; k < d; k++) {
      const v = (row as readonly number[])[k];
      if (typeof v !== 'number') {
        throw new TypeError(`${name}: ${label} coordinates must be numbers`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${name}: ${label} must contain finite numbers`);
      }
      copy[k] = v;
    }
    rows[i] = copy;
  }
  return rows;
}

function parseWeights(
  name: string,
  label: string,
  n: number,
  weights: WeightVectorInput | null | undefined
): number[] {
  if (weights === undefined || weights === null) {
    const uniform = 1 / n;
    return new Array<number>(n).fill(uniform);
  }
  const isValidContainer =
    Array.isArray(weights) || ArrayBuffer.isView(weights) || isMatrixLike(weights);
  if (!isValidContainer) {
    throw new TypeError(`${name}: ${label} must be a numeric array, TypedArray, or Matrix`);
  }
  const w = numberVector(name, weights);
  if (w.length !== n) {
    throw new RangeError(`${name}: ${label} length (${w.length}) must match sample length (${n})`);
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const wi = w[i];
    if (!Number.isFinite(wi) || wi < 0) {
      throw new RangeError(`${name}: ${label} must contain finite non-negative numbers`);
    }
    sum += wi;
  }
  if (!(sum > 0)) {
    throw new RangeError(`${name}: ${label} must have a positive sum`);
  }
  const norm = new Array<number>(n);
  for (let i = 0; i < n; i++) norm[i] = w[i] / sum;
  return norm;
}

function euclideanDistance(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let k = 0; k < a.length; k++) {
    const diff = a[k] - b[k];
    s += diff * diff;
  }
  return Math.sqrt(s);
}

/**
 * Exact balanced transportation LP solver via the spanning-tree MODI (u–v)
 * simplex algorithm with Bland's anti-cycling safeguard.
 *
 * Minimizes `Σ_{i,j} cost[i*n + j] * flow[i*n + j]` subject to
 * `Σ_j flow[i,j] = supply[i]`, `Σ_i flow[i,j] = demand[j]`, `flow >= 0`.
 */
function solveTransportationSimplex(
  supply: readonly number[],
  demand: readonly number[],
  cost: Float64Array,
  m: number,
  n: number
): number {
  const numNodes = m + n;
  const basic = new Uint8Array(m * n);
  const flow = new Float64Array(m * n);

  // Build an exact spanning-tree BFS via Northwest Corner (always m + n - 1 edges).
  const remS = supply.slice();
  const remD = demand.slice();
  let r = 0;
  let c = 0;
  while (r < m && c < n) {
    const idx = r * n + c;
    basic[idx] = 1;
    if (r === m - 1 && c === n - 1) {
      flow[idx] = Math.max(0, 0.5 * (remS[r] + remD[c]));
      break;
    }
    if (c === n - 1) {
      flow[idx] = remS[r];
      remD[c] -= remS[r];
      remS[r] = 0;
      r++;
    } else if (r === m - 1) {
      flow[idx] = remD[c];
      remS[r] -= remD[c];
      remD[c] = 0;
      c++;
    } else if (remS[r] <= remD[c]) {
      flow[idx] = remS[r];
      remD[c] -= remS[r];
      remS[r] = 0;
      r++;
    } else {
      flow[idx] = remD[c];
      remS[r] -= remD[c];
      remD[c] = 0;
      c++;
    }
  }

  let maxCost = 0;
  for (let i = 0; i < cost.length; i++) {
    if (cost[i] > maxCost) maxCost = cost[i];
  }
  const rcTol = 1e-12 * Math.max(1, maxCost);

  const u = new Float64Array(m);
  const v = new Float64Array(n);
  const visited = new Uint8Array(numNodes);
  const queue = new Int32Array(numNodes);
  const parent = new Int32Array(numNodes);
  const rowAdj: number[][] = Array.from({ length: m }, () => []);
  const colAdj: number[][] = Array.from({ length: n }, () => []);

  let degenerateStreak = 0;
  const blandThreshold = Math.max(20, numNodes);
  const maxPivots = Math.max(10_000, m * n * 20);

  for (let pivot = 0; pivot < maxPivots; pivot++) {
    // Rebuild spanning-tree adjacency lists in O(m * n).
    for (let i = 0; i < m; i++) rowAdj[i].length = 0;
    for (let j = 0; j < n; j++) colAdj[j].length = 0;
    for (let i = 0; i < m; i++) {
      const rowOff = i * n;
      for (let j = 0; j < n; j++) {
        if (basic[rowOff + j]) {
          rowAdj[i].push(j);
          colAdj[j].push(i);
        }
      }
    }

    // Compute dual potentials u[i] + v[j] = cost[i, j] via BFS on the tree.
    visited.fill(0);
    u[0] = 0;
    visited[0] = 1;
    let qHead = 0;
    let qTail = 0;
    queue[qTail++] = 0;
    while (qHead < qTail) {
      const node = queue[qHead++];
      if (node < m) {
        const ui = u[node];
        const rowOff = node * n;
        const adj = rowAdj[node];
        for (let k = 0; k < adj.length; k++) {
          const j = adj[k];
          const colNode = m + j;
          if (!visited[colNode]) {
            visited[colNode] = 1;
            v[j] = cost[rowOff + j] - ui;
            queue[qTail++] = colNode;
          }
        }
      } else {
        const j = node - m;
        const vj = v[j];
        const adj = colAdj[j];
        for (let k = 0; k < adj.length; k++) {
          const i = adj[k];
          if (!visited[i]) {
            visited[i] = 1;
            u[i] = cost[i * n + j] - vj;
            queue[qTail++] = i;
          }
        }
      }
    }

    // Pricing: find entering non-basic cell with negative reduced cost.
    const useBland = degenerateStreak >= blandThreshold;
    let enterI = -1;
    let enterJ = -1;
    let bestRc = -rcTol;
    outer: for (let i = 0; i < m; i++) {
      const ui = u[i];
      const rowOff = i * n;
      for (let j = 0; j < n; j++) {
        if (basic[rowOff + j]) continue;
        const rc = cost[rowOff + j] - ui - v[j];
        if (rc < bestRc) {
          enterI = i;
          enterJ = j;
          bestRc = rc;
          if (useBland) break outer;
        }
      }
    }
    if (enterI === -1) break;

    // Find unique path from row `enterI` to col `m + enterJ` in the spanning tree.
    visited.fill(0);
    parent.fill(-1);
    const target = m + enterJ;
    visited[enterI] = 1;
    qHead = 0;
    qTail = 0;
    queue[qTail++] = enterI;
    while (qHead < qTail) {
      const node = queue[qHead++];
      if (node === target) break;
      if (node < m) {
        const adj = rowAdj[node];
        for (let k = 0; k < adj.length; k++) {
          const colNode = m + adj[k];
          if (!visited[colNode]) {
            visited[colNode] = 1;
            parent[colNode] = node;
            queue[qTail++] = colNode;
          }
        }
      } else {
        const adj = colAdj[node - m];
        for (let k = 0; k < adj.length; k++) {
          const rowNode = adj[k];
          if (!visited[rowNode]) {
            visited[rowNode] = 1;
            parent[rowNode] = node;
            queue[qTail++] = rowNode;
          }
        }
      }
    }

    // Reconstruct cycle edges along path from target back to enterI.
    // Path edges alternate signs: -, +, -, ..., - (odd number of tree edges).
    const cycleCells: number[] = [];
    const cycleSigns: number[] = [];
    let cur = target;
    let sign = -1;
    while (cur !== enterI) {
      const prev = parent[cur];
      const ci = cur < m ? cur : prev;
      const cj = cur < m ? prev - m : cur - m;
      cycleCells.push(ci * n + cj);
      cycleSigns.push(sign);
      sign = -sign;
      cur = prev;
    }

    // Choose leaving edge with minimum flow among `-1`-signed edges.
    let theta = Infinity;
    let leaveCell = -1;
    for (let k = 0; k < cycleCells.length; k++) {
      if (cycleSigns[k] === -1) {
        const cell = cycleCells[k];
        const f = flow[cell];
        if (
          f < theta - 1e-15 ||
          (Math.abs(f - theta) <= 1e-15 && (leaveCell === -1 || (useBland && cell < leaveCell)))
        ) {
          theta = f;
          leaveCell = cell;
        }
      }
    }
    if (theta < 0) theta = 0;

    // Update flows and swap basis membership.
    const enterCell = enterI * n + enterJ;
    flow[enterCell] = theta;
    basic[enterCell] = 1;
    for (let k = 0; k < cycleCells.length; k++) {
      flow[cycleCells[k]] += cycleSigns[k] * theta;
    }
    basic[leaveCell] = 0;
    flow[leaveCell] = 0;

    if (theta <= 1e-15) degenerateStreak++;
    else degenerateStreak = 0;
  }

  let totalCost = 0;
  for (let i = 0; i < m * n; i++) {
    if (basic[i] && flow[i] > 0) {
      totalCost += cost[i] * flow[i];
    }
  }
  return totalCost;
}

/**
 * First Wasserstein (Earth Mover's) distance between two N-D discrete
 * distributions under the Euclidean ground metric
 * (`scipy.stats.wasserstein_distance_nd`).
 *
 * Each row of `uValues` and `vValues` is a d-dimensional point (1-D arrays are
 * treated as 1-D distributions and delegate to {@link wassersteinDistance}).
 * Optional `uWeights` and `vWeights` specify non-negative probability masses or
 * counts (normalized internally to sum to 1).
 *
 * @param uValues - First distribution support / sample (`m × d` or 1-D vector).
 * @param vValues - Second distribution support / sample (`n × d` or 1-D vector).
 * @param uWeights - Optional non-negative weights for `uValues`.
 * @param vWeights - Optional non-negative weights for `vValues`.
 * @returns Optimal-transport Wasserstein-1 distance `>= 0`.
 */
export function wasserstein_distance_nd(
  uValues: PointCloudInput,
  vValues: PointCloudInput,
  uWeights?: WeightVectorInput | null,
  vWeights?: WeightVectorInput | null
): number {
  const uAll = parsePoints('wasserstein_distance_nd', 'uValues', uValues);
  const vAll = parsePoints('wasserstein_distance_nd', 'vValues', vValues);
  const d = uAll[0].length;
  if (vAll[0].length !== d) {
    throw new RangeError(
      `wasserstein_distance_nd: point dimensions must match (${d} vs ${vAll[0].length})`
    );
  }
  const uwAll = parseWeights('wasserstein_distance_nd', 'uWeights', uAll.length, uWeights);
  const vwAll = parseWeights('wasserstein_distance_nd', 'vWeights', vAll.length, vWeights);

  // Filter out strictly zero-weight support points.
  const uPts: number[][] = [];
  const supply: number[] = [];
  for (let i = 0; i < uAll.length; i++) {
    if (uwAll[i] > 0) {
      uPts.push(uAll[i]);
      supply.push(uwAll[i]);
    }
  }
  const vPts: number[][] = [];
  const demand: number[] = [];
  for (let j = 0; j < vAll.length; j++) {
    if (vwAll[j] > 0) {
      vPts.push(vAll[j]);
      demand.push(vwAll[j]);
    }
  }

  if (d === 1) {
    return wassersteinDistance(
      uPts.map((p) => p[0]),
      vPts.map((p) => p[0]),
      { uWeights: supply, vWeights: demand }
    );
  }

  const m = uPts.length;
  const n = vPts.length;
  if (m === 1) {
    let total = 0;
    for (let j = 0; j < n; j++) total += demand[j] * euclideanDistance(uPts[0], vPts[j]);
    return total;
  }
  if (n === 1) {
    let total = 0;
    for (let i = 0; i < m; i++) total += supply[i] * euclideanDistance(uPts[i], vPts[0]);
    return total;
  }

  const cost = new Float64Array(m * n);
  for (let i = 0; i < m; i++) {
    const rowOff = i * n;
    for (let j = 0; j < n; j++) {
      cost[rowOff + j] = euclideanDistance(uPts[i], vPts[j]);
    }
  }

  return solveTransportationSimplex(supply, demand, cost, m, n);
}
