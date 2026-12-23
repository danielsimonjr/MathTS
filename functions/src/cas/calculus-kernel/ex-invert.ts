/**
 * Solution of one equation in one variable in closed form (#1619): `exSolve` inverts the
 * expression step by step, and treats it as a polynomial of degree 2 (or with rational or linear
 * factors) in a common subexpression when the variable occurs more than once.
 *
 * @packageDocumentation
 */
import { denominatorFactors } from '../antiderivative-rules/rational-rule.js';
import {
  exCancel,
  exExpand,
  exNumDen,
  exPolyCoeffs,
  exReplace,
  exSimplify,
  exTransform,
  exValue,
} from './ex-calculus.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  ExUndefinedError,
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
  exSize,
  exSqrt,
  exSub,
  exSym,
  exTerms,
  exWalk,
  type Ex,
} from './ex.js';

/** Deeper nesting than this has no useful closed form. */
const MAX_DEPTH = 12;

/** The inverse functions: the argument values `u` for which `name(u) = y`. */
const INVERSES: Record<string, (y: Ex) => Ex[]> = {
  exp: (y) => [exLog(y)],
  log: (y) => [exExp(y)],
  sin: (y) => [exFn('asin', y), exSub(EX_PI, exFn('asin', y))],
  cos: (y) => [exFn('acos', y), exNeg(exFn('acos', y))],
  tan: (y) => [exFn('atan', y)],
  asin: (y) => [exFn('sin', y)],
  acos: (y) => [exFn('cos', y)],
  atan: (y) => [exFn('tan', y)],
  sinh: (y) => [exFn('asinh', y)],
  cosh: (y) => [exFn('acosh', y), exNeg(exFn('acosh', y))],
  tanh: (y) => [exFn('atanh', y)],
  asinh: (y) => [exFn('sinh', y)],
  acosh: (y) => [exFn('cosh', y)],
  atanh: (y) => [exFn('tanh', y)],
  abs: (y) => [y, exNeg(y)],
  cbrt: (y) => [exPow(y, exRat(3))],
};

/**
 * Closed forms `x` with `e(x) = y`: the principal solutions of periodic functions, both signs of
 * an even root. The list is empty when no rule applies. A solution can fail for parameter values
 * or can belong to another branch; callers check the candidates.
 */
export function exSolve(e: Ex, x: string, y: Ex = EX_ZERO): Ex[] {
  const seen = new Set<string>();
  const out: Ex[] = [];
  let candidates: Ex[];
  try {
    candidates = solve(e, y, x, 0);
  } catch (err) {
    // log(0) or 1/0 on the way: this equation has no finite solution of this form
    if (err instanceof ExUndefinedError) return [];
    throw err;
  }
  for (const s of candidates) {
    const t = exSimplify(s);
    if (exHas(t, x) || seen.has(t.key)) continue;
    seen.add(t.key);
    out.push(t);
  }
  return out;
}

function solve(e: Ex, y: Ex, x: string, depth: number): Ex[] {
  if (depth > MAX_DEPTH || !exHas(e, x)) return [];
  switch (e.k) {
    case 'num':
      return [];
    case 'sym':
      return [y];
    case 'add': {
      const moving = e.args.filter((t) => exHas(t, x));
      const fixed = e.args.filter((t) => !exHas(t, x));
      const rest = exSub(y, exAdd(...fixed));
      if (moving.length === 1) return solve(moving[0], rest, x, depth + 1);
      return solveSum(exAdd(...moving), rest, x, depth);
    }
    case 'mul': {
      const moving = e.args.filter((t) => exHas(t, x));
      const fixed = exMul(...e.args.filter((t) => !exHas(t, x)));
      if (exIs(y, 0)) return moving.flatMap((g) => solve(g, EX_ZERO, x, depth + 1));
      const rest = exDiv(y, fixed);
      if (moving.length === 1) return solve(moving[0], rest, x, depth + 1);
      return solveSum(exMul(...moving), rest, x, depth);
    }
    case 'pow':
      if (!exHas(e.exp, x)) return solvePower(e.base, e.exp, y, x, depth);
      if (!exHas(e.base, x)) return solve(e.exp, exDiv(exLog(y), exLog(e.base)), x, depth + 1);
      return [];
    case 'fn': {
      if (e.args.length !== 1 || !Object.hasOwn(INVERSES, e.name)) return [];
      if (e.name === 'exp' && exIs(y, 0)) return [];
      return INVERSES[e.name](y).flatMap((v) => solve(e.args[0], v, x, depth + 1));
    }
  }
}

function solvePower(base: Ex, p: Ex, y: Ex, x: string, depth: number): Ex[] {
  if (exIs(y, 0)) return p.k === 'num' && p.n < 0n ? [] : solve(base, EX_ZERO, x, depth + 1);
  if (p.k === 'num' && p.n % 2n === 0n) {
    const root = exPow(y, exPow(p, EX_NEG_ONE));
    return [root, exNeg(root)].flatMap((v) => solve(base, v, x, depth + 1));
  }
  const v = exValue(y);
  if (p.k === 'num' && p.d === 1n && v !== null && v < 0) {
    // The real odd root of a negative number
    return solve(base, exNeg(exPow(exNeg(y), exPow(p, EX_NEG_ONE))), x, depth + 1);
  }
  return solve(base, exPow(y, exPow(p, EX_NEG_ONE)), x, depth + 1);
}

/** The variable occurs in more than one term: a polynomial in a common subexpression. */
function solveSum(e: Ex, y: Ex, x: string, depth: number): Ex[] {
  const wave = solveWave(e, y, x, depth);
  if (wave !== null) return wave;
  const f = logsTogether(exSub(e, y), x);
  if (f.k !== 'add') return solve(f, EX_ZERO, x, depth + 1);
  const T = '~T';
  for (const g of generators(f, x)) {
    const h = replaceGenerator(f, g, T);
    if (exHas(h, x)) continue;
    const [num] = exNumDen(h);
    const roots = polynomialRoots(num, T);
    if (roots.length === 0) continue;
    if (g.k === 'sym') return roots;
    const out = roots.flatMap((r) => solve(g, r, x, depth + 1));
    if (out.length > 0) return out;
  }
  const factored = exFactors(exCancel(f)).filter((g) => exHas(g, x));
  if (factored.length > 1) return factored.flatMap((g) => solve(g, EX_ZERO, x, depth + 1));
  return [];
}

/** `a*log(u) + b*log(v) + c = 0` becomes `u^(ma) v^(mb) = exp(-mc)` with whole powers. */
function logsTogether(e: Ex, x: string): Ex {
  const logs: [Ex, Ex][] = [];
  const rest: Ex[] = [];
  let m = 1n;
  for (const t of exTerms(e)) {
    const fs = exFactors(t);
    const i = fs.findIndex((g) => g.k === 'fn' && g.name === 'log' && exHas(g, x));
    const c = exMul(...fs.filter((_, j) => j !== i));
    const g = fs[i];
    if (i >= 0 && g.k === 'fn' && c.k === 'num') {
      logs.push([g.args[0], c]);
      m = lcm(m, c.d);
    } else if (exHas(t, x)) return e;
    else rest.push(t);
  }
  if (logs.length < 2) return e;
  const scale = exRat(m);
  const powers = logs.map(([u, c]) => exPow(u, exMul(scale, c)));
  return exSub(exMul(...powers), exExp(exExpand(exNeg(exMul(scale, exAdd(...rest))))));
}

function lcm(a: bigint, b: bigint): bigint {
  let [p, q] = [a, b];
  while (q !== 0n) [p, q] = [q, p % q];
  return (a / p) * b;
}

/** `a*sin(u) + b*cos(u) = y`. */
function solveWave(e: Ex, y: Ex, x: string, depth: number): Ex[] | null {
  let u: Ex | null = null;
  let a: Ex = EX_ZERO;
  let b: Ex = EX_ZERO;
  for (const t of exTerms(e)) {
    const [g, ...others] = exFactors(t).filter((f) => exHas(f, x));
    if (others.length > 0 || g.k !== 'fn' || (g.name !== 'sin' && g.name !== 'cos')) return null;
    if (u !== null && u.key !== g.args[0].key) return null;
    u = g.args[0];
    const c = exDiv(t, g);
    if (g.name === 'sin') a = exAdd(a, c);
    else b = exAdd(b, c);
  }
  if (u === null || exIs(a, 0) || exIs(b, 0)) return null;
  // a sin(u) + b cos(u) = R cos(u - phi)
  const R = exSqrt(exAdd(exPow(a, EX_TWO), exPow(b, EX_TWO)));
  const side = exValue(b);
  const phi =
    side === null
      ? exFn('atan2', a, b)
      : exAdd(exFn('atan', exDiv(a, b)), side < 0 ? EX_PI : EX_ZERO);
  const angle = u;
  const turn = exFn('acos', exDiv(y, R));
  return [exAdd(phi, turn), exSub(phi, turn)].flatMap((v) => solve(angle, v, x, depth + 1));
}

/** The candidate subexpressions, smallest first. */
function generators(f: Ex, x: string): Ex[] {
  const found = new Map<string, Ex>([[x, exSym(x)]]);
  exWalk(f, (n) => {
    if (!exHas(n, x)) return;
    if (n.k === 'fn') found.set(n.key, n);
    if (n.k === 'pow') {
      const p = n.exp;
      if (p.k === 'num') {
        const unit = exPow(n.base, exRat(1n, p.d));
        found.set(unit.key, unit);
        if (p.d === 1n && p.n > 1n) found.set(n.key, n);
      } else found.set(n.key, n);
    }
  });
  return [...found.values()].sort((p, q) => exSize(p) - exSize(q));
}

/** `f` with `g` as the symbol `T`; powers of `g` and `exp(k*u)` next to `exp(u)` follow. */
function replaceGenerator(f: Ex, g: Ex, T: string): Ex {
  const t = exSym(T);
  if (g.k === 'fn' && (g.name === 'sin' || g.name === 'cos')) {
    // cos(u)^2 = 1 - sin(u)^2
    const other = exFn(g.name === 'sin' ? 'cos' : 'sin', g.args[0]);
    const h = exReplace(f, new Map([[g.key, t]]));
    return exTransform(h, (n) =>
      n.k === 'pow' &&
      n.base.key === other.key &&
      exInt(n.exp) !== null &&
      (exInt(n.exp) ?? 1) % 2 === 0
        ? exPow(exSub(EX_ONE, exPow(t, EX_TWO)), exMul(EX_HALF, n.exp))
        : n
    );
  }
  if (g.k === 'pow' && g.exp.k === 'num') {
    const { base, exp } = g;
    return exTransform(f, (n) =>
      n.k === 'pow' && n.base.key === base.key
        ? exPow(t, exDiv(n.exp, exp))
        : n.key === base.key && exp.d !== 1n
          ? exPow(t, exPow(exp, EX_NEG_ONE))
          : n
    );
  }
  if (g.k === 'fn' && g.name === 'exp') {
    const u = g.args[0];
    return exTransform(f, (n) => {
      if (n.k !== 'fn' || n.name !== 'exp') return n;
      const ratio = exDiv(n.args[0], u);
      return ratio.k === 'num' && ratio.d === 1n ? exPow(t, ratio) : n;
    });
  }
  return exReplace(f, new Map([[g.key, t]]));
}

/** The roots of a polynomial that splits into linear and quadratic factors. */
function polynomialRoots(p: Ex, T: string): Ex[] {
  const c = exPolyCoeffs(p, T);
  if (c === null) return [];
  if (c.length === 2) return [exNeg(exDiv(c[0], c[1]))];
  if (c.length === 3) return quadraticRoots(c);
  if (c.length < 2) return [];
  const factors = denominatorFactors(p, T);
  if (factors === null) return [];
  return factors.flatMap(({ factor }) => {
    if (factor.length === 2) return [exNeg(exDiv(factor[0], factor[1]))];
    return factor.length === 3 ? quadraticRoots(factor) : [];
  });
}

function quadraticRoots(c: readonly Ex[]): Ex[] {
  const disc = exCancel(exExpand(exSub(exPow(c[1], EX_TWO), exMul(exRat(4), c[0], c[2]))));
  const v = exValue(disc);
  if (v !== null && v < 0) return [];
  const r = exSqrt(disc);
  const over = exPow(exMul(EX_TWO, c[2]), EX_NEG_ONE);
  if (exIs(disc, 0)) return [exMul(exNeg(c[1]), over)];
  return [r, exNeg(r)].map((s) => exMul(exSub(s, c[1]), over));
}
