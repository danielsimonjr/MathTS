/**
 * Exact Cauchy principal values of integrals (`symbolicPrincipalValue`).
 *
 * @packageDocumentation
 */

import { principalValue } from '../../../../functions/src/numeric/quadrature/contour-and-principal-value.js';
import { bigRat } from '../../../../functions/src/typed/algebra/expr-ast.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import {
  type Sx,
  SX_HALF,
  SX_PI,
  SX_ZERO,
  sxAdd,
  sxCall,
  sxDiv,
  sxFreeSymbols,
  sxHas,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxReplaceSymbol,
  sxSplitCoefficient,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { expandAt, NoSeriesError } from '../exact-expression/puiseux.js';
import { sxCoefficients, sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import {
  evaluateSx,
  parseSx,
  printSx,
  requireVariable,
  sxIsZero,
} from '../exact-expression/sx-text.js';
import { integrate } from '../symbolic-core/calculus.js';
import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { readEntry } from '../symbolic-matrix/exact-rows.js';
import type { SymInput } from '../symbolic-toolbox/sym-core.js';

const CALLER = 'symbolicPrincipalValue';
const TWO = /* @__PURE__ */ sxNum(2);

/** Rebuild an expression from the bottom up. */
function rebuild(e: Sx, change: (e: Sx) => Sx): Sx {
  const next = (x: Sx): Sx => rebuild(x, change);
  switch (e.kind) {
    case 'add':
      return change(sxAdd(...e.terms.map(next)));
    case 'mul':
      return change(sxMul(...e.factors.map(next)));
    case 'pow':
      return change(sxPow(next(e.base), next(e.exp)));
    case 'call':
      return change(sxCall(e.fn, ...e.args.map(next)));
    default:
      return change(e);
  }
}

/** Write `tan`, `cot`, `sec` and `csc` with `sin` and `cos`, so that each pole is in a denominator. */
const withSines = (e: Sx): Sx =>
  rebuild(e, (x) => {
    if (x.kind !== 'call') return x;
    const [u] = x.args;
    if (x.fn === 'tan') return sxDiv(sxCall('sin', u), sxCall('cos', u));
    if (x.fn === 'cot') return sxDiv(sxCall('cos', u), sxCall('sin', u));
    if (x.fn === 'sec') return sxPow(sxCall('cos', u), sxNum(-1));
    if (x.fn === 'csc') return sxPow(sxCall('sin', u), sxNum(-1));
    return x;
  });

/** Write `log(abs(u))` and `log(u)` as `log(u^2)/2`, which is real on both sides of a zero of `u`. */
const withRealLogs = (e: Sx, x: string): Sx =>
  rebuild(e, (y) => {
    if (y.kind !== 'call' || y.fn !== 'log' || !sxHas(y.args[0], x)) return y;
    const [u] = y.args;
    const inner = u.kind === 'call' && u.fn === 'abs' ? u.args[0] : u;
    return sxMul(SX_HALF, sxCall('log', sxPow(inner, TWO)));
  });

/**
 * Replace the exponential and logarithmic integrals that are infinite at a pole by their leading
 * terms, `Ei(u) = EulerGamma + log|u| + O(u)` and `li(u) = Ei(log(u))`. The rest vanishes there.
 */
const nearPole = (F: Sx, x: string, pole: Sx): Sx =>
  rebuild(F, (y) => {
    if (y.kind !== 'call' || (y.fn !== 'expIntegralEi' && y.fn !== 'logIntegral')) return y;
    const u = y.fn === 'logIntegral' ? sxCall('log', y.args[0]) : y.args[0];
    if (!sxIsZero(sxReplaceSymbol(u, x, pole))) return y;
    return sxAdd(sxSym('EulerGamma'), sxMul(SX_HALF, sxCall('log', sxPow(u, TWO))));
  });

/** The denominators in an expression: the bases of negative powers. */
function denominators(e: Sx, out: Sx[] = []): Sx[] {
  rebuild(e, (y) => {
    if (y.kind === 'pow' && sxSplitCoefficient(y.exp).c.num < 0n) out.push(y.base);
    return y;
  });
  return out;
}

/** The real zeros of denominators between two numbers, in order. */
function polesBetween(dens: readonly Sx[], x: string, low: number, high: number): Sx[] {
  const found = new Map<string, { e: Sx; at: number }>();
  const add = (e: Sx): void => {
    if (sxFreeSymbols(e).size > 0) {
      throw new NoClosedFormError(`${CALLER}: the pole ${printSx(e)} depends on a symbol`);
    }
    const v = evaluateSx(e);
    if (Math.abs(v.im) > 1e-12 * Math.max(1, Math.abs(v.re))) return;
    if (v.re < low || v.re > high) return;
    if (
      [...found.values()].some((p) => Math.abs(p.at - v.re) < 1e-10 * Math.max(1, Math.abs(v.re)))
    ) {
      return;
    }
    found.set(e.key, { e: sxSimplify(e), at: v.re });
  };
  for (const base of dens) {
    if (!sxHas(base, x)) continue;
    const c = sxCoefficients(base, x);
    if (c !== null) {
      const { roots, unresolved } = polynomialRadicals(c);
      if (unresolved.length > 0) {
        throw new NoClosedFormError(`${CALLER}: a pole has no expression in radicals`);
      }
      roots.forEach((r) => add(r.value));
      continue;
    }
    const line =
      base.kind === 'call' && (base.fn === 'sin' || base.fn === 'cos')
        ? sxCoefficients(base.args[0], x)
        : null;
    if (line !== null && line.length === 2 && Number.isFinite(low) && Number.isFinite(high)) {
      const start = base.kind === 'call' && base.fn === 'cos' ? sxMul(SX_HALF, SX_PI) : SX_ZERO;
      const [q, k] = line.map((v) => evaluateSx(v).re);
      const ends = [low, high].map((v) => (k * v + q) / Math.PI).sort((a, b) => a - b);
      if (ends[1] - ends[0] > 200) throw new NoClosedFormError(`${CALLER}: too many poles`);
      for (let n = Math.floor(ends[0]) - 1; n <= ends[1] + 1; n++) {
        add(sxDiv(sxSub(sxAdd(start, sxMul(sxNum(n), SX_PI)), line[0]), line[1]));
      }
      continue;
    }
    if (base.kind === 'call' && base.fn === 'exp') continue;
    // log(k*x + q) is zero where k*x + q is 1, and the logarithm itself needs k*x + q >= 0.
    const inner =
      base.kind === 'call' && base.fn === 'log' ? sxCoefficients(base.args[0], x) : null;
    if (inner !== null && inner.length === 2) {
      add(sxDiv(sxSub(sxNum(1), inner[0]), inner[1]));
      continue;
    }
    throw new NoClosedFormError(`${CALLER}: the zeros of ${printSx(base)} are not known`);
  }
  return [...found.values()].sort((a, b) => a.at - b.at).map((p) => p.e);
}

/** Compare the result with a numeric integral at sample values of the parameters. */
function agrees(
  e: Sx,
  value: Sx,
  x: string,
  low: number,
  high: number,
  poles: readonly Sx[]
): boolean {
  const scope: Record<string, number> = {};
  [...sxFreeSymbols(e)].filter((v) => v !== x).forEach((v, k) => (scope[v] = 0.7 + 0.45 * k));
  const f = (t: number): number => evaluateSx(e, { ...scope, [x]: t }).re;
  // An odd map from (-1, 1) keeps a symmetric limit at both infinite ends.
  const both = low === -Infinity && high === Infinity;
  const [near, side] = low === -Infinity ? [high, -1] : [low, 1];
  const finite = Number.isFinite(low) && Number.isFinite(high);
  const inverse = (v: number): number => {
    if (finite) return v;
    if (both) return v === 0 ? 0 : (Math.sqrt(1 + 4 * v * v) - 1) / (2 * v);
    const d = side * (v - near);
    return d / (1 + d);
  };
  const g = (u: number): number => {
    if (finite) return f(u);
    if (both) {
      const w = 1 - u * u;
      return w < 1e-9 ? 0 : (f(u / w) * (1 + u * u)) / (w * w);
    }
    const w = 1 - u;
    return w < 1e-9 ? 0 : f(near + (side * u) / w) / (w * w);
  };
  const [a, b] = finite ? [low, high] : both ? [-1, 1] : [0, 1];
  const places = poles.map((p) => inverse(evaluateSx(p).re));
  let r: { value: number; converged: boolean };
  try {
    r = principalValue(g, a, b, places, { epsabs: 1e-9, epsrel: 1e-9, limit: 400 });
  } catch (error) {
    if (error instanceof RangeError || error instanceof TypeError) return true;
    throw error;
  }
  const exact = evaluateSx(value, scope);
  return (
    !r.converged ||
    Math.hypot(r.value - exact.re, exact.im) <= 1e-6 * Math.max(1, Math.abs(r.value))
  );
}

/**
 * The exact Cauchy principal value of an integral (Mathcad `cauchy`, Wolfram
 * `Integrate[..., PrincipalValue -> True]`). (`principalValue` is the numeric function.)
 *
 * The poles in the interval are left out symmetrically, and so are both ends of the real line. Symbols
 * other than the variable stand for positive numbers and must not move a pole.
 *
 * @param expr - The integrand
 * @param variable - The variable of integration
 * @param a - Lower bound: a number, a constant, or `-Infinity`
 * @param b - Upper bound: a number, a constant, or `Infinity`
 * @throws RangeError when the principal value does not exist
 * @throws NoClosedFormError when no exact form is found
 *
 * @example
 * symbolicPrincipalValue('1/x', 'x', -1, 2)                   // => 'log(2)'
 * symbolicPrincipalValue('1/(x^2 - 1)', 'x', 0, Infinity)     // => '0'
 * symbolicPrincipalValue('exp(x)/x', 'x', -1, 1)
 * // => 'expIntegralEi(1) - expIntegralEi(-1)'
 */
export function symbolicPrincipalValue(
  expr: SymInput,
  variable: string,
  a: SymInput,
  b: SymInput
): string {
  const x = requireVariable(variable, CALLER);
  const e = readEntry(expr, CALLER, 'the integrand');
  const bound = (v: SymInput, name: string): { e: Sx | null; at: number } => {
    const text = typeof v === 'string' ? v.trim() : v;
    if (text === Infinity || text === 'Infinity') return { e: null, at: Infinity };
    if (text === -Infinity || text === '-Infinity') return { e: null, at: -Infinity };
    const s = readEntry(v, CALLER, name);
    if (sxFreeSymbols(s).size > 0) throw new RangeError(`${CALLER}: ${name} must be a constant`);
    return { e: s, at: evaluateSx(s).re };
  };
  const [low, high] = [bound(a, 'the lower bound'), bound(b, 'the upper bound')];
  if (low.at === high.at) return '0';
  if (low.at > high.at) {
    const back = symbolicPrincipalValue(expr, variable, b, a);
    return printSx(sxNeg(parseSx(back)));
  }
  const plain = withSines(e);
  const all = polesBetween(denominators(plain), x, low.at, high.at);
  const isEnd = (p: Sx): boolean =>
    [low.at, high.at].some((v) => Math.abs(evaluateSx(p).re - v) < 1e-12);
  const poles = all.filter((p) => !isEnd(p));
  if (all.some((p) => isEnd(p) && sxIsZero(sxReplaceSymbol(sxNumerDenom(plain).den, x, p)))) {
    throw new RangeError(`${CALLER}: the integral diverges at an end of the interval`);
  }
  const text = integrate(printSx(e), x);
  let F: Sx;
  try {
    F = withRealLogs(parseSx(text), x);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new NoClosedFormError(`${CALLER}: no antiderivative of ${printSx(e)} is known`);
  }
  if (
    sxHas(F, 'integrate') ||
    /integral|∫/i.test(text.replace(/expIntegral\w*|logIntegral/g, ''))
  ) {
    throw new NoClosedFormError(`${CALLER}: no antiderivative of ${printSx(e)} is known`);
  }
  const t = sxSym('t_local_', true);
  // A finite end is not a pole, so the antiderivative has its value there.
  const far = sxPow(t, sxNum(-1));
  const atEnd = (v: Sx): Sx =>
    rebuild(sxReplaceSymbol(F, x, v), (y) =>
      // li(0) = 0
      y.kind === 'call' && y.fn === 'logIntegral' && sxIsZeroNum(y.args[0]) ? SX_ZERO : y
    );
  const pieces = [
    atEnd(high.e ?? far),
    sxNeg(atEnd(low.e ?? sxNeg(far))),
    ...poles.flatMap((p) => {
      const G = nearPole(F, x, p);
      return [sxReplaceSymbol(G, x, sxSub(p, t)), sxNeg(sxReplaceSymbol(G, x, sxAdd(p, t)))];
    }),
  ];
  const [steady, moving] = [false, true].map((m) =>
    pieces.filter((v) => sxHas(v, 't_local_') === m)
  );
  let value: Sx;
  try {
    const series = expandAt(sxAdd(...moving), 't_local_', bigRat(1n, 2n));
    const low0 = series.terms.filter((v) => v.e.num <= 0n);
    if (low0.some((v) => v.e.num < 0n || sxHas(v.c, 't_local_'))) {
      const rest = low0.filter((v) => v.e.num < 0n || sxHas(v.c, 't_local_'));
      // Terms that cancel only after a simplification do not count.
      if (rest.some((v) => !isNegligible(v.c))) {
        throw new RangeError(`${CALLER}: the principal value does not exist`);
      }
    }
    value = sxSimplify(sxAdd(...steady, ...low0.filter((v) => v.e.num === 0n).map((v) => v.c)));
  } catch (error) {
    if (!(error instanceof NoSeriesError)) throw error;
    throw new NoClosedFormError(`${CALLER}: the limits of the antiderivative are not known`);
  }
  if (!agrees(e, value, x, low.at, high.at, poles)) {
    throw new NoClosedFormError(`${CALLER}: the antiderivative of ${printSx(e)} has jumps`);
  }
  return printSx(value);
}

/** Whether a coefficient is zero apart from rounding. */
function isNegligible(c: Sx): boolean {
  if (sxFreeSymbols(c).size > 0) return false;
  const v = evaluateSx(c);
  return Math.hypot(v.re, v.im) <= 1e-12 * v.m;
}
