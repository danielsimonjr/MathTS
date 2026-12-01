/**
 * Complex number implementation
 * @module @danielsimonjr/mathts-core/types/complex
 */

import {
  type ComplexOut,
  complexAcoshParts,
  complexAcoshOfReciprocalParts,
  complexAcosOfReciprocalParts,
  complexAcosParts,
  complexAsinhOfReciprocalParts,
  complexAsinhParts,
  complexAsinOfReciprocalParts,
  complexAsinParts,
  complexAtanhOfReciprocalParts,
  complexAtanhParts,
  complexAtanOfReciprocalParts,
  complexAtanParts,
  complexCoshParts,
  complexCschParts,
  complexDivideParts,
  complexExpParts,
  complexInverseParts,
  complexSechParts,
  complexSinhParts,
  complexSqrtParts,
  logAbs,
} from './complex-kernels.js';
import type { Scalar, IComplex } from './interfaces.js';
import { COMPLEX_BRAND, defineTypeMarkers } from './type-marker.js';
import { jsonTagged, type JsonTagged } from '../json-tag.js';

/** The result record of the kernels in `complex-kernels.ts`; read right after each call. */
const scratch: ComplexOut = { re: 0, im: 0 };

/** |z| below this: 1/z may overflow (see `ofReciprocal`). */
const RECIPROCAL_TINY = 2 ** -1000;
/** The exact scale of a tiny argument in `ofReciprocal`, and its natural logarithm. */
const RECIPROCAL_SCALE = 2 ** 100;
const RECIPROCAL_LOG = 100 * Math.LN2;

/**
 * `f(1/z)` for a kernel `f` of the asin family (asin, acos, asinh, acosh). For finite z it is the
 * composite's own kernel (`ofReciprocalKernel`, which takes the distance to the branch points from
 * z, not from a rounded 1/z; #1867); a non-finite z takes `f` at 1/z by `complexInverseParts`. Where |z| < 2^-1000, 1/z can overflow: then z is first scaled by 2^100
 * (exact), so `w' = 1/(2^100·z)` is finite and still above 2^52, where the kernel takes its
 * large-argument form `±(ln|w| + ln 2) + i·arg w`, and `100·ln 2` is added back to the log part
 * (`logPart` 0: the real part, 1: the imaginary part). `acsc(1e-320) = π/2 − 737.52…i`, not
 * `π/2 − ∞i`.
 */
function ofReciprocal(
  x: number,
  y: number,
  kernel: (x: number, y: number, out: ComplexOut) => void,
  ofReciprocalKernel: (x: number, y: number, out: ComplexOut) => void,
  logPart: 0 | 1
): Complex {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const m = ax > ay ? ax : ay;
  if (m < RECIPROCAL_TINY && m > 0) {
    complexInverseParts(x * RECIPROCAL_SCALE, y * RECIPROCAL_SCALE, scratch);
    kernel(scratch.re, scratch.im, scratch);
    if (logPart === 0) scratch.re += scratch.re < 0 ? -RECIPROCAL_LOG : RECIPROCAL_LOG;
    else scratch.im += scratch.im < 0 ? -RECIPROCAL_LOG : RECIPROCAL_LOG;
  } else if (m < Infinity) {
    // Finite z: the kernel of the composite, accurate near the branch points (#1867).
    ofReciprocalKernel(x, y, scratch);
  } else {
    complexInverseParts(x, y, scratch);
    kernel(scratch.re, scratch.im, scratch);
  }
  return new Complex(scratch.re, scratch.im);
}

/** A new `Complex` from the kernel result in `scratch`. */
function fromScratch(): Complex {
  return new Complex(scratch.re, scratch.im);
}

/** Beyond this, `cosh`/`sinh` of the argument is within a factor e^-700 of overflowing to Infinity. */
const HYPERBOLIC_OVERFLOW_ARG = 700;

/**
 * The one closed form behind `tan`, `cot`, `tanh` and `coth`.
 *
 * `sign` (+1 tangent, -1 cotangent) and `hyperbolic` are bound once, when the method is created in
 * `Complex`'s static block, so `z.tan()` is a direct method call and the body takes no flag per call.
 * A helper that takes both flags on every call is not inlined by JavaScriptCore (`tan`, `cot` and
 * `tanh` ran 5% to 11% slower on Bun, V8 was unaffected), and four pasted bodies would repeat the
 * formula four times.
 *
 * Bit-identical to the four bodies it replaced: `cosh h + sign * cos t` is `cos t + cosh h` for the
 * tangents and `cosh h - cos t` for the cotangents, and `x * sign` is `x` or `-x`.
 */
function createTanFamilyMethod(
  name: string,
  sign: 1 | -1,
  hyperbolic: boolean
): (this: Complex) => Complex {
  const method = function (this: Complex): Complex {
    const t = (hyperbolic ? this.im : this.re) * 2;
    const h = (hyperbolic ? this.re : this.im) * 2;
    let s: number;
    let q: number;
    if (Math.abs(h) > HYPERBOLIC_OVERFLOW_ARG) {
      s = 2 * Math.sin(t) * Math.exp(-Math.abs(h));
      q = Math.sign(h);
    } else {
      const d = Math.cosh(h) + sign * Math.cos(t);
      s = Math.sin(t) / d;
      q = Math.sinh(h) / d;
    }
    return hyperbolic ? new Complex(q, s * sign) : new Complex(s, q * sign);
  };
  return Object.defineProperty(method, 'name', { value: name });
}

/**
 * Check if a value is a Complex number.
 *
 * True for a `Complex` of this copy of the package and for one of a second copy, which carries the
 * same prototype brand (see `type-marker.ts`). The `instanceof` test comes first: it is the fast
 * path for a value of this copy, and the brand test decides for every other value.
 */
export function isComplex(value: unknown): value is Complex {
  return (
    value instanceof Complex ||
    (typeof value === 'object' &&
      value !== null &&
      (value as { [COMPLEX_BRAND]?: unknown })[COMPLEX_BRAND] === true)
  );
}

/**
 * Overflow/underflow-safe hypotenuse with a fast path for the common finite range.
 *
 * `Math.hypot` is correctly rounded and safe at the extremes, but it is a function
 * call plus scaling work. For typical magnitudes (well inside (1e-150, 1e150))
 * `sqrt(re²+im²)` is exact enough for every public test and substantially cheaper —
 * this is the path `abs`, `sign`, and `sqrt` share.
 *
 * Outside that window we fall through to `Math.hypot` so huge values do not overflow
 * to `Infinity` and denormals do not flush to `0`. A non-finite part also takes `Math.hypot`:
 * an infinite part gives Infinity, also with a NaN part, and else a NaN part gives NaN (#1259).
 */
function hypotFast(re: number, im: number): number {
  if (im === 0) return Math.abs(re);
  if (re === 0) return Math.abs(im);
  const a = re < 0 ? -re : re;
  const b = im < 0 ? -im : im;
  if (a < 1e150 && b < 1e150 && (a > 1e-150 || b > 1e-150)) {
    return Math.sqrt(re * re + im * im);
  }
  // `Math.hypot` follows IEEE 754: an infinite part gives Infinity, also when the other part is
  // NaN; else a NaN part gives NaN. This is the rule of `hypot` and `norm` (#1259).
  return Math.hypot(re, im);
}

/**
 * Logarithm of the complex modulus. Match complex.js rounding where the sum
 * of squares stays in range and scale before squaring at extreme magnitudes.
 */
function logHypot(a: number, b: number): number {
  const absA = Math.abs(a);
  const absB = Math.abs(b);
  if (a === 0) return Math.log(absB);
  if (b === 0) return Math.log(absA);
  if (absA < 3000 && absB < 3000) {
    const sum = a * a + b * b;
    if (sum >= 2 ** -1022) return Math.log(sum) * 0.5;
  } else {
    const halfA = a * 0.5;
    const halfB = b * 0.5;
    const sum = halfA * halfA + halfB * halfB;
    if (Number.isFinite(sum)) return 0.5 * Math.log(sum) + Math.LN2;
  }
  if (absA === Infinity || absB === Infinity) return Infinity;
  const scale = Math.max(absA, absB);
  const ratio = Math.min(absA, absB) / scale;
  return Math.log(scale) + 0.5 * Math.log1p(ratio * ratio);
}

/**
 * `r · e^(i·theta)` computed as mathjs computes a cube root: `(r + 0i) · exp(0 + theta·i)`.
 */
function cubeRootAt(r: number, theta: number): Complex {
  return new Complex(r, 0).mul(new Complex(0, theta).exp());
}

/**
 * Complex number class with full arithmetic support
 * Implements the IComplex interface for type-safe complex number operations.
 */
// eslint-disable-next-line typescript/no-unsafe-declaration-merging -- tan/cot/tanh/coth are declared by the `Complex` interface below the class and installed by the static block
export class Complex implements IComplex {
  /** Additive identity. */
  static readonly ZERO = new Complex(0);
  /** Multiplicative identity. */
  static readonly ONE = new Complex(1);
  /** Imaginary unit. */
  static readonly I = new Complex(0, 1);
  /** Circle constant on the real axis. */
  static readonly PI = new Complex(Math.PI);
  /** Natural exponential base on the real axis. */
  static readonly E = new Complex(Math.E);
  /** Positive infinity in both components. */
  static readonly INFINITY = new Complex(Infinity, Infinity);
  /** An indeterminate value in both components. */
  static readonly NAN = new Complex(NaN, NaN);
  /** Conventional decimal tolerance for complex values. */
  static readonly EPSILON = 1e-15;

  readonly type = 'Complex';
  readonly re: number;
  readonly im: number;

  constructor(re: number, im: number = 0) {
    this.re = re;
    this.im = im;
  }

  // `tan`, `cot`, `tanh` and `coth` are created from `createTanFamilyMethod`, with the same property
  // attributes a class method has. Their signatures and docs sit on the `Complex` interface below.
  static {
    // Prototype markers: the brand that `isComplex` reads, and the mathjs marker.
    defineTypeMarkers(Complex.prototype, COMPLEX_BRAND, 'isComplex');
    const tanFamily = [
      ['tan', 1, false],
      ['cot', -1, false],
      ['tanh', 1, true],
      ['coth', -1, true],
    ] as const;
    for (const [name, sign, hyperbolic] of tanFamily) {
      Object.defineProperty(Complex.prototype, name, {
        value: createTanFamilyMethod(name, sign, hyperbolic),
        writable: true,
        configurable: true,
        enumerable: false,
      });
    }
  }

  // ============================================================
  // Static Factory Methods
  // ============================================================

  /**
   * Create a Complex from polar form (r, θ)
   * @param r - magnitude (radius)
   * @param theta - angle in radians
   */
  static fromPolar(r: number, theta: number): Complex {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    let re = r * cosT;
    let im = r * sinT;
    // IEEE 754: Inf * 0 is NaN. Restore the signed-zero trig component so
    // axis-aligned infinities stay on the axis — e.g. fromPolar(Infinity, 0)
    // is Infinity+0i, which is what z^w needs for a tiny positive real
    // raised to a negative power. Do not snap near-zero cos/sin (π/2 is
    // not exact in f64); only the exact-zero case is NaN.
    if (!Number.isFinite(r) && !Number.isNaN(r)) {
      if (cosT === 0) re = cosT;
      if (sinT === 0) im = sinT;
    }
    return new Complex(re, im);
  }

  /**
   * Create a Complex from a real number
   */
  static fromNumber(n: number): Complex {
    return new Complex(n, 0);
  }

  /**
   * Create a Complex from a JSON object
   */
  static fromJSON(json: { re: number; im: number }): Complex {
    return new Complex(json.re, json.im);
  }

  /**
   * Parse a complex number from a string, with the grammar of the mathjs string parser.
   *
   * The text is a sum of signed terms. A term is a number (`3`, `.5`, `5.`, `1e3`, `1.5e-2`), a
   * number followed by `i` (`4i`, `1e3i`), `i`, or `i` followed by a number (`i2`). Several signs
   * in a row combine (`--1` is 1, `1+-2i` is 1 - 2i), a `_` is ignored, and `I` is the same as `i`.
   * Three rules keep text that older versions read correctly:
   * 1. White space is ignored, except between two number characters (`'3 + 4 i'` is 3 + 4i, but
   *    `'1 2'` is not a number).
   * 2. The exponent marker is `e` or `E`.
   * 3. `Infinity` is a number (`'-Infinity'`, `'2+Infinityi'`). `NaN` is not a number.
   *
   * A string that is not a complex number throws `SyntaxError('Invalid Param')`, as in mathjs.
   * @param str - the text to read
   * @returns the complex number that the text names
   */
  static parse(str: string): Complex {
    const invalid = (): SyntaxError => new SyntaxError('Invalid Param');
    // Each run of white space is tested once, on the two characters that touch it. A pattern with
    // a look-behind and a look-ahead tests the run again from every start position inside it: its
    // time grows with the square of the run length (23 s for 1e5 spaces). The number pattern is
    // `\d+(?:\.\d*)?`, not `\d+\.?\d*`: both name the same strings, but two adjacent `\d`
    // quantifiers split a long digit run in every possible way when the exponent is missing.
    const tokens = str
      .replace(/_/g, '')
      .replace(/\s+/g, (run: string, at: number, whole: string) =>
        /[\d.eE]/.test(whole[at - 1] ?? '') && /[\d.eE]/.test(whole[at + run.length] ?? '')
          ? run
          : ''
      )
      .match(/\d+(?:\.\d*)?[eE][+-]?\d+|\d+(?:\.\d*)?|\.\d+|Infinity|[^]/g);
    if (tokens === null) throw invalid();
    let re = 0;
    let im = 0;
    let plus = 1;
    let minus = 0;
    for (let i = 0; i < tokens.length; i++) {
      const c = tokens[i];
      if (c === '+') {
        plus++;
        continue;
      }
      if (c === '-') {
        minus++;
        continue;
      }
      if (plus + minus === 0) throw invalid(); // two terms with no sign between them
      const sign = minus % 2 ? '-' : '';
      const next = tokens[i + 1];
      if (c === 'i' || c === 'I') {
        if (next !== undefined && !Number.isNaN(Number(next))) {
          im += Number(sign + next);
          i++;
        } else {
          im += Number(sign + '1');
        }
      } else {
        if (Number.isNaN(Number(c))) throw invalid();
        if (next === 'i' || next === 'I') {
          im += Number(sign + c);
          i++;
        } else {
          re += Number(sign + c);
        }
      }
      plus = minus = 0;
    }
    if (plus + minus > 0) throw invalid(); // a sign with no term after it
    return new Complex(re, im);
  }

  /**
   * Compare two complex numbers lexicographically (re first, then im)
   * @returns -1, 0, or 1
   */
  static compare(a: Complex, b: Complex): number {
    if (a.re > b.re) return 1;
    if (a.re < b.re) return -1;
    if (a.im > b.im) return 1;
    if (a.im < b.im) return -1;
    return 0;
  }

  // ============================================================
  // Conversion Methods
  // ============================================================

  valueOf(): number {
    // Return magnitude for numeric context
    return this.abs();
  }

  toString(): string {
    // complex.js (mathjs) prints a non-finite value as one bare word.
    if (Number.isNaN(this.re) || Number.isNaN(this.im)) return 'NaN';
    if (!Number.isFinite(this.re) || !Number.isFinite(this.im)) return 'Infinity';
    if (this.im === 0) return `${this.re}`;
    if (this.re === 0) {
      if (this.im === 1) return 'i';
      if (this.im === -1) return '-i';
      return `${this.im}i`;
    }
    const sign = this.im >= 0 ? ' + ' : ' - ';
    const absIm = Math.abs(this.im);
    const imStr = absIm === 1 ? 'i' : `${absIm}i`;
    return `${this.re}${sign}${imStr}`;
  }

  toJSON(): JsonTagged<'Complex', { re: number; im: number }> {
    return jsonTagged('Complex', { re: this.re, im: this.im });
  }

  /** Components in rectangular coordinates. */
  toVector(): [number, number] {
    return [this.re, this.im];
  }

  /** Return polar coordinates. */
  toPolar(): { r: number; phi: number } {
    return { r: this.abs(), phi: this.arg() };
  }

  /**
   * Format with options (precision, notation, etc.)
   */
  format(options?: { precision?: number; notation?: 'fixed' | 'exponential' | 'auto' }): string {
    const formatNum = (n: number): string => {
      if (!options) return String(n);
      if (options.precision !== undefined) {
        if (options.notation === 'exponential') {
          return n.toExponential(options.precision);
        }
        if (options.notation === 'fixed') {
          return n.toFixed(options.precision);
        }
        return Number(n.toPrecision(options.precision)).toString();
      }
      return String(n);
    };

    let re = this.re;
    let im = this.im;

    // Round small values to zero based on precision
    if (options?.precision !== undefined) {
      const epsilon = Math.pow(10, -options.precision);
      if (Math.abs(re) < epsilon * Math.abs(im)) re = 0;
      if (Math.abs(im) < epsilon * Math.abs(re)) im = 0;
    }

    if (im === 0) return formatNum(re);
    if (re === 0) {
      if (im === 1) return 'i';
      if (im === -1) return '-i';
      return `${formatNum(im)}i`;
    }

    const sign = im < 0 ? ' - ' : ' + ';
    const absIm = Math.abs(im);
    if (absIm === 1) {
      return `${formatNum(re)}${sign}i`;
    }
    return `${formatNum(re)}${sign}${formatNum(absIm)}i`;
  }

  // ============================================================
  // Basic Properties
  // ============================================================

  /**
   * Complex conjugate (a + bi → a - bi)
   */
  conjugate(): Complex {
    return new Complex(this.re, -this.im);
  }

  /**
   * Magnitude (absolute value) |z| = √(re² + im²)
   */
  abs(): number {
    return hypotFast(this.re, this.im);
  }

  /**
   * Phase angle (argument) in radians, range (-π, π]
   */
  arg(): number {
    return Math.atan2(this.im, this.re);
  }

  /**
   * Squared magnitude |z|² = re² + im²
   * More efficient than abs() when you don't need the square root
   */
  abs2(): number {
    return this.re * this.re + this.im * this.im;
  }

  // ============================================================
  // Arithmetic Operations (Scalar interface)
  // ============================================================

  /**
   * Addition: (a + bi) + (c + di) = (a + c) + (b + d)i
   */
  add(other: Scalar): Complex {
    if (isComplex(other)) {
      return new Complex(this.re + other.re, this.im + other.im);
    }
    return new Complex(this.re + Number(other.valueOf()), this.im);
  }

  /**
   * Subtraction: (a + bi) - (c + di) = (a - c) + (b - d)i
   */
  subtract(other: Scalar): Complex {
    if (isComplex(other)) {
      return new Complex(this.re - other.re, this.im - other.im);
    }
    return new Complex(this.re - Number(other.valueOf()), this.im);
  }

  /**
   * Multiplication: (a + bi)(c + di) = (ac - bd) + (ad + bc)i
   */
  multiply(other: Scalar): Complex {
    if (isComplex(other)) {
      return new Complex(
        this.re * other.re - this.im * other.im,
        this.re * other.im + this.im * other.re
      );
    }
    const n = Number(other.valueOf());
    return new Complex(this.re * n, this.im * n);
  }

  /**
   * Division (a + bi)/(c + di): the exact formula `((ac + bd) + (bc − ad)i)/(c² + d²)` evaluated
   * with error-free products and sums, correctly rounded for parts in [2^-480, 2^400], and a
   * compensated form of Baudin and Smith's robust method (2012) beyond, within 1.5 ulps (see
   * `complexDivideParts`). The plain textbook formula overflows or underflows in `c² + d²` for
   * large or tiny divisors and loses digits elsewhere.
   *
   * A real divisor (a number, or a Complex with a zero imaginary part) divides each part, and a
   * divisor with a zero real part gives `(b/d) − (a/d)i`: each part is then rounded once (for a
   * Complex divisor, an exact-zero part keeps the sign of the full formula). Division
   * of a nonzero number by zero gives an infinity in each nonzero part (NaN for a zero part), and
   * infinities follow C99 Annex G.5.1.
   */
  divide(other: Scalar): Complex {
    if (isComplex(other)) {
      complexDivideParts(this.re, this.im, other.re, other.im, scratch);
    } else {
      const n = Number(other.valueOf());
      if (n !== 0) return new Complex(this.re / n, this.im / n);
      complexDivideParts(this.re, this.im, n, 0, scratch);
    }
    return fromScratch();
  }

  // ------------------------------------------------------------
  // Short-name aliases (mathjs-functions calling convention)
  //
  // The functions-package typed-function arithmetic (subtractScalar,
  // multiplyScalar, divideScalar, …) invokes `.add/.sub/.mul/.div/.neg`
  // on scalars. A core Complex (e.g. produced by `sqrt(-4)`) can flow into
  // those code paths, so it must answer to the short names too — otherwise
  // `x.sub is not a function`. Mirrors the Fraction short-alias fix.
  // ------------------------------------------------------------
  sub(other: Scalar): Complex {
    return this.subtract(other);
  }

  mul(other: Scalar): Complex {
    return this.multiply(other);
  }

  div(other: Scalar): Complex {
    return this.divide(other);
  }

  neg(): Complex {
    return this.negate();
  }

  /**
   * Negation: -(a + bi) = -a - bi
   */
  negate(): Complex {
    return new Complex(-this.re, -this.im);
  }

  /**
   * Multiplicative inverse 1/z, within 1 ulp: `(c − di)/(c² + d²)` with an exact denominator and a
   * correction, scaled at the ends of the range (see `complexInverseParts`). Keeps the IEEE sign
   * of a zero part (`1/(x ± 0i) = 1/x ∓ 0i`). `1/0` is `∞ + ∞i`.
   */
  inverse(): Complex {
    complexInverseParts(this.re, this.im, scratch);
    return fromScratch();
  }

  // ============================================================
  // Transcendental Functions
  // ============================================================

  /**
   * Principal square root (Re ≥ 0; Im has the sign of `this.im`, so `sqrt(−x − 0i) = −√x·i`),
   * by Kahan's `CSQRT` with power-of-two scaling at the ends of the exponent range (see
   * `complexSqrtParts`): one hypot and one sqrt, no overflow of `|z| + |x|` and no lost bits of a
   * subnormal input. C99 G.6.4.2 special values.
   */
  sqrt(): Complex {
    complexSqrtParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * n-th root (returns principal root)
   */
  nthRoot(n: number): Complex {
    const r = this.abs();
    const theta = this.arg();
    return Complex.fromPolar(Math.pow(r, 1 / n), theta / n);
  }

  /**
   * All n-th roots
   */
  nthRoots(n: number): Complex[] {
    const r = this.abs();
    const theta = this.arg();
    const rootR = Math.pow(r, 1 / n);
    const roots: Complex[] = [];
    for (let k = 0; k < n; k++) {
      roots.push(Complex.fromPolar(rootR, (theta + 2 * Math.PI * k) / n));
    }
    return roots;
  }

  /**
   * Exponential: e^(a+bi) = e^a · (cos(b) + i·sin(b))
   */
  exp(): Complex {
    complexExpParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /** Exponential minus one, retaining precision near zero. */
  expm1(): Complex {
    const halfAngleSine = Math.sin(0.5 * this.im);
    const real = Math.expm1(this.re) * Math.cos(this.im) - 2 * halfAngleSine * halfAngleSine;
    const imaginary = Math.exp(this.re) * Math.sin(this.im);
    return new Complex(real, imaginary);
  }

  /**
   * Natural logarithm ln(z) = ln|z| + i·arg(z), with `arg` in (−π, π] and the sign of a zero
   * imaginary part choosing ±π on the negative real axis. `ln|z|` is computed by `logAbs`: near
   * the unit circle from an exact `x² + y² − 1` and `log1p`, so a tiny `ln|z|` keeps its digits,
   * and with scaling elsewhere, so no part overflows or underflows.
   */
  log(): Complex {
    return new Complex(logAbs(this.re, this.im), this.arg());
  }

  /**
   * Logarithm base 10: `ln(z)/ln 10`, by parts.
   */
  log10(): Complex {
    const ln10 = Math.LN10;
    return new Complex(logAbs(this.re, this.im) / ln10, this.arg() / ln10);
  }

  /**
   * Logarithm base 2: `ln(z)/ln 2`, by parts.
   */
  log2(): Complex {
    const ln2 = Math.LN2;
    return new Complex(logAbs(this.re, this.im) / ln2, this.arg() / ln2);
  }

  /**
   * Power `z^w`, the algorithm of complex.js 2.4.3 (the library of mathjs), so the result equals
   * mathjs bit for bit. `w` is a number or a Complex; both take the same body.
   *
   * - `z^0` is 1.
   * - A zero base with a real exponent follows the IEEE 754 pow rules: `0^y` is 0 for `y > 0`
   *   and +Infinity for `y < 0`. (complex.js reads a zero base as a pure imaginary number there
   *   and gives -0 + 0i for `0^2` and 0 - Infinity i for `0^(-1)`.)
   * - A positive real base with a real exponent gives `Math.pow`.
   * - A pure imaginary base with an integer exponent takes the exact power of `i`.
   * - Else `exp(c·L − d·θ) · (cos(d·L + c·θ) + i·sin(d·L + c·θ))`, with `L = log|z|` (see
   *   `logHypot`), `θ = arg z` and `w = c + d·i`. A zero base with `c > 0` gives 0.
   * - Where complex.js computes Infinity · 0 = NaN, the result keeps the IEEE value. Three
   *   cases: the squares of `logHypot` overflow for a finite base above about 2.7e154 (mathjs
   *   gives NaN + NaN i for `(1e300 + 1e300i)^0.5`); `d · L` is 0 · Infinity for a real exponent
   *   of an infinite base; and an infinite scale times an exact-zero trig part. A result that is
   *   finite in complex.js does not change.
   */
  pow(n: number | Complex): Complex {
    const c = typeof n === 'number' ? n : n.re;
    const d = typeof n === 'number' ? 0 : n.im;
    const a = this.re;
    const b = this.im;
    if (c === 0 && d === 0) return new Complex(1, 0);
    if (d === 0) {
      if (a === 0 && b === 0) {
        if (c > 0) return new Complex(0, 0);
        if (c < 0) return new Complex(Infinity, 0);
      } else if (b === 0 && a > 0) {
        return new Complex(Math.pow(a, c), 0);
      } else if (a === 0) {
        // No `default`: a non-integer exponent gives NaN here and takes the general formula.
        switch (((c % 4) + 4) % 4) {
          case 0:
            return new Complex(Math.pow(b, c), 0);
          case 1:
            return new Complex(0, Math.pow(b, c));
          case 2:
            return new Complex(-Math.pow(b, c), 0);
          case 3:
            return new Complex(0, -Math.pow(b, c));
        }
      }
    }
    if (a === 0 && b === 0 && c > 0) return new Complex(0, 0);
    const theta = Math.atan2(b, a);
    const loh = logHypot(a, b);
    const scale = Math.exp(c * loh - d * theta);
    // complex.js computes `d * loh` also for a real exponent. When the modulus overflows
    // (`loh` is infinite), that is 0 * Infinity = NaN, and `(1e300 + 1e300i)^2` is NaN + NaN i.
    // The term is 0 for a real exponent, so a modulus that overflows gives an infinite result.
    // For every other input the term is the complex.js term, so the bits do not change.
    const dLoh = d === 0 && (loh === Infinity || loh === -Infinity) ? 0 : d * loh;
    const angle = dLoh + c * theta;
    // `fromPolar` is `scale · cos` and `scale · sin` (the complex.js product) for a finite scale.
    // For an infinite scale it keeps an exact-zero trig part, where complex.js gives
    // Infinity · 0 = NaN.
    return Complex.fromPolar(scale, angle);
  }

  /**
   * The principal cube root, `cbrt(|z|) · e^(i·arg(z)/3)`, as mathjs `cbrt` of a Complex.
   */
  cbrt(): Complex {
    return cubeRootAt(Math.cbrt(this.abs()), this.arg() / 3);
  }

  /**
   * The three cube roots, principal first, then the principal root turned by +2π/3 and by
   * −2π/3, as mathjs `cbrt(z, true)`.
   */
  cbrtRoots(): [Complex, Complex, Complex] {
    const r = Math.cbrt(this.abs());
    const arg3 = this.arg() / 3;
    return [
      cubeRootAt(r, arg3),
      cubeRootAt(r, arg3 + (Math.PI * 2) / 3),
      cubeRootAt(r, arg3 - (Math.PI * 2) / 3),
    ];
  }

  // ============================================================
  // Trigonometric Functions
  // ============================================================

  /**
   * Sine: sin(z) = −i·sinh(iz) = sin a·cosh b + i·cos a·sinh b, without spurious overflow for
   * |b| > 709 or `∞·0` for an exact zero part (see `complexSinhParts`).
   */
  sin(): Complex {
    complexSinhParts(-this.im, this.re, scratch);
    return new Complex(scratch.im, -scratch.re);
  }

  /**
   * Cosine: cos(z) = cosh(iz) = cos a·cosh b − i·sin a·sinh b (see `complexCoshParts`).
   */
  cos(): Complex {
    complexCoshParts(-this.im, this.re, scratch);
    return fromScratch();
  }

  /**
   * Secant: sec(z) = 1/cos(z) = sech(iz). For |Im z| > 20 it is `2e^(−|b|)·e^(±ia)`, which stays
   * finite where `cos` overflows (see `complexSechParts`).
   */
  sec(): Complex {
    complexSechParts(-this.im, this.re, scratch);
    return fromScratch();
  }

  /**
   * Cosecant: csc(z) = 1/sin(z) = i·csch(iz) (see `complexCschParts`).
   */
  csc(): Complex {
    complexCschParts(-this.im, this.re, scratch);
    return new Complex(-scratch.im, scratch.re);
  }

  // ============================================================
  // Hyperbolic Functions
  // ============================================================

  /**
   * Hyperbolic sine: sinh(a + bi) = sinh a·cos b + i·cosh a·sin b (see `complexSinhParts`).
   */
  sinh(): Complex {
    complexSinhParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Hyperbolic cosine: cosh(a + bi) = cosh a·cos b + i·sinh a·sin b (see `complexCoshParts`).
   */
  cosh(): Complex {
    complexCoshParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Hyperbolic secant: sech(z) = 1/cosh(z) (see `complexSechParts`).
   */
  sech(): Complex {
    complexSechParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Hyperbolic cosecant: csch(z) = 1/sinh(z) (see `complexCschParts`).
   */
  csch(): Complex {
    complexCschParts(this.re, this.im, scratch);
    return fromScratch();
  }

  // ============================================================
  // Inverse Trigonometric Functions
  // ============================================================

  /**
   * Arc sine, by the algorithm of Hull, Fairgrieve and Tang (ACM TOMS 1997) in the form of
   * FreeBSD `catrig.c` (`casin(z) = swap(casinh(swap(z)))`, see `complexAsinhParts`). Finite and
   * accurate to a few ulps from 1e-308 to 1e308 in both parts: `asin(1e300) = π/2 + 691.47…i`.
   * Branch cuts and special values follow C99 Annex G: on the cuts (|x| > 1, y = ±0) the sign of
   * the zero picks the side: `asin(2 + 0i) = π/2 + 1.317i`, `asin(2 − 0i) = π/2 − 1.317i`.
   */
  asin(): Complex {
    complexAsinParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Arc cosine, Hull et al. (catrig.c `cacos`): `π/2 − asin(z)` computed from the same
   * intermediate quantities, so it is accurate near z = 1 where the difference would cancel.
   * C99 Annex G branch cuts (`acos(2 + 0i) = −1.317i`, `acos(2 − 0i) = +1.317i`).
   */
  acos(): Complex {
    complexAcosParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Arc tangent, `atan(z) = swap(atanh(swap(z)))` with `atanh` by Kahan's formulas (see
   * `complexAtanhParts`): `Re = ½·atan2(2a, (1 − b)(1 + b) − a²)`, `Im = ¼·log1p(4|b|/(a² +
   * (1 − |b|)²))`, and `±π/2 − 1/z` above 2^52. C99 values: `atan(±0 ± i) = ±0 ± i∞` at the
   * poles; on the cuts (`a = ±0`, |b| > 1) the sign of the real zero selects the side,
   * `atan(+0 + 2i) = +π/2 + i·0.549…`, `atan(−0 + 2i) = −π/2 + …`.
   */
  atan(): Complex {
    complexAtanParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Arc cotangent: `atan(1/z)` (the principal value, C99 `catan` of 1/z) for every non-real z, by
   * `complexAtanOfReciprocalParts`, which never forms the rounded 1/z and is accurate near the
   * branch points ±i (#1867).
   *
   * Real arguments (`im === 0`) keep the interval [0, π], `atan2(1, re)`: `acot(−2 + 0i) =
   * 2.6779…`, where the principal value is `atan(−1/2) = −0.4636…`. The principal convention,
   * (−π/2, π/2], is the one of mpmath, SymPy (`acot(-2) = -acot(2)`) and Mathematica (NumPy and
   * SciPy have no complex arc cotangent). It is not used here because compat shares this method
   * with mathjs 15.3.0, whose complex.js 2.4.2 `acot` returns `atan2(1, re)` on the real axis, and
   * compat's instance-method parity test (`compat/tests/named-functions-parity.test.ts`, "inverse
   * reciprocal trigonometry on complex instances", `complex(-2, 0).acot()`) pins that value.
   */
  acot(): Complex {
    if (this.im === 0) return new Complex(Math.atan2(1, this.re), 0);
    if (this.re === 0 && Math.abs(this.im) === 1) {
      return new Complex(0, -this.im * Infinity);
    }
    if (Number.isFinite(this.re) && Number.isFinite(this.im)) {
      complexAtanOfReciprocalParts(this.re, this.im, scratch);
      return fromScratch();
    }
    return this.inverse().atan();
  }

  /** Arc secant: asec(z) = acos(1/z). At 0, complex.js 2.4.2 — the library of the
   * mathjs 15.3.0 oracle — special-cases asec(0) to +i∞, which the compat instance
   * method parity test pins. */
  asec(): Complex {
    if (this.isZero()) return new Complex(0, Infinity);
    return ofReciprocal(this.re, this.im, complexAcosParts, complexAcosOfReciprocalParts, 1);
  }

  /** Arc cosecant: acsc(z) = asin(1/z), finite also where 1/z overflows (see `ofReciprocal`). */
  acsc(): Complex {
    if (this.isZero()) return new Complex(Math.PI / 2, Infinity);
    return ofReciprocal(this.re, this.im, complexAsinParts, complexAsinOfReciprocalParts, 1);
  }

  // ============================================================
  // Inverse Hyperbolic Functions
  // ============================================================

  /**
   * Inverse hyperbolic sine, by Hull, Fairgrieve and Tang (ACM TOMS 1997) in the form of FreeBSD
   * `catrig.c` (`casinh`; see `complexAsinhParts`). Finite and accurate in both parts from 1e-308 to
   * 1e308 (`asinh(−1e10) = −23.72…`); C99 Annex G cuts on the imaginary axis (|y| > 1, x = ±0,
   * the sign of the zero picks the side).
   */
  asinh(): Complex {
    if (this.re === 0 && this.im === 0) {
      // C99 gives asinh(±0 ± 0i) = ±0 ± 0i. The real part stays +0 here, as in mathjs and the
      // earlier native code: the compat package reproduces mathjs through this method, and its
      // G08 F7 test pins `complex(-0, -0).asinh().re` = +0.
      return new Complex(0, this.im);
    }
    complexAsinhParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Inverse hyperbolic cosecant: acsch(z) = asinh(1/z), finite also where 1/z overflows (see
   * `ofReciprocal`; `acsch(1e-320) = 737.52…`). `acsch(0)` is `asinh(∞ + ∞i) = ∞ + iπ/4`.
   */
  acsch(): Complex {
    if (this.re === 0 && this.im === 0) return this.inverse().asinh();
    return ofReciprocal(this.re, this.im, complexAsinhParts, complexAsinhOfReciprocalParts, 0);
  }

  /**
   * Inverse hyperbolic secant: asech(z) = acosh(1/z), finite also where 1/z overflows (see
   * `ofReciprocal`). `asech(0)` is `acosh(∞ + ∞i) = ∞ + iπ/4`.
   */
  asech(): Complex {
    if (this.re === 0 && this.im === 0) return this.inverse().acosh();
    return ofReciprocal(this.re, this.im, complexAcoshParts, complexAcoshOfReciprocalParts, 0);
  }

  /**
   * Inverse hyperbolic cotangent: acoth(z) = atanh(1/z), by `complexAtanhOfReciprocalParts`:
   * `Re acoth z = Re atanh z` and `Im = −½·atan2(2y, x² + y² − 1)`, exact identities, so 1/z is
   * never rounded and the poles ±1 lose no accuracy (#1867). For tiny z this is `z ± iπ/2`, with
   * the sign of `Im(1/z)` (the opposite of the sign of Im z, so `acoth(x + 0i) = x − iπ/2`).
   */
  acoth(): Complex {
    if ((this.re !== 0 || this.im !== 0) && Number.isFinite(this.re) && Number.isFinite(this.im)) {
      complexAtanhOfReciprocalParts(this.re, this.im, scratch);
      return fromScratch();
    }
    return this.inverse().atanh();
  }

  /**
   * Inverse hyperbolic cosine, `acosh(z) = ±i·acos(z)` with Re ≥ 0 (catrig.c `cacosh`, Hull et
   * al.), C99 Annex G / DLMF 4.37 principal value: `acosh(x ± 0i) = acosh|x| ± iπ` for x < −1.
   */
  acosh(): Complex {
    complexAcoshParts(this.re, this.im, scratch);
    return fromScratch();
  }

  /**
   * Inverse hyperbolic tangent by Kahan's formulas (catrig.c `catanh`; see `complexAtanhParts`):
   * `Re = ¼·log1p(4|x|/((|x| − 1)² + y²))`, `Im = ½·atan2(2|y|, (1 − |x|)(1 + |x|) − y²)`, with
   * `1/z ± iπ/2` above 2^52. C99 values: `atanh(±1 ± 0i) = ±∞ ± 0i`, `atanh(±∞ + iy) = ±0 +
   * i·sign(y)·π/2`, and on the cuts (|x| > 1, y = ±0) the sign of the zero picks ±π/2.
   */
  atanh(): Complex {
    complexAtanhParts(this.re, this.im, scratch);
    return fromScratch();
  }

  // ============================================================
  // Utility Methods
  // ============================================================

  /**
   * Check equality within tolerance
   */
  equals(other: Complex, epsilon: number = 1e-12): boolean {
    return Math.abs(this.re - other.re) < epsilon && Math.abs(this.im - other.im) < epsilon;
  }

  /**
   * Check if this is a real number (im ≈ 0)
   */
  isReal(epsilon: number = 0): boolean {
    return Math.abs(this.im) <= epsilon;
  }

  /**
   * Check if this is purely imaginary (re ≈ 0, im ≠ 0)
   */
  isImaginary(epsilon: number = 0): boolean {
    return Math.abs(this.re) <= epsilon && Math.abs(this.im) > epsilon;
  }

  /**
   * Check if this is zero
   */
  isZero(epsilon: number = 0): boolean {
    return Math.abs(this.re) <= epsilon && Math.abs(this.im) <= epsilon;
  }

  /**
   * Check if this is NaN
   */
  isNaN(): boolean {
    return Number.isNaN(this.re) || Number.isNaN(this.im);
  }

  isFinite(): boolean {
    return Number.isFinite(this.re) && Number.isFinite(this.im);
  }

  /**
   * Check if this is infinite
   */
  isInfinite(): boolean {
    return !this.isNaN() && (!Number.isFinite(this.re) || !Number.isFinite(this.im));
  }

  /**
   * Clone this complex number
   */
  clone(): Complex {
    return new Complex(this.re, this.im);
  }

  /**
   * Round real and imaginary parts to specified decimals
   */
  round(decimals: number = 0): Complex {
    const factor = Math.pow(10, decimals);
    return new Complex(
      Math.round(this.re * factor) / factor,
      Math.round(this.im * factor) / factor
    );
  }

  /**
   * Floor real and imaginary parts, or — with `decimals` — floor to `decimals`
   * decimal places (mathjs `floor(Complex, n)` scales by `10^n`, fractional
   * digits included).
   */
  floor(decimals: number = 0): Complex {
    if (decimals === 0) {
      return new Complex(Math.floor(this.re), Math.floor(this.im));
    }
    const factor = Math.pow(10, decimals);
    return new Complex(
      Math.floor(this.re * factor) / factor,
      Math.floor(this.im * factor) / factor
    );
  }

  /**
   * Ceil real and imaginary parts, or — with `decimals` — ceil to `decimals`
   * decimal places (mathjs `ceil(Complex, n)` scales by `10^n`, fractional
   * digits included).
   */
  ceil(decimals: number = 0): Complex {
    if (decimals === 0) {
      return new Complex(Math.ceil(this.re), Math.ceil(this.im));
    }
    const factor = Math.pow(10, decimals);
    return new Complex(Math.ceil(this.re * factor) / factor, Math.ceil(this.im * factor) / factor);
  }

  /**
   * Sign function: z / |z| (unit complex number in same direction)
   */
  sign(): Complex {
    const r = this.abs();
    if (r === 0) return new Complex(0, 0);
    return new Complex(this.re / r, this.im / r);
  }
}

/**
 * The four tangent methods of {@link Complex}, merged with the class. The merge keeps their method
 * signatures in the emitted `.d.ts`; a `declare tan: () => Complex` field publishes a property.
 * The static block of the class installs the bodies, and `complex-tan-family-pin.test.ts` calls
 * each one.
 */
export interface Complex {
  /**
   * Tangent: tan(x+iy) = (sin 2x + i sinh 2y) / (cos 2x + cosh 2y)
   *
   * Closed form — no intermediate `sin`/`cos` Complex allocations.
   */
  tan(): Complex;

  /**
   * Cotangent: cot(x+iy) = (sin 2x − i sinh 2y) / (cosh 2y − cos 2x)
   */
  cot(): Complex;

  /**
   * Hyperbolic tangent: tanh(x+iy) = (sinh 2x + i sin 2y) / (cosh 2x + cos 2y)
   */
  tanh(): Complex;

  /**
   * Hyperbolic cotangent: coth(x+iy) = (sinh 2x − i sin 2y) / (cosh 2x − cos 2y)
   */
  coth(): Complex;
}

/**
 * Imaginary unit constant: i = √(-1)
 */
export const I = Complex.I;

/**
 * Common constants
 */
export const COMPLEX_ZERO = Complex.ZERO;
export const COMPLEX_ONE = Complex.ONE;
export const COMPLEX_NEG_ONE = new Complex(-1, 0);
