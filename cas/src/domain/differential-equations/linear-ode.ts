/**
 * Closed-form solutions of linear ordinary differential equations (#1619): constant coefficients,
 * Cauchy–Euler equations, first order, and order 2 with a solution of the form
 * `exp(a x + b x^2) x^c P(x)` or with Bessel and Airy functions.
 *
 * @packageDocumentation
 */
import { antiderivative } from '../antiderivative-rules/antiderivative-search.js';
import { branchSign, denominatorFactors, evenRoot } from '../antiderivative-rules/rational-rule.js';
import {
  exCancel,
  exCompile,
  exDiff,
  exEqual,
  exExpand,
  exFromCoeffs,
  exIsZero,
  exLinear,
  exPolyCoeffs,
  exReplace,
  exSimplify,
  exTransform,
} from '../calculus-kernel/ex-calculus.js';
import { exSolveLinear } from '../calculus-kernel/ex-linear.js';
import { trigSimplify } from '../calculus-kernel/ex-trig.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exDiv,
  exExp,
  exFactors,
  exFn,
  exHas,
  exInt,
  exIs,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSub,
  exSym,
  exSymbols,
  exTerms,
  type Ex,
} from '../calculus-kernel/ex.js';

/** `Σ a[k] y^(k) = g`. */
export interface LinearOde {
  readonly a: readonly Ex[];
  readonly g: Ex;
}

/** A root `re ± i*im` of the characteristic polynomial; `im` is 0 for a real root. */
export interface CharacteristicRoot {
  readonly re: Ex;
  readonly im: Ex;
  readonly power: number;
}

/** The roots of `Σ c[k] r^k`, or null when the polynomial does not split. */
export function characteristicRoots(c: readonly Ex[]): CharacteristicRoot[] | null {
  const R = '~r';
  let factors: { factor: Ex[]; power: number }[] | null;
  if (c.length <= 3) factors = [{ factor: [...c], power: 1 }];
  else factors = denominatorFactors(exFromCoeffs(c, R), R);
  if (factors === null) return null;
  const out: CharacteristicRoot[] = [];
  for (const { factor, power } of factors) {
    if (factor.length === 2) {
      out.push({ re: exCancel(exNeg(exDiv(factor[0], factor[1]))), im: EX_ZERO, power });
    } else if (factor.length === 3) {
      const [k, p, a] = factor;
      const mid = exCancel(exNeg(exDiv(p, exMul(EX_TWO, a))));
      const disc = exCancel(exExpand(exSub(exPow(p, EX_TWO), exMul(exRat(4), a, k))));
      if (exIsZero(disc)) {
        out.push({ re: mid, im: EX_ZERO, power: 2 * power });
        continue;
      }
      const s = branchSign(disc);
      const size = exSimplify(exDiv(evenRoot(s < 0 ? exNeg(disc) : disc), exMul(EX_TWO, a)));
      if (s < 0) out.push({ re: mid, im: size, power });
      else {
        out.push({ re: exSimplify(exAdd(mid, size)), im: EX_ZERO, power });
        out.push({ re: exSimplify(exSub(mid, size)), im: EX_ZERO, power });
      }
    } else return null;
  }
  // Equal roots of different factors
  const merged: CharacteristicRoot[] = [];
  for (const r of out) {
    const i = merged.findIndex((q) => exEqual(q.re, r.re) && exEqual(q.im, r.im));
    if (i < 0) merged.push(r);
    else merged[i] = { ...merged[i], power: merged[i].power + r.power };
  }
  return merged;
}

/** Independent solutions of the homogeneous equation, or null. */
export function homogeneousBasis(ode: LinearOde, x: string): Ex[] | null {
  const { a } = ode;
  const n = a.length - 1;
  const top = a[n];
  const X = exSym(x);
  const normal = a.map((c) => shortRatio(c, top));
  if (n === 1) {
    const F = antiderivative(normal[0], x);
    return F === null ? null : [withoutAbs(exExp(exExpand(exNeg(F))))];
  }
  if (normal.every((c) => !exHas(c, x))) {
    const roots = characteristicRoots(normal);
    return roots && roots.flatMap((r) => waves(r, X, (e) => exExp(e), X));
  }
  const euler = normal.map((c, k) => shortRatio(exMul(c, exPow(X, exRat(n - k))), EX_ONE));
  if (euler.every((c) => !exHas(c, x))) {
    // x^k y^(k) -> r (r - 1) ... (r - k + 1)
    const R = '~r';
    let falling: Ex = EX_ONE;
    const parts: Ex[] = [];
    euler.forEach((c, k) => {
      parts.push(exMul(c, falling));
      falling = exMul(falling, exSub(exSym(R), exRat(k)));
    });
    const c = exPolyCoeffs(exExpand(exAdd(...parts)), R);
    const roots = c && characteristicRoots(c);
    const L = exLog(X);
    return roots && roots.flatMap((r) => waves(r, L, (e) => powerOfX(e, L, X), L));
  }
  return n === 2 ? secondOrderBasis(normal[1], normal[0], x) : null;
}

/** `t^j exp(re t) {cos, sin}(im t)` for `j < power`. */
function waves(r: CharacteristicRoot, t: Ex, exp: (e: Ex) => Ex, factor: Ex): Ex[] {
  const out: Ex[] = [];
  for (let j = 0; j < r.power; j++) {
    const base = exMul(exPow(factor, exRat(j)), exp(exMul(r.re, t)));
    if (exIs(r.im, 0)) out.push(base);
    else {
      const u = exMul(r.im, t);
      out.push(exMul(base, exFn('cos', u)), exMul(base, exFn('sin', u)));
    }
  }
  return out;
}

function powerOfX(e: Ex, L: Ex, X: Ex): Ex {
  return exPow(X, exDiv(e, L));
}

/** `u/v` in lowest terms. */
function shortRatio(u: Ex, v: Ex): Ex {
  return exSimplify(exCancel(exDiv(u, v)));
}

/** `exp(log(abs(x)))` is `abs(x)`: the sign goes into the constant. */
export function withoutAbs(e: Ex): Ex {
  return exTransform(e, (n) => (n.k === 'fn' && n.name === 'abs' ? n.args[0] : n));
}

/** Solutions of `y'' + p y' + q y = 0`. */
function secondOrderBasis(p: Ex, q: Ex, x: string): Ex[] | null {
  const special = besselBasis(p, q, x);
  if (special !== null) return special;
  const y1 = elementarySolution(p, q, x);
  if (y1 === null) return null;
  // Reduction of order: y2 = y1 ∫ exp(-∫ p)/y1^2
  const P = antiderivative(p, x);
  if (P === null) return null;
  const weight = exDiv(withoutAbs(exExp(exExpand(exNeg(P)))), exPow(y1, EX_TWO));
  const v = antiderivative(shortRatio(weight, EX_ONE), x);
  return v === null ? null : [y1, exSimplify(exExpand(exMul(y1, v)))];
}

/** Bessel, modified Bessel and Airy equations. */
function besselBasis(p: Ex, q: Ex, x: string): Ex[] | null {
  const X = exSym(x);
  if (exIs(p, 0)) {
    // y'' = (a x + b) y
    const line = exLinear(exNeg(q), x);
    if (line === null) return null;
    const [a, b] = line;
    const s = branchSign(a);
    const size = exPow(s < 0 ? exNeg(a) : a, exRat(1, 3));
    const u = exMul(exRat(s), exDiv(exAdd(exMul(a, X), b), exPow(size, EX_TWO)));
    const t = s < 0 ? exNeg(u) : u;
    return [exFn('airyAi', t), exFn('airyBi', t)];
  }
  if (!exIsZero(exSub(exMul(p, X), EX_ONE))) return null;
  const c = exPolyCoeffs(exExpand(exMul(q, exPow(X, EX_TWO))), x, 2);
  if (c === null || c.length !== 3 || !exIs(c[1], 0)) return null;
  const order2 = exNeg(c[0]);
  if (branchSign(order2) < 0) return null;
  const nu = exIsZero(order2) ? EX_ZERO : evenRoot(order2);
  const s = branchSign(c[2]);
  const k = evenRoot(s < 0 ? exNeg(c[2]) : c[2]);
  const u = exMul(k, X);
  return s > 0
    ? [exFn('besselJ', nu, u), exFn('besselY', nu, u)]
    : [exFn('besselI', nu, u), exFn('besselK', nu, u)];
}

const SMALL = [0, 1, -1, 2, -2, 0.5, -0.5];
const MAX_POLYNOMIAL_DEGREE = 6;

/** A solution `exp(a x + b x^2) x^c P(x)` with small rational `a`, `b`, `c`. */
function elementarySolution(p: Ex, q: Ex, x: string): Ex | null {
  const X = exSym(x);
  const names = exSymbols(exAdd(p, q)).filter((s) => s !== x);
  if (names.length > 0) return null;
  const [P, Q] = [p, q].map((e) => exCompile(e, [x]));
  const at = [0.37, 0.91, 1.43, 1.97];
  for (let degree = 0; degree <= MAX_POLYNOMIAL_DEGREE; degree++) {
    for (const b of [0, 0.5, -0.5, 1, -1]) {
      for (const a of SMALL) {
        for (const c of degree === 0 ? [...SMALL, 3, -3] : [0, 0.5, -0.5, -1]) {
          // With w = a + 2 b x + c/x the polynomial satisfies P'' + (2w + p) P' + (w' + w^2 + p w + q) P = 0.
          const r = (t: number): [number, number] => {
            const w = a + 2 * b * t + c / t;
            const dw = 2 * b - c / (t * t);
            return [2 * w + P([t]), dw + w * w + P([t]) * w + Q([t])];
          };
          const k = polynomialKernel(r, degree, at);
          if (k === null) continue;
          const poly = exFromCoeffs(k.map(rationalOf), x);
          return exMul(
            exExp(exAdd(exMul(rationalOf(a), X), exMul(rationalOf(b), exPow(X, EX_TWO)))),
            exPow(X, rationalOf(c)),
            poly
          );
        }
      }
    }
  }
  return null;
}

/** The monic `P` of the degree with `P'' + r1 P' + r0 P = 0`, from collocation, or null. */
function polynomialKernel(
  r: (t: number) => [number, number],
  degree: number,
  at: readonly number[]
): number[] | null {
  const points = [...at, 2.61, 3.17, 0.61, 1.19, 2.23, 0.17].slice(0, degree + 4);
  const rows = points.map((t) => {
    const [r1, r0] = r(t);
    return Array.from(
      { length: degree + 1 },
      (_, i) =>
        (i > 1 ? i * (i - 1) * t ** (i - 2) : 0) + (i > 0 ? r1 * i * t ** (i - 1) : 0) + r0 * t ** i
    );
  });
  if (rows.some((row) => row.some((v) => !Number.isFinite(v)))) return null;
  // Least squares for the lower coefficients with P monic
  const m = degree;
  const A = rows.map((row) => row.slice(0, m));
  const rhs = rows.map((row) => -row[m]);
  const c = leastSquares(A, rhs);
  if (c === null) return null;
  const all = [...c, 1];
  const residual = rows.map((row) => Math.abs(row.reduce((s, v, i) => s + v * all[i], 0)));
  const size = rows.map((row) => row.reduce((s, v, i) => s + Math.abs(v * all[i]), 1e-3));
  return residual.every((v, i) => v <= 1e-9 * size[i]) ? all : null;
}

function leastSquares(A: number[][], b: number[]): number[] | null {
  const n = A[0].length;
  const M = Array.from({ length: n }, (_, i) => [
    ...Array.from({ length: n }, (_u, j) => A.reduce((s, r) => s + r[i] * r[j], 0)),
    A.reduce((s, r, k) => s + r[i] * b[k], 0),
  ]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[best][i])) best = k;
    if (Math.abs(M[best][i]) < 1e-13) return null;
    [M[i], M[best]] = [M[best], M[i]];
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = M[k][i] / M[i][i];
      for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

/** The simple fraction next to a double. */
function rationalOf(v: number): Ex {
  for (let d = 1; d <= 5040; d++) {
    const n = Math.round(v * d);
    if (Math.abs(v - n / d) < 1e-8 * Math.max(1, Math.abs(v))) return exRat(n, d);
  }
  return exRat(Math.round(v * 1e6), 1e6);
}

/** A particular solution, or null. */
export function particularSolution(ode: LinearOde, basis: readonly Ex[], x: string): Ex | null {
  if (exIs(ode.g, 0)) return EX_ZERO;
  const g = exExpand(
    exTransform(ode.g, (n) => {
      if (n.k !== 'fn' || (n.name !== 'sinh' && n.name !== 'cosh')) return n;
      const s = exMul(exRat(n.name === 'sinh' ? -1 : 1), exExp(exNeg(n.args[0])));
      return exMul(EX_HALF, exAdd(exExp(n.args[0]), s));
    })
  );
  if (ode.a.some((c) => exHas(c, x))) return variation(ode, g, basis, x);
  const groups = new Map<string, Group>();
  const rest: Ex[] = [];
  for (const t of exTerms(g)) if (!addToGroup(t, groups, x)) rest.push(t);
  const parts: Ex[] = [];
  for (const group of groups.values()) {
    const y = undetermined(ode, group, x);
    if (y === null) rest.push(...group.terms);
    else parts.push(y);
  }
  if (rest.length > 0) {
    const y = variation(ode, exAdd(...rest), basis, x);
    if (y === null) return null;
    parts.push(y);
  }
  return exAdd(...parts);
}

/** Terms `x^m exp(u) {cos, sin}(v)` with the same `u` and `v`. */
interface Group {
  readonly u: Ex;
  readonly v: Ex;
  degree: number;
  readonly terms: Ex[];
}

function addToGroup(t: Ex, groups: Map<string, Group>, x: string): boolean {
  let [u, v]: [Ex, Ex] = [EX_ZERO, EX_ZERO];
  let degree = 0;
  for (const f of exFactors(t)) {
    if (!exHas(f, x)) continue;
    if (f.k === 'sym') degree = 1;
    else if (f.k === 'pow' && f.base.k === 'sym' && (exInt(f.exp) ?? -1) > 0) {
      degree = exInt(f.exp) ?? 0;
    } else if (f.k === 'pow' && !exHas(f.base, x) && exLinear(f.exp, x)) {
      u = exAdd(u, exMul(f.exp, exLog(f.base)));
    } else if (f.k === 'fn' && f.name === 'exp' && exLinear(f.args[0], x)) {
      u = exAdd(u, f.args[0]);
    } else if (f.k === 'fn' && (f.name === 'sin' || f.name === 'cos') && exLinear(f.args[0], x)) {
      if (!exIs(v, 0)) return false;
      v = f.args[0];
    } else return false;
  }
  const slopes = [u, v].map((e) => (exIs(e, 0) ? EX_ZERO : (exLinear(e, x) ?? [EX_ZERO])[0]));
  const key = `${slopes[0].key}|${v.key}`;
  const g = groups.get(key) ?? { u: exMul(slopes[0], exSym(x)), v, degree: 0, terms: [] };
  g.degree = Math.max(g.degree, degree);
  g.terms.push(t);
  groups.set(key, g);
  return true;
}

/** Undetermined coefficients for one group. */
function undetermined(ode: LinearOde, group: Group, x: string): Ex | null {
  const X = exSym(x);
  const a = exDiff(group.u, x);
  const b = exDiff(group.v, x);
  // The multiplicity of a + i b as a root: divide the characteristic polynomial by its factor
  let shift = 0;
  const factor = exIs(b, 0)
    ? [exNeg(a), EX_ONE]
    : [exExpand(exAdd(exPow(a, EX_TWO), exPow(b, EX_TWO))), exMul(exRat(-2), a), EX_ONE];
  let c = [...ode.a];
  while (c.length >= factor.length) {
    const { quotient, remainder } = divide(c, factor);
    if (remainder.some((r) => !exIsZero(r))) break;
    c = quotient;
    shift++;
  }
  const wave = !exIs(b, 0);
  const unknowns: string[] = [];
  const parts: Ex[] = [];
  const add = (f: Ex): void => {
    const name = `~k${unknowns.length}`;
    unknowns.push(name);
    parts.push(exMul(exSym(name), f));
  };
  for (let j = 0; j <= group.degree; j++) {
    const p = exPow(X, exRat(j + shift));
    if (wave) {
      add(exMul(p, exFn('cos', group.v)));
      add(exMul(p, exFn('sin', group.v)));
    } else add(p);
  }
  const E = exExp(group.u);
  const guess = exMul(exAdd(...parts), E);
  let d: Ex = guess;
  const applied: Ex[] = [];
  ode.a.forEach((ck, k) => {
    if (k > 0) d = exDiff(d, x);
    applied.push(exMul(ck, d));
  });
  const residual = exSub(exAdd(...applied), exAdd(...group.terms));
  // Without the exponential: a polynomial in x, cos(v) and sin(v)
  const flat = exReplace(
    exExpand(exMul(exExpand(residual), exExp(exNeg(group.u)))),
    new Map([
      [exFn('cos', group.v).key, exSym('~c')],
      [exFn('sin', group.v).key, exSym('~s')],
    ])
  );
  const equations: Ex[] = [];
  for (const cx of exPolyCoeffs(flat, x) ?? [exSym(x)]) {
    for (const cc of exPolyCoeffs(cx, '~c', 1) ?? [exSym(x)]) {
      for (const cs of exPolyCoeffs(cc, '~s', 1) ?? [exSym(x)]) equations.push(cs);
    }
  }
  if (equations.some((e) => exHas(e, x))) return null;
  const values = exSolveLinear(equations, unknowns);
  if (values === null) return null;
  const table = new Map(unknowns.map((name, i) => [name, values[i]]));
  return exMul(
    exAdd(
      ...parts.map((t, i) => exMul(table.get(unknowns[i]) ?? EX_ZERO, exDiv(t, exSym(unknowns[i]))))
    ),
    E
  );
}

function divide(p: readonly Ex[], q: readonly Ex[]): { quotient: Ex[]; remainder: Ex[] } {
  const rest = [...p];
  const quotient: Ex[] = new Array<Ex>(p.length - q.length + 1);
  for (let i = quotient.length - 1; i >= 0; i--) {
    const c = exDiv(rest[i + q.length - 1], q[q.length - 1]);
    quotient[i] = c;
    q.forEach((v, j) => (rest[i + j] = exExpand(exSub(rest[i + j], exMul(c, v)))));
  }
  return { quotient, remainder: rest.slice(0, q.length - 1) };
}

/** Determinant by cofactors, for the small matrices of this module. */
export function smallDeterminant(m: readonly (readonly Ex[])[]): Ex {
  if (m.length === 1) return m[0][0];
  return exAdd(
    ...m[0].map((c, j) =>
      exMul(
        j % 2 === 0 ? c : exNeg(c),
        smallDeterminant(m.slice(1).map((r) => r.filter((_, k) => k !== j)))
      )
    )
  );
}

/** Variation of the constants: `y = Σ y_i ∫ W_i g/(a_n W)`. */
function variation(ode: LinearOde, g: Ex, basis: readonly Ex[], x: string): Ex | null {
  const n = basis.length;
  const rows: Ex[][] = [];
  let d = [...basis];
  for (let k = 0; k < n; k++) {
    rows.push(d);
    d = d.map((e) => exDiff(e, x));
  }
  const tidy = (e: Ex): Ex => trigSimplify(exSimplify(exCancel(exExpand(e))));
  const W = tidy(smallDeterminant(rows));
  if (exIsZero(W)) return null;
  const parts: Ex[] = [];
  for (let i = 0; i < n; i++) {
    const minor =
      n === 1
        ? EX_ONE
        : smallDeterminant(rows.slice(0, -1).map((r) => r.filter((_, j) => j !== i)));
    const sign = (n - 1 + i) % 2 === 0 ? EX_ONE : EX_NEG_ONE;
    const integrand = tidy(exDiv(exMul(sign, minor, g), exMul(ode.a[n], W)));
    const F = antiderivative(integrand, x);
    if (F === null) return null;
    parts.push(exMul(basis[i], F));
  }
  return trigSimplify(exSimplify(exExpand(exAdd(...parts))));
}
