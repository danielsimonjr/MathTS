/**
 * Immutable series objects with a domain and a window: `Polynomial`, `Chebyshev`, `Legendre`,
 * `Laguerre`, `Hermite` and `HermiteE`, after the classes of `numpy.polynomial`.
 *
 * All six classes share one implementation, {@link PolynomialSeries}; a class adds only its
 * family. The coefficients are real and in ascending degree. For complex coefficients, use the
 * functions (`chebadd`, `legval`, ...).
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import type { OutputMatrix } from '../../../shared/vector-transform.js';
import { assertAllocSize } from '../../../shared/limits.js';
import {
  assertAllowedOptions,
  assertAllFinite,
  assertNumber,
  isPlainOptionsObject,
  makeComplex,
  readRealVector,
  type RealVectorInput,
} from '../helpers.js';
import { polyroots } from '../roots.js';
import { MAX_POLYNOMIAL_DEGREE } from '../size-limits.js';
import { chebinterpolate } from './chebyshev-series.js';
import {
  bindDerivative,
  bindFit,
  bindIntegral,
  readCount,
  readSeries,
  type RealSeriesOperand,
  type SeriesDivisionResult,
  type SeriesFitResult,
} from './series-bindings.js';
import { getdomain, lineBetween, readDomain, type SeriesDomain } from './series-domain.js';
import {
  CHEBYSHEV_FAMILY,
  HERMITE_E_FAMILY,
  HERMITE_FAMILY,
  LAGUERRE_FAMILY,
  LEGENDRE_FAMILY,
  POWER_FAMILY,
  type SeriesFamily,
} from './series-families.js';
import {
  addSeries,
  composeLine,
  divSeries,
  evaluateSeries,
  lineSeries,
  mulSeries,
  powSeries,
  rootsSeries,
  seriesFromRoots,
  trimSeries,
  type Series,
} from './series-kernel.js';
import { readSplit, writeLike, type SeriesOperand, type SeriesValue } from './split-array.js';

/** Largest exponent of {@link PolynomialSeries.pow}, as `ABCPolyBase.maxpower` of NumPy. */
const MAX_CLASS_POWER = 100;

/** Operand of the series arithmetic: a series of the same kind, a number or a coefficient vector. */
export type PolynomialSeriesOperand = PolynomialSeries | RealSeriesOperand | RealVectorInput;

/** Constructor of a concrete series class, for example `Chebyshev`. */
export interface PolynomialSeriesClass<T extends PolynomialSeries> {
  /** Create a series from its coefficients. */
  new (
    coef: RealSeriesOperand | RealVectorInput,
    domain?: SeriesDomain,
    window?: SeriesDomain,
    symbol?: string
  ): T;
  /** Recurrence and default domain of the basis polynomials. */
  readonly family: SeriesFamily;
}

/** Options of `PolynomialSeries.fit`. */
export interface PolynomialSeriesFitOptions {
  /** Domain of the series: the interval of the data by default, or the class default for `[]`. */
  domain?: SeriesDomain;
  /** Window of the series (default: the class default). */
  window?: SeriesDomain;
  /** Weight of each residual before the squares are summed. */
  w?: RealVectorInput;
  /** Relative cutoff for small singular values (default `x.length * Number.EPSILON`). */
  rcond?: number;
  /** Also return the diagnostics of the least-squares solve. */
  full?: boolean;
  /** Name of the variable in the text form (default `'x'`). */
  symbol?: string;
}

/** Result of `PolynomialSeries.fit` with `full: true`. */
export interface PolynomialSeriesFitResult<T extends PolynomialSeries> extends Omit<
  SeriesFitResult,
  'coefficients'
> {
  /** The fitted series. */
  series: T;
}

const FIT_OPTIONS = new Set(['domain', 'window', 'w', 'rcond', 'full', 'symbol']);
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** Write the digits of a degree with the given characters. */
const digits = (k: number, characters: string) =>
  String(k).replace(/\d/g, (digit) => characters[Number(digit)]);

/** Whether two intervals are identical. */
const sameEnds = (p: readonly [number, number], q: readonly [number, number]) =>
  p[0] === q[0] && p[1] === q[1];

/** Resolve an optional domain or window against the class default. */
function endsOr(
  fn: string,
  name: string,
  value: SeriesDomain | undefined,
  family: SeriesFamily
): [number, number] {
  return readDomain(fn, name, value ?? family.domain);
}

/**
 * Base class of the series objects.
 *
 * A series holds coefficients `c_k` of basis polynomials `P_k`, a `domain` and a `window`. Its
 * value at `x` is `sum c_k P_k(u)`, where `u` is `x` after the linear map from the domain to the
 * window. The instances are immutable; every method returns a new series.
 */
export abstract class PolynomialSeries {
  /** Name of the class; two series combine only when their kinds are equal. */
  abstract readonly kind: string;
  /** Coefficients in ascending degree. */
  readonly coef: readonly number[];
  /** Interval that maps to the window. */
  readonly domain: readonly [number, number];
  /** Interval of the natural variable of the basis polynomials. */
  readonly window: readonly [number, number];
  /** Name of the variable in the text form. */
  readonly symbol: string;

  /**
   * Create a series from its coefficients.
   *
   * @param coef - Non-empty vector of real coefficients in ascending degree, or one number
   * @param domain - Interval that maps to the window (default: the class default)
   * @param window - Interval of the natural variable (default: the class default)
   * @param symbol - Name of the variable in the text form (default `'x'`)
   */
  constructor(
    coef: RealSeriesOperand | RealVectorInput,
    domain?: SeriesDomain,
    window?: SeriesDomain,
    symbol = 'x'
  ) {
    const { family, name } = this.seriesClass;
    const { re, im } = readSeries(name, coef);
    if (im !== null) {
      throw new TypeError(
        `${name}: coefficients must be real; the series functions accept complex coefficients`
      );
    }
    if (typeof symbol !== 'string' || !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(symbol)) {
      throw new TypeError(`${name}: symbol must be an identifier`);
    }
    this.coef = re;
    this.domain = endsOr(name, 'domain', domain, family);
    this.window = endsOr(name, 'window', window, family);
    this.symbol = symbol;
  }

  /** The concrete class of this series. */
  private get seriesClass(): PolynomialSeriesClass<PolynomialSeries> & { readonly name: string } {
    return this.constructor as PolynomialSeriesClass<PolynomialSeries> & { readonly name: string };
  }

  /** Family of the basis polynomials. */
  private get family(): SeriesFamily {
    return this.seriesClass.family;
  }

  /** New series of the same class, domain, window and symbol. */
  private withCoefficients(coef: readonly number[]): this {
    return new this.seriesClass(coef, this.domain, this.window, this.symbol) as this;
  }

  /** Coefficients of an operand; throws when it cannot combine with this series. */
  private operand(fn: string, other: PolynomialSeriesOperand): Series {
    if (!(other instanceof PolynomialSeries)) {
      const series = readSeries(fn, other);
      if (series.im !== null) throw new TypeError(`${fn}: coefficients must be real`);
      return series;
    }
    if (other.kind !== this.kind) {
      throw new TypeError(`${fn}: the series kinds differ (${this.kind} and ${other.kind})`);
    }
    if (!sameEnds(this.domain, other.domain)) throw new TypeError(`${fn}: the domains differ`);
    if (!sameEnds(this.window, other.window)) throw new TypeError(`${fn}: the windows differ`);
    if (this.symbol !== other.symbol) throw new TypeError(`${fn}: the symbols differ`);
    return { re: other.coef.slice(), im: null };
  }

  /** This series in the form of the kernel. */
  private get series(): Series {
    return { re: this.coef.slice(), im: null };
  }

  /** Sum of this series and another operand. */
  add(other: PolynomialSeriesOperand): this {
    return this.withCoefficients(addSeries(this.series, this.operand('add', other), 1).re);
  }

  /** Difference of this series and another operand. */
  sub(other: PolynomialSeriesOperand): this {
    return this.withCoefficients(addSeries(this.series, this.operand('sub', other), -1).re);
  }

  /** Product of this series and another operand. */
  mul(other: PolynomialSeriesOperand): this {
    const right = trimSeries(this.operand('mul', other));
    return this.withCoefficients(mulSeries('mul', this.family, trimSeries(this.series), right).re);
  }

  /** Quotient and remainder: `this = quotient * other + remainder`. */
  div(other: PolynomialSeriesOperand): SeriesDivisionResult<this> {
    const { quotient, remainder } = divSeries(
      'div',
      this.family,
      this.series,
      this.operand('div', other)
    );
    return {
      quotient: this.withCoefficients(quotient.re),
      remainder: this.withCoefficients(remainder.re),
    };
  }

  /** Power with a non-negative integer exponent of at most 100. */
  pow(exponent: number): this {
    const power = readCount('pow', 'exponent', exponent);
    if (power > MAX_CLASS_POWER) {
      throw new RangeError(`pow: exponent ${power} exceeds the maximum ${MAX_CLASS_POWER}`);
    }
    return this.withCoefficients(powSeries('pow', this.family, this.series, power).re);
  }

  /** The negated series. */
  neg(): this {
    return this.withCoefficients(this.coef.map((v) => -v));
  }

  /** Whether another series has the same kind, coefficients, domain, window and symbol. */
  equals(other: unknown): boolean {
    return (
      other instanceof PolynomialSeries &&
      other.kind === this.kind &&
      other.symbol === this.symbol &&
      sameEnds(this.domain, other.domain) &&
      sameEnds(this.window, other.window) &&
      other.coef.length === this.coef.length &&
      other.coef.every((v, k) => v === this.coef[k])
    );
  }

  /**
   * Value of the series at real or complex points, which the domain maps to the window first.
   *
   * @param x - Point, (nested) array or Matrix of points
   * @returns The values with the shape of `x`
   */
  eval(x: number): number;
  eval(x: readonly number[] | Float64Array): number[];
  eval(x: SeriesOperand): SeriesValue | OutputMatrix;
  eval(x: SeriesOperand): SeriesValue | OutputMatrix {
    const [off, scl] = this.mapparms();
    const points = readSplit('eval', x);
    const mapped = {
      shape: points.shape,
      re: points.re.map((v) => off + scl * v),
      im: points.im === null ? null : points.im.map((v) => scl * v),
    };
    const c = { shape: [this.coef.length], ...this.series };
    return writeLike(evaluateSeries('eval', this.family, mapped, c, true), x);
  }

  /** New series that equals this one. */
  copy(): this {
    return this.withCoefficients(this.coef);
  }

  /**
   * Number of coefficients minus 1. As in NumPy, a trailing zero coefficient counts; call
   * {@link trim} first for the degree of the polynomial.
   */
  degree(): number {
    return this.coef.length - 1;
  }

  /** Drop the coefficients of the degrees above `deg`. */
  cutdeg(deg: number): this {
    return this.truncate(readCount('cutdeg', 'deg', deg) + 1);
  }

  /** Keep the first `size` coefficients; `size` is 1 or more. */
  truncate(size: number): this {
    const length = readCount('truncate', 'size', size);
    if (length < 1) throw new RangeError('truncate: size must be a positive integer');
    return this.withCoefficients(this.coef.slice(0, length));
  }

  /** Remove the trailing coefficients of magnitude at most `tol`. */
  trim(tol = 0): this {
    if (!(assertNumber('trim', 'tol', tol) >= 0)) {
      throw new RangeError('trim: tol must be non-negative');
    }
    return this.withCoefficients(trimSeries(this.series, tol).re);
  }

  /** Offset and scale `[off, scl]` of the map `off + scl * x` from the domain to the window. */
  mapparms(): [number, number] {
    return lineBetween('mapparms', this.domain, this.window);
  }

  /**
   * Integral of order `m` with respect to the variable of the domain.
   *
   * @param m - Number of integrations (default 1)
   * @param k - Integration constants, at most `m` of them (default 0)
   * @param lbnd - Lower bound in the domain. Without it, the lower bound is 0 in the window, as in
   *   NumPy.
   */
  integ(m = 1, k: number | readonly number[] = [], lbnd?: number): this {
    const [off, scl] = this.mapparms();
    const bound = lbnd === undefined ? 0 : off + scl * assertNumber('integ', 'lbnd', lbnd);
    return this.withCoefficients(
      bindIntegral('integ', this.family)(this.coef, { m, k, lbnd: bound, scl: 1 / scl })
    );
  }

  /** Derivative of order `m` with respect to the variable of the domain. */
  deriv(m = 1): this {
    const [, scl] = this.mapparms();
    return this.withCoefficients(bindDerivative('deriv', this.family)(this.coef, { m, scl }));
  }

  /** All roots, mapped from the window to the domain. */
  roots(): Complex[] {
    const [off, scl] = lineBetween('roots', this.window, this.domain);
    assertAllFinite('roots', this.coef);
    const found =
      this.family === POWER_FAMILY
        ? polyroots(this.coef)
        : rootsSeries('roots', this.family, trimSeries(this.series));
    return found.map((z) => makeComplex(off + scl * z.re, scl * z.im));
  }

  /**
   * Sample the series at `n` equally spaced points, both ends included.
   *
   * @param n - Number of points (default 100)
   * @param domain - Interval of the points (default: the domain of the series)
   */
  linspace(n = 100, domain?: SeriesDomain): { x: number[]; y: number[] } {
    const count = readCount('linspace', 'n', n);
    assertAllocSize('linspace', [count]);
    const [start, stop] = readDomain('linspace', 'domain', domain ?? this.domain);
    const step = count > 1 ? (stop - start) / (count - 1) : 0;
    const x = Array.from({ length: count }, (_, i) =>
      i > 0 && i === count - 1 ? stop : start + i * step
    );
    return { x, y: this.eval(x) };
  }

  /**
   * The same polynomial as a series of another class, domain or window.
   *
   * @param kind - Target class (default: the class of this series)
   * @param domain - Target domain (default: the default domain of the target class)
   * @param window - Target window (default: the default window of the target class)
   */
  convert(kind?: undefined, domain?: SeriesDomain, window?: SeriesDomain): this;
  convert<T extends PolynomialSeries>(
    kind: PolynomialSeriesClass<T>,
    domain?: SeriesDomain,
    window?: SeriesDomain
  ): T;
  convert(
    kind: PolynomialSeriesClass<PolynomialSeries> = this.seriesClass,
    domain?: SeriesDomain,
    window?: SeriesDomain
  ): PolynomialSeries {
    if (typeof kind !== 'function' || !(kind.prototype instanceof PolynomialSeries)) {
      throw new TypeError('convert: kind must be a series class');
    }
    const toDomain = endsOr('convert', 'domain', domain, kind.family);
    const toWindow = endsOr('convert', 'window', window, kind.family);
    // x = inner + factor·t for the natural variable t of the target.
    const [inner, factor] = lineBetween('convert', toWindow, toDomain);
    const [off, scl] = this.mapparms();
    const { re } = composeLine(
      this.family,
      this.series,
      kind.family,
      off + scl * inner,
      scl * factor
    );
    return new kind(re, toDomain, toWindow, this.symbol);
  }

  /**
   * Text form, for example `1 + 2·T₁(x)`; `'ascii'` gives `1 + 2 T_1(x)`. The text shows the map
   * from the domain to the window when it is not the identity.
   */
  toString(format: 'unicode' | 'ascii' = 'unicode'): string {
    if (format !== 'unicode' && format !== 'ascii') {
      throw new TypeError("toString: format must be 'unicode' or 'ascii'");
    }
    const [off, scl] = this.mapparms();
    const scaled = scl === 1 ? this.symbol : `${scl}${this.symbol}`;
    const argument = off === 0 ? scaled : `${off} + ${scaled}`;
    const { symbol } = this.family;
    const unicode = format === 'unicode';
    const term = (k: number) => {
      if (symbol !== '') {
        return unicode
          ? `·${symbol}${digits(k, SUBSCRIPTS)}(${argument})`
          : ` ${symbol}_${k}(${argument})`;
      }
      const base = argument === this.symbol ? argument : `(${argument})`;
      if (k === 1) return unicode ? `·${base}` : ` ${base}`;
      return unicode ? `·${base}${digits(k, SUPERSCRIPTS)}` : ` ${base}**${k}`;
    };
    return this.coef
      .map((v, k) => {
        if (k === 0) return String(v);
        return `${v < 0 ? '-' : '+'} ${Math.abs(v)}${term(k)}`;
      })
      .join(' ');
  }

  /**
   * Least-squares fit of a series to data.
   *
   * The domain defaults to the interval of the data, so that the fit runs in the window of the
   * basis; `domain: []` selects the default domain of the class.
   *
   * @param x - Real sample points
   * @param y - Real data, with the length of `x`
   * @param deg - Largest degree, or a list of the degrees to include
   * @param options - Domain, window, weights, cutoff, diagnostics and symbol
   * @returns The series, or `{ series, residuals, rank, singularValues, rcond }` with `full: true`
   */
  static fit<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    x: RealVectorInput,
    y: RealVectorInput,
    deg: number | readonly number[],
    options: PolynomialSeriesFitOptions & { full: true }
  ): PolynomialSeriesFitResult<T>;
  static fit<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    x: RealVectorInput,
    y: RealVectorInput,
    deg: number | readonly number[],
    options?: PolynomialSeriesFitOptions & { full?: false }
  ): T;
  static fit<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    x: RealVectorInput,
    y: RealVectorInput,
    deg: number | readonly number[],
    options: PolynomialSeriesFitOptions = {}
  ): T | PolynomialSeriesFitResult<T> {
    if (!isPlainOptionsObject(options)) throw new TypeError('fit: options must be an object');
    assertAllowedOptions('fit', options, FIT_OPTIONS);
    const { domain, window, w, rcond, full, symbol } = options as PolynomialSeriesFitOptions;
    if (full !== undefined && typeof full !== 'boolean') {
      throw new TypeError('fit: full must be a boolean');
    }
    const xs = readRealVector('fit', x);
    const ys = readRealVector('fit', y);
    const toWindow = endsOr('fit', 'window', window, this.family);
    let from: [number, number];
    if (domain === undefined) {
      from = getdomain(xs);
      if (from[0] === from[1]) from = [from[0] - 1, from[1] + 1];
    } else {
      const isDefault = Array.isArray(domain) && domain.length === 0;
      from = endsOr('fit', 'domain', isDefault ? undefined : domain, this.family);
    }
    const { coefficients, ...diagnostics } = bindFit('fit', this.family)(xs, ys, deg, {
      domain: from,
      window: toWindow,
      full: true,
      ...(w === undefined ? {} : { w }),
      ...(rcond === undefined ? {} : { rcond }),
    });
    const series = new this(coefficients, from, toWindow, symbol);
    return full === true ? { series, ...diagnostics } : series;
  }

  /**
   * Series with leading power coefficient 1 and the given roots.
   *
   * @param roots - Real roots, or complex roots in conjugate pairs
   * @param domain - Domain of the series; `null` selects the interval of the real roots (default:
   *   the class default)
   * @param window - Window of the series (default: the class default)
   * @param symbol - Name of the variable in the text form
   */
  static fromroots<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    roots: SeriesOperand,
    domain?: SeriesDomain | null,
    window?: SeriesDomain,
    symbol?: string
  ): T {
    const { shape, re, im } = readSplit('fromroots', roots);
    if (shape.length > 1) throw new TypeError('fromroots: expected a 1-D vector of roots');
    if (domain === null && im !== null) {
      throw new TypeError('fromroots: domain must be given for complex roots');
    }
    const from =
      domain === null ? getdomain(re) : endsOr('fromroots', 'domain', domain, this.family);
    const toWindow = endsOr('fromroots', 'window', window, this.family);
    const [off, scl] = lineBetween('fromroots', from, toWindow);
    const mapped = {
      re: re.map((v) => off + scl * v),
      im: im === null ? null : im.map((v) => scl * v),
    };
    const product = seriesFromRoots('fromroots', this.family, mapped);
    if (product.im !== null) {
      throw new TypeError(
        'fromroots: complex roots must come in conjugate pairs; the *fromroots functions accept other roots'
      );
    }
    const lead = scl ** re.length;
    return new this(
      product.re.map((v) => v / lead),
      from,
      toWindow,
      symbol
    );
  }

  /** The series of the polynomial `x`: its value at every point is the point. */
  static identity<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    domain?: SeriesDomain,
    window?: SeriesDomain,
    symbol?: string
  ): T {
    const to = endsOr('identity', 'domain', domain, this.family);
    const from = endsOr('identity', 'window', window, this.family);
    const [off, scl] = lineBetween('identity', from, to);
    return new this(lineSeries(this.family, off, scl), to, from, symbol);
  }

  /** The basis polynomial of degree `deg`. */
  static basis<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    deg: number,
    domain?: SeriesDomain,
    window?: SeriesDomain,
    symbol?: string
  ): T {
    const degree = readCount('basis', 'deg', deg);
    if (degree > MAX_POLYNOMIAL_DEGREE) {
      throw new RangeError(
        `basis: degree ${degree} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
      );
    }
    const coef = new Array<number>(degree + 1).fill(0);
    coef[degree] = 1;
    return new this(coef, domain, window, symbol);
  }

  /** Convert a series of any class to this class; the same as `series.convert(this, ...)`. */
  static cast<T extends PolynomialSeries>(
    this: PolynomialSeriesClass<T>,
    series: PolynomialSeries,
    domain?: SeriesDomain,
    window?: SeriesDomain
  ): T {
    if (!(series instanceof PolynomialSeries)) {
      throw new TypeError('cast: series must be a polynomial series object');
    }
    return series.convert(this, domain, window);
  }
}

/**
 * Series of powers of `x` with a domain and a window, as `numpy.polynomial.Polynomial`. The
 * coefficients are in ascending degree; `Poly1d` is the class with descending coefficients.
 *
 * @example
 * ```typescript
 * const p = new Polynomial([1, 2, 3]); // 1 + 2x + 3x^2
 * p.eval(2); // 17
 * p.deriv().coef; // [2, 6]
 * Polynomial.fit([0, 1, 2, 3], [1, 3, 7, 13], 2).convert().coef; // [1, 1, 1] within rounding
 * ```
 */
export class Polynomial extends PolynomialSeries {
  /** Recurrence and default domain of the powers of `x`. */
  static readonly family: SeriesFamily = POWER_FAMILY;
  readonly kind = 'Polynomial' as const;
}

/**
 * Chebyshev series with a domain and a window, as `numpy.polynomial.Chebyshev`.
 *
 * @example
 * ```typescript
 * const p = new Chebyshev([1, 2, 3]);
 * p.convert(Polynomial).coef; // [-2, 2, 6]
 * Chebyshev.interpolate(Math.exp, 12, [0, 2]).eval(1); // Math.E within rounding
 * ```
 */
export class Chebyshev extends PolynomialSeries {
  /** Recurrence and default domain of the Chebyshev polynomials. */
  static readonly family: SeriesFamily = CHEBYSHEV_FAMILY;
  readonly kind = 'Chebyshev' as const;

  /**
   * Interpolate a function at the Chebyshev points of the first kind of an interval.
   *
   * @param func - Real function, called as `func(x, ...args)` for each point
   * @param deg - Degree of the series
   * @param domain - Interval of the interpolation (default `[-1, 1]`)
   * @param args - More arguments for `func`
   */
  static interpolate<Args extends readonly unknown[] = []>(
    func: (x: number, ...args: Args) => number,
    deg: number,
    domain?: SeriesDomain,
    args?: Args
  ): Chebyshev {
    if (typeof func !== 'function') throw new TypeError('interpolate: func must be a function');
    const to = endsOr('interpolate', 'domain', domain, CHEBYSHEV_FAMILY);
    const [off, scl] = lineBetween('interpolate', CHEBYSHEV_FAMILY.domain, to);
    const mapped = (x: number, ...rest: Args) => func(off + scl * x, ...rest);
    return new Chebyshev(chebinterpolate(mapped, deg, args), to);
  }
}

/**
 * Legendre series with a domain and a window, as `numpy.polynomial.Legendre`.
 *
 * @example
 * ```typescript
 * Legendre.basis(2).eval(0.5); // -0.125
 * ```
 */
export class Legendre extends PolynomialSeries {
  /** Recurrence and default domain of the Legendre polynomials. */
  static readonly family: SeriesFamily = LEGENDRE_FAMILY;
  readonly kind = 'Legendre' as const;
}

/**
 * Laguerre series with a domain and a window, as `numpy.polynomial.Laguerre`. The default domain
 * and window are `[0, 1]`.
 *
 * @example
 * ```typescript
 * Laguerre.identity().coef; // [1, -1]
 * ```
 */
export class Laguerre extends PolynomialSeries {
  /** Recurrence and default domain of the Laguerre polynomials. */
  static readonly family: SeriesFamily = LAGUERRE_FAMILY;
  readonly kind = 'Laguerre' as const;
}

/**
 * Series of the physicists' Hermite polynomials `H_k` with a domain and a window, as
 * `numpy.polynomial.Hermite`.
 *
 * @example
 * ```typescript
 * Hermite.basis(2).eval(1); // 2
 * ```
 */
export class Hermite extends PolynomialSeries {
  /** Recurrence and default domain of the physicists' Hermite polynomials. */
  static readonly family: SeriesFamily = HERMITE_FAMILY;
  readonly kind = 'Hermite' as const;
}

/**
 * Series of the probabilists' Hermite polynomials `He_k` with a domain and a window, as
 * `numpy.polynomial.HermiteE`.
 *
 * @example
 * ```typescript
 * HermiteE.basis(2).eval(2); // 3
 * ```
 */
export class HermiteE extends PolynomialSeries {
  /** Recurrence and default domain of the probabilists' Hermite polynomials. */
  static readonly family: SeriesFamily = HERMITE_E_FAMILY;
  readonly kind = 'HermiteE' as const;
}
