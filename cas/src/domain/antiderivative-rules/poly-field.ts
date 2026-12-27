/**
 * Polynomials in one variable whose coefficients are kernel expressions (#1619): the integrator
 * needs division, the extended gcd and partial fractions for denominators with parameters
 * (`1/(x^2 + a^2)`) and with roots in the coefficients (`x^2 + sqrt(2)*x + 1`).
 *
 * A polynomial is an array of coefficients, lowest degree first; zero is `[]`.
 *
 * @packageDocumentation
 */
import { exCancel, exIsZero } from '../calculus-kernel/ex-calculus.js';
import {
  EX_ONE,
  EX_ZERO,
  exAdd,
  exDiv,
  exIs,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSub,
  type Ex,
} from '../calculus-kernel/ex.js';

/** A polynomial with kernel coefficients, lowest degree first. */
export type ExPoly = readonly Ex[];

/** Simplify a coefficient: numbers stay as they are, the rest goes over one denominator. */
export function fieldNormal(c: Ex): Ex {
  if (c.k === 'num' || c.k === 'sym') return c;
  if (exIsZero(c)) return EX_ZERO;
  return exCancel(c);
}

/** Drop zero leading coefficients. */
export function trimExPoly(p: ExPoly): Ex[] {
  const out = p.map(fieldNormal);
  while (out.length > 0 && exIs(out[out.length - 1], 0)) out.pop();
  return out;
}

/** The degree; -1 for zero. */
export function degPoly(p: ExPoly): number {
  return p.length - 1;
}

/** `p + q`. */
export function addPoly(p: ExPoly, q: ExPoly): Ex[] {
  const n = Math.max(p.length, q.length);
  return trimExPoly(Array.from({ length: n }, (_, i) => exAdd(p[i] ?? EX_ZERO, q[i] ?? EX_ZERO)));
}

/** `c * p`. */
export function scalePolyEx(p: ExPoly, c: Ex): Ex[] {
  return trimExPoly(p.map((a) => exMul(a, c)));
}

/** `p * q`. */
export function mulPolyEx(p: ExPoly, q: ExPoly): Ex[] {
  if (p.length === 0 || q.length === 0) return [];
  const parts: Ex[][] = Array.from({ length: p.length + q.length - 1 }, () => []);
  p.forEach((a, i) => q.forEach((b, j) => parts[i + j].push(exMul(a, b))));
  return trimExPoly(parts.map((t) => exAdd(...t)));
}

/** `p^n` for an integer `n >= 0`. */
export function powPolyEx(p: ExPoly, n: number): Ex[] {
  let out: Ex[] = [EX_ONE];
  for (let i = 0; i < n; i++) out = mulPolyEx(out, p);
  return out;
}

/** The derivative of `p`. */
export function diffPolyEx(p: ExPoly): Ex[] {
  return trimExPoly(p.slice(1).map((c, i) => exMul(exRat(i + 1), c)));
}

/** The antiderivative of `p` that is 0 at 0. */
export function integratePolyEx(p: ExPoly): Ex[] {
  return p.length === 0 ? [] : [EX_ZERO, ...p.map((c, i) => exDiv(c, exRat(i + 1)))];
}

/** Quotient and remainder of `p / q`. */
export function divPolyEx(p: ExPoly, q: ExPoly): { quotient: Ex[]; remainder: Ex[] } {
  if (q.length === 0) throw new RangeError('polynomial division by zero');
  let rest = trimExPoly(p);
  const quotient: Ex[] = new Array<Ex>(Math.max(0, rest.length - q.length + 1)).fill(EX_ZERO);
  const lead = q[q.length - 1];
  while (rest.length >= q.length) {
    const shift = rest.length - q.length;
    const c = fieldNormal(exDiv(rest[rest.length - 1], lead));
    quotient[shift] = c;
    // The leading coefficients cancel by construction.
    const next = rest.slice(0, -1);
    for (let i = 0; i < q.length - 1; i++) {
      next[i + shift] = exSub(next[i + shift], exMul(c, q[i]));
    }
    rest = trimExPoly(next);
  }
  return { quotient: trimExPoly(quotient), remainder: rest };
}

/** The inverse of `p` modulo `q`, for coprime `p` and `q`. */
export function invertPolyMod(p: ExPoly, q: ExPoly): Ex[] {
  let r0: Ex[] = trimExPoly(q);
  let r1 = divPolyEx(p, q).remainder;
  let s0: Ex[] = [];
  let s1: Ex[] = [EX_ONE];
  while (r1.length > 1) {
    const { quotient, remainder } = divPolyEx(r0, r1);
    [r0, r1] = [r1, remainder];
    [s0, s1] = [s1, addPoly(s0, scalePolyEx(mulPolyEx(quotient, s1), exRat(-1)))];
  }
  if (r1.length === 0) throw new RangeError('the polynomials have a common factor');
  return divPolyEx(scalePolyEx(s1, exPow(r1[0], exRat(-1))), q).remainder;
}

/** `p(x + h)`. */
export function shiftPolyEx(p: ExPoly, h: Ex): Ex[] {
  let out: Ex[] = [];
  for (let i = p.length - 1; i >= 0; i--) out = addPoly(mulPolyEx(out, [h, EX_ONE]), [p[i]]);
  return out;
}

/** `p(v)`. */
export function evalPolyEx(p: ExPoly, v: Ex): Ex {
  let out: Ex = EX_ZERO;
  for (let i = p.length - 1; i >= 0; i--) out = exAdd(exMul(out, v), p[i]);
  return fieldNormal(out);
}

/** One term `numer / factor^power` of a partial-fraction decomposition. */
export interface PolyFraction {
  readonly numer: Ex[];
  readonly factor: Ex[];
  readonly power: number;
}

/**
 * The partial fractions of `p / Π factor_i^power_i` for pairwise coprime factors and
 * `deg p < deg` of the denominator.
 */
export function partialFractionsEx(
  p: ExPoly,
  factors: readonly { factor: Ex[]; power: number }[]
): PolyFraction[] {
  const out: PolyFraction[] = [];
  for (const { factor, power } of factors) {
    const own = powPolyEx(factor, power);
    let others: Ex[] = [EX_ONE];
    for (const f of factors) {
      if (f.factor !== factor) others = mulPolyEx(others, powPolyEx(f.factor, f.power));
    }
    let numer = divPolyEx(mulPolyEx(p, invertPolyMod(others, own)), own).remainder;
    // numer / factor^power in base `factor`
    for (let k = power; k >= 1 && numer.length > 0; k--) {
      const { quotient, remainder } = divPolyEx(numer, factor);
      if (remainder.length > 0) out.push({ numer: remainder, factor, power: k });
      numer = quotient;
    }
  }
  return out;
}

/** `-c` for each coefficient. */
export function negPolyEx(p: ExPoly): Ex[] {
  return p.map(exNeg);
}
