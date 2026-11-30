/**
 * The scalar functions of the scope whose native port does not give the digits of mathjs
 * 15.3.0.
 *
 * mathjs computes on Complex numbers with `complex.js` 2.4.3. The native `Complex` of
 * `@danielsimonjr/mathts-core` uses different, equally valid, formulas: its division differs
 * from complex.js by one unit in the last place for most operands, and its sum, product,
 * square root, sign and modulus differ on signed zeros, on infinities and at the ends of
 * the double range. Every decomposition of a complex matrix goes through these operations,
 * so the scope carries the complex.js formulas (`complexJs*`), and the mathjs 15.3.0
 * factories that call them.
 */
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import type { runWithConfig } from '@danielsimonjr/mathts-functions';
import * as allFactories from '../all-factories.js';
import { BigNumber as CompatBigNumber } from '../bignumber.js';
import { COMPAT_BIGNUMBER_TRIG, createCompatBigNumberTrigWrap } from '../compat-bignumber-trig.js';
import { factory, type Fn, type LinalgFactory, type Typed } from './types.js';

interface ComplexValue {
  re: number;
  im: number;
  constructor: new (re: number, im: number) => ComplexValue;
}

function isInfinite(z: ComplexValue): boolean {
  return !(isFinite(z.re) && isFinite(z.im));
}

/** `hypot` of complex.js 2.4.3. */
function hypot(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);

  // Ensure `x` is the larger value
  if (x < y) [x, y] = [y, x];

  // If both are below the threshold, use straightforward Pythagoras
  if (x < 1e8) return Math.sqrt(x * x + y * y);

  // For larger values, scale to avoid overflow
  y /= x;
  return x * Math.sqrt(1 + y * y);
}

/** `Complex.prototype.add` of complex.js 2.4.3. */
export function complexJsAdd(a: ComplexValue, z: ComplexValue): ComplexValue {
  const Complex = a.constructor;
  const tInfin = isInfinite(a);
  const zInfin = isInfinite(z);

  if (tInfin || zInfin) {
    if (tInfin && zInfin) {
      // Infinity + Infinity = NaN
      return new Complex(NaN, NaN);
    }
    // Infinity + z = Infinity { where z != Infinity }
    return new Complex(Infinity, Infinity);
  }

  return new Complex(a.re + z.re, a.im + z.im);
}

/** `Complex.prototype.sub` of complex.js 2.4.3. */
export function complexJsSubtract(a: ComplexValue, z: ComplexValue): ComplexValue {
  const Complex = a.constructor;
  const tInfin = isInfinite(a);
  const zInfin = isInfinite(z);

  if (tInfin || zInfin) {
    if (tInfin && zInfin) {
      // Infinity - Infinity = NaN
      return new Complex(NaN, NaN);
    }
    // Infinity - z = Infinity { where z != Infinity }
    return new Complex(Infinity, Infinity);
  }

  return new Complex(a.re - z.re, a.im - z.im);
}

/** `Complex.prototype.mul` of complex.js 2.4.3. */
export function complexJsMultiply(a: ComplexValue, z: ComplexValue): ComplexValue {
  const Complex = a.constructor;
  const tInfin = isInfinite(a);
  const zInfin = isInfinite(z);
  const tIsZero = a.re === 0 && a.im === 0;
  const zIsZero = z.re === 0 && z.im === 0;

  // Infinity * 0 = NaN
  if ((tInfin && zIsZero) || (zInfin && tIsZero)) {
    return new Complex(NaN, NaN);
  }

  // Infinity * z = Infinity { where z != 0 }
  if (tInfin || zInfin) {
    return new Complex(Infinity, Infinity);
  }

  // Shortcut for real values
  if (z.im === 0 && a.im === 0) {
    return new Complex(a.re * z.re, 0);
  }

  return new Complex(a.re * z.re - a.im * z.im, a.re * z.im + a.im * z.re);
}

/** `Complex.prototype.div` of complex.js 2.4.3. */
export function complexJsDivide(a: ComplexValue, z: ComplexValue): ComplexValue {
  const Complex = a.constructor;
  const tInfin = isInfinite(a);
  const zInfin = isInfinite(z);
  const tIsZero = a.re === 0 && a.im === 0;
  const zIsZero = z.re === 0 && z.im === 0;

  // 0 / 0 = NaN and Infinity / Infinity = NaN
  if ((tIsZero && zIsZero) || (tInfin && zInfin)) {
    return new Complex(NaN, NaN);
  }

  // Infinity / 0 = Infinity
  if (zIsZero || tInfin) {
    return new Complex(Infinity, Infinity);
  }

  // 0 / Infinity = 0
  if (tIsZero || zInfin) {
    return new Complex(0, 0);
  }

  if (0 === z.im) {
    // Divisor is real
    return new Complex(a.re / z.re, a.im / z.re);
  }

  if (Math.abs(z.re) < Math.abs(z.im)) {
    const x = z.re / z.im;
    const t = z.re * x + z.im;

    return new Complex((a.re * x + a.im) / t, (a.im * x - a.re) / t);
  } else {
    const x = z.im / z.re;
    const t = z.im * x + z.re;

    return new Complex((a.re + a.im * x) / t, (a.im - a.re * x) / t);
  }
}

/** `Complex.prototype.abs` of complex.js 2.4.3. */
export function complexJsAbs(z: ComplexValue): number {
  return hypot(z.re, z.im);
}

/** `Complex.prototype.sign` of complex.js 2.4.3. */
export function complexJsSign(z: ComplexValue): ComplexValue {
  const abs = hypot(z.re, z.im);
  return new z.constructor(z.re / abs, z.im / abs);
}

/** `Complex.prototype.sqrt` of complex.js 2.4.3. */
export function complexJsSqrt(z: ComplexValue): ComplexValue {
  const Complex = z.constructor;
  const a = z.re;
  const b = z.im;

  if (b === 0) {
    // Real number case
    if (a >= 0) {
      return new Complex(Math.sqrt(a), 0);
    } else {
      return new Complex(0, Math.sqrt(-a));
    }
  }

  const r = hypot(a, b);

  const re = Math.sqrt(0.5 * (r + Math.abs(a))); // sqrt(2x) / 2 = sqrt(x / 2)
  const im = Math.abs(b) / (2 * re);

  if (a >= 0) {
    return new Complex(re, b < 0 ? -im : im);
  } else {
    return new Complex(im, b < 0 ? -re : re);
  }
}

/** `Complex.prototype.neg` of complex.js 2.4.3. */
export function complexJsNegate(z: ComplexValue): ComplexValue {
  return new z.constructor(-z.re, -z.im);
}

/** `Complex.prototype.conjugate` of complex.js 2.4.3. */
export function complexJsConjugate(z: ComplexValue): ComplexValue {
  return new z.constructor(z.re, -z.im);
}

interface Decimal {
  plus(y: unknown): unknown;
  minus(y: unknown): unknown;
  times(y: unknown): unknown;
  div(y: unknown): unknown;
  sqrt(): unknown;
  cmp(y: unknown): number;
  isNegative(): boolean;
  toNumber(): number;
}

interface FractionValue {
  add(y: unknown): unknown;
  sub(y: unknown): unknown;
  mul(y: unknown): unknown;
  div(y: unknown): unknown;
  n: bigint;
  s: bigint;
}

interface UnitValue {
  value: unknown;
  fixPrefix: boolean;
  units: { unit: { offset: number } }[];
  constructor: new (value: unknown, unit: string) => UnitValue;
  equalBase(y: UnitValue): boolean;
  clone(): UnitValue;
  valueType(): string;
  multiply(y: unknown): unknown;
  divide(y: unknown): unknown;
  divideInto(x: unknown): unknown;
  pow(p: number): unknown;
  toNumeric(): unknown;
  formatUnits(): string;
  _isDerived(): boolean;
}

type Collection = unknown[] | { isMatrix: true };

/** mathjs `deepMap(x, callback, skipZeros)` on an Array or a Matrix. */
function mapDeep(x: Collection, callback: (value: unknown) => unknown, skipZeros = false): unknown {
  const map = deepMap as (
    array: Collection,
    callback: (value: unknown) => unknown,
    skipZeros?: boolean
  ) => unknown;
  return map(x, callback, skipZeros);
}

/** The sum or difference of two Units with a value, as mathjs computes it. */
function unitSum(typed: Typed, self: Fn, x: UnitValue, y: UnitValue): UnitValue {
  if (x.value === null || x.value === undefined) {
    throw new Error('Parameter x contains a unit with undefined value');
  }
  if (y.value === null || y.value === undefined) {
    throw new Error('Parameter y contains a unit with undefined value');
  }
  if (!x.equalBase(y)) throw new Error('Units do not match');
  const res = x.clone();
  res.value = typed.find(self, [res.valueType(), y.valueType()])(res.value, y.value);
  res.fixPrefix = false;
  return res;
}

/** mathjs 15.3.0 `addScalar` (`function/arithmetic/addScalar.js`). */
export const createAddScalar: LinalgFactory = /* #__PURE__ */ factory(
  'addScalar',
  ['typed'],
  ({ typed }: { typed: Typed }) => {
    return typed('addScalar', {
      'number, number': function (a: number, b: number) {
        return a + b;
      },
      'Complex, Complex': function (x: ComplexValue, y: ComplexValue) {
        return complexJsAdd(x, y);
      },
      'BigNumber, BigNumber': function (x: Decimal, y: unknown) {
        return x.plus(y);
      },
      'bigint, bigint': function (x: bigint, y: bigint) {
        return x + y;
      },
      'Fraction, Fraction': function (x: FractionValue, y: unknown) {
        return x.add(y);
      },
      'Unit, Unit': typed.referToSelf(
        (self) => (x: UnitValue, y: UnitValue) => unitSum(typed, self, x, y)
      ),
    });
  }
);

/** mathjs 15.3.0 `subtractScalar` (`function/arithmetic/subtractScalar.js`). */
export const createSubtractScalar: LinalgFactory = /* #__PURE__ */ factory(
  'subtractScalar',
  ['typed'],
  ({ typed }: { typed: Typed }) => {
    return typed('subtractScalar', {
      'number, number': function (a: number, b: number) {
        return a - b;
      },
      'Complex, Complex': function (x: ComplexValue, y: ComplexValue) {
        return complexJsSubtract(x, y);
      },
      'BigNumber, BigNumber': function (x: Decimal, y: unknown) {
        return x.minus(y);
      },
      'bigint, bigint': function (x: bigint, y: bigint) {
        return x - y;
      },
      'Fraction, Fraction': function (x: FractionValue, y: unknown) {
        return x.sub(y);
      },
      'Unit, Unit': typed.referToSelf(
        (self) => (x: UnitValue, y: UnitValue) => unitSum(typed, self, x, y)
      ),
    });
  }
);

/** mathjs 15.3.0 `multiplyScalar` (`function/arithmetic/multiplyScalar.js`). */
export const createMultiplyScalar: LinalgFactory = /* #__PURE__ */ factory(
  'multiplyScalar',
  ['typed'],
  ({ typed }: { typed: Typed }) => {
    return typed('multiplyScalar', {
      'number, number': function (a: number, b: number) {
        return a * b;
      },
      'Complex, Complex': function (x: ComplexValue, y: ComplexValue) {
        return complexJsMultiply(x, y);
      },
      'BigNumber, BigNumber': function (x: Decimal, y: unknown) {
        return x.times(y);
      },
      'bigint, bigint': function (x: bigint, y: bigint) {
        return x * y;
      },
      'Fraction, Fraction': function (x: FractionValue, y: unknown) {
        return x.mul(y);
      },
      'number | Fraction | BigNumber | Complex, Unit': (x: unknown, y: UnitValue) => y.multiply(x),
      'Unit, number | Fraction | BigNumber | Complex | Unit': (x: UnitValue, y: unknown) =>
        x.multiply(y),
    });
  }
);

/** mathjs 15.3.0 `divideScalar` (`function/arithmetic/divideScalar.js`). */
export const createDivideScalar: LinalgFactory = /* #__PURE__ */ factory(
  'divideScalar',
  ['typed', 'numeric'],
  ({ typed }: { typed: Typed; numeric: Fn }) => {
    return typed('divideScalar', {
      'number, number': function (x: number, y: number) {
        return x / y;
      },
      'Complex, Complex': function (x: ComplexValue, y: ComplexValue) {
        return complexJsDivide(x, y);
      },
      'BigNumber, BigNumber': function (x: Decimal, y: unknown) {
        return x.div(y);
      },
      'bigint, bigint': function (x: bigint, y: bigint) {
        return x / y;
      },
      'Fraction, Fraction': function (x: FractionValue, y: unknown) {
        return x.div(y);
      },
      'Unit, number | Complex | Fraction | BigNumber | Unit': (x: UnitValue, y: unknown) =>
        x.divide(y),
      'number | Fraction | Complex | BigNumber, Unit': (x: unknown, y: UnitValue) =>
        y.divideInto(x),
    });
  }
);

/** mathjs 15.3.0 `abs` (`function/arithmetic/abs.js`). */
export const createAbs: LinalgFactory = /* #__PURE__ */ factory(
  'abs',
  ['typed'],
  ({ typed }: { typed: Typed }) => {
    return typed('abs', {
      number: Math.abs,
      Complex: (x: ComplexValue) => complexJsAbs(x),
      'BigNumber | Fraction | Unit': (x: { abs(): unknown }) => x.abs(),
      bigint: (x: bigint) => (x < 0n ? -x : x),
      'Array | Matrix': typed.referToSelf((self) => (x: Collection) => mapDeep(x, self, true)),
    });
  }
);

interface SqrtDependencies {
  typed: Typed;
  config: { predictable: boolean };
  Complex: new (re: number, im: number) => ComplexValue;
}

/** mathjs 15.3.0 `sqrt` (`function/arithmetic/sqrt.js`). */
export const createSqrt: LinalgFactory = /* #__PURE__ */ factory(
  'sqrt',
  ['config', 'typed', 'Complex'],
  ({ config, typed, Complex }: SqrtDependencies) => {
    function sqrtNumber(x: number): unknown {
      if (isNaN(x)) {
        return NaN;
      } else if (x >= 0 || config.predictable) {
        return Math.sqrt(x);
      } else {
        return complexJsSqrt(new Complex(x, 0));
      }
    }

    return typed('sqrt', {
      number: sqrtNumber,
      Complex: function (x: ComplexValue) {
        return complexJsSqrt(x);
      },
      BigNumber: function (x: Decimal) {
        if (!x.isNegative() || config.predictable) {
          return x.sqrt();
        } else {
          return sqrtNumber(x.toNumber());
        }
      },
      Unit: function (x: UnitValue) {
        return x.pow(0.5);
      },
    });
  }
);

interface SignDependencies {
  typed: Typed;
  BigNumber: new (value: number) => unknown;
  Fraction: new (value: number | bigint) => unknown;
  complex: Fn;
}

/** mathjs `sign` of a number (`utils/number.js`). */
function signNumber(x: number): number {
  if (x > 0) {
    return 1;
  } else if (x < 0) {
    return -1;
  } else {
    return 0;
  }
}

/** mathjs 15.3.0 `sign` (`function/arithmetic/sign.js`). */
export const createSign: LinalgFactory = /* #__PURE__ */ factory(
  'sign',
  ['typed', 'BigNumber', 'Fraction', 'complex'],
  ({ typed, BigNumber, Fraction, complex }: SignDependencies) => {
    return typed('sign', {
      number: signNumber,
      Complex: function (x: ComplexValue) {
        return x.im === 0 ? complex(signNumber(x.re)) : complexJsSign(x);
      },
      BigNumber: function (x: Decimal) {
        return new BigNumber(x.cmp(0));
      },
      bigint: function (x: bigint) {
        return x > 0n ? 1n : x < 0n ? -1n : 0n;
      },
      Fraction: function (x: FractionValue) {
        return x.n === 0n ? new Fraction(0) : new Fraction(x.s);
      },
      'Array | Matrix': typed.referToSelf((self) => (x: Collection) => mapDeep(x, self, true)),
      Unit: typed.referToSelf((self) => (x: UnitValue) => {
        if (!x._isDerived() && x.units[0].unit.offset !== 0) {
          throw new TypeError('sign is ambiguous for units with offset');
        }
        return typed.find(self, x.valueType())(x.value);
      }),
    });
  }
);

/** mathjs 15.3.0 `unaryMinus` (`function/arithmetic/unaryMinus.js`). */
export const createUnaryMinus: LinalgFactory = /* #__PURE__ */ factory(
  'unaryMinus',
  ['typed'],
  ({ typed }: { typed: Typed }) => {
    return typed('unaryMinus', {
      number: (x: number) => -x,
      Complex: (x: ComplexValue) => complexJsNegate(x),
      'BigNumber | Fraction': (x: { neg(): unknown }) => x.neg(),
      bigint: (x: bigint) => -x,
      Unit: typed.referToSelf((self) => (x: UnitValue) => {
        const res = x.clone();
        res.value = typed.find(self, res.valueType())(x.value);
        return res;
      }),
      'Array | Matrix': typed.referToSelf((self) => (x: Collection) => mapDeep(x, self, true)),
    });
  }
);

/** mathjs 15.3.0 `conj` (`function/complex/conj.js`). */
export const createConj: LinalgFactory = /* #__PURE__ */ factory(
  'conj',
  ['typed'],
  ({ typed }: { typed: Typed }) => {
    return typed('conj', {
      'number | BigNumber | Fraction': (x: unknown) => x,
      Complex: (x: ComplexValue) => complexJsConjugate(x),
      Unit: typed.referToSelf(
        (self) => (x: UnitValue) => new x.constructor(self(x.toNumeric()), x.formatUnits())
      ),
      'Array | Matrix': typed.referToSelf((self) => (x: Collection) => mapDeep(x, self)),
    });
  }
);

const nativeTrigFactories: Readonly<Record<'cos' | 'sin', LinalgFactory>> = {
  cos: allFactories.createCos as unknown as LinalgFactory,
  sin: allFactories.createSin as unknown as LinalgFactory,
};

/**
 * `cos` or `sin` of the scope (`rotate` and `rotationMatrix` call them): the factory port of
 * the functions package, with the decimal.js formula of mathjs 15.3.0 for a BigNumber, as
 * on a compat instance (#1789). The native BigNumber formula differs in the last digits.
 */
function createCompatTrig(name: 'cos' | 'sin'): LinalgFactory {
  const native = nativeTrigFactories[name];
  return factory(
    name,
    [...native.dependencies, 'config'],
    (deps: { config: Parameters<typeof runWithConfig>[0] } & Record<string, unknown>) => {
      const wrap = createCompatBigNumberTrigWrap(
        () => deps.config,
        () => CompatBigNumber
      );
      return wrap(native(deps) as Fn, COMPAT_BIGNUMBER_TRIG[name]);
    }
  );
}

/** mathjs 15.3.0 `cos` of a BigNumber; see {@link createCompatTrig}. */
export const createCos: LinalgFactory = /* #__PURE__ */ createCompatTrig('cos');
/** mathjs 15.3.0 `sin` of a BigNumber; see {@link createCompatTrig}. */
export const createSin: LinalgFactory = /* #__PURE__ */ createCompatTrig('sin');
