/**
 * Wolfram-style functions on algebraic numbers: `ToNumberField`, `IsolatingInterval`,
 * `RootApproximant` and `QuadraticIrrationalQ`.
 *
 * @packageDocumentation
 */

import {
  type Complex,
  Fraction,
  FRACTION_ONE,
  FRACTION_ZERO,
  isComplex,
} from '@danielsimonjr/mathts-core';
import { algMinimalPolynomial } from '../../../../functions/src/numbertheory/parity-1662/algebraic-number.js';
import {
  type AlgebraicRoot,
  Root,
} from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import { decimalToRational } from '../exact-expression/sx-text.js';
import {
  type AlgebraicInputValue,
  coordinatesIn,
  minimalIntegers,
  NotAlgebraicError,
  type NumberFieldElement,
  preciseRoot,
  readAlgebraic,
  rootObjectAt,
} from './algebraic-tower.js';
import {
  EmbeddedField,
  factorRationalPoly,
  type FieldElement,
  primitiveIntegers,
  rationalPoly,
  realRootsOver,
} from './embedded-field.js';
import {
  magnitudeBits,
  fixedSize,
} from '../../../../functions/src/special/extended-precision/fixed-point.js';
import { fixedPolynomial, fractionToFixed } from './fixed-complex.js';

/** The smallest positive integer `s` for which `s*theta` is an algebraic integer. */
function integralScale(m: readonly Fraction[]): bigint {
  const lead = primitiveIntegers(m).at(-1) ?? 1n;
  const d = m.length - 1;
  for (let s = 1n; s < lead && s < 100000n; s++) {
    if (lead % s !== 0n) continue;
    if (m.every((c, i) => (c.numerator * s ** BigInt(d - i)) % c.denominator === 0n)) return s;
  }
  return lead;
}

function fieldElementObject(
  K: EmbeddedField,
  a: FieldElement,
  theta: FieldElement,
  minPoly: readonly Fraction[],
  generator: AlgebraicRoot,
  name: string
): NumberFieldElement {
  const coeffs = coordinatesIn(K, a, theta);
  if (coeffs === null) {
    throw new RangeError(`ToNumberField: ${name} is not in the field of the generator`);
  }
  return Object.freeze({
    type: 'AlgebraicNumber' as const,
    minPoly,
    coeffs,
    degree: minPoly.length - 1,
    generator,
    value: K.toValue(a),
  });
}

/**
 * Write algebraic numbers as elements of one number field `Q(theta)` (Wolfram `ToNumberField`).
 *
 * Without `theta`, a single number gives the field that it generates, and a list gives a field
 * that holds every number of the list. The generator is an algebraic integer. A constant is
 * text with rational numbers, `i`, radicals, `sin`, `cos` and `tan` of rational multiples of `pi`
 * and `Root([c0, c1, ...], k)`; numbers, fractions, `Root` objects and algebraic numbers are read
 * too.
 *
 * @param values - One algebraic constant or a list of them
 * @param theta - Generator of the field, optional
 * @returns `AlgebraicNumber` objects with the `Root` object of the generator in `generator` and
 *   the numeric value in `value`; a list for a list
 * @throws RangeError when a value is not algebraic, is not in `Q(theta)`, or when the field has a
 *   degree above 64
 *
 * @example
 * const [a, b] = ToNumberField(['sqrt(2)', 'sqrt(3)']);
 * a.generator.poly;                              // => [1, 0, -10, 0, 1]
 * ToNumberField('sqrt(2)', 'sqrt(2) + sqrt(3)').coeffs.map(String); // => ['0', '-4.5', '0', '0.5']
 */
export function ToNumberField(
  values: AlgebraicInputValue,
  theta?: AlgebraicInputValue
): NumberFieldElement;
export function ToNumberField(
  values: readonly AlgebraicInputValue[],
  theta?: AlgebraicInputValue
): NumberFieldElement[];
export function ToNumberField(
  values: AlgebraicInputValue | readonly AlgebraicInputValue[],
  theta?: AlgebraicInputValue
): NumberFieldElement | NumberFieldElement[] {
  const many = Array.isArray(values);
  const list = (many ? values : [values]) as readonly AlgebraicInputValue[];
  if (list.length === 0) return [];
  const { field: K, values: read } = readAlgebraic(
    theta === undefined ? list : [...list, theta],
    'ToNumberField'
  );
  const given = theta !== undefined || !many;
  let g: Fraction[] = !given ? K.generator() : theta !== undefined ? read[list.length] : read[0];
  let m = algMinimalPolynomial(K.wrap(g));
  const scale = integralScale(m);
  if (scale !== 1n) {
    const s = new Fraction(scale, 1n);
    g = g.map((c) => c.mul(s));
    m = algMinimalPolynomial(K.wrap(g));
  }
  const root = rootObjectAt(primitiveIntegers(m), K.toNumber(g), 'ToNumberField');
  const out = list.map((_, i) => fieldElementObject(K, read[i], g, m, root, `value ${i + 1}`));
  return many ? out : out[0];
}

/** Corners of a rectangle with rational coordinates: `[re, im]` of the lower left corner first. */
export type IsolatingRectangle = readonly [
  readonly [Fraction, Fraction],
  readonly [Fraction, Fraction],
];

/**
 * An interval with rational ends that holds an algebraic number and no other root of its minimal
 * polynomial (Wolfram `IsolatingInterval`).
 *
 * @param value - Algebraic constant, as in {@link ToNumberField}
 * @param width - Largest allowed length of the interval (or of a side of the rectangle), optional
 * @returns `[lo, hi]` with `hi - lo <= 1` for a real number, equal ends for a rational one; for a
 *   number that is not real, the corners `[[re, im], [re, im]]` of a rectangle
 *
 * @example
 * const [lo, hi] = IsolatingInterval('sqrt(2)', 0.01); // lo < sqrt(2) < hi, hi - lo <= 0.01
 */
export function IsolatingInterval(
  value: AlgebraicInputValue,
  width?: number | Fraction
): readonly [Fraction, Fraction] | IsolatingRectangle {
  let limit: Fraction | null = null;
  if (width !== undefined) {
    if (typeof width === 'number' && !Number.isFinite(width)) {
      throw new RangeError('IsolatingInterval: the width must be a positive finite number');
    }
    if (typeof width !== 'number' && !(width instanceof Fraction)) {
      throw new TypeError('IsolatingInterval: the width must be a number or a Fraction');
    }
    if (typeof width === 'number') {
      const r = decimalToRational(width.toString());
      limit = new Fraction(r.num, r.den);
    } else limit = width;
    if (limit.numerator <= 0n) {
      throw new RangeError('IsolatingInterval: the width must be a positive finite number');
    }
  }
  const {
    field: K,
    values: [a],
  } = readAlgebraic([value], 'IsolatingInterval');
  const rational = K.toRational(a);
  if (rational !== null) return [rational, rational];
  const m = minimalIntegers(K, a);
  if (K.isRealElement(a)) {
    const at = K.valueAt(a, 200).re;
    const slack = 1n << 80n;
    const root = realRootsOver(
      EmbeddedField.rationals(),
      rationalPoly(m.map((c) => new Fraction(c, 1n)))
    ).find((r) => {
      r.refine(128);
      return at >= fractionToFixed(r.lo, 200) - slack && at <= fractionToFixed(r.hi, 200) + slack;
    });
    if (root === undefined) throw new RangeError('IsolatingInterval: the root was not found');
    // Search again from the start: the first interval that is short enough has the simplest ends.
    const fresh = realRootsOver(
      EmbeddedField.rationals(),
      rationalPoly(m.map((c) => new Fraction(c, 1n)))
    ).find((r) => !r.hi.lessThan(root.lo) && !root.hi.lessThan(r.lo));
    if (fresh === undefined) throw new RangeError('IsolatingInterval: the root was not found');
    const most = limit !== null && limit.lessThan(FRACTION_ONE) ? limit : FRACTION_ONE;
    while (!fresh.exact && fresh.hi.sub(fresh.lo).greaterThan(most)) fresh.bisect();
    return [fresh.lo, fresh.hi];
  }
  // A square around the root, on a grid of 2^-k, that holds no other root of the polynomial.
  const c = m.map(Number);
  const own = K.toNumber(a);
  let gap = Infinity;
  const places = c.slice(1).map((_, k) => {
    const v = Root(c, k + 1).value;
    return typeof v === 'number' ? { re: v, im: 0 } : v;
  });
  const near = places.reduce(
    (best, v, i) => {
      const d = Math.hypot(v.re - own.re, v.im - own.im);
      return d < best.d ? { d, i } : best;
    },
    { d: Infinity, i: 0 }
  ).i;
  places.forEach((v, i) => {
    if (i !== near) gap = Math.min(gap, Math.max(Math.abs(v.re - own.re), Math.abs(v.im - own.im)));
  });
  let k = Math.max(0, Math.ceil(-Math.log2(gap)) + 1);
  while (limit !== null && new Fraction(1n, 1n << BigInt(k)).greaterThan(limit)) k++;
  const bits = k + 64;
  const exact = preciseRoot(m, own, bits, false);
  const step = 1n << 64n;
  const floor = (v: bigint): bigint => (v >= 0n ? v / step : -((-v + step - 1n) / step));
  const at = (n: bigint): Fraction => new Fraction(n, 1n << BigInt(k));
  const [x, y] = [floor(exact.re), floor(exact.im)];
  return [
    [at(x), at(y)],
    [at(x + 1n), at(y + 1n)],
  ];
}

/** Exact LLL reduction with `delta = 3/4` of linearly independent integer rows (all integral). */
function reduceLattice(input: readonly (readonly bigint[])[]): bigint[][] {
  const b = input.map((r) => [...r]);
  const n = b.length;
  const dot = (x: readonly bigint[], y: readonly bigint[]): bigint =>
    x.reduce((s, v, i) => s + v * y[i], 0n);
  // d[i] are the Gram determinants, lambda[i][j] = d[j+1]*mu[i][j] (de Weger's integral form).
  const d: bigint[] = [1n];
  const lambda: bigint[][] = b.map(() => new Array<bigint>(n).fill(0n));
  const roundDiv = (p: bigint, q: bigint): bigint => {
    const two = 2n * p + q;
    const w = 2n * q;
    return two >= 0n ? two / w : -((-two + w - 1n) / w);
  };
  const orthogonalize = (k: number): void => {
    for (let j = 0; j <= k; j++) {
      let u = dot(b[k], b[j]);
      for (let i = 0; i < j; i++) u = (d[i + 1] * u - lambda[k][i] * lambda[j][i]) / d[i];
      if (j < k) lambda[k][j] = u;
      else d[k + 1] = u;
    }
  };
  const reduce = (k: number, l: number): void => {
    if (2n * (lambda[k][l] < 0n ? -lambda[k][l] : lambda[k][l]) <= d[l + 1]) return;
    const q = roundDiv(lambda[k][l], d[l + 1]);
    b[k] = b[k].map((v, i) => v - q * b[l][i]);
    lambda[k][l] -= q * d[l + 1];
    for (let i = 0; i < l; i++) lambda[k][i] -= q * lambda[l][i];
  };
  for (let i = 0; i < n; i++) orthogonalize(i);
  let k = 1;
  while (k < n) {
    reduce(k, k - 1);
    const l = lambda[k][k - 1];
    if (4n * d[k + 1] * d[k - 1] < 3n * d[k] * d[k] - 4n * l * l) {
      [b[k], b[k - 1]] = [b[k - 1], b[k]];
      for (let j = 0; j < k - 1; j++) {
        [lambda[k][j], lambda[k - 1][j]] = [lambda[k - 1][j], lambda[k][j]];
      }
      const e = (d[k - 1] * d[k + 1] + l * l) / d[k];
      for (let i = k + 1; i < n; i++) {
        const t = lambda[i][k];
        lambda[i][k] = (d[k + 1] * lambda[i][k - 1] - l * t) / d[k];
        lambda[i][k - 1] = (e * t + l * lambda[i][k]) / d[k + 1];
      }
      d[k] = e;
      k = Math.max(1, k - 1);
    } else {
      for (let j = k - 2; j >= 0; j--) reduce(k, j);
      k++;
    }
  }
  return b;
}

/**
 * The simplest algebraic number that agrees with an approximate number (Wolfram
 * `RootApproximant`).
 *
 * For every degree up to `maxDegree`, lattice reduction finds a polynomial with small integer
 * coefficients that has a root at `x`; the one whose coefficients need the fewest bits wins. A
 * number has the precision of a double. Text counts the digits that it holds, so
 * `'1.4142135623730950488016887242096980785697'` has 41 digits.
 *
 * @param x - Real or complex number, or decimal text
 * @param maxDegree - Largest degree of the polynomial, 1 to 20 (default 8 for a double)
 * @returns The `Root` object of the polynomial that is found
 *
 * @example
 * RootApproximant(1.4142135623730951).toString() // => 'Root([-2, 0, 1], 2)'
 * RootApproximant(3.1462643699419726).poly       // => [1, 0, -10, 0, 1]
 */
export function RootApproximant(x: number | string | Complex, maxDegree = 8): AlgebraicRoot {
  if (!Number.isInteger(maxDegree) || maxDegree < 1 || maxDegree > 20) {
    throw new RangeError('RootApproximant: maxDegree must be an integer from 1 to 20');
  }
  let re: Fraction;
  let im = FRACTION_ZERO;
  // Bits of the input that can be trusted.
  let precision = 51;
  const fromDouble = (v: number): Fraction => {
    if (!Number.isFinite(v)) throw new RangeError('RootApproximant: the number must be finite');
    const r = decimalToRational(v.toString());
    return new Fraction(r.num, r.den);
  };
  if (typeof x === 'number') re = fromDouble(x);
  else if (isComplex(x)) {
    re = fromDouble(x.re);
    im = fromDouble(x.im);
  } else if (typeof x === 'string') {
    const text = x.trim();
    if (!/^[+-]?(\d+(?:\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(text)) {
      throw new TypeError('RootApproximant: text must hold one decimal number');
    }
    const r = decimalToRational(text.replace(/^[+-]/, ''));
    re = new Fraction(text.startsWith('-') ? -r.num : r.num, r.den);
    const digits = text
      .replace(/[eE].*$/, '')
      .replace(/[^0-9]/g, '')
      .replace(/^0+/, '').length;
    precision = Math.max(8, Math.floor((digits - 1) * Math.log2(10)));
  } else throw new TypeError('RootApproximant: expected a number, a Complex or decimal text');
  if (re.isZero() && im.isZero()) return Root([0, 1], 1);
  const real = im.isZero();
  const size = Math.max(
    magnitudeBits(re.numerator) - magnitudeBits(re.denominator),
    im.isZero() ? -Infinity : magnitudeBits(im.numerator) - magnitudeBits(im.denominator)
  );
  const bits = precision + 200;
  const z = { re: fractionToFixed(re, bits), im: fractionToFixed(im, bits) };
  let best: { poly: bigint[]; score: number } | null = null;
  for (let n = 1; n <= maxDegree; n++) {
    // Powers of x with an absolute error that matches the precision of the input.
    const scale = precision - n * Math.max(0, size);
    if (scale < 4) break;
    const powers = [{ re: 1n << BigInt(bits), im: 0n }];
    for (let k = 1; k <= n; k++) {
      const p = powers[k - 1];
      powers.push({
        re: (p.re * z.re - p.im * z.im) >> BigInt(bits),
        im: (p.re * z.im + p.im * z.re) >> BigInt(bits),
      });
    }
    const cut = BigInt(bits - scale);
    const rows = powers.map((p, i) => [
      ...powers.map((_, j) => (i === j ? 1n : 0n)),
      p.re >> cut,
      ...(real ? [] : [p.im >> cut]),
    ]);
    for (const row of reduceLattice(rows).slice(0, 2)) {
      const c = row.slice(0, n + 1).map((v) => new Fraction(v, 1n));
      if (c.slice(1).every((v) => v.isZero())) continue;
      for (const { poly } of factorRationalPoly(c)) {
        const ints = primitiveIntegers(poly);
        // One Newton step gives the distance from x to the root.
        const { value, slope } = fixedPolynomial(
          ints.map((v) => ({ re: v << BigInt(bits), im: 0n })),
          z,
          bits
        );
        const distance = magnitudeBits(fixedSize(value)) - magnitudeBits(fixedSize(slope));
        if (fixedSize(slope) === 0n || distance > size - precision + 1) continue;
        const score = ints.reduce((s, v) => s + magnitudeBits(v), 0) + 2 * ints.length;
        if (best === null || score < best.score) best = { poly: ints, score };
      }
    }
  }
  if (best === null) throw new RangeError('RootApproximant: no algebraic number was found');
  return rootObjectAt(best.poly, { re: re.toNumber(), im: im.toNumber() }, 'RootApproximant');
}

/**
 * True for a real irrational number that is the root of a quadratic polynomial with rational
 * coefficients (Wolfram `QuadraticIrrationalQ`).
 *
 * @param value - Exact constant, as in {@link ToNumberField}. A constant that is not algebraic,
 *   such as `'pi'`, gives false.
 *
 * @example
 * QuadraticIrrationalQ('(1 + sqrt(5))/2') // => true
 * QuadraticIrrationalQ('2^(1/3)')         // => false
 */
export function QuadraticIrrationalQ(value: AlgebraicInputValue): boolean {
  if (typeof value === 'number') return false;
  try {
    const {
      field: K,
      values: [a],
    } = readAlgebraic([value], 'QuadraticIrrationalQ');
    return minimalIntegers(K, a).length === 3 && K.isRealElement(a);
  } catch (error) {
    if (error instanceof NotAlgebraicError) return false;
    throw error;
  }
}
