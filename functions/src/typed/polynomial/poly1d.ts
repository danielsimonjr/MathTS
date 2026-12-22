/**
 * Immutable 1-D polynomial object (`Poly1d` / `poly1d`) matching `numpy.poly1d`.
 *
 * Coefficient-order convention:
 * - Uses **descending** power order (`coeffs[0]*x^n + ... + coeffs[n]`),
 *   matching `numpy.poly1d`.
 * - Construct either via `poly1d(coeffs, r?, variable?)` or `new Poly1d(coeffs, r?, variable?)`.
 *   When `r` is `true`, the first argument is interpreted as the polynomial's roots.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cleanZero,
  convolveReal,
  evalAscendingComplex,
  evalAscendingScalar,
  makeComplex,
  readRealVector,
  trimDescending,
  type RealVectorInput,
} from './helpers.js';
import { poly, roots } from './roots.js';
import { polydiv, polyint, polypow } from './power-series.js';

/** Operand accepted by `Poly1d` arithmetic methods (`Poly1d`, scalar number, or descending coefficient array). */
export type Poly1dOperand = Poly1d | number | RealVectorInput;

/** Result of `Poly1d.div`. */
export interface Poly1dDivResult {
  /** Quotient polynomial. */
  quotient: Poly1d;
  /** Remainder polynomial. */
  remainder: Poly1d;
}

/**
 * A one-dimensional polynomial object with **descending** power-basis coefficients,
 * matching `numpy.poly1d`.
 *
 * Construct with {@link poly1d} or `new Poly1d(cOrR, r?, variable?)`.
 */
export class Poly1d {
  /** Descending coefficients `[a_n, a_{n-1}, ..., a_0]` with leading zeros stripped. */
  readonly coeffs: readonly number[];
  /** Independent variable symbol used by {@link toString} (default `'x'`). */
  readonly variable: string;

  constructor(cOrR: Poly1d | RealVectorInput, r = false, variable = 'x') {
    if (typeof r !== 'boolean') {
      throw new TypeError('poly1d: r must be a boolean');
    }
    if (typeof variable !== 'string' || variable.length === 0) {
      throw new TypeError('poly1d: variable must be a non-empty string');
    }
    if (cOrR instanceof Poly1d) {
      this.coeffs = r ? poly(cOrR.coeffs) : cOrR.coeffs.slice();
      this.variable = variable;
      return;
    }
    const vec = readRealVector('poly1d', cOrR);
    this.coeffs = r ? poly(vec) : trimDescending(vec);
    this.variable = variable;
  }

  /** Alias for {@link coeffs} (`numpy.poly1d.c`). */
  get c(): readonly number[] {
    return this.coeffs;
  }

  /** Polynomial degree (`coeffs.length - 1`, or `0` for the zero polynomial). */
  get order(): number {
    return this.coeffs.length - 1;
  }

  /** All real and complex roots of the polynomial (`numpy.poly1d.roots`). */
  get roots(): Complex[] {
    return roots(this.coeffs);
  }

  /** Alias for {@link roots} (`numpy.poly1d.r`). */
  get r(): Complex[] {
    return this.roots;
  }

  /** Evaluate this polynomial at a scalar (`number` or `Complex`), array, nested array, or Matrix. */
  eval(x: number): number;
  eval(x: Complex): Complex;
  eval(x: readonly number[] | Float64Array): number[];
  eval(x: unknown): number | Complex | unknown;
  eval(x: unknown): number | Complex | unknown {
    const asc = this.coeffs.slice().reverse();
    const evalOne = (v: unknown): number | Complex | unknown => {
      if (typeof v === 'number') {
        return evalAscendingScalar(asc, v);
      }
      if (isComplex(v)) {
        const pairs = asc.map((re) => ({ re, im: 0 }));
        const ev = evalAscendingComplex(pairs, v.re, v.im);
        return makeComplex(ev.valRe, ev.valIm);
      }
      if (Array.isArray(v)) {
        return v.map((item) => evalOne(item));
      }
      if (ArrayBuffer.isView(v) && !(v instanceof DataView)) {
        const arr = readRealVector('poly1d.eval', v);
        return arr.map((item) => evalAscendingScalar(asc, item));
      }
      if (typeof v === 'object' && v !== null && 'map' in v && typeof v.map === 'function') {
        return (v.map as (fn: (item: unknown) => unknown) => unknown)((item) => evalOne(item));
      }
      throw new TypeError('poly1d.eval: x must be a number, Complex, array, or Matrix');
    };
    return evalOne(x);
  }

  /** Negate this polynomial (`-p(x)`). */
  neg(): Poly1d {
    return new Poly1d(
      this.coeffs.map((v) => cleanZero(-v)),
      false,
      this.variable
    );
  }

  /** Add another polynomial, scalar, or descending coefficient array. */
  add(other: Poly1dOperand): Poly1d {
    const b = coerceOperand(other, this.variable);
    const na = this.coeffs.length;
    const nb = b.coeffs.length;
    const len = Math.max(na, nb);
    const out = new Array<number>(len).fill(0);
    for (let i = 0; i < na; i++) out[len - na + i] += this.coeffs[i];
    for (let i = 0; i < nb; i++) out[len - nb + i] += b.coeffs[i];
    return new Poly1d(out, false, this.variable);
  }

  /** Subtract another polynomial, scalar, or descending coefficient array. */
  sub(other: Poly1dOperand): Poly1d {
    const b = coerceOperand(other, this.variable);
    return this.add(b.neg());
  }

  /** Multiply by another polynomial, scalar, or descending coefficient array. */
  mul(other: Poly1dOperand): Poly1d {
    const b = coerceOperand(other, this.variable);
    const prod = convolveReal('poly1d.mul', this.coeffs, b.coeffs);
    return new Poly1d(prod, false, this.variable);
  }

  /** Divide by another polynomial, returning `{ quotient, remainder }`. */
  div(other: Poly1dOperand): Poly1dDivResult {
    const b = coerceOperand(other, this.variable);
    const { quotient, remainder } = polydiv(this.coeffs, b.coeffs, { order: 'descending' });
    return {
      quotient: new Poly1d(quotient, false, this.variable),
      remainder: new Poly1d(remainder, false, this.variable),
    };
  }

  /** Raise this polynomial to a non-negative integer power `n`. */
  pow(n: number): Poly1d {
    const asc = this.coeffs.slice().reverse();
    const resAsc = polypow(asc, n);
    return new Poly1d(resAsc.slice().reverse(), false, this.variable);
  }

  /** Return the `m`-th derivative polynomial (default `m = 1`). */
  deriv(m = 1): Poly1d {
    if (typeof m !== 'number' || !Number.isInteger(m)) {
      throw new TypeError('poly1d.deriv: m must be a non-negative integer');
    }
    if (m < 0) {
      throw new RangeError('poly1d.deriv: m must be a non-negative integer');
    }
    let cur = this.coeffs.slice();
    for (let step = 0; step < m; step++) {
      const deg = cur.length - 1;
      if (deg <= 0) {
        cur = [0];
        break;
      }
      const next = new Array<number>(deg);
      for (let i = 0; i < deg; i++) {
        next[i] = cur[i] * (deg - i);
      }
      cur = trimDescending(next);
    }
    return new Poly1d(cur, false, this.variable);
  }

  /** Return the `m`-th antiderivative polynomial with integration constant(s) `k` (default `m = 1, k = 0`). */
  integ(m = 1, k: number | readonly number[] = 0): Poly1d {
    const integrated = polyint(this.coeffs, { m, k, order: 'descending' });
    return new Poly1d(integrated, false, this.variable);
  }

  /** Format as a readable algebraic expression in `this.variable`. */
  toString(): string {
    const deg = this.coeffs.length - 1;
    const parts: string[] = [];
    for (let i = 0; i <= deg; i++) {
      const c = this.coeffs[i];
      if (c === 0) continue;
      const p = deg - i;
      const absC = Math.abs(c);
      const sign = c < 0 ? (parts.length === 0 ? '-' : ' - ') : parts.length === 0 ? '' : ' + ';
      if (p === 0) {
        parts.push(`${sign}${absC}`);
      } else {
        const coeffStr = absC === 1 ? '' : `${absC}*`;
        const varStr = p === 1 ? this.variable : `${this.variable}^${p}`;
        parts.push(`${sign}${coeffStr}${varStr}`);
      }
    }
    return parts.length === 0 ? '0' : parts.join('');
  }
}

function coerceOperand(op: Poly1dOperand, variable: string): Poly1d {
  if (op instanceof Poly1d) return op;
  if (typeof op === 'number') return new Poly1d([op], false, variable);
  return new Poly1d(op, false, variable);
}

/**
 * Factory for a 1-D polynomial object ({@link Poly1d}) with **descending** coefficients,
 * matching `numpy.poly1d(c_or_r, r=False, variable='x')`.
 *
 * @param cOrR - Descending polynomial coefficients, or roots when `r` is `true`
 * @param r - If `true`, interpret `cOrR` as roots (default `false`)
 * @param variable - Variable name for formatting (default `'x'`)
 * @returns Immutable {@link Poly1d} instance
 *
 * @example
 * ```typescript
 * const p = poly1d([1, -3, 2]); // x^2 - 3x + 2
 * p.eval(4); // 6
 * p.deriv().coeffs; // [2, -3]
 * poly1d([1, 2], true).coeffs; // [1, -3, 2]
 * ```
 */
export function poly1d(cOrR: Poly1d | RealVectorInput, r = false, variable = 'x'): Poly1d {
  return new Poly1d(cOrR, r, variable);
}
