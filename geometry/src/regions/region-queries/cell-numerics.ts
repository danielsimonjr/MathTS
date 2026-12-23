/**
 * Numerical kernels shared by the region queries: Gauss-Legendre rules, a symmetric
 * Jacobi eigensolver, simplex content, nearest points on simplices, and exact
 * monomial moments over affine images of simplices, balls and spheres.
 *
 * @packageDocumentation
 */

import {
  regionUnitBallVolume,
  solveRegionLinearSystem,
  vecDist,
  vecDot,
  vecNorm,
} from '../region-types.js';

const ruleCache = new Map<number, { nodes: number[]; weights: number[] }>();

/** Gauss-Legendre nodes and weights on `[0, 1]` (Newton iteration on `P_n`). */
export function unitGaussRule(n: number): { nodes: number[]; weights: number[] } {
  const hit = ruleCache.get(n);
  if (hit !== undefined) return hit;
  const nodes = new Array<number>(n);
  const weights = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let dp = 1;
    for (let it = 0; it < 100; it++) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      if (n === 1) p0 = 1;
      dp = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / dp;
      x -= dx;
      if (Math.abs(dx) < 1e-16) break;
    }
    nodes[i] = 0.5 * (1 - x);
    weights[i] = 1 / ((1 - x * x) * dp * dp);
  }
  const rule = { nodes, weights };
  ruleCache.set(n, rule);
  return rule;
}

/**
 * Eigen-decomposition of a symmetric matrix by cyclic Jacobi rotations.
 *
 * @returns Ascending eigenvalues and the matching orthonormal eigenvectors (as rows).
 */
export function symmetricEigenpairs(input: readonly (readonly number[])[]): {
  values: number[];
  vectors: number[][];
} {
  const n = input.length;
  const a = input.map((r) => r.slice());
  const v: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_u, j): number => (i === j ? 1 : 0))
  );
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    let diag = 0;
    for (let i = 0; i < n; i++) {
      diag += a[i][i] * a[i][i];
      for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    }
    if (off <= 1e-34 * (diag + off) || off === 0) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (a[p][q] === 0) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vp = v[p][k];
          const vq = v[q][k];
          v[p][k] = c * vp - s * vq;
          v[q][k] = s * vp + c * vq;
        }
      }
    }
  }
  const order = a.map((_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => v[i]) };
}

/** Difference `a - b` of two equal-length vectors. */
export function vecSub(a: readonly number[], b: readonly number[]): number[] {
  return a.map((x, i) => x - b[i]);
}

/** Linear combination `a + t * b`. */
export function vecAxpy(a: readonly number[], t: number, b: readonly number[]): number[] {
  return a.map((x, i) => x + t * b[i]);
}

/** Unit vector along `a`, or `null` for a (near) zero vector. */
export function vecUnit(a: readonly number[]): number[] | null {
  const n = vecNorm(a);
  return n > 1e-300 ? a.map((x) => x / n) : null;
}

/** Content (length, area, volume, ...) of a `k`-simplex embedded in `R^d`. */
export function embeddedSimplexContent(verts: readonly (readonly number[])[]): number {
  const k = verts.length - 1;
  if (k === 0) return 1;
  // Modified Gram-Schmidt: the product of the residual norms is k! times the content.
  const basis: number[][] = [];
  let content = 1;
  for (let i = 1; i <= k; i++) {
    let e = vecSub(verts[i], verts[0]);
    for (const b of basis) e = vecAxpy(e, -vecDot(e, b), b);
    for (const b of basis) e = vecAxpy(e, -vecDot(e, b), b);
    const len = vecNorm(e);
    if (len === 0) return 0;
    content *= len / i;
    basis.push(e.map((x) => x / len));
  }
  return content;
}

/** Nearest point of the segment `[a, b]` to `p`. */
export function nearestOnSegment(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[]
): number[] {
  const e = vecSub(b, a);
  const l2 = vecDot(e, e);
  if (l2 === 0) return a.slice();
  const t = Math.max(0, Math.min(1, vecDot(vecSub(p, a), e) / l2));
  return t === 1 ? b.slice() : vecAxpy(a, t, e);
}

/** Nearest point of the convex hull of affinely independent vertices to `p`. */
export function nearestOnSimplex(
  p: readonly number[],
  verts: readonly (readonly number[])[]
): number[] {
  const k = verts.length - 1;
  if (k === 0) return verts[0].slice();
  if (k === 1) return nearestOnSegment(p, verts[0], verts[1]);
  const edges = verts.slice(1).map((v) => vecSub(v, verts[0]));
  const rhs = vecSub(p, verts[0]);
  const gram = edges.map((e) => edges.map((f) => vecDot(e, f)));
  const scale = Math.max(...gram.map((r, i) => r[i]));
  let sol: number[] | null = null;
  if (scale > 0) {
    sol = solveRegionLinearSystem(
      gram.map((r) => r.map((x) => x / scale)),
      edges.map((e) => vecDot(e, rhs) / scale)
    );
  }
  if (sol !== null && sol.every(Number.isFinite)) {
    const bary = [1 - sol.reduce((s, x) => s + x, 0), ...sol];
    if (bary.every((x) => x >= 0)) {
      let q = verts[0].slice();
      for (let i = 0; i < k; i++) q = vecAxpy(q, sol[i], edges[i]);
      return q;
    }
    return nearestAmongFacets(
      p,
      verts,
      bary.map((x) => x < 0)
    );
  }
  return nearestAmongFacets(
    p,
    verts,
    verts.map(() => true)
  );
}

function nearestAmongFacets(
  p: readonly number[],
  verts: readonly (readonly number[])[],
  use: readonly boolean[]
): number[] {
  let best = verts[0].slice();
  let bestD = Infinity;
  for (let i = 0; i < verts.length; i++) {
    if (!use[i]) continue;
    const q = nearestOnSimplex(
      p,
      verts.filter((_, j) => j !== i)
    );
    const d = vecDist(p, q);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

/** Sparse polynomial in `m` variables: exponent key `"a,b,..."` to coefficient. */
type Poly = Map<string, { exps: number[]; coef: number }>;

function multiplyLinear(p: Poly, c0: number, lin: readonly number[]): Poly {
  const out: Poly = new Map();
  const add = (exps: number[], coef: number): void => {
    if (coef === 0) return;
    const key = exps.join(',');
    const cur = out.get(key);
    if (cur) cur.coef += coef;
    else out.set(key, { exps, coef });
  };
  for (const { exps, coef } of p.values()) {
    add(exps, coef * c0);
    for (let j = 0; j < lin.length; j++) {
      if (lin[j] === 0) continue;
      const e = exps.slice();
      e[j] += 1;
      add(e, coef * lin[j]);
    }
  }
  return out;
}

/**
 * Expands `prod_i (origin_i + sum_j columns[j][i] * y_j)^{k_i}` and sums
 * `coefficient * unitMoment(exponents)` over all monomials in `y`.
 */
export function affineMonomialMoment(
  origin: readonly number[],
  columns: readonly (readonly number[])[],
  powers: readonly number[],
  unitMoment: (exps: readonly number[]) => number
): number {
  const m = columns.length;
  let poly: Poly = new Map([['', { exps: new Array<number>(m).fill(0), coef: 1 }]]);
  for (let i = 0; i < powers.length; i++) {
    const lin = columns.map((c) => c[i]);
    for (let r = 0; r < powers[i]; r++) poly = multiplyLinear(poly, origin[i], lin);
  }
  let sum = 0;
  for (const { exps, coef } of poly.values()) {
    if (coef !== 0) sum += coef * unitMoment(exps);
  }
  return sum;
}

/** Factorial of a small non-negative integer. */
function fact(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

/** Exact `integral over simplex of prod x_i^{k_i}` with respect to its own content measure. */
export function simplexMonomialMoment(
  verts: readonly (readonly number[])[],
  powers: readonly number[],
  content = embeddedSimplexContent(verts)
): number {
  const n = verts.length - 1;
  if (n === 0) return powers.reduce((s, k, i) => s * verts[0][i] ** k, 1);
  const cols = verts.slice(1).map((v) => vecSub(v, verts[0]));
  return (
    content *
    fact(n) *
    affineMonomialMoment(verts[0], cols, powers, (e) => {
      let num = 1;
      let deg = 0;
      for (const a of e) {
        num *= fact(a);
        deg += a;
      }
      return num / fact(deg + n);
    })
  );
}

/** Gamma function at a positive half-integer `n / 2`. */
function gammaHalf(n: number): number {
  let g = n % 2 === 0 ? 1 : Math.sqrt(Math.PI);
  for (let k = n % 2 === 0 ? 2 : 1; k < n; k += 2) g *= k / 2;
  return g;
}

/**
 * Exact monomial moment over the ellipsoid `center + L * unitBall`, or over the
 * sphere `center + r * unitSphere` when `surface` is true (`columns` must then be
 * `r` times an orthonormal basis).
 */
export function ballMonomialMoment(
  center: readonly number[],
  columns: readonly (readonly number[])[],
  powers: readonly number[],
  surface = false
): number {
  const d = columns.length;
  const moment = affineMonomialMoment(center, columns, powers, (e) => {
    if (e.some((a) => a % 2 !== 0)) return 0;
    let num = 2;
    let deg = 0;
    for (const a of e) {
      num *= gammaHalf(a + 1);
      deg += a;
    }
    const sph = num / gammaHalf(deg + d);
    return surface ? sph : sph / (deg + d);
  });
  if (surface) return moment * vecNorm(columns[0]) ** (d - 1);
  const semi = embeddedSimplexContent([
    new Array<number>(center.length).fill(0),
    ...columns.map((c) => c.slice()),
  ]);
  return moment * semi * fact(d);
}

/** Volume of a `d`-ball of radius `r`. */
export function ballContent(d: number, r: number): number {
  return regionUnitBallVolume(d) * r ** d;
}

/** Golden-section + pattern search maximizer of `f` on a box, started from `x0`. */
export function refineBoxMaximum(
  f: (u: readonly number[]) => number,
  domain: readonly (readonly [number, number])[],
  x0: readonly number[],
  step0: readonly number[]
): { u: number[]; value: number } {
  let u = x0.slice();
  let val = f(u);
  const step = step0.slice();
  const n = u.length;
  const clamp = (x: number, i: number): number => Math.max(domain[i][0], Math.min(domain[i][1], x));
  const minStep = domain.map(([a, b]) => 1e-11 * Math.max(b - a, 1e-300));
  for (let it = 0; it < 400; it++) {
    let moved = false;
    // Quadratic-model step per coordinate, then the plain pattern points.
    for (let i = 0; i < n; i++) {
      const h = step[i];
      const up = u.slice();
      const dn = u.slice();
      up[i] = clamp(u[i] + h, i);
      dn[i] = clamp(u[i] - h, i);
      const fu = f(up);
      const fd = f(dn);
      const cands: number[] = [up[i], dn[i]];
      const hu = up[i] - u[i];
      const hd = u[i] - dn[i];
      if (hu > 0 && hd > 0) {
        const c = ((fu - val) / hu - (val - fd) / hd) / (hu + hd);
        const s = (hd * (fu - val)) / hu / (hu + hd) + (hu * (val - fd)) / hd / (hu + hd);
        if (c < 0) cands.push(clamp(u[i] - s / (2 * c), i));
      }
      for (const x of cands) {
        const w = u.slice();
        w[i] = x;
        const fw = f(w);
        if (fw > val) {
          val = fw;
          u = w;
          moved = true;
        }
      }
    }
    if (n > 1 && it % 2 === 0) {
      // Diagonal probes let the pattern search follow oblique ridges.
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          for (const s of [1, -1]) {
            for (const t of [1, -1]) {
              const w = u.slice();
              w[i] = clamp(u[i] + t * step[i], i);
              w[j] = clamp(u[j] + s * t * step[j], j);
              const fw = f(w);
              if (fw > val) {
                val = fw;
                u = w;
                moved = true;
              }
            }
          }
        }
      }
    }
    if (!moved) {
      let done = true;
      for (let i = 0; i < n; i++) {
        step[i] *= 0.35;
        if (step[i] > minStep[i]) done = false;
      }
      if (done) break;
    }
  }
  return { u, value: val };
}

/** Multi-start global maximum of `f` on a box: tensor grid plus local refinement of the best cells. */
export function maximizeOnBox(
  f: (u: readonly number[]) => number,
  domain: readonly (readonly [number, number])[],
  perAxis: number,
  starts = 6
): { u: number[]; value: number } {
  const n = domain.length;
  if (n === 0) return { u: [], value: f([]) };
  const h = domain.map(([a, b]) => (b - a) / (perAxis - 1));
  const total = perAxis ** n;
  const samples: { u: number[]; value: number }[] = [];
  for (let idx = 0; idx < total; idx++) {
    let r = idx;
    const u = domain.map(([a], i) => {
      const k = r % perAxis;
      r = Math.floor(r / perAxis);
      return a + k * h[i];
    });
    samples.push({ u, value: f(u) });
  }
  samples.sort((x, y) => y.value - x.value);
  const chosen: { u: number[]; value: number }[] = [];
  for (const s of samples) {
    if (chosen.length >= starts) break;
    if (chosen.every((c) => c.u.some((x, i) => Math.abs(x - s.u[i]) > 1.5 * h[i]))) chosen.push(s);
  }
  let best = samples[0];
  for (const c of chosen) {
    const r = refineBoxMaximum(f, domain, c.u, h);
    if (r.value > best.value) best = r;
  }
  return best;
}
