/**
 * Exact solutions of ordinary differential equations (Wolfram `DSolve`).
 *
 * @packageDocumentation
 */

import {
  SX_I,
  SX_ONE,
  SX_TWO,
  SX_ZERO,
  type Sx,
  SxDomainError,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxHasLeadingMinus,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSubstitute,
  sxSym,
} from '../exact-expression/sx.js';
import {
  differentiateSx,
  evaluateSx,
  parseSx,
  printSx,
  sxIsZero,
  sxValueAt,
} from '../exact-expression/sx-text.js';
import {
  sxCancel,
  sxCoefficients,
  sxNumerDenom,
  sxSimplify,
} from '../exact-expression/sx-rational.js';
import { NoExactSolutionError, solveEquation } from '../equation-solving/exact-solve.js';
import { solveSystem } from '../equation-solving/exact-system.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import {
  type ExactPair,
  type ExponentialTerm,
  exponentialTermsSx,
  integrateSx,
  pairAdd,
  pairInverse,
  pairMultiply,
  readExponentialTerms,
} from './exact-integrate.js';
import { derivativeName, type OdeProblem, readOdeProblem } from './ode-text.js';

/** The result of {@link DSolve}. */
export interface DSolveResult {
  /** One record per solution: the expression of each unknown function. */
  readonly solutions: ReadonlyArray<Readonly<Record<string, string>>>;
  /**
   * Relations `F(x, y) = C1` as text, for first-order equations whose solution cannot be written
   * as `y = f(x)`. Then `solutions` is empty.
   */
  readonly implicit: readonly string[];
  /** The names of the free constants that remain. */
  readonly constants: readonly string[];
  /** The order of the equation, or of the system written with first derivatives. */
  readonly order: number;
  /** The method, such as `'separable'` or `'constant-coefficients'`. */
  readonly method: string;
}

const constant = (k: number): Sx => sxSym(`C${k}`);

const cannot = (why: string): RangeError => new RangeError(`DSolve: ${why}`);

const needIntegral = (e: Sx, x: string): Sx => {
  const F = integrateSx(sxSimplify(e), x);
  if (F === null) throw cannot(`the integral of ${printSx(sxSimplify(e))} has no closed form here`);
  return F;
};

interface General {
  /** Explicit solutions with the constants `C1, C2, ...`. */
  readonly explicit: Sx[];
  /** Relations that equal `C1`, in the symbols x and y. */
  readonly implicit: Sx[];
  readonly method: string;
}

// ---------------------------------------------------------------------------
// Linear equations
// ---------------------------------------------------------------------------

/** One solution `x^k*exp(rate*x)` (real or imaginary part) of an equation with constant coefficients. */
interface Mode {
  readonly k: number;
  readonly rate: ExactPair;
  readonly part: 're' | 'im';
}

const splitComplex = (e: Sx): ExactPair | null => {
  const c = sxCoefficients(sxExpand(e), 'i');
  if (c === null || c.length > 2) return null;
  return { re: sxSimplify(c[0]), im: sxSimplify(c[1] ?? SX_ZERO) };
};

/**
 * Simplify `sqrt(-u)` to `i*sqrt(u)` and `sqrt(a^2)` to `a` in a characteristic root. The roots
 * come in pairs with both signs of a square root, so the set of solutions does not change.
 */
export function plainRoots(e: Sx): Sx {
  const n = sxMapChildren(e, plainRoots);
  const half = n.kind === 'pow' ? sxRational(n.exp) : null;
  if (n.kind !== 'pow' || half === null || half.den !== 2n || isNumber(n.base)) return n;
  if (sxHasLeadingMinus(n.base)) {
    if (half.num !== 1n && half.num !== -1n) return n;
    const root = plainRoots(sxPow(sxNeg(n.base), n.exp));
    return sxMul(half.num === 1n ? SX_I : sxNeg(SX_I), root);
  }
  const factors = n.base.kind === 'mul' ? n.base.factors : [n.base];
  return sxMul(
    ...factors.map((f) =>
      f.kind === 'pow' && f.exp.key === SX_TWO.key
        ? sxPow(f.base, sxNum(half.num))
        : sxPow(f, n.exp)
    )
  );
}

const isNumber = (e: Sx): boolean => sxFreeSymbols(e).size === 0;

/** The modes of `sum a_k y^(k) = 0`. */
function modesOf(a: readonly Sx[]): Mode[] {
  const found = polynomialRadicals(a);
  if (found.unresolved.length > 0) {
    throw cannot('the characteristic polynomial has roots without a radical form');
  }
  const modes: Mode[] = [];
  for (const { value, mult } of found.roots) {
    const rate = splitComplex(plainRoots(value));
    if (rate === null) throw cannot('a characteristic root cannot be split into real parts');
    let wave = !sxIsZero(rate.im);
    if (wave) {
      // One root of each conjugate pair is used.
      try {
        const v = evaluateSx(rate.im);
        if (Math.abs(v.re) < 1e-12 * Math.max(1, v.m)) wave = false;
        else if (v.re < 0) continue;
      } catch {
        if (printSx(rate.im).startsWith('-')) continue;
      }
    }
    for (let k = 0; k < mult; k++) {
      if (!wave) modes.push({ k, rate: { re: rate.re, im: SX_ZERO }, part: 're' });
      else modes.push({ k, rate, part: 're' }, { k, rate, part: 'im' });
    }
  }
  return modes;
}

function modeSx(m: Mode, x: string): Sx {
  const v = sxSym(x);
  const angle = sxMul(m.rate.im, v);
  return sxMul(
    sxPow(v, sxNum(m.k)),
    sxCall('exp', sxMul(m.rate.re, v)),
    sxIsZero(m.rate.im) ? SX_ONE : sxCall(m.part === 're' ? 'cos' : 'sin', angle)
  );
}

/** A particular solution for a sum of exponential terms: solve for the coefficients of `x^k`. */
function particularFromTerms(a: readonly Sx[], terms: readonly ExponentialTerm[], x: string): Sx {
  const zero: ExactPair = { re: SX_ZERO, im: SX_ZERO };
  const out = terms.map(({ rate, poly }): ExponentialTerm => {
    // L(Q*exp(r*x)) = exp(r*x)*sum p^(k)(r)/k! * Q^(k).
    const taylor: ExactPair[] = [];
    let c: ExactPair[] = a.map((v) => ({ re: v, im: SX_ZERO }));
    for (let k = 0; k < a.length; k++) {
      let value = zero;
      for (let j = c.length - 1; j >= 0; j--) value = pairAdd(pairMultiply(value, rate), c[j]);
      taylor.push({ re: sxCancel(sxExpand(value.re)), im: sxCancel(sxExpand(value.im)) });
      c = c.slice(1).map((v, j) => pairMultiply(v, { re: sxNum(j + 1, k + 1), im: SX_ZERO }));
    }
    const s = taylor.findIndex((t) => !sxIsZero(t.re) || !sxIsZero(t.im));
    const inverse = pairInverse(taylor[s]);
    const q: ExactPair[] = Array.from({ length: poly.length + s }, () => zero);
    for (let j = poly.length - 1; j >= 0; j--) {
      // The coefficient of x^j on both sides determines q[j + s].
      let rest = poly[j];
      for (let k = s + 1; k < taylor.length; k++) {
        if (j + k >= q.length) break;
        let falling = 1;
        for (let m = 0; m < k; m++) falling *= j + k - m;
        const term = pairMultiply(pairMultiply(taylor[k], q[j + k]), {
          re: sxNum(-falling),
          im: SX_ZERO,
        });
        rest = pairAdd(rest, term);
      }
      let falling = 1;
      for (let m = 0; m < s; m++) falling *= j + s - m;
      const value = pairMultiply(pairMultiply(rest, inverse), {
        re: sxNum(1, falling),
        im: SX_ZERO,
      });
      q[j + s] = { re: sxSimplify(value.re), im: sxSimplify(value.im) };
    }
    return { rate, poly: q };
  });
  return exponentialTermsSx(out, x);
}

function determinant(M: ReadonlyArray<readonly Sx[]>): Sx {
  if (M.length === 1) return M[0][0];
  return sxAdd(
    ...M[0].map((v, j) =>
      sxMul(
        sxNum(j % 2 === 0 ? 1 : -1),
        v,
        determinant(M.slice(1).map((r) => r.filter((_, i) => i !== j)))
      )
    )
  );
}

/** A particular solution of `y^(n) + ... = g` from the homogeneous solutions. */
function variationOfParameters(basis: readonly Sx[], g: Sx, x: string): Sx {
  const n = basis.length;
  const rows: Sx[][] = [[...basis]];
  for (let k = 1; k < n; k++) rows.push(rows[k - 1].map((e) => differentiateSx(e, x)));
  const W = trigSimplify(determinant(rows));
  return sxAdd(
    ...basis.map((y, i) => {
      const own = rows.map((r, k) =>
        r.map((v, j) => (j === i ? (k === n - 1 ? SX_ONE : SX_ZERO) : v))
      );
      const slope = sxDiv(sxMul(trigSimplify(determinant(own)), g), W);
      return sxMul(y, needIntegral(slope, x));
    })
  );
}

/** Join squares of sines and cosines of one argument in an expanded sum. */
function trigSimplify(e: Sx): Sx {
  const swap = (n: Sx): Sx => {
    if (
      n.kind === 'pow' &&
      n.exp.key === SX_TWO.key &&
      n.base.kind === 'call' &&
      n.base.fn === 'sin'
    ) {
      return sxSub(SX_ONE, sxPow(sxCall('cos', n.base.args[0]), SX_TWO));
    }
    return sxMapChildren(n, swap);
  };
  const plain = sxSimplify(e);
  const other = sxSimplify(sxExpand(swap(sxExpand(e))));
  return printSx(other).length < printSx(plain).length ? other : plain;
}

/** Solve `sum a_k(x) y^(k) = g(x)`. */
function solveLinearOde(a: readonly Sx[], g: Sx, x: string): General {
  const n = a.length - 1;
  const v = sxSym(x);
  const lead = a[n];
  const combine = (basis: readonly Sx[]): Sx =>
    sxAdd(...basis.map((y, k) => sxMul(constant(k + 1), y)));
  const finish = (
    basis: readonly Sx[],
    method: string,
    terms?: readonly ExponentialTerm[],
    scaled?: readonly Sx[]
  ): General => {
    const own = basis.map(sxSimplify);
    let extra: Sx = SX_ZERO;
    if (!sxIsZero(g)) {
      extra =
        terms !== undefined && scaled !== undefined
          ? particularFromTerms(scaled, terms, x)
          : variationOfParameters(own, sxDiv(g, lead), x);
      extra = reduceParticular(extra);
    }
    return { explicit: [sxAdd(combine(own), extra)], implicit: [], method };
  };
  const ratios = a.map((c) => sxSimplify(sxDiv(c, lead)));
  if (ratios.every((c) => !sxHas(c, x))) {
    const basis = modesOf(ratios).map((m) => modeSx(m, x));
    const terms = readExponentialTerms(sxDiv(g, lead), x);
    return finish(basis, 'constant-coefficients', terms ?? undefined, ratios);
  }
  if (n === 1) {
    // y' + p*y = q has the integrating factor exp(P).
    const P = needIntegral(ratios[0], x);
    const factor = sxCall('exp', P);
    const inverse = sxCall('exp', sxNeg(P));
    const Q = sxIsZero(g) ? SX_ZERO : needIntegral(sxDiv(sxMul(factor, g), lead), x);
    return {
      explicit: [sxAdd(sxMul(constant(1), sxSimplify(inverse)), sxSimplify(sxMul(inverse, Q)))],
      implicit: [],
      method: 'linear-first-order',
    };
  }
  // Cauchy-Euler: a_k = c_k*x^k. With x = exp(t) the coefficients are constant.
  const euler = ratios.map((c, k) => sxSimplify(sxMul(c, sxPow(v, sxNum(n - k)))));
  if (euler.every((c) => !sxHas(c, x))) {
    // x^k*y^(k) = r*(r-1)*...*(r-k+1)*y for y = x^r.
    let indicial: Sx = SX_ZERO;
    let falling: Sx = SX_ONE;
    const r = sxSym('r_index_');
    euler.forEach((c, k) => {
      indicial = sxAdd(indicial, sxMul(c, falling));
      falling = sxExpand(sxMul(falling, sxSub(r, sxNum(k))));
    });
    const poly = sxCoefficients(sxExpand(indicial), 'r_index_') ?? [];
    const log = sxCall('log', v);
    const basis = modesOf(poly).map((m) => {
      const angle = sxMul(m.rate.im, log);
      return sxMul(
        sxPow(log, sxNum(m.k)),
        sxPow(v, m.rate.re),
        sxIsZero(m.rate.im) ? SX_ONE : sxCall(m.part === 're' ? 'cos' : 'sin', angle)
      );
    });
    return finish(basis, 'cauchy-euler');
  }
  if (sxIsZero(a[0])) {
    // y itself is missing: solve for y' and integrate.
    const inner = solveLinearOde(a.slice(1), g, x);
    const y = sxAdd(needIntegral(inner.explicit[0], x), constant(n));
    return { explicit: [sxExpand(y)], implicit: [], method: 'reduction-of-order' };
  }
  if (n === 2) {
    const special = besselBasis(ratios, x);
    if (special !== null) return finish(special, 'special-functions');
    const guesses = [
      'x',
      'exp(x)',
      'exp(-x)',
      'x^2',
      '1/x',
      'x^3',
      'exp(x^2/2)',
      'exp(-x^2/2)',
      'exp(x^2)',
      'exp(-x^2)',
      'x*exp(x)',
      'x*exp(-x)',
      'x^2 + 1',
      'x^2 - 1',
      'x + 1',
      'x - 1',
      'sin(x)',
      'cos(x)',
      'log(x)',
      'exp(2*x)',
      'exp(-2*x)',
    ];
    for (const text of guesses) {
      const y1 = sxReplaceSymbol(parseSx(text), 'x', v);
      const d1 = differentiateSx(y1, x);
      const left = sxAdd(sxMul(ratios[0], y1), sxMul(ratios[1], d1), differentiateSx(d1, x));
      if (!sxIsZero(sxSimplify(left))) continue;
      // Abel: the second solution is y1 times the integral of exp(-P)/y1^2.
      const P = needIntegral(ratios[1], x);
      const rest = needIntegral(
        sxMul(sxSimplify(sxCall('exp', sxNeg(P))), sxPow(y1, sxNum(-2))),
        x
      );
      return finish([y1, sxSimplify(sxExpand(sxMul(y1, rest)))], 'reduction-of-order');
    }
  }
  throw cannot('no method for this linear equation with variable coefficients');
}

/** Drop common noise from a particular solution: the shorter of the plain and the trig form. */
const reduceParticular = (e: Sx): Sx => trigSimplify(e);

/** Bessel and Airy equations: `y'' + y'/x + (k^2 - n^2/x^2)*y = 0` and `y'' = (a*x + b)*y`. */
function besselBasis(ratios: readonly Sx[], x: string): Sx[] | null {
  const v = sxSym(x);
  const [q, p] = ratios;
  if (sxIsZero(p)) {
    const c = sxCoefficients(sxNeg(q), x);
    if (c === null || c.length !== 2) return null;
    const scale = sxPow(c[1], sxNum(1, 3));
    const u = sxSimplify(sxMul(sxPow(scale, sxNum(-2)), sxNeg(q)));
    return [sxCall('airyAi', u), sxCall('airyBi', u)];
  }
  if (!sxIsZero(sxSub(sxMul(p, v), SX_ONE))) return null;
  const c = sxCoefficients(sxSimplify(sxMul(q, sxPow(v, SX_TWO))), x);
  if (c === null || c.length !== 3 || !sxIsZero(c[1])) return null;
  const order = sxPow(sxNeg(c[0]), sxNum(1, 2));
  const negative = c[2].kind === 'num' && c[2].value.num < 0n;
  const arg = sxMul(sxPow(negative ? sxNeg(c[2]) : c[2], sxNum(1, 2)), v);
  const n = sxSimplify(order);
  return negative
    ? [sxCall('besselI', n, arg), sxCall('besselK', n, arg)]
    : [sxCall('besselJ', n, arg), sxCall('besselY', n, arg)];
}

// ---------------------------------------------------------------------------
// First-order equations
// ---------------------------------------------------------------------------

const SEPARATION_POINTS = ['0', '1', '2', '1/2', '3'];

const GENERIC = [1.7, 0.6, 2.3, 1.1];

/** Write `f(x, y) = A(x)*B(y)`, or null. */
function separate(f: Sx, x: string, y: string): { A: Sx; B: Sx } | null {
  for (const at of SEPARATION_POINTS) {
    const y0 = parseSx(at);
    const A = sxValueAt(f, y, y0);
    if (A === null || sxIsZero(A)) continue;
    for (const bt of SEPARATION_POINTS) {
      const x0 = parseSx(bt);
      const top = sxValueAt(f, x, x0);
      const scale = sxValueAt(A, x, x0);
      if (top === null || scale === null || sxIsZero(scale)) continue;
      const B = sxSimplify(sxDiv(top, scale));
      if (!sxIsZero(sxSub(f, sxMul(A, B)))) return null;
      return { A: sxSimplify(A), B };
    }
  }
  return null;
}

/** Solve `relation(x, y) = C1` for `y`; an empty list when no closed form exists. */
function explicitForms(relation: Sx, y: string): Sx[] {
  const target = sxSub(relation, constant(1));
  try {
    const found = solveEquation(target, y);
    if (found.unresolved.length > 0) return [];
    // A periodic solution set belongs to one family of curves; the principal value is kept.
    return [...found.roots, ...found.families.slice(0, 1).map((f) => f.base)].map(sxSimplify);
  } catch (error) {
    if (error instanceof NoExactSolutionError || error instanceof RangeError) return [];
    throw error;
  }
}

/** `G(y) - H(x) = C1` for a separable equation, in a form without logarithms when possible. */
function separableRelation(A: Sx, B: Sx, x: string, y: string): Sx {
  const G = needIntegral(sxPow(B, sxNum(-1)), y);
  const H = needIntegral(A, x);
  return sxSub(G, H);
}

/** Use `C1` for `2*C1` when every `C1` of the expression has that factor. */
function scaleConstant(e: Sx): Sx {
  const mark = sxSym('scaled_c_');
  const factors = new Set<string>();
  const swap = (n: Sx): Sx => {
    if (n.kind === 'mul' && n.factors.length === 2 && n.factors[1].key === constant(1).key) {
      if (n.factors[0].kind === 'num') {
        factors.add(n.factors[0].key);
        return mark;
      }
    }
    return sxMapChildren(n, swap);
  };
  const out = swap(e);
  return factors.size === 1 && !sxHas(out, 'C1')
    ? sxReplaceSymbol(out, 'scaled_c_', constant(1))
    : e;
}

/** Use `C1` for any constant that a solution step has turned into `exp(k*C1)` or similar. */
function tidyConstant(e: Sx, x: string): Sx {
  const c = constant(1);
  let inner: Sx | null = null;
  const look = (n: Sx): void => {
    if (inner !== null || !sxHas(n, 'C1')) return;
    if (n.kind === 'call' && n.fn === 'exp' && !sxHas(n, x)) {
      inner = n;
      return;
    }
    if (n.kind === 'call' && n.fn === 'exp') {
      const parts = n.args[0].kind === 'add' ? n.args[0].terms : [n.args[0]];
      const own = parts.filter((t) => sxHas(t, 'C1'));
      if (own.length === 1 && !sxHas(own[0], x)) {
        inner = sxCall('exp', own[0]);
        return;
      }
    }
    sxMapChildren(n, (k) => {
      look(k);
      return k;
    });
  };
  look(e);
  if (inner === null) return scaleConstant(e);
  const mark = sxSym('exp_c_');
  const own = inner as Sx;
  const swap = (n: Sx): Sx => {
    if (n.kind === 'call' && n.fn === 'exp' && own.kind === 'call' && sxHas(n, 'C1')) {
      const parts = n.args[0].kind === 'add' ? n.args[0].terms : [n.args[0]];
      const mine = parts.filter((t) => sxHas(t, 'C1'));
      const r = sxSimplify(sxDiv(sxAdd(...mine), own.args[0]));
      if (r.kind === 'num') {
        return sxMul(
          sxPow(mark, r),
          sxCall('exp', sxAdd(...parts.filter((t) => !mine.includes(t))))
        );
      }
    }
    return sxMapChildren(n, swap);
  };
  const out = swap(e);
  return sxHas(out, 'C1') ? scaleConstant(e) : sxReplaceSymbol(out, 'exp_c_', c);
}

/** Methods for `y' = f(x, y)`. `M + N*y' = 0` is the same equation before the division. */
function solveFirstOrder(f: Sx, M: Sx, N: Sx, x: string, y: string): General {
  const X = sxSym(x);
  const Y = sxSym(y);
  const relation = (r: Sx, method: string): General => {
    const explicit = explicitForms(r, y);
    return explicit.length > 0
      ? { explicit: explicit.map((e) => tidyConstant(e, x)), implicit: [], method }
      : { explicit: [], implicit: [r], method };
  };
  const failures: string[] = [];
  const attempt = (method: string, run: () => Sx | null): General | null => {
    try {
      const r = run();
      return r === null ? null : relation(r, method);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      failures.push(error.message.replace(/^DSolve: /, ''));
      return null;
    }
  };
  const separable = attempt('separable', () => {
    const s = separate(f, x, y);
    return s === null ? null : separableRelation(s.A, s.B, x, y);
  });
  if (separable !== null) return separable;
  // Bernoulli: y' = P(x)*y + Q(x)*y^n, with v = y^(1 - n).
  const wide = sxExpand(f);
  if (wide.kind === 'add') {
    let P: Sx = SX_ZERO;
    let Q: Sx = SX_ZERO;
    let power: Sx | null = null;
    const fits = wide.terms.every((t) => {
      const factors = t.kind === 'mul' ? t.factors : [t];
      const own = factors.find((v) => sxHas(v, y));
      if (own === undefined) return false;
      const n =
        own.kind === 'sym' ? SX_ONE : own.kind === 'pow' && own.base.key === Y.key ? own.exp : null;
      const rest = sxDiv(t, own);
      if (n === null || sxHas(n, x) || sxHas(rest, y)) return false;
      if (n.key === SX_ONE.key) P = sxAdd(P, rest);
      else if (power === null || power.key === n.key) {
        power = n;
        Q = sxAdd(Q, rest);
      } else return false;
      return true;
    });
    if (fits && power !== null) {
      const up = sxSub(SX_ONE, power);
      const inner = solveLinearOde([sxMul(sxNum(-1), up, P), SX_ONE], sxMul(up, Q), x).explicit[0];
      const roots = solveEquation(sxSub(sxPow(Y, up), sxSym('v_inner_')), y).roots;
      const base = roots.length > 0 ? roots : [sxPow(sxSym('v_inner_'), sxPow(up, sxNum(-1)))];
      return {
        explicit: base
          .filter((e) => !sxHas(e, 'i'))
          .map((e) => sxSimplify(sxReplaceSymbol(e, 'v_inner_', inner))),
        implicit: [],
        method: 'bernoulli',
      };
    }
  }
  // Homogeneous: f(x, v*x) does not depend on x.
  const homogeneous = attempt('homogeneous', () => {
    const v = sxSym('v_ratio_', true);
    const x1 = sxSym(x, true);
    const F = sxSimplify(
      sxSubstitute(
        f,
        new Map([
          [y, sxMul(v, x1)],
          [x, x1],
        ])
      )
    );
    const G = sxHas(F, x) ? sxSimplify(sxExpand(F)) : F;
    if (sxHas(G, x)) return null;
    const own = sxSub(sxReplaceSymbol(G, 'v_ratio_', sxSym('v_ratio_')), sxSym('v_ratio_'));
    const left = needIntegral(sxPow(own, sxNum(-1)), 'v_ratio_');
    return sxSub(sxReplaceSymbol(left, 'v_ratio_', sxDiv(Y, X)), sxCall('log', X));
  });
  if (homogeneous !== null) return homogeneous;
  const exact = attempt('exact', () => {
    const My = differentiateSx(M, y);
    const Nx = differentiateSx(N, x);
    const gap = sxSimplify(sxSub(My, Nx));
    let factor: Sx = SX_ONE;
    if (!sxIsZero(gap)) {
      const byX = sxSimplify(sxDiv(gap, N));
      const byY = sxSimplify(sxDiv(sxNeg(gap), M));
      if (!sxHas(byX, y)) factor = sxSimplify(sxCall('exp', needIntegral(byX, x)));
      else if (!sxHas(byY, x)) factor = sxSimplify(sxCall('exp', needIntegral(byY, y)));
      else return null;
    }
    const m = sxExpand(sxMul(factor, M));
    const n = sxExpand(sxMul(factor, N));
    const part = needIntegral(m, x);
    const rest = sxSimplify(sxExpand(sxSub(n, differentiateSx(part, y))));
    if (sxHas(rest, x)) return null;
    return sxAdd(part, sxIsZero(rest) ? SX_ZERO : needIntegral(rest, y));
  });
  if (exact !== null) return exact;
  // y' = F(y + r*x): with u = y + r*x, u' = F(u) + r.
  const shifted = attempt('linear-substitution', () => {
    const fy = differentiateSx(f, y);
    if (sxIsZero(fy)) return null;
    const r = sxSimplify(sxDiv(differentiateSx(f, x), fy));
    if (sxHas(r, x) || sxHas(r, y)) return null;
    const u = sxSym('u_shift_');
    const F = sxSimplify(sxExpand(sxReplaceSymbol(f, y, sxSub(u, sxMul(r, X)))));
    if (sxHas(F, x)) return null;
    const left = needIntegral(sxPow(sxAdd(F, r), sxNum(-1)), 'u_shift_');
    return sxSub(sxReplaceSymbol(left, 'u_shift_', sxAdd(Y, sxMul(r, X))), X);
  });
  if (shifted !== null) return shifted;
  throw cannot(failures[0] ?? 'no method for this first-order equation');
}

// ---------------------------------------------------------------------------
// One equation
// ---------------------------------------------------------------------------

/** Rename the constants of an inner solution before a further integration adds one. */
function generalSolution(problem: OdeProblem): General {
  const [y] = problem.names;
  const x = problem.variable;
  const n = problem.orders[0];
  const e = sxSimplify(problem.equations[0]);
  if (n === 0) throw cannot('the equation holds no derivative');
  const names = Array.from({ length: n + 1 }, (_, k) => derivativeName(y, k));
  // Linear in y and its derivatives?
  let rest: Sx | null = e;
  const a: Sx[] = [];
  for (const d of names) {
    const c: Sx[] | null = rest === null ? null : sxCoefficients(rest, d);
    if (c === null || c.length > 2 || (c.length === 2 && names.some((v) => sxHas(c[1], v)))) {
      rest = null;
      break;
    }
    a.push(c[1] ?? SX_ZERO);
    rest = c[0];
  }
  if (rest !== null) return solveLinearOde(a, sxNeg(rest), x);
  const top = names[n];
  const slopes = ((): Sx[] => {
    const found = solveEquation(e, top);
    if (found.families.length > 0 || found.unresolved.length > 0 || found.roots.length === 0) {
      throw cannot('the equation cannot be solved for the highest derivative');
    }
    return [...found.roots];
  })();
  const c = sxCoefficients(sxNumerDenom(e).num, top);
  const merge = (list: readonly General[]): General => ({
    explicit: list.flatMap((g) => g.explicit),
    implicit: list.flatMap((g) => g.implicit),
    method: list[0].method,
  });
  const plainY = names[0];
  if (n === 1) {
    return merge(
      slopes.map((f) => {
        const own = c !== null && c.length === 2;
        const g = solveFirstOrder(f, own ? c[0] : sxNeg(f), own ? c[1] : SX_ONE, x, plainY);
        return { ...g, implicit: g.implicit.map((r) => sxReplaceSymbol(r, plainY, sxSym(y))) };
      })
    );
  }
  if (n === 2 && slopes.every((f) => !sxHas(f, plainY))) {
    // y is missing: p = y' solves a first-order equation.
    return merge(
      slopes.map((f) => {
        const p = 'p_slope_';
        const own = sxReplaceSymbol(f, names[1], sxSym(p));
        const inner = solveFirstOrder(own, sxNeg(own), SX_ONE, x, p);
        if (inner.explicit.length === 0)
          throw cannot("the equation for y' has no explicit solution");
        return {
          explicit: inner.explicit.map((q) => sxAdd(needIntegral(q, x), constant(2))),
          implicit: [],
          method: 'reduction-of-order',
        };
      })
    );
  }
  if (n === 2 && slopes.every((f) => !sxHas(f, x))) {
    // x is missing: with p(y) = y', p*dp/dy = f(y, p).
    return merge(
      slopes.map((f) => {
        const p = 'p_slope_';
        const own = sxDiv(sxReplaceSymbol(f, names[1], sxSym(p)), sxSym(p));
        const inner = solveFirstOrder(sxSimplify(own), sxNeg(own), SX_ONE, plainY, p);
        const solved = inner.explicit.flatMap((q) => {
          const G = integrateSx(sxSimplify(sxPow(q, sxNum(-1))), plainY);
          if (G === null) return [];
          const r = sxSub(G, sxAdd(sxSym(x), constant(2)));
          const roots = solveEquation(r, plainY);
          return [...roots.roots, ...roots.families.slice(0, 1).map((t) => t.base)];
        });
        if (solved.length === 0) throw cannot('the second integration has no closed form');
        return { explicit: solved.map(sxSimplify), implicit: [], method: 'autonomous' };
      })
    );
  }
  throw cannot(`no method for this nonlinear equation of order ${n}`);
}

// ---------------------------------------------------------------------------
// Linear systems
// ---------------------------------------------------------------------------

type Matrix = Sx[][];

const multiply = (A: Matrix, B: Matrix): Matrix =>
  A.map((row) => B[0].map((_, j) => sxExpand(sxAdd(...row.map((v, k) => sxMul(v, B[k][j]))))));

/** `exp(A*t)` by Putzer's method; the entries are real for a real matrix. */
function matrixExponential(A: Matrix, t: string): Matrix {
  const n = A.length;
  const s = sxSym('s_char_');
  const poly =
    sxCoefficients(
      sxExpand(
        determinant(A.map((row, i) => row.map((v, j) => (i === j ? sxSub(s, v) : sxNeg(v)))))
      ),
      's_char_'
    ) ?? [];
  const found = polynomialRadicals(poly);
  if (found.unresolved.length > 0) throw cannot('the eigenvalues have no radical form');
  const values = found.roots.flatMap((r) => Array.from({ length: r.mult }, () => r.value));
  const rates = values.map((v) => {
    const p = splitComplex(v);
    if (p === null) throw cannot('an eigenvalue cannot be split into real parts');
    return p;
  });
  // r_1' = l_1*r_1, r_k' = l_k*r_k + r_(k-1). Each r_k is a sum of polynomials times exponentials.
  type Piece = { rate: number; poly: ExactPair[] };
  const same = (i: number, j: number): boolean =>
    i === j ||
    (sxIsZero(sxSub(rates[i].re, rates[j].re)) && sxIsZero(sxSub(rates[i].im, rates[j].im)));
  const zero: ExactPair = { re: SX_ZERO, im: SX_ZERO };
  const minus: ExactPair = { re: sxNum(-1), im: SX_ZERO };
  let r: Piece[] = [{ rate: 0, poly: [{ re: SX_ONE, im: SX_ZERO }] }];
  let P: ExactPair[][] = A.map((_, i) =>
    A.map((__, j) => (i === j ? { re: SX_ONE, im: SX_ZERO } : zero))
  );
  const out: Sx[][] = A.map(() => A.map(() => SX_ZERO));
  const v = sxSym(t);
  for (let k = 0; ; k++) {
    // Add r_k * P_(k-1), the real part only: the imaginary parts cancel in the sum.
    for (const { rate, poly: q } of r) {
      const angle = sxMul(rates[rate].im, v);
      const size = sxCall('exp', sxMul(rates[rate].re, v));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          for (let m = 0; m < q.length; m++) {
            const c = pairMultiply(q[m], P[i][j]);
            const wave = sxSub(
              sxMul(sxSimplify(sxExpand(c.re)), sxCall('cos', angle)),
              sxMul(sxSimplify(sxExpand(c.im)), sxCall('sin', angle))
            );
            out[i][j] = sxAdd(out[i][j], sxExpand(sxMul(sxPow(v, sxNum(m)), size, wave)));
          }
        }
      }
    }
    if (k === n - 1) break;
    P = P.map((row, i) =>
      row.map((_, j) => {
        let sum = pairMultiply(pairMultiply(P[i][j], rates[k]), minus);
        for (let m = 0; m < n; m++)
          sum = pairAdd(sum, pairMultiply(P[i][m], { re: A[m][j], im: SX_ZERO }));
        return { re: sxExpand(sum.re), im: sxExpand(sum.im) };
      })
    );
    // Solve r' = l*r + old with r(0) = 0.
    const l = k + 1;
    const next: Piece[] = [];
    let start = zero;
    for (const { rate, poly: q } of r) {
      if (same(rate, l)) {
        next.push({
          rate,
          poly: [zero, ...q.map((c, m) => pairMultiply(c, { re: sxNum(1, m + 1), im: SX_ZERO }))],
        });
        continue;
      }
      const d: ExactPair = {
        re: sxExpand(sxSub(rates[rate].re, rates[l].re)),
        im: sxExpand(sxSub(rates[rate].im, rates[l].im)),
      };
      const inverse = pairInverse(d);
      const u: ExactPair[] = [];
      for (let m = q.length - 1; m >= 0; m--) {
        const up = u[m + 1];
        const rest =
          up === undefined
            ? q[m]
            : pairAdd(q[m], pairMultiply(up, { re: sxNum(-(m + 1)), im: SX_ZERO }));
        const value = pairMultiply(rest, inverse);
        u[m] = { re: sxSimplify(sxExpand(value.re)), im: sxSimplify(sxExpand(value.im)) };
      }
      next.push({ rate, poly: u });
      start = pairAdd(start, pairMultiply(u[0], minus));
    }
    const own = next.find((p) => p.rate === l);
    if (own === undefined) next.push({ rate: l, poly: [start] });
    else own.poly[0] = pairAdd(own.poly[0], start);
    r = next;
  }
  return out.map((row) => row.map(sxSimplify));
}

/** Solve a linear system with constant coefficients; higher orders become first-order rows. */
function solveOdeSystem(problem: OdeProblem): { values: Map<string, Sx>; count: number } {
  const { names, variable: t, orders, equations } = problem;
  if (equations.length !== names.length) {
    throw cannot(`${names.length} functions need ${names.length} equations`);
  }
  if (orders.some((n) => n === 0)) throw cannot('a function appears without its derivative');
  const tops = names.map((y, j) => derivativeName(y, orders[j]));
  const found = solveSystem(equations, tops);
  if (found.length !== 1 || found[0].size !== names.length) {
    throw cannot('the system cannot be solved for the highest derivatives');
  }
  const states: string[] = names.flatMap((y, j) =>
    Array.from({ length: orders[j] }, (_, k) => derivativeName(y, k))
  );
  const slopes = names.flatMap((y, j) =>
    Array.from({ length: orders[j] }, (_, k) =>
      k + 1 < orders[j] ? sxSym(derivativeName(y, k + 1)) : (found[0].get(tops[j]) ?? SX_ZERO)
    )
  );
  const A: Matrix = [];
  const g: Sx[] = [];
  for (const s of slopes) {
    let rest = sxExpand(s);
    const row: Sx[] = [];
    for (const v of states) {
      const c = sxCoefficients(rest, v);
      if (c === null || c.length > 2) throw cannot('the system is not linear');
      const slope = c[1] ?? SX_ZERO;
      if (sxHas(slope, t) || states.some((w) => sxHas(slope, w))) {
        throw cannot('the system does not have constant coefficients');
      }
      row.push(slope);
      rest = c[0];
    }
    A.push(row);
    g.push(rest);
  }
  const E = matrixExponential(A, t);
  const n = states.length;
  let y: Sx[] = E.map((row) => sxAdd(...row.map((v, k) => sxMul(constant(k + 1), v))));
  if (g.some((v) => !sxIsZero(v))) {
    // y = E(t)*(c + integral of E(-s)*g(s)).
    const back = E.map((row) => row.map((v) => sxReplaceSymbol(v, t, sxNeg(sxSym(t)))));
    const w = multiply(
      back,
      g.map((v) => [v])
    ).map(([v]) => needIntegral(v, t));
    const extra = multiply(
      E,
      w.map((v) => [v])
    );
    y = y.map((v, i) => sxAdd(v, trigSimplify(extra[i][0])));
  }
  const values = new Map<string, Sx>();
  states.forEach((s, i) => values.set(s, y[i]));
  return { values, count: n };
}

// ---------------------------------------------------------------------------
// Conditions and the front door
// ---------------------------------------------------------------------------

const constantsIn = (list: readonly Sx[]): string[] => {
  const names = new Set<string>();
  for (const e of list) {
    for (const s of sxFreeSymbols(e)) if (/^C\d+$/.test(s)) names.add(s);
  }
  return [...names].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
};

/**
 * The values of one constant that repeat with a period, as in `tan(x + C1)`: one member of each
 * family when the period does not change the solution, else null.
 */
function periodicConstant(
  solution: ReadonlyMap<string, Sx>,
  equations: readonly Sx[],
  names: readonly string[]
): Array<ReadonlyMap<string, Sx>> | null {
  if (names.length !== 1 || equations.length !== 1) return null;
  const [C] = names;
  const { roots, families } = solveEquation(equations[0], C);
  const same = families.every(({ base, period }) =>
    [...solution.values()].every((e) =>
      sxIsZero(sxSub(sxReplaceSymbol(e, C, base), sxReplaceSymbol(e, C, sxAdd(base, period))))
    )
  );
  return same ? [...roots, ...families.map((f) => f.base)].map((v) => new Map([[C, v]])) : null;
}

/** Fit the constants of a solution to the conditions. */
function applyConditions(
  problem: OdeProblem,
  solution: ReadonlyMap<string, Sx>
): Array<Map<string, Sx>> {
  if (problem.conditions.length === 0) return [new Map(solution)];
  const x = problem.variable;
  const names = constantsIn([...solution.values()]);
  const equations: Sx[] = [];
  for (const c of problem.conditions) {
    let e = solution.get(c.fn) ?? SX_ZERO;
    for (let k = 0; k < c.order; k++) e = differentiateSx(e, x);
    const at = sxValueAt(e, x, c.at);
    if (at === null) return [];
    equations.push(sxSub(at, c.value));
  }
  let found: Array<ReadonlyMap<string, Sx>>;
  try {
    found = solveSystem(equations, names);
  } catch (error) {
    if (!(error instanceof NoExactSolutionError)) throw error;
    const periodic = periodicConstant(solution, equations, names);
    if (periodic === null) throw cannot(`the constants have no exact form: ${error.message}`);
    found = periodic;
  }
  return found.map(
    (s) =>
      new Map([...solution].map(([f, e]) => [f, trigSimplify(sxSubstitute(e, s))] as [string, Sx]))
  );
}

/** Substitute a solution into the equations at generic points. */
function solves(problem: OdeProblem, solution: ReadonlyMap<string, Sx>): boolean {
  const x = problem.variable;
  const values = new Map<string, Sx>();
  for (const [f, e] of solution) {
    const n = problem.orders[problem.names.indexOf(f)];
    let d = e;
    for (let k = 0; k <= n; k++) {
      values.set(derivativeName(f, k), d);
      if (k < n) d = differentiateSx(d, x);
    }
  }
  return problem.equations.every((equation) => {
    let seen = 0;
    for (const at of GENERIC) {
      try {
        const scope: Record<string, number | { re: number; im: number }> = {};
        let k = 0;
        for (const s of [
          ...sxFreeSymbols(equation),
          ...[...solution.values()].flatMap((e) => [...sxFreeSymbols(e)]),
        ]) {
          if (!values.has(s)) scope[s] ??= 1.13 + 0.291 * ++k;
        }
        scope[x] = at;
        for (const [s, e] of values) scope[s] = evaluateSx(e, scope);
        const v = evaluateSx(equation, scope);
        if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) continue;
        seen++;
        if (Math.hypot(v.re, v.im) > 1e-7 * Math.max(1, v.m)) return false;
      } catch (error) {
        if (!(error instanceof SxDomainError)) throw error;
      }
    }
    return seen > 0;
  });
}

/**
 * Solve ordinary differential equations exactly (Wolfram `DSolve`).
 *
 * Methods: linear equations with constant coefficients of any order whose characteristic roots
 * have a radical form, first-order linear, separable, Bernoulli, homogeneous and exact equations
 * (also with an integrating factor of one variable), `y' = F(a*x + b*y)`, Cauchy-Euler, Bessel
 * and Airy equations, second-order linear equations with one simple known solution, second-order
 * equations without `y` or without `x`, and linear systems with constant coefficients. Every
 * explicit solution is put back into the equation before it is returned.
 *
 * @param equations - Equation, or list of equations and conditions. Derivatives are `y'`, `y''`,
 *   `y'(x)`, `diff(y, x)` or `diff(y(x), x, 2)`; conditions are `y(0) = 1`, `y'(0) = 2`. Other
 *   symbols are parameters.
 * @param functions - The unknown function, `'y'` or `'y(x)'`, or a list for a system
 * @param variable - The independent variable
 * @returns The solutions with the constants `C1, C2, ...`. A solution of a separable equation
 *   with `y' = 0` (a constant that makes the right side zero) can be missing.
 * @throws RangeError when no method applies, or an integral has no closed form here
 *
 * @example
 * DSolve("y'' + y = 0", 'y', 'x').solutions               // => [{ y: 'C1*cos(x) + C2*sin(x)' }]
 * DSolve(["y' = 2*x*y", 'y(0) = 3'], 'y', 'x').solutions  // => [{ y: '3*exp(x^2)' }]
 */
export function DSolve(
  equations: string | readonly string[],
  functions: string | readonly string[],
  variable: string
): DSolveResult {
  const problem = readOdeProblem(equations, functions, variable, 'DSolve');
  const order = problem.orders.reduce((a, b) => a + b, 0);
  if (problem.names.length > 1) {
    const { values } = solveOdeSystem(problem);
    const own = new Map(
      problem.names.map((y) => [y, values.get(derivativeName(y, 0)) ?? SX_ZERO] as [string, Sx])
    );
    if (!solves(problem, own)) throw cannot('the solution of the system failed its check');
    return report(problem, applyConditions(problem, own), [], order, 'constant-coefficients');
  }
  if (problem.equations.length !== 1) throw cannot('one function needs one equation');
  let general: General;
  try {
    general = generalSolution(problem);
  } catch (error) {
    if (!(error instanceof NoExactSolutionError)) throw error;
    throw cannot(error.message);
  }
  const [y] = problem.names;
  const good = general.explicit
    .map((e) => new Map([[y, e]]))
    .filter((s) => solves(problem, s))
    .filter((s, i, list) => !list.slice(0, i).some((t) => sameFamily(t.get(y), s.get(y))))
    .flatMap((s) => applyConditions(problem, s))
    .filter((s, i, list) => !list.slice(0, i).some((t) => sameFamily(t.get(y), s.get(y))));
  const implicit = general.implicit.map((r) => implicitText(problem, r));
  if (good.length === 0 && implicit.length === 0) {
    throw cannot(
      problem.conditions.length > 0
        ? 'no solution of the equation meets the conditions'
        : 'a solution was found but failed its check'
    );
  }
  return report(problem, good, implicit, order, general.method);
}

/** True when two solutions are equal, also after a change of the sign of `C1`. */
function sameFamily(a: Sx | undefined, b: Sx | undefined): boolean {
  if (a === undefined || b === undefined) return false;
  const turned = sxHas(b, 'C1') ? sxReplaceSymbol(b, 'C1', sxNeg(constant(1))) : b;
  return sxIsZero(sxSub(a, b)) || sxIsZero(sxSub(a, turned));
}

/** `F(x, y) = C1`, or with the value of `C1` from one condition. */
function implicitText(problem: OdeProblem, relation: Sx): string {
  const [y] = problem.names;
  const [c] = problem.conditions;
  let right: Sx = constant(1);
  if (c !== undefined) {
    const at = sxValueAt(sxReplaceSymbol(relation, y, c.value), problem.variable, c.at);
    if (at === null) throw cannot('the condition lies outside the domain of the solution');
    right = sxSimplify(at);
  }
  return `${printSx(sxSimplify(relation))} = ${printSx(right)}`;
}

function report(
  problem: OdeProblem,
  solutions: ReadonlyArray<ReadonlyMap<string, Sx>>,
  implicit: readonly string[],
  order: number,
  method: string
): DSolveResult {
  return {
    solutions: solutions.map((s) =>
      Object.fromEntries(problem.names.map((y) => [y, printSx(s.get(y) ?? SX_ZERO)]))
    ),
    implicit,
    constants:
      implicit.length > 0 && problem.conditions.length === 0
        ? ['C1']
        : constantsIn(solutions.flatMap((s) => [...s.values()])),
    order,
    method,
  };
}
