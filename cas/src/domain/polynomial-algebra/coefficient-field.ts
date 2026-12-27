/**
 * Polynomials over an abstract coefficient field, in one variable (dense) and in several (sparse).
 * The fields are the rationals, `GF(p)`, and the rational functions in the symbols that are not
 * variables of the polynomial.
 *
 * @packageDocumentation
 */

import { isPrimeExact } from '../../../../functions/src/combinatorics/integers.js';
import {
  bigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  type BigRat,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import { gcdBig } from '../symbolic-polynomial/exact-mpoly.js';
import { invModP } from '../../../../functions/src/typed/factorization/finite-field.js';
import {
  comparePowers,
  type MonomialOrder,
} from '../../../../functions/src/typed/polynomial/ideal.js';
import { sxCancel, sxCoefficients } from '../exact-expression/sx-rational.js';
import {
  type Sx,
  SX_ONE,
  SX_ZERO,
  sxAdd,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxSym,
} from '../exact-expression/sx.js';
import { printSx, requireVariable, toSx } from '../exact-expression/sx-text.js';

/** The operations of a coefficient field. */
export interface CoefficientField<T> {
  readonly zero: T;
  readonly one: T;
  read(e: Sx): T;
  write(a: T): Sx;
  add(a: T, b: T): T;
  neg(a: T): T;
  mul(a: T, b: T): T;
  inv(a: T): T;
  isZero(a: T): boolean;
}

/** Work that runs over any coefficient field. */
export interface FieldTask<R> {
  <T>(F: CoefficientField<T>): R;
}

const rationalField: CoefficientField<BigRat> = {
  zero: { num: 0n, den: 1n },
  one: { num: 1n, den: 1n },
  read(e) {
    const r = sxRational(e);
    if (r === null) throw new RangeError(`the coefficient ${printSx(e)} is not rational`);
    return r;
  },
  write: (a) => sxRat(a),
  add: bigRatAdd,
  neg: bigRatNeg,
  mul: bigRatMul,
  inv: (a) => bigRatDiv(bigRat(1n, 1n), a),
  isZero: (a) => a.num === 0n,
};

const functionField: CoefficientField<Sx> = {
  zero: SX_ZERO,
  one: SX_ONE,
  read: (e) => sxCancel(e),
  write: (a) => a,
  add: (a, b) => sxCancel(sxAdd(a, b)),
  neg: (a) => sxNeg(a),
  mul: (a, b) => sxCancel(sxMul(a, b)),
  inv: (a) => sxCancel(sxDiv(SX_ONE, a)),
  isZero: (a) => sxIsZeroNum(a),
};

/** The ring of the integers modulo `p`; a field for a prime `p`. */
export function residueRing(p: bigint): CoefficientField<bigint> {
  const mod = (a: bigint): bigint => ((a % p) + p) % p;
  return {
    zero: 0n,
    one: 1n,
    read(e) {
      const r = sxRational(e);
      if (r === null) throw new RangeError(`the coefficient ${printSx(e)} is not rational`);
      if (gcdBig(r.den, p) !== 1n) {
        throw new RangeError(`${r.den} has no inverse modulo ${p}`);
      }
      return mod(r.num * invModP(r.den, p));
    },
    write: (a) => sxNum(a),
    add: (a, b) => mod(a + b),
    neg: (a) => mod(-a),
    mul: (a, b) => mod(a * b),
    inv: (a) => invModP(a, p),
    isZero: (a) => a === 0n,
  };
}

/** Check a `modulus` option: undefined, or a prime number. */
export function primeModulus(modulus: unknown, caller: string): bigint | null {
  if (modulus === undefined) return null;
  if (typeof modulus !== 'number' && typeof modulus !== 'bigint') {
    throw new TypeError(`${caller}: modulus must be a prime number`);
  }
  if (typeof modulus === 'number' && !Number.isSafeInteger(modulus)) {
    throw new RangeError(`${caller}: modulus must be a prime number, got ${modulus}`);
  }
  const p = BigInt(modulus);
  if (p < 2n || !isPrimeExact(p)) {
    throw new RangeError(`${caller}: modulus must be a prime number, got ${modulus}`);
  }
  return p;
}

/** Run a task over the smallest field that holds the coefficients. */
export function overField<R>(
  coefficients: readonly Sx[],
  modulus: bigint | null,
  task: FieldTask<R>
): R {
  if (modulus !== null) return task(residueRing(modulus));
  return coefficients.every((c) => c.kind === 'num') ? task(rationalField) : task(functionField);
}

// ---------------------------------------------------------------------------
// One variable
// ---------------------------------------------------------------------------

/** Read polynomial text, or fail with a `TypeError`. */
export function polynomialInput(value: unknown, caller: string, name = 'the polynomial'): Sx {
  return toSx(value, caller, name);
}

/** The coefficients in one variable, lowest degree first, without trailing zeros. */
export function univariateCoefficients(e: Sx, x: string, caller: string): Sx[] {
  const c = sxCoefficients(e, x);
  if (c === null) throw new RangeError(`${caller}: ${printSx(e)} is not a polynomial in ${x}`);
  return c.length === 1 && sxIsZeroNum(c[0]) ? [] : c;
}

/** The variable argument, or the only symbol of the expressions. */
export function variableOf(
  expressions: readonly Sx[],
  variable: string | undefined,
  caller: string
): string {
  if (variable !== undefined) return requireVariable(variable, caller);
  const names = symbolsOf(expressions);
  if (names.length > 1) {
    throw new RangeError(`${caller}: name the variable, one of ${names.join(', ')}`);
  }
  return names[0] ?? 'x';
}

/** The symbols of some expressions in alphabetical order, without `pi`, `e` and `i`. */
export function symbolsOf(expressions: readonly Sx[]): string[] {
  const out = new Set<string>();
  for (const e of expressions) sxFreeSymbols(e, out);
  for (const constant of ['pi', 'e', 'i']) out.delete(constant);
  return [...out].sort();
}

/** Drop zero coefficients at the end. */
export function trimDense<T>(F: CoefficientField<T>, p: readonly T[]): T[] {
  let n = p.length;
  while (n > 0 && F.isZero(p[n - 1])) n--;
  return p.slice(0, n);
}

/** `a + c*b`. */
export function denseAdd<T>(
  F: CoefficientField<T>,
  a: readonly T[],
  b: readonly T[],
  c = F.one
): T[] {
  return trimDense(
    F,
    Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
      F.add(a[i] ?? F.zero, F.mul(c, b[i] ?? F.zero))
    )
  );
}

/** The product. */
export function denseMultiply<T>(F: CoefficientField<T>, a: readonly T[], b: readonly T[]): T[] {
  if (a.length === 0 || b.length === 0) return [];
  const out = Array.from({ length: a.length + b.length - 1 }, () => F.zero);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = F.add(out[i + j], F.mul(x, y)))));
  return trimDense(F, out);
}

/** Quotient and remainder. */
export function denseDivide<T>(
  F: CoefficientField<T>,
  a: readonly T[],
  b: readonly T[]
): { q: T[]; r: T[] } {
  if (b.length === 0) throw new RangeError('division by the zero polynomial');
  const r = [...a];
  const n = b.length - 1;
  const lead = F.inv(b[n]);
  const q = Array.from({ length: Math.max(0, a.length - n) }, () => F.zero);
  for (let i = r.length - 1; i >= n; i--) {
    if (F.isZero(r[i])) continue;
    const f = F.mul(r[i], lead);
    q[i - n] = f;
    b.forEach((c, j) => (r[i - n + j] = F.add(r[i - n + j], F.neg(F.mul(f, c)))));
  }
  return { q: trimDense(F, q), r: trimDense(F, r.slice(0, n)) };
}

/** The monic greatest common divisor `g = s*a + t*b`. */
export function denseExtendedGcd<T>(
  F: CoefficientField<T>,
  a: readonly T[],
  b: readonly T[]
): { g: T[]; s: T[]; t: T[] } {
  let [r0, r1]: T[][] = [[...a], [...b]];
  let [s0, s1]: T[][] = [[F.one], []];
  let [t0, t1]: T[][] = [[], [F.one]];
  const minus = F.neg(F.one);
  while (r1.length > 0) {
    const { q, r } = denseDivide(F, r0, r1);
    [r0, r1] = [r1, r];
    [s0, s1] = [s1, denseAdd(F, s0, denseMultiply(F, q, s1), minus)];
    [t0, t1] = [t1, denseAdd(F, t0, denseMultiply(F, q, t1), minus)];
  }
  if (r0.length === 0) return { g: [], s: [], t: [] };
  const c = F.inv(r0[r0.length - 1]);
  const scale = (p: readonly T[]): T[] => p.map((v) => F.mul(v, c));
  return { g: scale(r0), s: scale(s0), t: scale(t0) };
}

/** The derivative. */
export function denseDerivative<T>(F: CoefficientField<T>, p: readonly T[]): T[] {
  return trimDense(
    F,
    p.slice(1).map((c, i) => F.mul(F.read(sxNum(i + 1)), c))
  );
}

/** The polynomial as an expanded expression. */
export function writeDense<T>(F: CoefficientField<T>, p: readonly T[], x: string): Sx {
  return sxAdd(...p.map((c, i) => sxExpand(sxMul(F.write(c), sxPow(sxSym(x), sxNum(i))))));
}

// ---------------------------------------------------------------------------
// Several variables
// ---------------------------------------------------------------------------

/** One term of a sparse polynomial. */
export interface SparseTerm<T> {
  readonly powers: number[];
  readonly c: T;
}

/** A polynomial in several variables: terms in descending order, without zeros. */
export type SparsePoly<T> = ReadonlyArray<SparseTerm<T>>;

/** The terms of an expression in some variables. */
export function sparseTerms(e: Sx, vars: readonly string[], caller: string): Array<SparseTerm<Sx>> {
  if (vars.length === 0) return sxIsZeroNum(e) ? [] : [{ powers: [], c: e }];
  const [x, ...rest] = vars;
  return univariateCoefficients(e, x, caller).flatMap((c, k) =>
    sparseTerms(c, rest, caller).map((t) => ({ powers: [k, ...t.powers], c: t.c }))
  );
}

/** Collect equal monomials, drop zeros and sort in descending order. */
export function normalSparse<T>(
  F: CoefficientField<T>,
  terms: Iterable<SparseTerm<T>>,
  order: MonomialOrder
): Array<SparseTerm<T>> {
  const map = new Map<string, SparseTerm<T>>();
  for (const t of terms) {
    const key = t.powers.join();
    const old = map.get(key);
    map.set(key, old === undefined ? t : { powers: t.powers, c: F.add(old.c, t.c) });
  }
  return [...map.values()]
    .filter((t) => !F.isZero(t.c))
    .sort((a, b) => comparePowers(b.powers, a.powers, order));
}

/** Read an expression as a sparse polynomial. */
export function readSparse<T>(
  F: CoefficientField<T>,
  e: Sx,
  vars: readonly string[],
  order: MonomialOrder,
  caller: string
): Array<SparseTerm<T>> {
  return normalSparse(
    F,
    sparseTerms(e, vars, caller).map((t) => ({ powers: t.powers, c: F.read(t.c) })),
    order
  );
}

/** The product of the variables to some powers. */
export function monomialSx(powers: readonly number[], vars: readonly string[]): Sx {
  return sxMul(...powers.map((n, i) => sxPow(sxSym(vars[i]), sxNum(n))));
}

/** The polynomial as an expanded expression. */
export function writeSparse<T>(
  F: CoefficientField<T>,
  p: Iterable<SparseTerm<T>>,
  vars: readonly string[]
): Sx {
  return sxAdd(...[...p].map((t) => sxExpand(sxMul(F.write(t.c), monomialSx(t.powers, vars)))));
}

/**
 * Division of a polynomial by a list of polynomials: `p = sum(q_i*d_i) + r`, where no term of `r`
 * is divisible by a leading term of the `d_i`.
 *
 * @param usable - The divisors whose leading term may be used, all by default
 */
export function sparseDivide<T>(
  F: CoefficientField<T>,
  p: SparsePoly<T>,
  divisors: ReadonlyArray<SparsePoly<T>>,
  order: MonomialOrder,
  usable: (lead: SparseTerm<T>) => boolean = () => true
): { quotients: Array<Array<SparseTerm<T>>>; remainder: Array<SparseTerm<T>> } {
  const quotients = divisors.map((): Array<SparseTerm<T>> => []);
  const remainder: Array<SparseTerm<T>> = [];
  let rest = [...p];
  for (let steps = 0; rest.length > 0; steps++) {
    if (steps > 200000) throw new RangeError('the polynomial division needs too many steps');
    const [head] = rest;
    const at = divisors.findIndex(
      (d) => d.length > 0 && usable(d[0]) && d[0].powers.every((n, i) => n <= head.powers[i])
    );
    if (at < 0) {
      remainder.push(head);
      rest = rest.slice(1);
      continue;
    }
    const d = divisors[at];
    const factor: SparseTerm<T> = {
      powers: head.powers.map((n, i) => n - d[0].powers[i]),
      c: F.mul(head.c, F.inv(d[0].c)),
    };
    quotients[at].push(factor);
    const minus = F.neg(factor.c);
    rest = normalSparse(
      F,
      [
        ...rest,
        ...d.map((t) => ({
          powers: t.powers.map((n, i) => n + factor.powers[i]),
          c: F.mul(t.c, minus),
        })),
      ],
      order
    );
  }
  return { quotients, remainder };
}

/** Check a `monomialOrder` option. */
export function monomialOrderOf(
  value: unknown,
  caller: string,
  fallback: MonomialOrder
): MonomialOrder {
  if (value === undefined) return fallback;
  if (value !== 'lex' && value !== 'grlex' && value !== 'grevlex') {
    throw new RangeError(`${caller}: monomialOrder must be 'lex', 'grlex' or 'grevlex'`);
  }
  return value;
}

/** A list of variables: the argument, or the symbols of the expressions. */
export function variableList(
  value: string | readonly string[] | undefined,
  expressions: readonly Sx[],
  caller: string
): string[] {
  if (value === undefined) return symbolsOf(expressions);
  const list = typeof value === 'string' ? [value] : value;
  if (!Array.isArray(list)) throw new TypeError(`${caller}: the variables must be a list of names`);
  const names = list.map((v) => requireVariable(v, caller));
  if (new Set(names).size !== names.length)
    throw new RangeError(`${caller}: a variable is repeated`);
  return names;
}
