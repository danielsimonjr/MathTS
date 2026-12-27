/**
 * Exact solution sets of one equation in one variable.
 *
 * {@link solveEquation} factors the equation and solves each factor: polynomials in radicals,
 * polynomials in one function of the variable (`exp(2x) - 3exp(x) + 2`), sine and cosine
 * equations (tangent half-angle), sums of logarithms, square and cube roots, and the
 * `lambertW` forms `(p*x + q)*exp(a*x + b) = c`. A solution set that repeats is given as families.
 *
 * @packageDocumentation
 */

import { type BigRat, bigRatDiv } from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  SX_I,
  SX_NEG_ONE,
  SX_ONE,
  SX_PI,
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
  sxInteger,
  sxIsZeroNum,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxReplaceKeys,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { evaluateSx, sxConstantSign, sxIsZero, sxValueAt } from '../exact-expression/sx-text.js';
import {
  sxCancel,
  sxCoefficients,
  sxFactorForm,
  sxNumerDenom,
  sxSimplify,
} from '../exact-expression/sx-rational.js';
import {
  type CubicForm,
  type UnresolvedFactor,
  isRealConstant,
  polynomialRadicals,
} from './polynomial-radicals.js';

/** Solutions `base + k*period` for every integer `k`. */
export interface SolutionFamily {
  readonly base: Sx;
  readonly period: Sx;
}

/** The solution set of one equation. */
export interface SolutionSet {
  /** Isolated solutions, each one once. */
  readonly roots: readonly Sx[];
  /** The multiplicity of each isolated solution (1 when the equation is not a polynomial). */
  readonly multiplicities: readonly number[];
  /** Periodic solutions. */
  readonly families: readonly SolutionFamily[];
  /** Polynomial factors in the variable whose roots have no radical form. */
  readonly unresolved: readonly UnresolvedFactor[];
  /** True when every value solves the equation. */
  readonly identity: boolean;
}

/** Options of {@link solveEquation}. */
export interface EquationOptions {
  /** Keep real solutions only. */
  real?: boolean;
  /** How cubics with three irrational real roots are written. */
  cubicForm?: CubicForm;
}

/** The equation has no form that the exact solver knows. */
export class NoExactSolutionError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'NoExactSolutionError';
  }
}

interface Partial_ {
  roots: Array<{ value: Sx; mult: number }>;
  families: SolutionFamily[];
  unresolved: UnresolvedFactor[];
}

const empty = (): Partial_ => ({ roots: [], families: [], unresolved: [] });
const isConstant = (e: Sx): boolean => {
  const names = sxFreeSymbols(e);
  names.delete('pi');
  names.delete('i');
  return names.size === 0;
};

/** The outermost functions of the variable: calls, moving powers and fractional powers. */
function kernelsOf(e: Sx, x: string, out: Map<string, Sx> = new Map()): Map<string, Sx> {
  if (!sxHas(e, x)) return out;
  if (e.kind === 'add') for (const t of e.terms) kernelsOf(t, x, out);
  else if (e.kind === 'mul') for (const t of e.factors) kernelsOf(t, x, out);
  else if (e.kind === 'pow' && !sxHas(e.exp, x)) {
    const r = sxRational(e.exp);
    if (r !== null && r.den === 1n) kernelsOf(e.base, x, out);
    else {
      const k = r === null ? e : sxPow(e.base, sxRat({ num: 1n, den: r.den }));
      out.set(k.key, k);
    }
  } else out.set(e.key, e);
  return out;
}

/** Write `e` in terms of one kernel `g`; null when the variable is left somewhere else. */
function inKernel(e: Sx, g: Sx, x: string, place: Sx): Sx | null {
  const visit = (n: Sx): Sx => {
    if (n.key === g.key) return place;
    if (g.kind === 'pow' && n.kind === 'pow' && n.base.key === g.base.key) {
      const a = sxRational(n.exp);
      const b = sxRational(g.exp);
      if (a !== null && b !== null) {
        const q: BigRat = bigRatDiv(a, b);
        if (q.den === 1n) return sxPow(place, sxRat(q));
      }
    }
    return sxHas(n, x) ? sxMapChildren(n, visit) : n;
  };
  const out = visit(e);
  return sxHas(out, x) ? null : out;
}

/** The slope and constant of a linear expression in `x`, or null. */
function linearIn(e: Sx, x: string): { a: Sx; b: Sx } | null {
  const c = sxCoefficients(e, x);
  if (c === null || c.length !== 2) return null;
  return { a: c[1], b: c[0] };
}

class ExactSolver {
  private readonly x: string;
  private readonly options: EquationOptions;
  /** The name of a substituted function; it differs at each level of nesting. */
  private readonly place: string;

  constructor(x: string, options: EquationOptions) {
    this.x = x;
    this.options = options;
    this.place = `${x}_k`;
  }

  /** Solve `e = 0`. */
  solve(e: Sx, depth = 0): Partial_ {
    if (depth > 12) throw new NoExactSolutionError('the equation is nested too deep');
    const out = empty();
    if (!sxHas(e, this.x)) {
      if (sxIsZero(e)) throw new IdentityFound();
      return out;
    }
    // The factors of a product come first: a common denominator would multiply them out.
    const forms = (e.kind === 'mul' ? e.factors : [e])
      .filter((f) => sxHas(f, this.x))
      .map((f) => sxFactorForm(sxNumerDenom(f).num));
    for (const f of forms.flatMap((v) => (v.kind === 'mul' ? v.factors : [v]))) {
      if (!sxHas(f, this.x)) continue;
      let base = f;
      let mult = 1;
      while (base.kind === 'pow' && !sxHas(base.exp, this.x)) {
        const sign = isConstant(base.exp) ? sxConstantSign(base.exp) : null;
        if (sign === -1) break;
        const n = sxInteger(base.exp);
        if (n !== null) mult *= n;
        base = base.base;
      }
      if (base.kind === 'pow' && !sxHas(base.exp, this.x)) continue;
      if (base.kind === 'call' && base.fn === 'exp') continue;
      merge(out, this.factor(base, depth), mult);
    }
    return out;
  }

  private factor(f: Sx, depth: number): Partial_ {
    const { x } = this;
    const poly = sxCoefficients(f, x);
    if (poly !== null) {
      if (poly.length === 1) {
        if (sxIsZero(poly[0])) throw new IdentityFound();
        return empty();
      }
      const found = polynomialRadicals(poly, this.options.cubicForm);
      return {
        roots: found.roots.map((r) => ({ value: r.value, mult: r.mult })),
        families: [],
        unresolved: [...found.unresolved],
      };
    }
    const kernels = [...kernelsOf(f, x).values()];
    if (kernels.length === 1) return this.oneKernel(f, kernels[0], depth);
    const attempts = [
      () => this.exponentials(f, depth),
      () => this.trigonometric(f, kernels, depth),
      () => this.logarithms(f, depth),
      () => this.radicals(f, kernels, depth),
      () => this.lambert(f, kernels, depth),
    ];
    for (const attempt of attempts) {
      const found = attempt();
      if (found !== null) return found;
    }
    throw new NoExactSolutionError('the equation mixes functions of the variable');
  }

  /** `P(g(x)) = 0` for a polynomial (or solvable) `P` and one function `g`. */
  private oneKernel(f: Sx, g: Sx, depth: number): Partial_ {
    const inner = inKernel(f, g, this.x, sxSym(this.place));
    if (inner === null)
      throw new NoExactSolutionError('the equation mixes functions of the variable');
    const values = new ExactSolver(this.place, this.options).solve(inner, depth + 1);
    if (values.unresolved.length > 0 || values.families.length > 0) {
      throw new NoExactSolutionError('the values of the inner function have no exact form');
    }
    const out = empty();
    for (const { value } of values.roots) merge(out, this.invert(g, value, depth + 1), 1);
    return out;
  }

  /** Solve `u = c` for each value, with a period for periodic functions. */
  private inner(u: Sx, values: readonly Sx[], period: Sx | null, depth: number): Partial_ {
    const out = empty();
    for (const c of values) {
      if (period === null) {
        merge(out, this.solve(sxSub(u, c), depth), 1);
        continue;
      }
      const line = linearIn(u, this.x);
      if (line === null) {
        throw new NoExactSolutionError('a periodic function has an argument that is not linear');
      }
      const slope = sxPow(line.a, SX_NEG_ONE);
      let step = sxExpand(sxMul(period, slope));
      if (isConstant(step) && sxConstantSign(step) === -1) step = sxNeg(step);
      out.families.push({ base: tidy(sxMul(sxSub(c, line.b), slope)), period: step });
    }
    return out;
  }

  /** Solve `g(x) = y` for one function `g`. */
  private invert(g: Sx, y: Sx, depth: number): Partial_ {
    const { real } = this.options;
    if (g.kind === 'pow') {
      if (sxHas(g.exp, this.x)) {
        if (sxIsZero(y)) return empty();
        if (!sxHas(g.base, this.x)) {
          return this.inner(sxMul(g.exp, sxCall('log', g.base)), [sxCall('log', y)], null, depth);
        }
        // u^u = y has u = exp(W(log(y))).
        if (g.exp.key !== g.base.key) throw new NoExactSolutionError('the power has no inverse');
        const roots = this.lambertValues(sxCall('log', y)).map((w) => sxCall('exp', w));
        return this.inner(g.base, roots, null, depth);
      }
      const r = sxRational(g.exp);
      if (r === null) {
        return this.inner(g.base, [sxPow(y, sxPow(g.exp, SX_NEG_ONE))], null, depth);
      }
      // A principal root of even order is never negative.
      if (r.den % 2n === 0n && isConstant(y) && sxConstantSign(y) === -1) return empty();
      return this.inner(g.base, [sxExpand(sxPow(y, sxRat({ num: r.den, den: 1n })))], null, depth);
    }
    if (g.kind !== 'call' || g.args.length !== 1) {
      throw new NoExactSolutionError('the function has no inverse here');
    }
    const [u] = g.args;
    const twoPi = sxMul(SX_TWO, SX_PI);
    const sign = isConstant(y) ? sxConstantSign(y) : null;
    const outside = (): boolean => {
      if (!real || !isConstant(y)) return false;
      return sxConstantSign(sxSub(sxCall('abs', y), SX_ONE)) === 1;
    };
    switch (g.fn) {
      case 'exp':
        if (sign === 0) return empty();
        if (sign === -1) {
          if (real) return empty();
          return this.inner(u, [sxAdd(sxCall('log', sxNeg(y)), sxMul(SX_PI, SX_I))], null, depth);
        }
        if (real && isConstant(y) && sign === null) return empty();
        return this.inner(u, [sxCall('log', y)], null, depth);
      case 'log':
        return this.inner(u, [sxCall('exp', y)], null, depth);
      case 'sin':
      case 'cos': {
        if (outside()) return empty();
        const a = sxCall(g.fn === 'sin' ? 'asin' : 'acos', y);
        const b = g.fn === 'sin' ? sxSub(SX_PI, a) : sxNeg(a);
        const same = sxIsZero(sxCall('sin', sxMul(sxNum(1, 2), sxSub(a, b))));
        return this.inner(u, same ? [a] : [a, b], twoPi, depth);
      }
      case 'tan':
        return this.inner(u, [sxCall('atan', y)], SX_PI, depth);
      case 'cot':
        return this.inner(
          u,
          [sign === 0 ? sxMul(sxNum(1, 2), SX_PI) : sxCall('atan', sxPow(y, SX_NEG_ONE))],
          SX_PI,
          depth
        );
      case 'sec':
      case 'csc':
        if (sign === 0) return empty();
        return this.invert(sxCall(g.fn === 'sec' ? 'cos' : 'sin', u), sxPow(y, SX_NEG_ONE), depth);
      case 'sinh':
        return this.inner(u, [sxCall('asinh', y)], null, depth);
      case 'cosh': {
        if (real && isConstant(y) && sxConstantSign(sxSub(y, SX_ONE)) === -1) return empty();
        const a = sxCall('acosh', y);
        return this.inner(u, sxIsZero(a) ? [SX_ZERO] : [sxNeg(a), a], null, depth);
      }
      case 'tanh':
        if (outside()) return empty();
        return this.inner(u, [sxCall('atanh', y)], null, depth);
      case 'asin':
      case 'acos':
      case 'atan':
      case 'asinh':
      case 'acosh':
      case 'atanh': {
        let value: Sx;
        try {
          value = sxCall(g.fn.slice(1), y);
        } catch (error) {
          // atan never has the values where tan has its poles.
          if (error instanceof SxDomainError) return empty();
          throw error;
        }
        return this.inner(u, [value], null, depth);
      }
      case 'abs':
        if (sign === -1) return empty();
        return this.inner(u, sign === 0 ? [SX_ZERO] : [sxNeg(y), y], null, depth);
      case 'cbrt':
        return this.inner(u, [sxPow(y, sxNum(3))], null, depth);
      case 'lambertW':
        return this.inner(u, [sxMul(y, sxCall('exp', y))], null, depth);
      default:
        throw new NoExactSolutionError(`${g.fn} has no inverse rule`);
    }
  }

  /** The values of `W(z)`: both real branches where both are real. */
  private lambertValues(z: Sx): Sx[] {
    const main = sxCall('lambertW', z);
    if (!isConstant(z) || sxConstantSign(z) !== -1) return [main];
    const edge = sxConstantSign(sxAdd(z, sxCall('exp', SX_NEG_ONE)));
    if (edge === 0) return [SX_NEG_ONE];
    if (edge === 1) return [sxCall('lambertW', z, SX_NEG_ONE), main];
    return this.options.real === true ? [] : [main];
  }

  /** Exponentials with commensurate exponents become powers of one exponential. */
  private exponentials(f: Sx, depth: number): Partial_ | null {
    const { x } = this;
    const hyperbolic = rewriteHyperbolic(f, x);
    const calls = [...kernelsOf(hyperbolic, x).values()];
    const lines: Array<{ key: string; a: Sx; b: Sx }> = [];
    for (const k of calls) {
      let line: { a: Sx; b: Sx } | null = null;
      if (k.kind === 'call' && k.fn === 'exp') line = linearIn(k.args[0], x);
      else if (k.kind === 'pow' && sxHas(k.exp, x) && !sxHas(k.base, x)) {
        line = linearIn(sxMul(k.exp, sxCall('log', k.base)), x);
      }
      if (line === null) return null;
      lines.push({ key: k.key, ...line });
    }
    if (lines.length === 0 || (lines.length === 1 && hyperbolic.key === f.key)) return null;
    const ratios = lines.map((l) => sxRational(sxSimplify(sxDiv(l.a, lines[0].a))));
    let den = 1n;
    for (const r of ratios) {
      if (r === null) return null;
      den = (den / gcdBig(den, r.den)) * r.den;
    }
    const table = new Map<string, Sx>();
    let shared = 0n;
    ratios.forEach((r) => {
      if (r !== null) shared = gcdBig(shared, (r.num * den) / r.den);
    });
    lines.forEach((l, i) => {
      const r = ratios[i] as BigRat;
      const power = (r.num * den) / r.den / shared;
      table.set(l.key, sxMul(sxCall('exp', l.b), sxPow(sxSym(this.place), sxNum(power))));
    });
    const inner = sxReplaceKeys(hyperbolic, table);
    if (sxHas(inner, x)) return null;
    const unit = sxMul(lines[0].a, sxNum(shared, den), sxSym(x));
    const values = new ExactSolver(this.place, this.options).solve(inner, depth + 1);
    if (values.unresolved.length > 0 || values.families.length > 0) return null;
    const out = empty();
    for (const { value } of values.roots) {
      if (sxIsZeroNum(value)) continue;
      merge(out, this.invert(sxCall('exp', unit), value, depth + 1), 1);
    }
    return out;
  }

  /** Sine, cosine and tangent of multiples of one linear argument. */
  private trigonometric(f: Sx, kernels: readonly Sx[], depth: number): Partial_ | null {
    const { x } = this;
    const lines: Array<{ call: Extract<Sx, { kind: 'call' }>; a: Sx; b: Sx }> = [];
    for (const k of kernels) {
      if (k.kind !== 'call' || !['sin', 'cos', 'tan', 'cot', 'sec', 'csc'].includes(k.fn)) {
        return null;
      }
      const line = linearIn(k.args[0], x);
      if (line === null) return null;
      lines.push({ call: k, ...line });
    }
    let den = 1n;
    const ratios: BigRat[] = [];
    for (const l of lines) {
      const r = sxRational(sxSimplify(sxDiv(l.a, lines[0].a)));
      if (r === null) return null;
      ratios.push(r);
      den = (den / gcdBig(den, r.den)) * r.den;
    }
    let shared = 0n;
    for (const r of ratios) shared = gcdBig(shared, (r.num * den) / r.den);
    const unit = sxAdd(
      sxMul(lines[0].a, sxNum(shared, den), sxSym(x)),
      sxMul(lines[0].b, sxDiv(sxNum(shared), sxMul(sxNum(den), sxRat(ratios[0]))))
    );
    const s = sxSym('s_wave_');
    const c = sxSym('c_wave_');
    const table = new Map<string, Sx>();
    for (let i = 0; i < lines.length; i++) {
      const n = Number((ratios[i].num * den) / ratios[i].den / shared);
      if (Math.abs(n) > 8) return null;
      const rest = sxSimplify(sxSub(lines[i].call.args[0], sxMul(sxNum(n), unit)));
      if (sxHas(rest, x)) return null;
      const [sn, cn] = multipleAngle(Math.abs(n), s, c);
      const sine = n < 0 ? sxNeg(sn) : sn;
      const S = sxAdd(sxMul(sine, sxCall('cos', rest)), sxMul(cn, sxCall('sin', rest)));
      const C = sxSub(sxMul(cn, sxCall('cos', rest)), sxMul(sine, sxCall('sin', rest)));
      const value: Record<string, () => Sx> = {
        sin: () => S,
        cos: () => C,
        tan: () => sxDiv(S, C),
        cot: () => sxDiv(C, S),
        sec: () => sxPow(C, SX_NEG_ONE),
        csc: () => sxPow(S, SX_NEG_ONE),
      };
      table.set(lines[i].call.key, value[lines[i].call.fn]());
    }
    const whole = sxNumerDenom(sxReplaceKeys(f, table)).num;
    const attempt = (
      target: 'sin' | 'cos',
      own: string,
      other: string,
      otherSquare: Sx
    ): Partial_ | null => {
      const coefficients = sxCoefficients(whole, other);
      if (coefficients === null || coefficients.some((v, k) => k % 2 === 1 && !sxIsZero(v))) {
        return null;
      }
      const poly = sxAdd(
        ...coefficients.map((v, k) =>
          k % 2 === 1 ? SX_ZERO : sxMul(v, sxPow(otherSquare, sxNum(k / 2)))
        )
      );
      const values = new ExactSolver(own, this.options).solve(sxExpand(poly), depth + 1);
      if (values.unresolved.length > 0 || values.families.length > 0) return null;
      const out = empty();
      for (const { value } of values.roots) {
        merge(out, this.invert(sxCall(target, unit), value, depth + 1), 1);
      }
      return out;
    };
    // a*sin(u) + b*cos(u) = 0 is tan(u) = -b/a.
    const alpha = sxCoefficients(whole, 's_wave_');
    if (alpha !== null && alpha.length === 2 && !sxHas(alpha[1], 'c_wave_')) {
      const beta = sxCoefficients(alpha[0], 'c_wave_');
      if (beta !== null && beta.length === 2 && sxIsZero(beta[0])) {
        return this.invert(
          sxCall('tan', unit),
          sxSimplify(sxDiv(sxNeg(beta[1]), alpha[1])),
          depth + 1
        );
      }
    }
    const one = (v: Sx): Sx => sxSub(SX_ONE, sxPow(v, SX_TWO));
    const direct =
      attempt('sin', 's_wave_', 'c_wave_', one(s)) ?? attempt('cos', 'c_wave_', 's_wave_', one(c));
    if (direct !== null) return direct;
    // The tangent half-angle: s = 2t/(1 + t^2), c = (1 - t^2)/(1 + t^2).
    const t = sxSym('t_half_');
    const square = sxPow(t, SX_TWO);
    const scale = sxPow(sxAdd(SX_ONE, square), SX_NEG_ONE);
    const half = sxReplaceKeys(
      whole,
      new Map([
        [s.key, sxMul(SX_TWO, t, scale)],
        [c.key, sxMul(sxSub(SX_ONE, square), scale)],
      ])
    );
    const values = new ExactSolver('t_half_', this.options).solve(half, depth + 1);
    if (values.unresolved.length > 0) return null;
    const out = empty();
    const twoPi = sxMul(SX_TWO, SX_PI);
    for (const { value } of values.roots) {
      const angle = sxMul(SX_TWO, sxCall('atan', value));
      merge(out, this.inner(unit, [angle], twoPi, depth + 1), 1);
    }
    const atPi = sxReplaceKeys(
      whole,
      new Map([
        [s.key, SX_ZERO],
        [c.key, SX_NEG_ONE],
      ])
    );
    if (sxIsZero(atPi)) merge(out, this.inner(unit, [SX_PI], twoPi, depth + 1), 1);
    return out;
  }

  /** `r1*log(u1) + r2*log(u2) + ... = c` with integer `r` becomes `u1^r1*u2^r2 = exp(c)`. */
  private logarithms(f: Sx, depth: number): Partial_ | null {
    const terms = f.kind === 'add' ? f.terms : [f];
    let product: Sx = SX_ONE;
    let constant: Sx = SX_ZERO;
    let den = 1n;
    const parts: Array<{ r: BigRat; u: Sx }> = [];
    for (const t of terms) {
      if (!sxHas(t, this.x)) {
        constant = sxAdd(constant, t);
        continue;
      }
      const factors = t.kind === 'mul' ? t.factors : [t];
      const moving = factors.filter((v) => sxHas(v, this.x));
      const r = sxRational(sxMul(...factors.filter((v) => !moving.includes(v))));
      const [call] = moving;
      if (moving.length !== 1 || r === null || call.kind !== 'call' || call.fn !== 'log') {
        return null;
      }
      parts.push({ r, u: call.args[0] });
      den = (den / gcdBig(den, r.den)) * r.den;
    }
    for (const { r, u } of parts) {
      product = sxMul(product, sxPow(u, sxNum((r.num * den) / r.den)));
    }
    return this.solve(sxSub(product, sxCall('exp', sxMul(sxNum(-den), constant))), depth + 1);
  }

  /** Clear one square or cube root with the norm of the equation, then test the candidates. */
  private radicals(f: Sx, kernels: readonly Sx[], depth: number): Partial_ | null {
    if (kernels.some((k) => k.kind === 'call' && k.fn === 'cbrt')) {
      const visit = (n: Sx): Sx => {
        if (!sxHas(n, this.x)) return n;
        const y = sxMapChildren(n, visit);
        return y.kind === 'call' && y.fn === 'cbrt' ? sxPow(y.args[0], sxNum(1, 3)) : y;
      };
      return this.solve(visit(f), depth + 1);
    }
    const root = kernels.find((k) => k.kind === 'pow' && !sxHas(k.exp, this.x));
    if (root === undefined || root.kind !== 'pow') return null;
    const r = sxRational(root.exp);
    if (r === null || (r.den !== 2n && r.den !== 3n)) return null;
    const order = Number(r.den);
    const visit = (n: Sx): Sx => {
      if (n.kind === 'pow' && n.base.key === root.base.key) {
        const e = sxRational(n.exp);
        if (e !== null && r.den % e.den === 0n) {
          const steps = Number((e.num * r.den) / e.den);
          const whole = Math.floor(steps / order);
          return sxMul(
            sxPow(root.base, sxNum(whole)),
            sxPow(sxSym(this.place), sxNum(steps - whole * order))
          );
        }
      }
      return sxHas(n, this.x) ? sxMapChildren(n, visit) : n;
    };
    const poly = sxCoefficients(visit(f), this.place);
    if (poly === null) return null;
    // Reduce with g^order = base.
    const c: Sx[] = Array.from({ length: order }, () => SX_ZERO);
    poly.forEach((v, k) => {
      const whole = Math.floor(k / order);
      c[k % order] = sxAdd(c[k % order], sxMul(v, sxPow(root.base, sxNum(whole))));
    });
    const B = root.base;
    const norm =
      order === 2
        ? sxSub(sxPow(c[0], SX_TWO), sxMul(sxPow(c[1], SX_TWO), B))
        : sxAdd(
            sxPow(c[0], sxNum(3)),
            sxMul(sxPow(c[1], sxNum(3)), B),
            sxMul(sxPow(c[2], sxNum(3)), sxPow(B, SX_TWO)),
            sxMul(sxNum(-3), c[0], c[1], c[2], B)
          );
    return this.solve(sxExpand(norm), depth + 1);
  }

  /** `p*x + q + c*exp(a*x + b) = 0`, `(p*x + q)*exp(a*x + b) = c` and the logarithmic forms. */
  private lambert(f: Sx, kernels: readonly Sx[], depth: number): Partial_ | null {
    const { x } = this;
    const moving = kernels.filter((k) => k.kind !== 'sym');
    if (moving.length !== 1) return null;
    const [g] = moving;
    const inPlace = sxReplaceKeys(f, new Map([[g.key, sxSym(this.place)]]));
    const parts = sxCoefficients(inPlace, this.place);
    if (parts === null || parts.length !== 2) return null;
    const [free, factor] = parts;
    const exponent =
      g.kind === 'call' && g.fn === 'exp'
        ? g.args[0]
        : g.kind === 'pow' && !sxHas(g.base, x)
          ? sxMul(g.exp, sxCall('log', g.base))
          : null;
    const out = empty();
    if (exponent !== null) {
      const line = linearIn(exponent, x);
      if (line === null) return null;
      // Both forms give (p*x + q)*exp(s*(a*x + b)) = c with s = 1 or -1.
      let poly: { a: Sx; b: Sx } | null;
      let s: Sx;
      let c: Sx;
      if (!sxHas(free, x)) {
        poly = linearIn(factor, x);
        s = SX_ONE;
        c = sxNeg(free);
      } else if (!sxHas(factor, x)) {
        poly = linearIn(free, x);
        s = SX_NEG_ONE;
        c = sxNeg(factor);
      } else return null;
      if (poly === null) return null;
      const a = sxMul(s, line.a);
      const b = sxMul(s, line.b);
      const shift = sxDiv(poly.b, poly.a);
      const z = sxSimplify(
        sxMul(a, c, sxPow(poly.a, SX_NEG_ONE), sxCall('exp', sxSub(sxMul(a, shift), b)))
      );
      for (const w of this.lambertValues(z)) {
        out.roots.push({ value: tidy(sxSub(sxDiv(w, a), shift)), mult: 1 });
      }
      return out;
    }
    if (g.kind === 'call' && g.fn === 'log') {
      // With t = log(u): x is linear in exp(t).
      const line = linearIn(g.args[0], x);
      if (line === null) return null;
      const t = sxSym(this.place);
      const at = sxDiv(sxSub(sxCall('exp', t), line.b), line.a);
      const values = new ExactSolver(this.place, this.options).solve(
        sxReplaceSymbol(inPlace, x, at),
        depth + 1
      );
      if (values.unresolved.length > 0 || values.families.length > 0) return null;
      for (const { value } of values.roots) {
        out.roots.push({ value: tidy(sxReplaceSymbol(at, this.place, value)), mult: 1 });
      }
      return out;
    }
    return null;
  }
}

/** Every value solves one factor. */
class IdentityFound extends Error {}

const gcdBig = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcdBig(b, a % b));

const tidy = (e: Sx): Sx => (isConstant(e) ? sxExpand(e) : sxSimplify(e));

function merge(into: Partial_, from: Partial_, mult: number): void {
  for (const r of from.roots) into.roots.push({ value: r.value, mult: r.mult * mult });
  into.families.push(...from.families);
  for (const u of from.unresolved) into.unresolved.push({ poly: u.poly, mult: u.mult * mult });
}

function rewriteHyperbolic(e: Sx, x: string): Sx {
  if (!sxHas(e, x)) return e;
  const y = sxMapChildren(e, (c) => rewriteHyperbolic(c, x));
  if (y.kind !== 'call' || !['sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch'].includes(y.fn)) {
    return y;
  }
  const up = sxCall('exp', y.args[0]);
  const down = sxCall('exp', sxNeg(y.args[0]));
  const plus = sxAdd(up, down);
  const minus = sxSub(up, down);
  const half = sxNum(1, 2);
  const forms: Record<string, () => Sx> = {
    sinh: () => sxMul(half, minus),
    cosh: () => sxMul(half, plus),
    tanh: () => sxDiv(minus, plus),
    coth: () => sxDiv(plus, minus),
    sech: () => sxDiv(SX_TWO, plus),
    csch: () => sxDiv(SX_TWO, minus),
  };
  return forms[y.fn]();
}

/** `sin(n*u)` and `cos(n*u)` as polynomials in `s = sin(u)` and `c = cos(u)`. */
function multipleAngle(n: number, s: Sx, c: Sx): [Sx, Sx] {
  let sn: Sx = SX_ZERO;
  let cn: Sx = SX_ONE;
  for (let k = 0; k < n; k++) {
    [sn, cn] = [
      sxExpand(sxAdd(sxMul(sn, c), sxMul(cn, s))),
      sxExpand(sxSub(sxMul(cn, c), sxMul(sn, s))),
    ];
  }
  return [sn, cn];
}

/** True when `e` vanishes at `x = value`; a value that cannot be tested is accepted. */
function satisfies(e: Sx, x: string, value: Sx): boolean {
  const at = sxValueAt(e, x, value);
  if (at === null) return false;
  if (!isConstant(at)) return true;
  try {
    const v = evaluateSx(at);
    if (Number.isNaN(v.re) || Number.isNaN(v.im)) return false;
    if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) return false;
    // The terms of the unevaluated sum give the scale of the rounding error.
    const probe = evaluateSx(e, { [x]: scopeValue(value) });
    const size = Math.max(v.m, probe.m, 1);
    return Math.hypot(v.re, v.im) <= 1e-9 * size;
  } catch (error) {
    if (error instanceof SxDomainError) return false;
    return true;
  }
}

function scopeValue(e: Sx): { re: number; im: number } {
  const v = evaluateSx(e);
  return { re: v.re, im: Math.abs(v.im) < 1e-13 * Math.max(v.m, 1) ? 0 : v.im };
}

/** Join two families that are half a period apart: `0 + 2*pi*k` and `pi + 2*pi*k` is `pi*k`. */
function joinFamilies(families: readonly SolutionFamily[]): SolutionFamily[] {
  const list = [...families];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const [a, b] = [list[i], list[j]];
      const step = sxDiv(sxSub(b.base, a.base), a.period);
      if (a.period.key !== b.period.key || !isConstant(step)) continue;
      const half = sxRational(sxSimplify(step));
      if (half === null || half.den !== 2n) continue;
      list[i] = { base: a.base, period: sxMul(sxNum(1, 2), a.period) };
      list.splice(j, 1);
      return joinFamilies(list);
    }
  }
  return list;
}

/**
 * The exact solution set of `equation = 0` in the symbol `x`.
 *
 * Every isolated solution without parameters is checked against the equation, so a false root of
 * a squared equation is left out.
 *
 * @throws NoExactSolutionError when the form of the equation has no rule
 */
export function solveEquation(equation: Sx, x: string, options: EquationOptions = {}): SolutionSet {
  const target = sxHas(equation, x) ? equation : sxExpand(equation);
  let found: Partial_;
  try {
    found = new ExactSolver(x, options).solve(
      sxHas(sxCancel(target), x) ? target : sxCancel(target)
    );
  } catch (error) {
    if (!(error instanceof IdentityFound)) throw error;
    return { roots: [], multiplicities: [], families: [], unresolved: [], identity: true };
  }
  const roots = new Map<string, { value: Sx; mult: number }>();
  for (const r of found.roots) {
    if (!satisfies(target, x, r.value)) continue;
    if (options.real === true && isConstant(r.value) && isRealConstant(r.value) !== true) continue;
    const twin = [...roots.values()].find(
      (q) =>
        q.value.key === r.value.key ||
        (isConstant(q.value) && isConstant(r.value) && sxIsZero(sxSub(q.value, r.value)))
    );
    if (twin === undefined) roots.set(r.value.key, r);
    else twin.mult += r.mult;
  }
  const families: SolutionFamily[] = [];
  for (const f of found.families) {
    if (!satisfies(target, x, f.base)) continue;
    if (options.real === true && isConstant(f.base) && isRealConstant(f.base) !== true) continue;
    const twin = families.some((g) => {
      const q = sxDiv(sxSub(g.base, f.base), g.period);
      if (g.period.key !== f.period.key || !isConstant(q)) return false;
      const v = evaluateSx(q).re;
      return Math.abs(v - Math.round(v)) < 1e-10;
    });
    if (!twin) families.push(f);
  }
  const list = [...roots.values()];
  return {
    roots: list.map((r) => r.value),
    multiplicities: list.map((r) => r.mult),
    families: joinFamilies(families),
    unresolved: found.unresolved,
    identity: false,
  };
}
