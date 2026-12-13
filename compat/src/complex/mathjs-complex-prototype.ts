/**
 * mathjs 15.3.0 `Complex` prototype parity (#1781): `valueOf` mirrors `toString`,
 * and `format` matches the complex.js wrapper in mathjs `Complex.js` (ratio-based
 * epsilon rounding and numeric precision shorthand).
 *
 * Isolated to a `CompatComplex` subclass so native `@danielsimonjr/mathts-core`
 * `Complex.prototype` is never mutated.
 */
import { Complex as CoreComplex, isBigNumber, isNumber } from '@danielsimonjr/mathts-core';
import { format as formatNumber } from '@danielsimonjr/mathts-functions';
import {
  complexJsAdd,
  complexJsDivide,
  complexJsMultiply,
  complexJsSubtract,
} from './mathjs-complex.js';
import { compatJsonTag } from '../serialization/json-type-key.js';
import { compatComplexPow } from './mathjs-compat-pow.js';

import { COMPLEX_JS_TRIG } from './complex-js-trig.js';
import {
  complexJsAcosh,
  complexJsAcoth,
  complexJsAcsc,
  complexJsAcsch,
  complexJsAsec,
  complexJsAsech,
  complexJsAsinh,
  complexJsAtanh,
  complexJsLog,
  complexJsSqrt,
  hypotComplexJs,
} from './complex-js-inverse-hyperbolic.js';

type ComplexFormatOptions =
  number | { precision?: number | { toNumber(): number } } | null | undefined;

function precisionFromFormatOptions(options: ComplexFormatOptions): number | null {
  if (options === undefined || options === null) {
    return null;
  }
  if (isNumber(options)) {
    return options;
  }
  if (isBigNumber(options)) {
    return options.toNumber();
  }
  if (typeof options === 'object' && options.precision !== undefined) {
    const precision = options.precision;
    if (isNumber(precision)) {
      return precision;
    }
    if (isBigNumber(precision)) {
      return precision.toNumber();
    }
    throw new Error('Option "precision" must be a number or BigNumber');
  }
  return null;
}

function mathjsComplexFormat(this: CoreComplex, options?: ComplexFormatOptions): string {
  let im = this.im;
  let re = this.re;
  const strRe = formatNumber(this.re, options);
  const strIm = formatNumber(this.im, options);

  const precision = precisionFromFormatOptions(options);
  if (precision !== null) {
    const epsilon = Math.pow(10, -precision);
    if (Math.abs(re / im) < epsilon) {
      re = 0;
    }
    if (Math.abs(im / re) < epsilon) {
      im = 0;
    }
  }

  if (im === 0) {
    return strRe;
  }
  if (re === 0) {
    if (im === 1) {
      return 'i';
    }
    if (im === -1) {
      return '-i';
    }
    return `${strIm}i`;
  }
  if (im < 0) {
    if (im === -1) {
      return `${strRe} - i`;
    }
    return `${strRe} - ${strIm.slice(1)}i`;
  }
  if (im === 1) {
    return `${strRe} + i`;
  }
  return `${strRe} + ${strIm}i`;
}

/**
 * Compat-isolated `Complex` subclass carrying mathjs 15.3.0 `format` and `valueOf`
 * without mutating `@danielsimonjr/mathts-core`'s `Complex.prototype`.
 */
export class CompatComplexBase extends CoreComplex {
  static override readonly ZERO = new CompatComplexBase(0);
  static override readonly ONE = new CompatComplexBase(1);
  static override readonly I = new CompatComplexBase(0, 1);
  static override readonly PI = new CompatComplexBase(Math.PI);
  static override readonly E = new CompatComplexBase(Math.E);
  static override readonly INFINITY = new CompatComplexBase(Infinity, Infinity);
  static override readonly NAN = new CompatComplexBase(NaN, NaN);

  constructor(re: number, im = 0) {
    super(re, im);
    // MathJS exposes the type marker on its prototype. Core creates an own field.
    Reflect.deleteProperty(this, 'type');
  }

  static override fromNumber(n: number): CompatComplexBase {
    return new CompatComplexBase(n, 0);
  }

  static override parse(text: string): CompatComplexBase {
    return CompatComplexBase.fromJSON(super.parse(text));
  }

  override toJSON() {
    return compatJsonTag(super.toJSON());
  }

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof CoreComplex;
  }

  static override fromJSON(json: { re: number; im: number }): CompatComplexBase {
    return new CompatComplexBase(json.re, json.im);
  }

  /**
   * #2669 complex row: the core kernels of `abs`, `sign`, `sqrt`, `exp` and `log` keep
   * IEEE signed zeros and scale tiny parts; complex.js 2.4.2 (mathjs 15.3.0) does not
   * (`sqrt(-0)` is `-0`, `exp`/`log` of `x - 0i` give `+0i`, `abs(1e-300i)` is 0).
   * Differs by design; pinned by `tests/complex/complex-oracle-2669.test.ts`.
   */
  override abs(): number {
    return hypotComplexJs(this.re, this.im);
  }

  override sign(): CoreComplex {
    const abs = this.abs();
    return new CompatComplexBase(this.re / abs, this.im / abs);
  }

  override sqrt(): CoreComplex {
    const root = complexJsSqrt(this.re, this.im);
    return new CompatComplexBase(root.re, root.im);
  }

  override exp(): CoreComplex {
    const er = Math.exp(this.re);
    if (this.im === 0) return new CompatComplexBase(er, 0);
    return new CompatComplexBase(er * Math.cos(this.im), er * Math.sin(this.im));
  }

  override log(): CoreComplex {
    const value = complexJsLog(this.re, this.im);
    return new CompatComplexBase(value.re, value.im);
  }

  /** complex.js 2.4.2 `expm1`: `expm1(a)·cos(b) + cosm1(b)`, `exp(a)·sin(b)`. */
  override expm1(): CoreComplex {
    return new CompatComplexBase(
      Math.expm1(this.re) * Math.cos(this.im) + cosm1(this.im),
      Math.exp(this.re) * Math.sin(this.im)
    );
  }

  /** complex.js `inverse`: 1/0 is the point at infinity, 1/∞ is zero. */
  override inverse(): CoreComplex {
    if (this.re === 0 && this.im === 0) return CompatComplexBase.INFINITY;
    if (this.isInfinite()) return CompatComplexBase.ZERO;
    const d = this.re * this.re + this.im * this.im;
    return new CompatComplexBase(this.re / d, -this.im / d);
  }

  /** complex.js `isInfinite`: not finite, so a NaN part counts as infinite. */
  override isInfinite(): boolean {
    return !(isFinite(this.re) && isFinite(this.im));
  }

  /** mathjs `_cbrtComplex`: `cbrt(|z|) · exp(i·arg(z)/3)` with complex.js `mul`/`exp`. */
  override cbrt(): CoreComplex {
    return this.cbrtRoots()[0];
  }

  override cbrtRoots(): [CoreComplex, CoreComplex, CoreComplex] {
    const r = new CompatComplexBase(Math.cbrt(this.abs()), 0);
    const root = (k: number) =>
      r.multiply(new CompatComplexBase(0, this.arg() / 3 + (k * Math.PI * 2) / 3).exp());
    return [root(0), root(1), root(-1)];
  }

  // complex.js arithmetic of two Complex values (#1589, #1787): a non-finite operand is
  // the point at infinity. The methods carry it, so every compat path that combines two
  // Complex values gets the mathjs result, whichever function made the call.
  override add(other: ComplexOperand): CoreComplex {
    return compatResult(
      other instanceof CoreComplex ? complexJsAdd(this, other) : super.add(other)
    );
  }

  override subtract(other: ComplexOperand): CoreComplex {
    return compatResult(
      other instanceof CoreComplex ? complexJsSubtract(this, other) : super.subtract(other)
    );
  }

  override multiply(other: ComplexOperand): CoreComplex {
    return compatResult(
      other instanceof CoreComplex ? complexJsMultiply(this, other) : super.multiply(other)
    );
  }

  override divide(other: ComplexOperand): CoreComplex {
    return compatResult(
      other instanceof CoreComplex ? complexJsDivide(this, other) : super.divide(other)
    );
  }

  override pow(exponent: number | CoreComplex): CoreComplex {
    return compatResult(
      exponent instanceof CoreComplex ? compatComplexPow(this, exponent) : super.pow(exponent)
    );
  }

  override sub(other: ComplexOperand): CoreComplex {
    return this.subtract(other);
  }

  override mul(other: ComplexOperand): CoreComplex {
    return this.multiply(other);
  }

  override div(other: ComplexOperand): CoreComplex {
    return this.divide(other);
  }
}

type ComplexOperand = Parameters<CoreComplex['add']>[0];

/** complex.js 2.4.2 `cosm1`: `cos(x) - 1`, a Taylor polynomial for |x| <= π/4. */
function cosm1(x: number): number {
  if (Math.abs(x) > Math.PI / 4) return Math.cos(x) - 1;
  const xx = x * x;
  let p = xx / 20922789888000 - 1 / 87178291200;
  for (const c of [1 / 479001600, -1 / 3628800, 1 / 40320, -1 / 720, 1 / 24, -1 / 2]) {
    p = xx * p + c;
  }
  return xx * p;
}

/** complex.js formulas for the trig prototype methods (#2669); core kernels differ. */
const COMPLEX_JS_METHODS: Record<string, (z: CoreComplex) => CoreComplex> = {
  ...COMPLEX_JS_TRIG,
  asinh: complexJsAsinh,
  asec: complexJsAsec,
  acsc: complexJsAcsc,
  acosh: complexJsAcosh,
  atanh: complexJsAtanh,
  acoth: complexJsAcoth,
  acsch: complexJsAcsch,
  asech: complexJsAsech,
};

function compatResult(value: CoreComplex): CoreComplex {
  return Object.getPrototypeOf(value) === CompatComplexBase.prototype
    ? value
    : new CompatComplexBase(value.re, value.im);
}

Object.defineProperty(CompatComplexBase, 'length', { value: 2 });
Object.defineProperty(CompatComplexBase, 'name', {
  value: 'Complex',
  configurable: true,
});

Object.defineProperty(CompatComplexBase.prototype, 'type', {
  value: 'Complex',
  writable: true,
  enumerable: true,
  configurable: true,
});

Object.defineProperty(CompatComplexBase.prototype, 'format', {
  value: mathjsComplexFormat,
  writable: true,
  configurable: true,
});

/** `Complex.EPSILON` of complex.js: `toString` prints a smaller part as zero. */
const COMPLEX_JS_EPSILON = 1e-15;

/**
 * `toString` of complex.js, which mathjs 15.3.0 uses unchanged (#1788). It differs
 * from the native text in three ways: a NaN part gives `'NaN'`, an infinite part
 * gives `'Infinity'`, and a part below `Complex.EPSILON` (1e-15) prints as zero, so
 * `1 + 1e-17i` is `'1'`. mathjs `deepEqual` compares `valueOf()` of its operands, and
 * `valueOf` is this text, so the text decides whether a Complex converts to a number.
 */
function complexJsToString(this: CoreComplex): string {
  let a = this.re;
  let b = this.im;
  if (Number.isNaN(a) || Number.isNaN(b)) return 'NaN';
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Infinity';
  if (Math.abs(a) < COMPLEX_JS_EPSILON) a = 0;
  if (Math.abs(b) < COMPLEX_JS_EPSILON) b = 0;
  if (b === 0) return '' + a;
  let ret = '';
  if (a !== 0) {
    ret += a;
    ret += ' ';
    if (b < 0) {
      b = -b;
      ret += '-';
    } else {
      ret += '+';
    }
    ret += ' ';
  } else if (b < 0) {
    b = -b;
    ret += '-';
  }
  if (b !== 1) ret += b;
  return ret + 'i';
}

Object.defineProperty(CompatComplexBase.prototype, 'toString', {
  value: complexJsToString,
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatComplexBase.prototype, 'valueOf', {
  value: function (this: CoreComplex): string {
    return this.toString();
  },
  writable: true,
  configurable: true,
});

/** Upgrade a native `CoreComplex` (or array / Matrix of them) to `CompatComplexBase`. */
export function toCompatComplex<T>(value: T): T {
  if (value instanceof CoreComplex) {
    if (Object.getPrototypeOf(value) === CompatComplexBase.prototype) {
      return value;
    }
    return new CompatComplexBase(value.re, value.im) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => toCompatComplex(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    'isMatrix' in value &&
    (value as { isMatrix?: boolean }).isMatrix === true &&
    'map' in value &&
    typeof (value as { map?: unknown }).map === 'function'
  ) {
    return (value as unknown as { map: (fn: (item: unknown) => unknown) => unknown }).map((item) =>
      toCompatComplex(item)
    ) as T;
  }
  return value;
}

// Keep compat display/valueOf semantics on Complex results returned by prototype methods.
for (const name of Object.getOwnPropertyNames(CoreComplex.prototype)) {
  if (Object.hasOwn(CompatComplexBase.prototype, name)) continue;
  const descriptor = Object.getOwnPropertyDescriptor(CoreComplex.prototype, name);
  const method = descriptor?.value;
  if (typeof method !== 'function') continue;
  const formula = Object.hasOwn(COMPLEX_JS_METHODS, name) ? COMPLEX_JS_METHODS[name] : null;
  Object.defineProperty(CompatComplexBase.prototype, name, {
    ...descriptor,
    value(this: CompatComplexBase, ...args: unknown[]) {
      return toCompatComplex(formula ? formula(this) : Reflect.apply(method, this, args));
    },
  });
}

// Preserve the MathJS property order while keeping the existing native-backed methods.
const complexPrototype = CompatComplexBase.prototype;
const publicPrototypeKeys = [
  're im sign add sub mul div pow sqrt exp expm1 log abs arg sin cos tan cot sec csc',
  'asin acos atan acot asec acsc sinh cosh tanh coth csch sech asinh acosh atanh acoth',
  'acsch asech inverse conjugate neg ceil floor round equals clone toString toVector valueOf',
  'isNaN isZero isFinite isInfinite constructor type isComplex toJSON toPolar format',
]
  .join(' ')
  .split(' ');
for (const key of publicPrototypeKeys) {
  const value = key === 're' || key === 'im' ? 0 : Reflect.get(complexPrototype, key);
  Reflect.deleteProperty(complexPrototype, key);
  Object.defineProperty(complexPrototype, key, {
    value,
    configurable: true,
    enumerable: true,
    writable: true,
  });
}
