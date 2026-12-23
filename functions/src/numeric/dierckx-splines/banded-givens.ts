/**
 * Banded triangularisation by Givens rotations, the numerical core of the
 * Dierckx (FITPACK) smoothing-spline algorithms.
 *
 * A spline observation matrix has at most `bandwidth` consecutive nonzero
 * entries per row. Rows are rotated one at a time into an upper triangle, so
 * the cost is linear in the number of rows. For a periodic spline the trailing
 * basis functions coincide with the leading ones; the last `bandwidth - 1`
 * unknowns then form a dense border, and the triangle keeps the shape
 * `[band | border ; 0 | corner]`.
 *
 * Reference: P. Dierckx, "Curve and Surface Fitting with Splines", Oxford
 * University Press, 1993, chapters 4, 5 and 9.
 *
 * @internal
 */

/** `sqrt(a^2 + b^2)` without overflow, for `b != 0` (Dierckx `fpgivs`). */
function givensNorm(a: number, b: number): number {
  const absB = Math.abs(b);
  if (absB >= a) return absB * Math.sqrt(1 + (a / b) ** 2);
  return a * Math.sqrt(1 + (b / a) ** 2);
}

/**
 * Upper triangular factor with a band part and an optional dense border,
 * together with the rotated right-hand sides.
 *
 * @internal
 */
export class BandTriangle {
  /** Number of unknowns. */
  public readonly unknowns: number;
  /** Largest number of consecutive nonzero entries of a row. */
  public readonly bandwidth: number;
  /** Number of right-hand sides. */
  public readonly rhsCount: number;
  /** Rotated right-hand sides, row-major `unknowns x rhsCount`. */
  public readonly z: Float64Array;
  /** Whether column indices wrap around (periodic splines). */
  public readonly wraps: boolean;

  private readonly bandCols: number;
  private readonly borderCols: number;
  private readonly band: Float64Array;
  private readonly border: Float64Array;
  private readonly corner: Float64Array;
  private readonly rowBand: Float64Array;
  private readonly rowBorder: Float64Array;
  private readonly rowRhs: Float64Array;

  /**
   * Start with an empty triangle.
   *
   * @param unknowns - Number of unknowns
   * @param bandwidth - Row bandwidth
   * @param rhsCount - Number of right-hand sides
   * @param wraps - `true` when column indices are taken modulo `unknowns`
   */
  public constructor(unknowns: number, bandwidth: number, rhsCount: number, wraps = false) {
    this.unknowns = unknowns;
    this.bandwidth = bandwidth;
    this.rhsCount = rhsCount;
    this.wraps = wraps;
    this.borderCols = wraps ? Math.min(bandwidth - 1, unknowns) : 0;
    this.bandCols = unknowns - this.borderCols;
    this.band = new Float64Array(this.bandCols * bandwidth);
    this.border = new Float64Array(this.bandCols * this.borderCols);
    this.corner = new Float64Array(this.borderCols * this.borderCols);
    this.z = new Float64Array(unknowns * rhsCount);
    this.rowBand = new Float64Array(bandwidth);
    this.rowBorder = new Float64Array(this.borderCols);
    this.rowRhs = new Float64Array(rhsCount);
  }

  /** Copy into a triangle of a larger bandwidth (the smoothing step adds rows that are wider). */
  public widen(bandwidth: number): BandTriangle {
    const out = new BandTriangle(this.unknowns, bandwidth, this.rhsCount, this.wraps);
    out.z.set(this.z);
    for (let i = 0; i < this.unknowns; i++) {
      const bandEnd = Math.min(this.bandCols, i + this.bandwidth);
      for (let j = i; j < bandEnd; j++) out.set(i, j, this.get(i, j));
      for (let j = Math.max(i, this.bandCols); j < this.unknowns; j++) {
        out.set(i, j, this.get(i, j));
      }
    }
    return out;
  }

  /** Entry `(i, j)` of the triangle, `j >= i`. */
  public get(i: number, j: number): number {
    if (i >= this.bandCols) {
      return this.corner[(i - this.bandCols) * this.borderCols + (j - this.bandCols)];
    }
    if (j >= this.bandCols) return this.border[i * this.borderCols + (j - this.bandCols)];
    return j - i < this.bandwidth ? this.band[i * this.bandwidth + (j - i)] : 0;
  }

  private set(i: number, j: number, v: number): void {
    if (i >= this.bandCols) {
      this.corner[(i - this.bandCols) * this.borderCols + (j - this.bandCols)] = v;
    } else if (j >= this.bandCols) {
      this.border[i * this.borderCols + (j - this.bandCols)] = v;
    } else if (j - i < this.bandwidth) {
      this.band[i * this.bandwidth + (j - i)] = v;
    }
  }

  /** Sum of the diagonal entries (Dierckx starts the smoothing iteration at `unknowns / trace`). */
  public diagonalSum(): number {
    let sum = 0;
    for (let i = 0; i < this.unknowns; i++) sum += this.get(i, i);
    return sum;
  }

  /** Largest diagonal entry. */
  public diagonalMax(): number {
    let max = 0;
    for (let i = 0; i < this.unknowns; i++) max = Math.max(max, this.get(i, i));
    return max;
  }

  /**
   * Rotate one observation row into the triangle.
   *
   * @param first - Column of `values[0]`
   * @param values - Consecutive row entries (at most `bandwidth`)
   * @param scale - Factor applied to `values` (the point weight, or `1/p`)
   * @param rhs - Right-hand side entries of the row, or `null` for zeros
   * @returns The squared norm of the part of `rhs` that no unknown can reduce
   */
  public addRow(
    first: number,
    values: ArrayLike<number>,
    scale: number,
    rhs: ArrayLike<number> | null
  ): number {
    const { bandwidth, bandCols, borderCols, unknowns, rhsCount } = this;
    const h = this.rowBand.fill(0);
    const hb = this.rowBorder.fill(0);
    const r = this.rowRhs;
    for (let d = 0; d < rhsCount; d++) r[d] = rhs === null ? 0 : rhs[d];
    let start = first;
    if (this.wraps) {
      start = first + values.length > unknowns ? 0 : first;
      for (let a = 0; a < values.length; a++) {
        const col = (first + a) % unknowns;
        if (col >= bandCols) hb[col - bandCols] += values[a] * scale;
        else h[col - start] += values[a] * scale;
      }
    } else {
      for (let a = 0; a < values.length; a++) h[a] = values[a] * scale;
    }

    for (let j = start; j < bandCols; j++) {
      const piv = h[0];
      if (piv !== 0) {
        const at = j * bandwidth;
        const diag = this.band[at];
        const norm = givensNorm(diag, piv);
        const cos = diag / norm;
        const sin = piv / norm;
        this.band[at] = norm;
        for (let a = 1; a < bandwidth; a++) {
          const v = this.band[at + a];
          const u = h[a];
          this.band[at + a] = cos * v + sin * u;
          h[a - 1] = cos * u - sin * v;
        }
        for (let b = 0; b < borderCols; b++) {
          const v = this.border[j * borderCols + b];
          const u = hb[b];
          this.border[j * borderCols + b] = cos * v + sin * u;
          hb[b] = cos * u - sin * v;
        }
        this.rotateRhs(j, cos, sin);
      } else {
        for (let a = 1; a < bandwidth; a++) h[a - 1] = h[a];
      }
      h[bandwidth - 1] = 0;
      let alive = false;
      for (let a = 0; a < bandwidth - 1; a++) {
        if (h[a] !== 0) {
          alive = true;
          break;
        }
      }
      if (!alive) break;
    }

    for (let j = 0; j < borderCols; j++) {
      const piv = hb[j];
      if (piv === 0) continue;
      const at = j * borderCols;
      const diag = this.corner[at + j];
      const norm = givensNorm(diag, piv);
      const cos = diag / norm;
      const sin = piv / norm;
      this.corner[at + j] = norm;
      for (let b = j + 1; b < borderCols; b++) {
        const v = this.corner[at + b];
        const u = hb[b];
        this.corner[at + b] = cos * v + sin * u;
        hb[b] = cos * u - sin * v;
      }
      this.rotateRhs(bandCols + j, cos, sin);
    }

    let left = 0;
    for (let d = 0; d < rhsCount; d++) left += r[d] * r[d];
    return left;
  }

  private rotateRhs(row: number, cos: number, sin: number): void {
    const r = this.rowRhs;
    for (let d = 0; d < this.rhsCount; d++) {
      const at = row * this.rhsCount + d;
      const v = this.z[at];
      const u = r[d];
      this.z[at] = cos * v + sin * u;
      r[d] = cos * u - sin * v;
    }
  }

  /**
   * Back substitution.
   *
   * @param fnName - Caller name for the error text
   * @returns The solution, one array of length `unknowns` for each right-hand side
   */
  public solve(fnName: string): number[][] {
    const { unknowns, bandCols, bandwidth, rhsCount } = this;
    const out: number[][] = [];
    for (let d = 0; d < rhsCount; d++) {
      const c = new Array<number>(unknowns).fill(0);
      for (let i = unknowns - 1; i >= 0; i--) {
        let acc = this.z[i * rhsCount + d];
        const bandEnd = Math.min(bandCols, i + bandwidth);
        for (let j = i + 1; j < bandEnd; j++) acc -= this.get(i, j) * c[j];
        for (let j = Math.max(i + 1, bandCols); j < unknowns; j++) acc -= this.get(i, j) * c[j];
        const diag = this.get(i, i);
        if (diag === 0) {
          throw new RangeError(
            `${fnName}: the least-squares system is singular; the data does not determine every B-spline coefficient`
          );
        }
        c[i] = acc / diag;
      }
      out.push(c);
    }
    return out;
  }

  /** Numerical rank test of FITPACK: every diagonal entry must exceed `tol`. */
  public isFullRank(tol: number): boolean {
    for (let i = 0; i < this.unknowns; i++) if (this.get(i, i) <= tol) return false;
    return true;
  }

  /**
   * Minimum-norm least-squares solution of a rank-deficient band triangle
   * (Dierckx `fprank`): rows whose diagonal entry is at most `tol` are rotated
   * out, and an orthogonal transformation from the right removes the columns
   * they leave.
   *
   * @param tol - Diagonal entries at or below this value count as zero
   * @param fnName - Caller name for the error text
   * @returns Solution of the first right-hand side, extra residual and rank
   */
  public solveMinimumNorm(
    tol: number,
    fnName: string
  ): { solution: number[]; residual: number; rank: number } {
    const n = this.unknowns;
    const bw = this.bandwidth;
    // Work on a copy that holds rows as [col i .. i+bw-1].
    const a: Float64Array[] = [];
    const f: number[] = [];
    for (let i = 0; i < n; i++) {
      const row = new Float64Array(bw);
      for (let q = 0; q < bw && i + q < n; q++) row[q] = this.get(i, i + q);
      a.push(row);
      f.push(this.z[i * this.rhsCount]);
    }
    let residual = 0;
    const deficient: number[] = [];
    for (let i = 0; i < n; i++) {
      if (a[i][0] > tol) continue;
      deficient.push(i);
      if (i === n - 1) {
        a[i][0] = 0;
        residual += f[i] * f[i];
        continue;
      }
      // Rotate row i (without its negligible diagonal entry) into the rows below.
      const h = new Float64Array(bw);
      for (let q = 1; q < bw; q++) h[q - 1] = a[i][q];
      let yi = f[i];
      a[i].fill(0);
      f[i] = 0;
      for (let ii = i + 1; ii < n; ii++) {
        const piv = h[0];
        if (piv !== 0) {
          const diag = a[ii][0];
          const norm = givensNorm(diag, piv);
          const cos = diag / norm;
          const sin = piv / norm;
          a[ii][0] = norm;
          const v = f[ii];
          f[ii] = cos * v + sin * yi;
          yi = cos * yi - sin * v;
          for (let q = 1; q < bw; q++) {
            const av = a[ii][q];
            const hv = h[q];
            a[ii][q] = cos * av + sin * hv;
            h[q] = cos * hv - sin * av;
          }
        }
        for (let q = 1; q < bw; q++) h[q - 1] = h[q];
        h[bw - 1] = 0;
      }
      residual += yi * yi;
    }
    const rank = n - deficient.length;
    if (rank === 0) throw new RangeError(`${fnName}: every observation row is zero`);

    // The kept rows give the full-row-rank trapezoid T (rank x n). Its minimum-norm
    // solution is x = T^T (T T^T)^-1 f, computed through an LQ factorisation of T
    // by Givens rotations of its rows expressed as columns: T^T = Q R.
    const kept: number[] = [];
    const isDeficient = new Uint8Array(n);
    for (const i of deficient) isDeficient[i] = 1;
    for (let i = 0; i < n; i++) if (isDeficient[i] === 0) kept.push(i);
    // T^T has one row per unknown j with entries T[r][j]; row j touches the kept rows
    // whose band holds column j, so its bandwidth in r is at most bw.
    const position = new Int32Array(n).fill(-1);
    kept.forEach((i, r) => {
      position[i] = r;
    });
    const tri = new BandTriangle(rank, bw, 1);
    for (let j = 0; j < n; j++) {
      const lo = Math.max(0, j - bw + 1);
      let firstRow = -1;
      const vals: number[] = [];
      for (let i = lo; i <= j; i++) {
        const r = position[i];
        if (r < 0) continue;
        if (firstRow < 0) firstRow = r;
        vals.push(a[i][j - i]);
      }
      if (firstRow >= 0) tri.addRow(firstRow, vals, 1, null);
    }
    // Solve R^T w = f, then R v = w; x = T^T v.
    const w = new Array<number>(rank).fill(0);
    for (let r = 0; r < rank; r++) {
      let acc = f[kept[r]];
      for (let q = Math.max(0, r - bw + 1); q < r; q++) acc -= tri.get(q, r) * w[q];
      w[r] = acc / tri.get(r, r);
    }
    const v = new Array<number>(rank).fill(0);
    for (let r = rank - 1; r >= 0; r--) {
      let acc = w[r];
      for (let q = r + 1; q < Math.min(rank, r + bw); q++) acc -= tri.get(r, q) * v[q];
      v[r] = acc / tri.get(r, r);
    }
    const solution = new Array<number>(n).fill(0);
    for (let r = 0; r < rank; r++) {
      const i = kept[r];
      for (let q = 0; q < bw && i + q < n; q++) solution[i + q] += a[i][q] * v[r];
    }
    return { solution, residual, rank };
  }
}

/**
 * Jumps of the `k`-th derivative of the B-splines at the interior knots
 * (Dierckx `fpdisc`). Row `r` belongs to the interior knot `t[k + 1 + r]` and
 * holds the jumps of the basis functions `r .. r + k + 1`.
 *
 * @param t - Knot vector
 * @param k - Degree
 * @returns One row of length `k + 2` per interior knot
 *
 * @internal
 */
export function derivativeJumpRows(t: readonly number[], k: number): number[][] {
  const n = t.length;
  const span = t[n - k - 1] - t[k];
  const intervals = n - 2 * k - 1;
  const factor = (span / intervals) ** k;
  const rows: number[][] = [];
  for (let r = 0; r < intervals - 1; r++) {
    const at = r + k + 1;
    const row: number[] = [];
    for (let q = 0; q <= k + 1; q++) {
      const i = r + q;
      let product = 1;
      for (let s = 0; s <= k + 1; s++) {
        if (i + s !== at) product *= t[at] - t[i + s];
      }
      row.push(((t[i + k + 1] - t[i]) / product) * factor);
    }
    rows.push(row);
  }
  return rows;
}

/** Outcome of {@link solveSmoothingParameter}. @internal */
export interface SmoothingRoot {
  /** Last value of the smoothing parameter. */
  p: number;
  /** `0` converged, `2` the bracket collapsed, `3` the iteration limit was reached. */
  status: 0 | 2 | 3;
}

/**
 * Root of the decreasing convex function `F(p) - s` by rational interpolation
 * through three points (Dierckx `fprati` and the iteration around it).
 *
 * @param f - `F(p) - s`
 * @param p0 - Start value
 * @param f0 - Value at `p = 0` (positive)
 * @param fInf - Value at `p = infinity` (negative)
 * @param tol - Absolute tolerance on `F(p) - s`
 * @param maxIter - Iteration limit
 *
 * @internal
 */
export function solveSmoothingParameter(
  f: (p: number) => number,
  p0: number,
  f0: number,
  fInf: number,
  tol: number,
  maxIter: number
): SmoothingRoot {
  let p1 = 0;
  let f1 = f0;
  let p3 = Infinity;
  let f3 = fInf;
  let p = p0;
  let lowFixed = false;
  let highFixed = false;
  for (let it = 0; it < maxIter; it++) {
    const p2 = p;
    const f2 = f(p2);
    if (Math.abs(f2) < tol) return { p: p2, status: 0 };
    if (!highFixed) {
      if (f2 - f3 <= tol) {
        // p is too large: F(p) is still at its limit value.
        p3 = p2;
        f3 = f2;
        p *= 0.04;
        if (p <= p1) p = p1 * 0.9 + p2 * 0.1;
        continue;
      }
      if (f2 < 0) highFixed = true;
    }
    if (!lowFixed) {
      if (f1 - f2 <= tol) {
        // p is too small.
        p1 = p2;
        f1 = f2;
        p /= 0.04;
        if (p3 !== Infinity && p >= p3) p = p2 * 0.1 + p3 * 0.9;
        continue;
      }
      if (f2 > 0) lowFixed = true;
    }
    if (f1 <= f2 || f2 <= f3) return { p: p2, status: 2 };
    const h1 = f1 * (f2 - f3);
    const h2 = f2 * (f3 - f1);
    const h3 = f3 * (f1 - f2);
    p =
      p3 === Infinity
        ? -(p2 * h1 + p1 * h2) / h3
        : -(p1 * p2 * h3 + p2 * p3 * h1 + p1 * p3 * h2) / (p1 * h1 + p2 * h2 + p3 * h3);
    if (f2 < 0) {
      p3 = p2;
      f3 = f2;
    } else {
      p1 = p2;
      f1 = f2;
    }
  }
  return { p, status: 3 };
}
