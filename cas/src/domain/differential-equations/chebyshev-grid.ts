/**
 * Chebyshev collocation on an interval: differentiation, resampling and interpolation matrices
 * (#1619).
 *
 * @packageDocumentation
 */

/** A dense matrix by rows. */
export type Rows = number[][];

/** The grid of a collocation on `[a, b]`, from `a` to `b`. */
export interface ChebyshevGrid {
  readonly x: readonly number[];
  /** Barycentric weights. */
  readonly w: readonly number[];
  /** Clenshaw–Curtis quadrature weights. */
  readonly q: readonly number[];
}

/** Second-kind Chebyshev points with `n + 1` nodes. */
export function chebyshevGrid(n: number, a: number, b: number): ChebyshevGrid {
  const x: number[] = [];
  const w: number[] = [];
  const q: number[] = [];
  for (let j = 0; j <= n; j++) {
    // sin of a small angle keeps the differences of the nodes accurate
    const t = Math.sin((Math.PI * (2 * j - n)) / (2 * n));
    x.push(j === 0 ? a : j === n ? b : (a + b) / 2 + ((b - a) / 2) * t);
    w.push((j % 2 === 0 ? 1 : -1) * (j === 0 || j === n ? 0.5 : 1));
    let s = 1;
    for (let k = 1; k <= n / 2; k++) {
      const c = 2 * k === n ? 1 : 2;
      s -= (c * Math.cos((2 * Math.PI * k * j) / n)) / (4 * k * k - 1);
    }
    q.push((((j === 0 || j === n ? 1 : 2) * s) / n) * ((b - a) / 2));
  }
  return { x, w, q };
}

/** `D^k` for `k = 0 ... order`, by the recursion with zero row sums. */
export function differentiation(g: ChebyshevGrid, order: number): Rows[] {
  const { x, w } = g;
  const out: Rows[] = [x.map((_, i) => x.map((_u, j) => (i === j ? 1 : 0)))];
  for (let k = 1; k <= order; k++) {
    const last = out[k - 1];
    const D = x.map((xi, i) => {
      const row = x.map((xj, j) =>
        i === j ? 0 : (k / (xi - xj)) * ((w[j] / w[i]) * last[i][i] - last[i][j])
      );
      row[i] = -row.reduce((s, v) => s + v, 0);
      return row;
    });
    out.push(D);
  }
  return out;
}

/** The row that gives the value at `t` from the values on the grid. */
export function interpolationRow(g: ChebyshevGrid, t: number): number[] {
  const { x, w } = g;
  const hit = x.indexOf(t);
  if (hit >= 0) return x.map((_, j) => (j === hit ? 1 : 0));
  const c = x.map((xj, j) => w[j] / (t - xj));
  const s = c.reduce((p, v) => p + v, 0);
  return c.map((v) => v / s);
}

/** `A^(-1) B` by elimination with partial pivots; null for a singular `A`. */
export function solveRows(A: Rows, B: Rows): Rows | null {
  const n = A.length;
  const M = A.map((r, i) => [...r, ...B[i]]);
  const size = Math.max(...A.map((r) => Math.max(...r.map(Math.abs))));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (!(Math.abs(M[p][c]) > 1e-13 * size)) return null;
    [M[c], M[p]] = [M[p], M[c]];
    const top = M[c];
    for (let i = c + 1; i < n; i++) {
      const f = M[i][c] / top[c];
      if (f === 0) continue;
      for (let j = c; j < top.length; j++) M[i][j] -= f * top[j];
    }
  }
  for (let c = n - 1; c >= 0; c--) {
    const top = M[c];
    for (let j = n; j < top.length; j++) {
      let s = top[j];
      for (let k = c + 1; k < n; k++) s -= top[k] * M[k][j];
      top[j] = s / top[c];
    }
  }
  return M.map((r) => r.slice(n));
}

/** A space of grid functions that satisfy linear homogeneous conditions. */
export interface ConstrainedSpace {
  /** The grid values from the free values. */
  readonly extend: Rows;
  /** The grid values from the right sides of the conditions. */
  readonly lift: Rows;
  /** The indices of the free nodes. */
  readonly free: readonly number[];
  /** The points where the equation holds. */
  readonly at: readonly number[];
  /** Interpolation from the grid to {@link at}. */
  readonly resample: Rows;
}

/** One node next to an end for each condition, by elimination with column pivots. */
function endNodes(conditions: Rows): number[] | null {
  const m = conditions.length;
  const n = conditions[0].length;
  const M = conditions.map((r) => {
    const size = Math.max(...r.map(Math.abs));
    return r.map((v) => (size > 0 ? v / size : 0));
  });
  // The end nodes first: they keep the elimination well conditioned
  const candidates = Array.from({ length: Math.min(n, 2 * m) }, (_, k) =>
    k % 2 === 0 ? k / 2 : n - 1 - (k - 1) / 2
  );
  const out: number[] = [];
  for (let k = 0; k < m; k++) {
    let best = [-1, -1];
    let size = 1e-9;
    for (let i = k; i < m; i++) {
      for (const j of candidates) {
        if (!out.includes(j) && Math.abs(M[i][j]) > size) {
          best = [i, j];
          size = Math.abs(M[i][j]);
        }
      }
    }
    const [i, j] = best;
    if (i < 0) return null;
    [M[k], M[i]] = [M[i], M[k]];
    for (let r = k + 1; r < m; r++) {
      const f = M[r][j] / M[k][j];
      M[r] = M[r].map((v, c) => v - f * M[k][c]);
    }
    out.push(j);
  }
  return out;
}

/** Build the space from condition rows on the grid; null when the conditions are dependent. */
export function constrainedSpace(g: ChebyshevGrid, conditions: Rows): ConstrainedSpace | null {
  const n = g.x.length;
  const m = conditions.length;
  const dependent = m === 0 ? [] : endNodes(conditions);
  if (dependent === null) return null;
  const free = g.x.map((_, i) => i).filter((i) => !dependent.includes(i));
  const extend: Rows = g.x.map(() => free.map(() => 0));
  free.forEach((i, j) => (extend[i][j] = 1));
  const lift: Rows = g.x.map(() => new Array<number>(m).fill(0));
  if (m > 0) {
    const S = solveRows(
      conditions.map((c) => dependent.map((i) => c[i])),
      conditions.map((c, k) => [...free.map((i) => -c[i]), ...conditions.map((_, j) => +(j === k))])
    );
    if (S === null) return null;
    dependent.forEach((i, k) => {
      extend[i] = S[k].slice(0, free.length);
      lift[i] = S[k].slice(free.length);
    });
  }
  const [a, b] = [g.x[0], g.x[n - 1]];
  const count = free.length;
  const at =
    m === 0
      ? g.x
      : free.map(
          (_, i) => (a + b) / 2 - ((b - a) / 2) * Math.cos((Math.PI * (2 * i + 1)) / (2 * count))
        );
  return { extend, lift, free, at, resample: at.map((t) => interpolationRow(g, t)) };
}
