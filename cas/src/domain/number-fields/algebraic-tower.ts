/**
 * Exact algebraic constants as elements of one number field.
 *
 * The reader accepts rational numbers, `i`, radicals (also nested ones), `sin`, `cos` and `tan` of
 * rational multiples of `pi`, `Root([c0, c1, ...], k)` and `AlgebraicNumber` objects. Every
 * number that is read joins the field, and the numbers that were read before move along.
 *
 * @packageDocumentation
 */

import {
  Complex,
  Fraction,
  FRACTION_ONE,
  FRACTION_ZERO,
  isFraction,
} from '@danielsimonjr/mathts-core';
import {
  type AlgebraicNumber,
  algMinimalPolynomial,
  isAlgebraicNumber,
} from '../../../../functions/src/numbertheory/parity-1662/algebraic-number.js';
import {
  type AlgebraicRoot,
  Root,
} from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import { type Sx, sxRational } from '../exact-expression/sx.js';
import { sxCoefficients } from '../exact-expression/sx-rational.js';
import { numberToSx, parseSx } from '../exact-expression/sx-text.js';
import {
  adjoinRoot,
  EmbeddedField,
  factorRationalPoly,
  type FieldElement,
  type FieldPoly,
  primitiveIntegers,
  rationalPoly,
} from './embedded-field.js';
import {
  toFixedPoint,
  type FixedCx,
} from '../../../../functions/src/special/extended-precision/fixed-point.js';
import { newtonFixed } from './fixed-complex.js';

/** An algebraic number that carries its own generator, as {@link ToNumberField} returns it. */
export interface NumberFieldElement extends AlgebraicNumber {
  /** The generator of the field: which root of `minPoly` it is. */
  readonly generator: AlgebraicRoot;
  /** The number itself, a `Complex` when it is not real. */
  readonly value: number | Complex;
}

/** An exact algebraic constant: text, a number, a fraction, a `Root` or a number-field element. */
export type AlgebraicInputValue =
  string | number | bigint | Fraction | AlgebraicRoot | AlgebraicNumber | NumberFieldElement;

/** Input that has no exact algebraic reading. */
export class NotAlgebraicError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'NotAlgebraicError';
  }
}

/** True for a `Root` object. */
export function isRootObject(v: unknown): v is AlgebraicRoot {
  return typeof v === 'object' && v !== null && (v as { kind?: unknown }).kind === 'Root';
}

const complexOf = (v: number | Complex): { re: number; im: number } =>
  typeof v === 'number' ? { re: v, im: 0 } : v;

/** The canonical `Root` object of an irreducible polynomial that is nearest to a value. */
export function rootObjectAt(
  poly: readonly bigint[],
  at: { re: number; im: number },
  caller: string
): AlgebraicRoot {
  const c = poly.map(Number);
  if (c.some((v) => !Number.isSafeInteger(v))) {
    throw new RangeError(`${caller}: a defining polynomial has coefficients above 2^53`);
  }
  let best = Root(c, 1);
  const far = (r: AlgebraicRoot): number => {
    const v = complexOf(r.value);
    return Math.hypot(v.re - at.re, v.im - at.im);
  };
  for (let k = 2; k < c.length; k++) {
    const r = Root(c, k);
    if (far(r) < far(best)) best = r;
  }
  return best;
}

/** `T_n`, lowest degree first. */
export function chebyshevCoefficients(n: number): bigint[] {
  let a: bigint[] = [1n];
  let b: bigint[] = [0n, 1n];
  if (n === 0) return a;
  for (let k = 1; k < n; k++) {
    const next = [0n, ...b.map((v) => 2n * v)];
    a.forEach((v, i) => (next[i] -= v));
    [a, b] = [b, next];
  }
  return b;
}

interface Entry {
  value: Fraction[];
}

/** Replace every `Root([c0, c1, ...], k)` in a text by a symbol. */
export function nameRoots(
  input: string,
  roots: Map<string, AlgebraicRoot> = new Map()
): { text: string; roots: Map<string, AlgebraicRoot> } {
  const text = input.replace(
    /\bRoot\(\s*\[([^\]]*)\]\s*,\s*(\d+)\s*\)/g,
    (_, c: string, k: string) => {
      const root = Root(c.split(',').map(Number), Number(k));
      const known = [...roots].find(([, r]) => r.toString() === root.toString());
      const name = known?.[0] ?? `root_${roots.size}_`;
      roots.set(name, root);
      return `(${name})`;
    }
  );
  return { text, roots };
}

/** A growing number field that holds every constant that was read. */
export class AlgebraicTower {
  field = EmbeddedField.rationals();
  private readonly entries = new Set<Entry>();
  private readonly known = new Map<string, Entry>();
  private readonly caller: string;

  constructor(caller: string) {
    this.caller = caller;
  }

  /** Keep an element up to date while the field grows. */
  hold(value: Fraction[]): Entry {
    const entry = { value };
    this.entries.add(entry);
    return entry;
  }

  private adjoin(p: FieldPoly, z: FixedCx, zBits: number, real: boolean): Fraction[] {
    const { field, root, lift } = adjoinRoot(this.field, p, z, zBits, real);
    if (field !== this.field) {
      for (const e of this.entries) e.value = lift(e.value);
      this.field = field;
    }
    return root;
  }

  private keep(key: string, make: () => Fraction[]): Fraction[] {
    const old = this.known.get(key);
    if (old !== undefined) return old.value;
    const entry = this.hold(make());
    this.known.set(key, entry);
    return entry.value;
  }

  /** Read one constant. */
  read(input: AlgebraicInputValue): Fraction[] {
    if (isFraction(input)) return input.isZero() ? [] : [input];
    if (typeof input === 'bigint') return input === 0n ? [] : [new Fraction(input, 1n)];
    if (typeof input === 'number') {
      if (!Number.isFinite(input)) {
        throw new TypeError(`${this.caller}: a number must be finite, got ${String(input)}`);
      }
      return this.expression(numberToSx(input));
    }
    if (isRootObject(input)) return this.rootObject(input);
    if (isAlgebraicNumber(input)) return this.numberFieldElement(input);
    if (typeof input !== 'string' || input.trim() === '') {
      throw new TypeError(
        `${this.caller}: expected an exact constant (text, number, Fraction, Root or AlgebraicNumber)`
      );
    }
    const { text, roots } = nameRoots(input);
    return this.expression(parseSx(text), roots);
  }

  /**
   * Read a constant into the smallest extension that holds it. A radical can pass through a larger
   * field: `sqrt(-3)` is `i*sqrt(3)`, of degree 2, and `Q(i, sqrt(3))` has degree 4.
   */
  readCompact(input: AlgebraicInputValue, roots?: ReadonlyMap<string, AlgebraicRoot>): Fraction[] {
    const own = new AlgebraicTower(this.caller);
    const a =
      roots !== undefined && typeof input === 'string'
        ? own.expression(parseSx(input), roots)
        : own.read(input);
    if (a.length <= 1) return [...a];
    const m = algMinimalPolynomial(own.field.wrap(a));
    return this.adjoin(
      rationalPoly(m),
      own.field.valueAt(a, 160),
      160,
      own.field.isRealElement(a) && this.field.real
    );
  }

  /** The element at a place of an earlier read, for the current field. */
  private numberFieldElement(a: AlgebraicNumber): Fraction[] {
    const generator = (a as Partial<NumberFieldElement>).generator;
    let theta: Fraction[];
    if (generator !== undefined) theta = this.rootObject(generator);
    else {
      // Without a generator the first root of the polynomial in `Root` order is meant.
      theta = this.rootObject(rootOfPolynomial(a.minPoly, this.caller));
    }
    let out: Fraction[] = [];
    for (let i = a.coeffs.length - 1; i >= 0; i--) {
      const c = a.coeffs[i];
      out = this.field.add(this.field.mul(out, theta), c.isZero() ? [] : [c]);
    }
    return out;
  }

  /** A root of a polynomial with rational coefficients. */
  rootObject(r: AlgebraicRoot): Fraction[] {
    return this.keep(r.toString(), () => {
      const coeffs = r.poly.map((c) => {
        const e = numberToSx(c);
        if (e.kind !== 'num') throw new NotAlgebraicError(`${this.caller}: ${c} is not rational`);
        return new Fraction(e.value.num, e.value.den);
      });
      return this.rationalRoot(coeffs, complexOf(r.value), r.isReal);
    });
  }

  /** The root of a rational polynomial that is nearest to a double value. */
  private rationalRoot(
    p: readonly Fraction[],
    at: { re: number; im: number },
    real: boolean
  ): Fraction[] {
    // Take the irreducible factor first: a multiple root has no Newton step.
    const factors = factorRationalPoly(p);
    const near = factors
      .map(({ poly }) => {
        let best = { d: Infinity, re: 0, im: 0 };
        for (let k = 1; k < poly.length; k++) {
          const v = complexOf(
            Root(
              primitiveIntegers(poly).map((c) => Number(c)),
              k
            ).value
          );
          const d = Math.hypot(v.re - at.re, v.im - at.im);
          if (d < best.d) best = { d, re: v.re, im: v.im };
        }
        return { poly, ...best };
      })
      .sort((a, b) => a.d - b.d)[0];
    const start = { re: toFixedPoint(near.re, 60), im: toFixedPoint(near.im, 60) };
    return this.adjoin(rationalPoly(near.poly), start, 60, real && this.field.real);
  }

  /** Read a canonical expression. */
  expression(e: Sx, roots: ReadonlyMap<string, AlgebraicRoot> = new Map()): Fraction[] {
    const K = (): EmbeddedField => this.field;
    switch (e.kind) {
      case 'num':
        return e.value.num === 0n ? [] : [new Fraction(e.value.num, e.value.den)];
      case 'sym': {
        const r = roots.get(e.name);
        if (r !== undefined) return this.rootObject(r);
        if (e.name === 'i') {
          return this.keep('i', () =>
            this.adjoin(
              rationalPoly([FRACTION_ONE, FRACTION_ZERO, FRACTION_ONE]),
              { re: 0n, im: 1n << 60n },
              60,
              false
            )
          );
        }
        throw new NotAlgebraicError(`${this.caller}: ${e.name} is not an algebraic number`);
      }
      case 'add': {
        const sum = this.hold([]);
        for (const t of e.terms) {
          const v = this.expression(t, roots);
          sum.value = K().add(sum.value, v);
        }
        this.entries.delete(sum);
        return sum.value;
      }
      case 'mul': {
        const product = this.hold([FRACTION_ONE]);
        for (const t of e.factors) {
          const v = this.expression(t, roots);
          product.value = K().mul(product.value, v);
        }
        this.entries.delete(product);
        return product.value;
      }
      case 'pow': {
        const r = sxRational(e.exp);
        if (r === null) {
          throw new NotAlgebraicError(`${this.caller}: an exponent is not a rational number`);
        }
        const n = Number(r.den);
        const k = Number(r.num);
        if (n > 64 || Math.abs(k) > 4096) {
          throw new RangeError(`${this.caller}: an exponent is too large`);
        }
        if (n === 1) {
          // The base can extend the field: read the field after it.
          const base = this.expression(e.base, roots);
          return K().pow(base, k);
        }
        const root = this.keep(`${e.base.key}^(1/${n})`, () =>
          this.radical(this.expression(e.base, roots), n)
        );
        return K().pow(root, k);
      }
      case 'call':
        return this.trigonometric(e.fn, e.args[0], roots);
    }
  }

  /** The principal `n`-th root of an element. */
  radical(a: FieldElement, n: number): Fraction[] {
    if (a.length === 0) return [];
    const K = this.field;
    const v = K.toNumber(a);
    const real = K.real || K.isRealElement(a);
    const angle = (real && v.re > 0 ? 0 : real ? Math.PI : Math.atan2(v.im, v.re)) / n;
    const size = Math.hypot(v.re, v.im) ** (1 / n);
    const p: Fraction[][] = [K.neg(a), ...Array.from({ length: n - 1 }, () => []), [FRACTION_ONE]];
    const place = {
      re: toFixedPoint(size * Math.cos(angle), 60),
      im: angle === 0 ? 0n : toFixedPoint(size * Math.sin(angle), 60),
    };
    return this.adjoin(p, place, 60, K.real && angle === 0);
  }

  /** `cos(pi*turn)`. */
  private cosine(turn: Fraction): Fraction[] {
    const q = Number(turn.denominator);
    if (q > 128) throw new RangeError(`${this.caller}: the angle has a large denominator`);
    const p =
      ((turn.numerator % (2n * turn.denominator)) + 2n * turn.denominator) %
      (2n * turn.denominator);
    // cos(q * angle) = T_q(cos(angle)) = (-1)^p
    const c = chebyshevCoefficients(q);
    c[0] -= p % 2n === 0n ? 1n : -1n;
    const value = Math.cos((Math.PI * Number(p)) / q);
    return this.keep(`cos(${p}/${q})`, () =>
      this.rationalRoot(
        c.map((v) => new Fraction(v, 1n)),
        { re: value, im: 0 },
        true
      )
    );
  }

  private trigonometric(
    fn: string,
    argument: Sx,
    roots: ReadonlyMap<string, AlgebraicRoot>
  ): Fraction[] {
    if (fn === 'sqrt' || fn === 'cbrt') {
      return this.radical(this.expression(argument, roots), fn === 'sqrt' ? 2 : 3);
    }
    const c = sxCoefficients(argument, 'pi');
    const turn = c !== null && c.length === 2 ? sxRational(c[1]) : null;
    if (turn === null || c === null || sxRational(c[0])?.num !== 0n) {
      throw new NotAlgebraicError(`${this.caller}: ${fn}(...) is not an algebraic number here`);
    }
    const t = new Fraction(turn.num, turn.den);
    const quarter = new Fraction(1n, 2n);
    if (fn === 'cos') return this.cosine(t);
    if (fn === 'sin') return this.cosine(t.sub(quarter));
    if (fn === 'tan') {
      const s = this.hold(this.cosine(t.sub(quarter)));
      const k = this.cosine(t);
      this.entries.delete(s);
      return this.field.mul(s.value, this.field.inv(k));
    }
    throw new NotAlgebraicError(`${this.caller}: ${fn}(...) is not an algebraic number here`);
  }
}

/** The first root of a rational polynomial in `Root` order. */
export function rootOfPolynomial(p: readonly Fraction[], caller: string): AlgebraicRoot {
  const c = primitiveIntegers(p).map(Number);
  if (c.some((v) => !Number.isSafeInteger(v))) {
    throw new RangeError(`${caller}: a defining polynomial has coefficients above 2^53`);
  }
  return Root(c, 1);
}

/** Read several constants into one field. */
export function readAlgebraic(
  inputs: readonly AlgebraicInputValue[],
  caller: string
): { field: EmbeddedField; values: Fraction[][] } {
  const tower = new AlgebraicTower(caller);
  const held = inputs.map((v) =>
    tower.hold(inputs.length === 1 ? tower.read(v) : tower.readCompact(v))
  );
  return { field: tower.field, values: held.map((h) => h.value) };
}

/** The minimal polynomial with coprime integer coefficients, lowest degree first. */
export function minimalIntegers(K: EmbeddedField, a: FieldElement): bigint[] {
  if (a.length <= 1) return primitiveIntegers([(a[0] ?? FRACTION_ZERO).neg(), FRACTION_ONE]);
  return primitiveIntegers(algMinimalPolynomial(K.wrap(a)));
}

/** An element as the canonical `Root` object of its minimal polynomial. */
export function elementToRoot(K: EmbeddedField, a: FieldElement, caller: string): AlgebraicRoot {
  return rootObjectAt(minimalIntegers(K, a), K.toNumber(a), caller);
}

/**
 * Write `a` in the powers of `theta`, both elements of `K`: the coordinates, or null when `a` is
 * not in `Q(theta)`.
 */
export function coordinatesIn(
  K: EmbeddedField,
  a: FieldElement,
  theta: FieldElement
): Fraction[] | null {
  const m = algMinimalPolynomial(K.wrap(theta));
  const d = m.length - 1;
  // Solve sum c_j theta^j = a over the rationals.
  const rows: Fraction[][] = Array.from({ length: K.degree }, () => []);
  let power: Fraction[] = [FRACTION_ONE];
  for (let j = 0; j < d; j++) {
    rows.forEach((row, i) => row.push(power[i] ?? FRACTION_ZERO));
    power = K.mul(power, theta);
  }
  rows.forEach((row, i) => row.push(a[i] ?? FRACTION_ZERO));
  const pivots: number[] = [];
  let top = 0;
  for (let col = 0; col <= d && top < rows.length; col++) {
    const at = rows.findIndex((row, i) => i >= top && !row[col].isZero());
    if (at < 0) continue;
    if (col === d) return null;
    [rows[top], rows[at]] = [rows[at], rows[top]];
    const inv = rows[top][col].inverse();
    rows[top] = rows[top].map((v) => v.mul(inv));
    rows.forEach((row, i) => {
      if (i === top || row[col].isZero()) return;
      const f = row[col];
      rows[i] = row.map((v, k) => v.sub(f.mul(rows[top][k])));
    });
    pivots.push(col);
    top++;
  }
  const out = Array.from({ length: d }, () => FRACTION_ZERO);
  pivots.forEach((col, i) => (out[col] = rows[i][d]));
  return out;
}

/** A complex root of a rational polynomial with many digits, from a nearby double. */
export function preciseRoot(
  p: readonly bigint[],
  at: { re: number; im: number },
  bits: number,
  real: boolean
): FixedCx {
  return newtonFixed(
    (b) => p.map((c) => ({ re: c << BigInt(b), im: 0n })),
    { re: toFixedPoint(at.re, 60), im: toFixedPoint(at.im, 60) },
    60,
    bits,
    real
  );
}
