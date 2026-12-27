/**
 * The search for an antiderivative (#1619): linearity, rational functions, products of
 * polynomials with exponential and trigonometric functions, substitutions, radicals and
 * integration by parts. Each result is differentiated and compared with the integrand at sample
 * points before a caller sees it, so a wrong rule gives "no closed form", not a wrong answer.
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exCommonFactor,
  exCompile,
  exDiff,
  exExpand,
  exIsZero,
  exLinear,
  exMapOperands,
  exNumDen,
  exPolyCoeffs,
  exReplace,
  exSimplify,
  exSubst,
  exTransform,
} from '../calculus-kernel/ex-calculus.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  ExUndefinedError,
  exAdd,
  exBaseExp,
  exDiv,
  exExp,
  exFactors,
  exFn,
  exHas,
  exInt,
  exIs,
  exIsPositive,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSize,
  exSqrt,
  exSub,
  exSym,
  exSymbols,
  exTerms,
  exWalk,
  type Ex,
  type ExFn,
} from '../calculus-kernel/ex.js';
import {
  integrateLinearRadicals,
  integrateQuadraticRadical,
  integrateQuotientRadical,
  radicalsOf,
} from './algebraic-rule.js';
import { integrateExpTrig } from './exp-trig-rule.js';
import { fieldNormal } from './poly-field.js';
import { integrateRationalEx, exLogAbs } from './rational-rule.js';

/** The work limit of one search: the number of integrands that it looks at. */
const MAX_INTEGRANDS = 600;
/** The nesting limit of substitutions and integrations by parts. */
const MAX_DEPTH = 9;
/** Integrands above this size are not worth a search. */
const MAX_SIZE = 700;

/** Functions that integration by parts differentiates, first choice first. */
const PARTS_FIRST = [
  'log',
  'erf',
  'erfi',
  'fresnelC',
  'fresnelS',
  'sinIntegral',
  'cosIntegral',
  'expIntegralEi',
  'expIntegralE1',
  'logIntegral',
  'atan',
  'asin',
  'acos',
  'asinh',
  'acosh',
  'atanh',
];

/** Functions with an inverse that the search can use as a substitution: `x = inverse(t)`. */
const INVERSE_OF: Record<string, string> = {
  asin: 'sin',
  acos: 'cos',
  asinh: 'sinh',
  acosh: 'cosh',
};

/** One search: it counts its work and remembers the integrands that it is busy with. */
class Search {
  private count = 0;
  private fresh = 0;
  private readonly busy = new Set<string>();
  private readonly failed = new Set<string>();

  /** The antiderivative of `f`, or null. */
  integrate(f: Ex, x: string, depth: number): Ex | null {
    if (!exHas(f, x)) return exMul(f, exSym(x));
    const outside: Ex[] = [];
    const inside: Ex[] = [];
    for (const g of exFactors(f)) (exHas(g, x) ? inside : outside).push(g);
    const g = exMul(...inside);
    const F = this.lookUp(g, x, depth);
    return F === null ? null : exMul(...outside, F);
  }

  private lookUp(f: Ex, x: string, depth: number): Ex | null {
    const key = `${x}|${f.key}`;
    if (depth > MAX_DEPTH || this.busy.has(key) || this.failed.has(`${depth}${key}`)) return null;
    if (++this.count > MAX_INTEGRANDS || exSize(f) > MAX_SIZE) return null;
    this.busy.add(key);
    try {
      const F = this.rules(f, x, depth);
      if (F === null) this.failed.add(`${depth}${key}`);
      return F;
    } catch (err) {
      // A division by zero or a pole in the middle of a rule: the rule does not apply.
      if (err instanceof RangeError || err instanceof ExUndefinedError) return null;
      throw err;
    } finally {
      this.busy.delete(key);
    }
  }

  private name(): string {
    return `~u${this.fresh++}`;
  }

  private rules(f: Ex, x: string, depth: number): Ex | null {
    const direct = powerRule(f, x);
    if (direct) return direct;
    const again = (g: Ex, v = x): Ex | null => this.integrate(g, v, depth + 1);
    const rational = isRational(f, x) ? integrateRationalEx(f, x) : null;
    if (rational) return rational;
    const steps: (() => Ex | null)[] = [
      () => integrateExpTrig(f, x, again),
      () => this.sum(f, x, depth),
      () => tableRule(f, x),
      () => absRule(f, x, again),
      () => this.derivativeDivides(f, x, depth),
      () => this.powerSubstitution(f, x, depth),
      () => this.exponentialSubstitution(f, x, depth),
      () => this.trigRational(f, x, depth),
      () => this.tangentRadical(f, x, depth),
      () => this.logSubstitution(f, x, depth),
      () => dilogRule(f, x, again),
      () => integrateQuadraticRadical(f, x, again),
      () => {
        const t = this.name();
        return integrateLinearRadicals(f, x, t, again);
      },
      () => integrateQuotientRadical(f, x, this.name(), again),
      () => this.byParts(f, x, depth),
      () => this.inverseSubstitution(f, x, depth),
      () => this.hyperbolicToExp(f, x, depth),
      () => this.polynomialByParts(f, x, depth),
      () => this.expanded(f, x, depth),
    ];
    for (const step of steps) {
      let F: Ex | null = null;
      try {
        F = step();
      } catch (err) {
        if (!(err instanceof RangeError || err instanceof ExUndefinedError)) throw err;
      }
      if (F !== null) return F;
      if (this.count > MAX_INTEGRANDS) return null;
    }
    return null;
  }

  /** `∫ (a + b) = ∫ a + ∫ b`. */
  private sum(f: Ex, x: string, depth: number): Ex | null {
    if (f.k !== 'add') return null;
    const out: Ex[] = [];
    for (const t of f.args) {
      const F = this.integrate(t, x, depth);
      if (F === null) return null;
      out.push(F);
    }
    return exAdd(...out);
  }

  /** The same integrand, expanded or over one denominator. */
  private expanded(f: Ex, x: string, depth: number): Ex | null {
    for (const g of [exExpand(f), exCancel(f), partialSums(f, x)]) {
      if (g !== null && g.key !== f.key) {
        const F = this.integrate(g, x, depth + 1);
        if (F !== null) return F;
      }
    }
    return null;
  }

  /** `∫ h(g(x)) g'(x) dx` for a subexpression `g`. */
  private derivativeDivides(f: Ex, x: string, depth: number): Ex | null {
    for (const g of substitutionCandidates(f, x)) {
      const dg = exDiff(g, x);
      if (exIs(dg, 0)) continue;
      const t = this.name();
      const at = new Map([[g.key, exSym(t)]]);
      for (const q of [exDiv(f, dg), exCancel(exDiv(f, dg))]) {
        const h = exReplace(q, at);
        if (exHas(h, x)) continue;
        if (h.key === exReplace(f, at).key && depth > 3) continue;
        const H = this.integrate(h, t, depth + 1);
        if (H !== null) return exSubst(H, { [t]: g });
        break;
      }
    }
    return null;
  }

  /** `t = x^n` when `f*x` is a function of `x^n`. */
  private powerSubstitution(f: Ex, x: string, depth: number): Ex | null {
    let n = 0;
    let simple = true;
    const visit = (e: Ex, factor: boolean): void => {
      if (!exHas(e, x)) return;
      if (e.k === 'sym') n = gcd(n, factor ? 2 : 1);
      else if (e.k === 'pow' && e.base.k === 'sym' && e.base.name === x) {
        const m = exInt(e.exp);
        if (m === null) simple = false;
        else n = gcd(n, factor ? m + 1 : m);
      } else exMapOperands(e, (c) => (visit(c, false), c));
    };
    const powers = exFactors(f).filter((g) => {
      const [b] = exBaseExp(g);
      return b.k === 'sym' && b.name === x;
    });
    for (const g of exFactors(f)) if (!powers.includes(g)) visit(g, false);
    const m = exInt(powers.length === 0 ? EX_ZERO : exBaseExp(powers[0])[1]);
    if (!simple || m === null || n < 2) return null;
    n = m === -1 ? n : gcd(n, m + 1);
    if (n < 2) return null;
    const t = this.name();
    const T = exSym(t);
    const rest = exMul(...exFactors(f).filter((g) => !powers.includes(g)));
    const h = exMul(
      exTransform(rest, (e) => {
        if (e.k !== 'pow' || e.base.k !== 'sym' || e.base.name !== x) return e;
        return exPow(T, exRat((exInt(e.exp) ?? 0) / n));
      }),
      exPow(T, exRat((m + 1) / n - 1)),
      exRat(1, n)
    );
    if (exHas(h, x)) return null;
    const H = this.integrate(h, t, depth + 1);
    return H === null ? null : exSubst(H, { [t]: exPow(exSym(x), exRat(n)) });
  }

  /** `t = exp(a*x)` for a function of exponentials with commensurable linear exponents. */
  private exponentialSubstitution(f: Ex, x: string, depth: number): Ex | null {
    let ok = true;
    const rates: Ex[] = [];
    const slopeOf = (e: Ex): Ex | null => {
      if (e.k === 'fn' && e.name === 'exp') return exLinear(e.args[0], x)?.[0] ?? null;
      if (e.k === 'pow' && !exHas(e.base, x)) {
        const l = exLinear(e.exp, x);
        return l && exMul(l[0], exLog(e.base));
      }
      return null;
    };
    const visit = (e: Ex): void => {
      if (!ok || !exHas(e, x)) return;
      const slope = slopeOf(e);
      if (slope) rates.push(slope);
      else if (e.k === 'sym' || e.k === 'fn') ok = false;
      else exMapOperands(e, (c) => (visit(c), c));
    };
    const g = hyperbolicAsExp(f, x);
    visit(g);
    if (!ok || rates.length === 0) return null;
    let a = rates[0];
    for (const r of rates.slice(1)) {
      const ratio: Ex = fieldNormal(exDiv(r, a));
      if (ratio.k !== 'num') return null;
      a = exMul(a, exRat(gcdBig(ratio.n, ratio.d), ratio.d));
    }
    const rate = a;
    const t = this.name();
    const T = exSym(t);
    const h = exTransform(g, (e) => {
      const slope = exHas(e, x) ? slopeOf(e) : null;
      if (slope === null) return e;
      const shift = exSubst(e, { [x]: EX_ZERO });
      return exMul(shift, exPow(T, fieldNormal(exDiv(slope, rate))));
    });
    if (exHas(h, x)) return null;
    const H = this.integrate(exCancel(exDiv(h, exMul(rate, T))), t, depth + 1);
    return H === null ? null : exSubst(H, { [t]: exExp(exMul(rate, exSym(x))) });
  }

  /** A rational function of `sin(u)`, `cos(u)`, `tan(u)` for one linear angle `u`. */
  private trigRational(f: Ex, x: string, depth: number): Ex | null {
    const trig = trigSymbols(f, x);
    if (trig === null) return null;
    const { g, angle, slope } = trig;
    const [S, C] = [exSym('~S'), exSym('~C')];
    const negS = exSubst(g, { '~S': exNeg(S) });
    const negC = exSubst(g, { '~C': exNeg(C) });
    const both = exSubst(negS, { '~C': exNeg(C) });
    const t = this.name();
    const T = exSym(t);
    const other = exSqrt(exSub(EX_ONE, exPow(T, EX_TWO)));
    const run = (h: Ex, back: Ex): Ex | null => {
      const H = this.integrate(exCancel(exDiv(h, slope)), t, depth + 1);
      return H === null ? null : exSubst(H, { [t]: back });
    };
    if (exIsZero(exAdd(g, negS))) {
      const h = exSubst(exCancel(exDiv(g, S)), { '~S': other, '~C': T });
      return run(exNeg(h), exFn('cos', angle));
    }
    if (exIsZero(exAdd(g, negC))) {
      return run(exSubst(exCancel(exDiv(g, C)), { '~S': T, '~C': other }), exFn('sin', angle));
    }
    const norm = exAdd(EX_ONE, exPow(T, EX_TWO));
    if (exIsZero(exSub(g, both))) {
      // even in (sin, cos): sin = t*cos, cos^2 = 1/(1 + t^2)
      const c = exPow(norm, exRat(-1, 2));
      const h = exSubst(g, { '~S': exMul(T, c), '~C': c });
      const F = run(exDiv(h, norm), exFn('tan', angle));
      // atan(tan(u)) is u on one branch: the antiderivative without the jump
      return F && exTransform(F, (e) => (isAtanTan(e) ? e.args[0].args[0] : e));
    }
    const h = exSubst(g, {
      '~S': exDiv(exMul(EX_TWO, T), norm),
      '~C': exDiv(exSub(EX_ONE, exPow(T, EX_TWO)), norm),
    });
    return run(exMul(h, EX_TWO, exPow(norm, EX_NEG_ONE)), exFn('tan', exMul(EX_HALF, angle)));
  }

  /** `t = tan(a*x + b)` for a function with a root of the tangent. */
  private tangentRadical(f: Ex, x: string, depth: number): Ex | null {
    let angle: Ex | null = null;
    exWalk(f, (e) => {
      if (e.k !== 'pow' || exInt(e.exp) !== null) return;
      if (e.base.k === 'fn' && e.base.name === 'tan') angle ??= e.base.args[0];
    });
    const line = angle && exLinear(angle, x);
    if (angle === null || !line) return null;
    const t = this.name();
    const T = exSym(t);
    const norm = exAdd(EX_ONE, exPow(T, EX_TWO));
    const c = exPow(norm, exRat(-1, 2));
    const tan = exFn('tan', angle);
    const at = new Map([
      [tan.key, T],
      [exFn('sin', angle).key, exMul(T, c)],
      [exFn('cos', angle).key, c],
    ]);
    const h = exReplace(f, at);
    if (exHas(h, x)) return null;
    const H = this.integrate(exCancel(exDiv(h, exMul(norm, line[0]))), t, depth + 1);
    return H === null ? null : exSubst(H, { [t]: tan });
  }

  /** `t = log(a*x + b)` for a function of `log(a*x + b)` and powers of `a*x + b`. */
  private logSubstitution(f: Ex, x: string, depth: number): Ex | null {
    let log: ExFn | null = null;
    exWalk(f, (e) => {
      if (log === null && e.k === 'fn' && e.name === 'log' && exLinear(e.args[0], x)) log = e;
    });
    if (log === null) return null;
    const u = (log as ExFn).args[0];
    const line = exLinear(u, x);
    if (line === null) return null;
    const [a, b] = line;
    const t = this.name();
    const T = exSym(t);
    const atX = exDiv(exSub(exExp(T), b), a);
    const h = exMul(
      exTransform(exReplace(f, new Map([[(log as ExFn).key, T]])), (e) => {
        if (e.k !== 'pow' || e.base.key !== u.key) return e;
        return exHas(e.exp, x) ? e : exExp(exMul(e.exp, T));
      }),
      exExp(T),
      exPow(a, EX_NEG_ONE)
    );
    const g = exExpand(exSubst(h, { [x]: atX }));
    // Without a pure exponential-polynomial shape this only turns the problem around.
    if (!isExpTrigShape(g, t)) return null;
    const H = this.integrate(g, t, depth + 1);
    return H === null ? null : exSubst(H, { [t]: log });
  }

  /** `x = sin(t)` and the like for a function of `asin(x)`. */
  private inverseSubstitution(f: Ex, x: string, depth: number): Ex | null {
    let call: ExFn | null = null;
    exWalk(f, (e) => {
      if (
        call === null &&
        e.k === 'fn' &&
        Object.hasOwn(INVERSE_OF, e.name) &&
        exLinear(e.args[0], x)
      ) {
        call = e;
      }
    });
    if (call === null) return null;
    const { name, args, key } = call as ExFn;
    const line = exLinear(args[0], x);
    if (line === null) return null;
    const t = this.name();
    const T = exSym(t);
    const forward = exFn(INVERSE_OF[name], T);
    const atX = exDiv(exSub(forward, line[1]), line[0]);
    // The other root: sqrt(1 - sin(t)^2) = cos(t) on the range of the inverse function.
    const root =
      name === 'asin'
        ? exFn('cos', T)
        : name === 'acos'
          ? exFn('sin', T)
          : exFn(name === 'asinh' ? 'cosh' : 'sinh', T);
    const square =
      name === 'asinh'
        ? exAdd(EX_ONE, exPow(args[0], EX_TWO))
        : name === 'acosh'
          ? exSub(exPow(args[0], EX_TWO), EX_ONE)
          : exSub(EX_ONE, exPow(args[0], EX_TWO));
    const expandedSquare = exExpand(square).key;
    const g = exTransform(exReplace(f, new Map([[key, T]])), (e) =>
      e.k === 'pow' && exHas(e.base, x) && exExpand(e.base).key === expandedSquare
        ? exPow(root, exMul(EX_TWO, e.exp))
        : e
    );
    const h = exExpand(exMul(exSubst(g, { [x]: atX }), exDiff(atX, t)));
    if (exHas(h, x) || radicalsOf(h, t).length > 0) return null;
    const H = this.integrate(h, t, depth + 1);
    if (H === null) return null;
    // Back: sin(asin(x)) = x, and the other function gives the root.
    const back = exTransform(expandAngles(H, t), (e) => {
      if (e.k !== 'fn' || e.args.length !== 1 || e.args[0].key !== T.key) return e;
      if (e.name === INVERSE_OF[name]) return args[0];
      return e.name === rootName(root) ? exSqrt(square) : e;
    });
    return exSubst(back, { [t]: call });
  }

  /** `∫ L*r = L*R - ∫ L'*R` for a logarithm, an inverse or a special function `L`. */
  private byParts(f: Ex, x: string, depth: number): Ex | null {
    const factors = exFactors(f);
    const candidates = factors
      .map((g) => ({ g, call: exBaseExp(g)[0], power: exInt(exBaseExp(g)[1]) }))
      .filter(
        ({ call, power }) =>
          power !== null && power > 0 && call.k === 'fn' && PARTS_FIRST.includes(call.name)
      )
      .sort((p, q) => partsRank(p.call) - partsRank(q.call));
    for (const { g } of candidates) {
      const rest = exMul(...factors.filter((h) => h !== g));
      const R = this.partsConstant(this.integrate(rest, x, depth + 1), g, x);
      if (R === null) continue;
      const left = exMul(exDiff(g, x), R);
      const tail =
        this.integrate(exCancel(left), x, depth + 1) ?? this.integrate(left, x, depth + 1);
      if (tail !== null) return exSub(exMul(g, R), tail);
    }
    return null;
  }

  /** Shift `R` so that `L'*R` has no pole where the argument of a logarithm or `atan` lets it. */
  private partsConstant(R: Ex | null, g: Ex, x: string): Ex | null {
    if (R === null) return null;
    const call = exBaseExp(g)[0];
    if (call.k !== 'fn') return R;
    const line = exLinear(call.args[0], x);
    if (line === null || exPolyCoeffs(R, x) === null) return R;
    if (call.name === 'log') {
      const root = exNeg(exDiv(line[1], line[0]));
      return exExpand(exSub(R, exSubst(R, { [x]: root })));
    }
    if (call.name === 'atan' && exIs(line[1], 0) && exPolyCoeffs(R, x)?.length === 3) {
      return exAdd(
        R,
        exDiv(exMul(EX_TWO, R), exMul(EX_TWO, exPow(exMul(line[0], exSym(x)), EX_TWO)))
      );
    }
    return R;
  }

  /** `∫ P*g = P*G - ∫ P'*G` for a polynomial `P` and a function `g` that is no exponential or sine. */
  private polynomialByParts(f: Ex, x: string, depth: number): Ex | null {
    const poly: Ex[] = [];
    const rest: Ex[] = [];
    for (const g of exFactors(f)) (exPolyCoeffs(g, x) ? poly : rest).push(g);
    if (poly.length === 0 || rest.length === 0) return null;
    const P = exMul(...poly);
    const G = this.integrate(exMul(...rest), x, depth + 1);
    if (G === null) return null;
    const tail = this.integrate(exMul(exDiff(P, x), G), x, depth + 1);
    return tail === null ? null : exSub(exMul(P, G), tail);
  }

  private hyperbolicToExp(f: Ex, x: string, depth: number): Ex | null {
    const g = hyperbolicAsExp(f, x);
    return g.key === f.key ? null : this.integrate(exExpand(g), x, depth + 1);
  }
}

const rootName = (root: Ex): string => (root.k === 'fn' ? root.name : '');

function partsRank(call: Ex): number {
  return call.k === 'fn' ? PARTS_FIRST.indexOf(call.name) : PARTS_FIRST.length;
}

function isAtanTan(e: Ex): e is ExFn & { args: readonly [ExFn] } {
  return e.k === 'fn' && e.name === 'atan' && e.args[0].k === 'fn' && e.args[0].name === 'tan';
}

function gcd(a: number, b: number): number {
  let [p, q] = [Math.abs(a), Math.abs(b)];
  while (q !== 0) [p, q] = [q, p % q];
  return p;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let [p, q] = [a < 0n ? -a : a, b];
  while (q !== 0n) [p, q] = [q, p % q];
  return p;
}

/** True when `x` occurs in `f` only through `+`, `*` and integer powers. */
function isRational(f: Ex, x: string): boolean {
  if (!exHas(f, x) || f.k === 'sym') return true;
  if (f.k === 'fn') return false;
  if (f.k === 'pow') return exInt(f.exp) !== null && isRational(f.base, x);
  return f.k !== 'num' && f.args.every((a) => isRational(a, x));
}

/** `∫ (a*x + b)^n dx` for a constant `n`. */
function powerRule(f: Ex, x: string): Ex | null {
  const [base, n] = exBaseExp(f);
  if (exHas(n, x)) return null;
  const line = exLinear(base, x);
  if (line === null) return null;
  if (exIs(n, -1)) return exDiv(exLogAbs(exIs(line[1], 0) ? exSym(x) : base), line[0]);
  const up = exAdd(n, EX_ONE);
  return exDiv(exPow(base, up), exMul(line[0], up));
}

/** Antiderivatives `F(u)` of `f(u)`, for a linear `u`. */
const TABLE: Record<string, (u: Ex) => Ex> = {
  sinh: (u) => exFn('cosh', u),
  cosh: (u) => exFn('sinh', u),
  tanh: (u) => exLog(exFn('cosh', u)),
  tan: (u) => exNeg(exLogAbs(exFn('cos', u))),
  acosh: (u) => exSub(exMul(u, exFn('acosh', u)), exSqrt(exSub(exPow(u, EX_TWO), EX_ONE))),
  digamma: (u) => exFn('lgamma', u),
  lambertW: (u) => {
    const w = exFn('lambertW', u);
    return exAdd(exMul(u, w), exNeg(u), exDiv(u, w));
  },
};

function tableRule(f: Ex, x: string): Ex | null {
  if (f.k === 'fn' && f.args.length === 1 && Object.hasOwn(TABLE, f.name)) {
    const line = exLinear(f.args[0], x);
    return line && exDiv(TABLE[f.name](f.args[0]), line[0]);
  }
  if (f.k === 'pow' && f.base.k === 'fn' && exIs(f.exp, -2)) {
    const line = exLinear(f.base.args[0], x);
    if (line === null) return null;
    const u = f.base.args[0];
    if (f.base.name === 'cosh') return exDiv(exFn('tanh', u), line[0]);
    if (f.base.name === 'sinh') {
      return exNeg(exDiv(exFn('cosh', u), exMul(line[0], exFn('sinh', u))));
    }
    if (f.base.name === 'cos') return exDiv(exFn('tan', u), line[0]);
  }
  return null;
}

/** Subexpressions worth a try as a new variable, large ones first. */
function substitutionCandidates(f: Ex, x: string): Ex[] {
  const out = new Map<string, Ex>();
  const add = (e: Ex): void => {
    if (e.k === 'sym' || !exHas(e, x) || out.has(e.key)) return;
    if (exLinear(e, x) !== null) return;
    out.set(e.key, e);
  };
  exWalk(f, (e) => {
    if (e.k === 'fn') {
      add(e);
      e.args.forEach(add);
    } else if (e.k === 'pow') {
      add(e.base);
      if (exHas(e.exp, x)) {
        add(e);
        add(e.exp);
      } else if (e.base.k !== 'add') add(e);
    } else if (e.k === 'add' && e !== f) add(e);
  });
  return [...out.values()].sort((a, b) => exSize(b) - exSize(a)).slice(0, 24);
}

/** `sinh`, `cosh` and `tanh` of `x` written with exponentials. */
function hyperbolicAsExp(f: Ex, x: string): Ex {
  return exTransform(f, (e) => {
    if (e.k !== 'fn' || !exHas(e, x)) return e;
    const u = e.args[0];
    const [p, m] = [exExp(u), exExp(exNeg(u))];
    if (e.name === 'sinh') return exMul(EX_HALF, exSub(p, m));
    if (e.name === 'cosh') return exMul(EX_HALF, exAdd(p, m));
    if (e.name === 'tanh') return exDiv(exSub(p, m), exAdd(p, m));
    return e;
  });
}

/** True for a sum of terms that the exponential-trigonometric rule can read. */
function isExpTrigShape(f: Ex, t: string): boolean {
  return exTerms(f).every((term) =>
    exFactors(term).every((g) => {
      const [b, p] = exBaseExp(g);
      if (!exHas(g, t)) return true;
      if (exHas(p, t)) return false;
      if (b.k === 'fn') {
        return ['exp', 'sin', 'cos'].includes(b.name) && exPolyCoeffs(b.args[0], t, 2) !== null;
      }
      return isRational(b, t);
    })
  );
}

/** `cos(n*t)` and `sin(n*t)` as polynomials in `cos(t)` and `sin(t)`. */
function expandAngles(f: Ex, t: string): Ex {
  return exTransform(f, (e) => {
    if (e.k !== 'fn' || (e.name !== 'sin' && e.name !== 'cos')) return e;
    const line = exLinear(e.args[0], t);
    const n = line && exIs(line[1], 0) ? exInt(line[0]) : null;
    return n === null || n < 2 || n > 12 ? e : multipleAngle(e.name, n, exSym(t));
  });
}

/** `sin(n*u)` or `cos(n*u)` in `sin(u)` and `cos(u)`. */
export function multipleAngle(name: 'sin' | 'cos', n: number, u: Ex): Ex {
  const [s, c] = [exFn('sin', u), exFn('cos', u)];
  let [sn, cn] = [s, c];
  for (let i = 1; i < n; i++) {
    [sn, cn] = [
      exExpand(exAdd(exMul(sn, c), exMul(cn, s))),
      exExpand(exSub(exMul(cn, c), exMul(sn, s))),
    ];
  }
  return name === 'sin' ? sn : cn;
}

/** Write `f` as a rational function of `~S = sin(u)` and `~C = cos(u)`, or null. */
function trigSymbols(f: Ex, x: string): { g: Ex; angle: Ex; slope: Ex } | null {
  let ok = true;
  const angles: Ex[] = [];
  const visit = (e: Ex): void => {
    if (!ok || !exHas(e, x)) return;
    if (e.k === 'fn' && (e.name === 'sin' || e.name === 'cos' || e.name === 'tan')) {
      angles.push(e.args[0]);
    } else if (e.k === 'sym' || e.k === 'fn') ok = false;
    else if (e.k === 'pow' && exInt(e.exp) === null) ok = false;
    else exMapOperands(e, (c) => (visit(c), c));
  };
  visit(f);
  if (!ok || angles.length === 0) return null;
  let angle = angles[0];
  for (const a of angles.slice(1)) {
    const ratio: Ex = exCancel(exDiv(a, angle));
    if (ratio.k !== 'num') return null;
    angle = exMul(angle, exRat(gcdBig(ratio.n, ratio.d), ratio.d));
  }
  const line = exLinear(angle, x);
  if (!line) return null;
  const [S, C] = [exSym('~S'), exSym('~C')];
  const g = exTransform(f, (e) => {
    if (e.k !== 'fn' || !exHas(e, x)) return e;
    const n = exInt(exCancel(exDiv(e.args[0], angle)));
    if (n === null || Math.abs(n) > 12) return e;
    const v = exSym('~v');
    const at = (name: 'sin' | 'cos'): Ex =>
      exReplace(
        multipleAngle(name, Math.abs(n), v),
        new Map([
          [exFn('sin', v).key, S],
          [exFn('cos', v).key, C],
        ])
      );
    const s = n < 0 ? exNeg(at('sin')) : at('sin');
    if (e.name === 'sin') return s;
    if (e.name === 'cos') return at('cos');
    return exDiv(s, at('cos'));
  });
  return exHas(g, x) ? null : { g, angle, slope: line[0] };
}

/** One `abs(u)` or `sign(u)` with a linear `u`: the sign is constant on each side of the root. */
function absRule(f: Ex, x: string, again: (g: Ex) => Ex | null): Ex | null {
  const args = new Map<string, Ex>();
  exWalk(f, (e) => {
    if (e.k === 'fn' && (e.name === 'abs' || e.name === 'sign') && exHas(e, x)) {
      args.set(e.args[0].key, e.args[0]);
    }
  });
  if (args.size !== 1) return null;
  const [arg] = args.values();
  const line = exLinear(arg, x);
  if (line === null) return null;
  const s = '~s';
  const g = exTransform(f, (e) =>
    e.k === 'fn' && exHas(e, x) && e.args[0].key === arg.key
      ? e.name === 'abs'
        ? exMul(exSym(s), arg)
        : e.name === 'sign'
          ? exSym(s)
          : e
      : e
  );
  const on = (v: 1 | -1): Ex | null => again(exSubst(g, { [s]: exRat(v) }));
  const [P, M] = [on(1), on(-1)];
  if (P === null || M === null) return null;
  const root = exNeg(exDiv(line[1], line[0]));
  const at = (F: Ex): Ex => {
    try {
      return exSubst(F, { [x]: root });
    } catch {
      return EX_ZERO;
    }
  };
  const even = exMul(EX_HALF, exAdd(P, M));
  const odd = exExpand(exMul(EX_HALF, exSub(exSub(P, at(P)), exSub(M, at(M)))));
  // sign(u)*u = abs(u)
  const quotient = exCancel(exDiv(odd, arg));
  return exAdd(
    exExpand(even),
    exPolyCoeffs(quotient, x) !== null
      ? exMul(quotient, exFn('abs', arg))
      : exMul(odd, exFn('sign', arg))
  );
}

/** `∫ log(a*x + b)*R(x) dx` and `∫ atan(c*x)/x dx`: the dilogarithm. */
function dilogRule(f: Ex, x: string, again: (g: Ex) => Ex | null): Ex | null {
  const factors = exFactors(f);
  const log = factors.find((g) => g.k === 'fn' && g.name === 'log');
  if (!log || log.k !== 'fn') return null;
  const line = exLinear(log.args[0], x);
  if (line === null) return null;
  const R = exMul(...factors.filter((g) => g !== log));
  if (!isRational(R, x)) return null;
  const [a, b] = line;
  const [n, d] = exNumDen(R);
  const den = exLinear(d, x);
  if (den === null) return null;
  // One linear pole p: R = (polynomial) + c/(x - p)
  const p = exNeg(exDiv(den[1], den[0]));
  const c = exDiv(exSubst(n, { [x]: p }), den[0]);
  const rest = exCancel(exSub(R, exDiv(c, exSub(exSym(x), p))));
  const value = fieldNormal(exAdd(exMul(a, p), b));
  if (exIs(value, 0)) return null;
  const t = exSub(exSym(x), p);
  if (!exIsPositive(value) && exSymbols(value).length === 0) {
    // The argument is negative at the pole: use log(u) = log(-value*...) from the other end.
    // ∫ log(u)/(u - v) du with u = a*x + b, v = value < 0: log(u)*log(1 - u/v) + Li2(u/v)
    const u = log.args[0];
    const r = exDiv(u, value);
    const main = exAdd(exMul(log, exLog(exSub(EX_ONE, r))), exFn('polylog', EX_TWO, r));
    const F0 = exIs(rest, 0) ? EX_ZERO : again(exMul(rest, log));
    return F0 === null ? null : exAdd(exMul(c, main), F0);
  }
  const main = exSub(
    exMul(exLog(value), exLogAbs(t)),
    exFn('polylog', EX_TWO, exExpand(exNeg(exDiv(exMul(a, t), value))))
  );
  const F = exIs(rest, 0) ? EX_ZERO : again(exMul(rest, log));
  return F === null ? null : exAdd(exMul(c, main), F);
}

/** `R*g` with the numerator of a rational factor split over its denominator. */
function partialSums(f: Ex, x: string): Ex | null {
  const top = exFactors(f).find((g) => g.k === 'add' && exHas(g, x));
  if (!top) return null;
  const rest = exMul(...exFactors(f).filter((g) => g !== top));
  return exAdd(...exTerms(top).map((t) => exMul(t, rest)));
}

/** Sample points for the check of an antiderivative, spread over the usual domains. */
const CHECK_POINTS = [
  0.3137, 0.7219, 1.2371, 2.4193, 3.7761, 5.1237, 8.3171, 0.0831, 0.9127, 1.6173, -0.2713, -0.6917,
  -1.3179, -2.5371, -4.1713, 13.1279, 27.3517,
];
/** Values of the parameters in the check. */
const PARAMETER_VALUES = [1.3711, 0.7319, 2.1713, 0.4177, 1.8391, 0.9133, 3.1219];

/** Compare `F'` with `f` at sample points; true when at least two points agree and none differs. */
export function checkAntiderivative(F: Ex, f: Ex, x: string): boolean {
  const names = exSymbols(exAdd(F, f)).filter((s) => s !== x);
  const vars = [x, ...names];
  const left = exCompile(exDiff(F, x), vars);
  const right = exCompile(f, vars);
  let good = 0;
  for (const [i, p] of CHECK_POINTS.entries()) {
    const at = [p, ...names.map((_, j) => PARAMETER_VALUES[(i + j) % PARAMETER_VALUES.length])];
    const [u, v] = [left(at), right(at)];
    if (!Number.isFinite(v) || !Number.isFinite(u)) continue;
    const scale = Math.max(Math.abs(u), Math.abs(v));
    // Numeric roots in an antiderivative and special functions keep about 9 digits.
    if (Math.abs(u - v) > 1e-7 * scale + 1e-11) return false;
    good++;
  }
  return good >= 2;
}

/** The same function without its constant terms, in the shortest of the usual forms. */
function tidy(F: Ex, x: string): Ex {
  const drop = (e: Ex): Ex => (e.k === 'add' ? exAdd(...e.args.filter((t) => exHas(t, x))) : e);
  const named = exTransform(F, (e) =>
    e.k === 'fn' && e.name === 'expIntegralEi' && e.args[0].k === 'fn' && e.args[0].name === 'log'
      ? exFn('logIntegral', e.args[0].args[0])
      : e
  );
  const forms = [named, exExpand(named), exCommonFactor(exExpand(named))];
  if (exSize(named) < 200) forms.push(exSimplify(named));
  return drop(forms.map(drop).reduce((a, b) => (exSize(b) < exSize(a) ? b : a)));
}

/**
 * An antiderivative of `f` with respect to `x`, or null when the search finds none. The result
 * is checked: its derivative equals `f` at sample points. Undecided parameters count as positive
 * where a sign selects the form (`atan` or `log`), and `x^n` uses the rule for `n` other than -1.
 */
export function antiderivative(f: Ex, x: string): Ex | null {
  let known = true;
  exWalk(f, (e) => {
    if (e.k === 'fn' && e.name === 'diff') known = false;
    if (e.k === 'sym' && (e.name === 'i' || e.name === 'Infinity')) known = false;
  });
  if (!known) return null;
  const F = new Search().integrate(f, x, 0);
  if (F === null) return null;
  for (const G of [tidy(F, x), F]) {
    try {
      if (checkAntiderivative(G, f, x)) return G;
    } catch {
      // a function without a derivative rule or a numeric value
    }
  }
  return null;
}
