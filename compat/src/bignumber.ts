import {
  BigNumber as NativeBigNumber,
  Complex,
  isBigNumber,
  isComplex,
  isFraction,
  isUnit,
} from '@danielsimonjr/mathts-core';
import { bignumber as nativeBignumber, runWithConfig } from '@danielsimonjr/mathts-functions';
import { radixLiteralDecimalText, readRadixLiteral } from '@danielsimonjr/mathts-core/internal';
import { toCompatComplex } from './mathjs-complex-prototype.js';
import { isMathjsFraction, mathjsFractionClass } from './mathjs-fraction-class.js';
import { isBigNumberLike } from './foreign-decimal.js';
import { compatJsonTag } from './json-type-key.js';

type DecimalInput = ConstructorParameters<typeof NativeBigNumber>[0];

// Native decimals canonicalize zero. Keep its sign on compatibility values only.
const negativeZeros = new WeakSet<NativeBigNumber>();

/** Exact decimal input for adapters where arithmetic distinguishes the two zeros. */
export function compatDecimalText(value: { toString(): string }): string {
  return value instanceof CompatBigNumber && negativeZeros.has(value) ? '-0' : value.toString();
}

function hasNegativeZeroInput(value: unknown): boolean {
  if (typeof value === 'string') return value.trimStart().startsWith('-');
  if (value instanceof CompatBigNumber) return negativeZeros.has(value);
  return Object.is(value, -0);
}

/** decimal.js (and mathjs) use exponent `0`, never `-0`, in deep equality tests. */
function fixNegativeZeroExponent(bn: CompatBigNumber): CompatBigNumber {
  const exponent = (bn as unknown as { _exponent: number })._exponent;
  if (Object.is(exponent, -0)) {
    const Ctor = bn.constructor as typeof CompatBigNumber;
    return new Ctor(compatDecimalText(bn));
  }
  return bn;
}

function invalidDecimalArgument(value: string): Error {
  return new Error(`[DecimalError] Invalid argument: ${value.replace(/^[+-]/, '')}`);
}

function normalizeDecimalArgument(value: string): string {
  const normalized = value.includes('_') ? value.replace(/(?<=\d)_(?=\d)/g, '') : value;
  if (
    normalized !== normalized.trim() ||
    (/^[+-]?(?:nan|infinity)$/i.test(normalized) && !/^[+-]?(?:NaN|Infinity)$/.test(normalized))
  ) {
    throw invalidDecimalArgument(normalized);
  }
  return /^[+-]?NaN$/.test(normalized) ? 'NaN' : normalized;
}

function parseRadixExponent(
  text: string,
  ctor: typeof NativeBigNumber
): NativeBigNumber | undefined {
  const match = /p([+-]?\d+)$/i.exec(text);
  if (!match) return;
  const literal = readRadixLiteral(text, { sign: true, maxBinaryExponent: 100_000 });
  if (!literal?.ok) return;
  const exponent = Number(match[1]);
  const { mantissa, scale } = literal.literal;
  const value = NativeBigNumber.parse(
    radixLiteralDecimalText({ mantissa, scale: scale + exponent, integer: false })
  );

  // MathJS keeps the full product for small exponents and uses a 20-digit factor for large ones.
  const small = Math.abs(exponent) < 54;
  const factor = small
    ? NativeBigNumber.parse(String(2 ** exponent))
    : runWithConfig({ precision: 20 }, () => nativeBignumber(`0b1p${exponent}`));
  const precision = small ? value.significantDigits() + factor.significantDigits() : ctor.precision;
  return runWithConfig({ precision }, () => value.multiply(factor));
}

function parseDecimalArgument(
  value: string,
  parse: (text: string) => NativeBigNumber,
  ctor: typeof NativeBigNumber
): NativeBigNumber {
  const normalized = normalizeDecimalArgument(value);
  try {
    return parseRadixExponent(normalized, ctor) ?? parse(normalized);
  } catch (error) {
    if (error instanceof SyntaxError) throw invalidDecimalArgument(normalized);
    throw error;
  }
}

function parseConstructorString(text: string): NativeBigNumber {
  return /^[+-]?0[box]/i.test(text) ? nativeBignumber(text) : NativeBigNumber.parse(text);
}

type DecimalTranscendentalInput = ConstructorParameters<typeof NativeBigNumber>[0];

const decimalMethodAliases = {
  toHex: 'toHexadecimal',
  absoluteValue: 'abs',
  comparedTo: 'cmp',
  dp: 'decimalPlaces',
  greaterThanOrEqualTo: 'gte',
  lessThanOrEqualTo: 'lte',
  negated: 'neg',
  squareRoot: 'sqrt',
  toPower: 'pow',
  truncated: 'trunc',
  cosine: 'cos',
  cubeRoot: 'cbrt',
  hyperbolicCosine: 'cosh',
  hyperbolicSine: 'sinh',
  hyperbolicTangent: 'tanh',
  inverseCosine: 'acos',
  inverseHyperbolicCosine: 'acosh',
  inverseHyperbolicSine: 'asinh',
  inverseHyperbolicTangent: 'atanh',
  inverseSine: 'asin',
  inverseTangent: 'atan',
  logarithm: 'log',
  naturalExponential: 'exp',
  naturalLogarithm: 'ln',
  sine: 'sin',
  tangent: 'tan',
  toDP: 'toDecimalPlaces',
  toSD: 'toSignificantDigits',
} as const satisfies Record<string, keyof NativeBigNumber>;

/** Install aliases after the canonical methods have their per-instance precision wrappers. */
export function installDecimalMethodAliases(prototype: NativeBigNumber): void {
  for (const [alias, method] of Object.entries(decimalMethodAliases)) {
    Object.defineProperty(prototype, alias, {
      value: prototype[method],
      writable: true,
      configurable: true,
    });
  }
}

/** Convert the native binary-exponent hex text to rounded fixed-point hex. */
function fixedHexFromScientific(text: string, precision: number): string {
  const [mantissa, exponent] = text.split('p');
  const negative = mantissa.startsWith('-');
  const digits = mantissa.slice(negative ? 3 : 2).replace('.', '');
  const binaryExponent = Number(exponent);
  let scale = Math.floor(binaryExponent / 4) - (digits.length - 1);
  let coefficient =
    BigInt('0x' + digits) << BigInt(binaryExponent - 4 * Math.floor(binaryExponent / 4));
  const excess = coefficient.toString(16).length - precision;
  if (excess > 0) {
    const divisor = 16n ** BigInt(excess);
    coefficient = (coefficient + divisor / 2n) / divisor;
    scale += excess;
  }
  const rounded = coefficient.toString(16);
  const point = rounded.length + scale;
  let fixed: string;
  if (point <= 0) {
    fixed = '0.' + '0'.repeat(-point) + rounded;
  } else if (point >= rounded.length) {
    fixed = rounded + '0'.repeat(point - rounded.length);
  } else {
    fixed = rounded.slice(0, point) + '.' + rounded.slice(point);
  }
  if (fixed.includes('.')) fixed = fixed.replace(/\.?0+$/, '');
  return (negative ? '-0x' : '0x') + fixed;
}

/** A MathTS decimal with the default string notation used by mathjs. */
class CompatBigNumber extends NativeBigNumber {
  declare absoluteValue: NativeBigNumber['abs'];
  declare comparedTo: NativeBigNumber['cmp'];
  declare dp: NativeBigNumber['decimalPlaces'];
  declare greaterThanOrEqualTo: NativeBigNumber['gte'];
  declare lessThanOrEqualTo: NativeBigNumber['lte'];
  declare negated: NativeBigNumber['neg'];
  declare squareRoot: NativeBigNumber['sqrt'];
  declare toPower: NativeBigNumber['pow'];
  declare truncated: NativeBigNumber['trunc'];
  declare cosine: NativeBigNumber['cos'];
  declare cubeRoot: NativeBigNumber['cbrt'];
  declare hyperbolicCosine: NativeBigNumber['cosh'];
  declare hyperbolicSine: NativeBigNumber['sinh'];
  declare hyperbolicTangent: NativeBigNumber['tanh'];
  declare inverseCosine: NativeBigNumber['acos'];
  declare inverseHyperbolicCosine: NativeBigNumber['acosh'];
  declare inverseHyperbolicSine: NativeBigNumber['asinh'];
  declare inverseHyperbolicTangent: NativeBigNumber['atanh'];
  declare inverseSine: NativeBigNumber['asin'];
  declare inverseTangent: NativeBigNumber['atan'];
  declare logarithm: NativeBigNumber['log'];
  declare naturalExponential: NativeBigNumber['exp'];
  declare naturalLogarithm: NativeBigNumber['ln'];
  declare sine: NativeBigNumber['sin'];
  declare tangent: NativeBigNumber['tan'];
  declare toDP: NativeBigNumber['toDecimalPlaces'];
  declare toSD: NativeBigNumber['toSignificantDigits'];

  /** Add two operands with Decimal's signed-zero convention. */
  static add(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    const x = new this(left);
    const y = new this(right);
    return new this(x.isZero() && y.isZero() ? x.toNumber() + y.toNumber() : x.add(y));
  }

  /** Subtract two operands with Decimal's signed-zero convention. */
  static sub(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    const x = new this(left);
    const y = new this(right);
    return new this(x.isZero() && y.isZero() ? x.toNumber() - y.toNumber() : x.sub(y));
  }

  /** Multiply two operands and preserve the sign of a zero result. */
  static mul(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    return this.signedProduct(left, right, 'mul');
  }

  /** Divide two operands and preserve the signs of zero and infinity. */
  static div(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    return this.signedProduct(left, right, 'div');
  }

  private static signedProduct(
    left: DecimalInput,
    right: DecimalInput,
    operation: 'mul' | 'div'
  ): CompatBigNumber {
    const x = new this(left);
    const y = new this(right);
    const result = x[operation](y);
    const negative = x.isNegative() !== y.isNegative();
    if (result.isZero()) return new this(negative ? '-0' : '0');
    if (!result.isFinite() && !result.isNaN()) {
      return new this(negative ? '-Infinity' : 'Infinity');
    }
    return new this(result);
  }

  constructor(value?: ConstructorParameters<typeof NativeBigNumber>[0]) {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'bigint' &&
      !isBigNumber(value)
    ) {
      throw invalidDecimalArgument(String(value));
    }
    super(
      typeof value === 'string'
        ? parseDecimalArgument(value, parseConstructorString, new.target)
        : value
    );
    if (hasNegativeZeroInput(value) && NativeBigNumber.prototype.isZero.call(this)) {
      negativeZeros.add(this);
    }
  }

  static clamp(
    value: ConstructorParameters<typeof NativeBigNumber>[0],
    min: ConstructorParameters<typeof NativeBigNumber>[0],
    max: ConstructorParameters<typeof NativeBigNumber>[0]
  ): CompatBigNumber {
    return new this(value).clamp(new this(min), new this(max));
  }

  static mod(
    value: ConstructorParameters<typeof NativeBigNumber>[0],
    divisor: ConstructorParameters<typeof NativeBigNumber>[0]
  ): CompatBigNumber {
    return new this(value).modulo(new this(divisor));
  }

  static hypot(...values: ConstructorParameters<typeof NativeBigNumber>[0][]): CompatBigNumber {
    const operands = values.map((value) => new this(value));
    return runWithConfig(
      { precision: this.precision },
      () => new this(NativeBigNumber.hypotN(operands))
    );
  }

  declare clampedTo: CompatBigNumber['clamp'];

  override clamp(
    min: NativeBigNumber | number | string | bigint,
    max: NativeBigNumber | number | string | bigint
  ): CompatBigNumber {
    const Ctor = this.constructor as CompatDecimalBigNumberCtor;
    const lower = new Ctor(min);
    const upper = new Ctor(max);
    if (!lower.isNaN() && !upper.isNaN() && lower.compareTo(upper) > 0) {
      throw new Error(`[DecimalError] Invalid argument: ${compatDecimalText(upper)}`);
    }
    return new Ctor(super.clamp(lower, upper));
  }

  /** Raise a Decimal value to a power using the native real power operation. */
  static pow(
    base: ConstructorParameters<typeof NativeBigNumber>[0],
    exponent: ConstructorParameters<typeof NativeBigNumber>[0]
  ): CompatBigNumber {
    const x = new this(base);
    const y = new this(exponent);
    if (y.isZero()) return new this(1);
    if (x.isNaN() || y.isNaN()) return new this(NaN);

    if (!y.isFinite()) {
      const order = x.abs().compareTo(1);
      if (order === 0) return new this(NaN);
      return new this(order > 0 !== y.isNegative() ? Infinity : 0);
    }

    if (x.isZero() || !x.isFinite()) {
      const negative = x.isNegative() && y.isInteger() && !y.mod(2).isZero();
      const magnitude = x.isZero() === y.isNegative() ? 'Infinity' : '0';
      return new this(negative ? '-' + magnitude : magnitude);
    }

    return new this(x.pow(y));
  }

  override isNegative(): boolean {
    return negativeZeros.has(this) || super.isNegative();
  }

  static sqrt(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'sqrt');
  }

  static cbrt(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'cbrt');
  }

  static exp(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'exp');
  }

  static ln(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'ln');
  }

  static log10(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'log10');
  }

  static log2(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'log2');
  }

  static acos(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'acos');
  }

  static acosh(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'acosh');
  }

  static asin(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'asin');
  }

  static asinh(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'asinh');
  }

  static atan(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'atan');
  }

  static atanh(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'atanh');
  }

  static cos(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'cos');
  }

  static cosh(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'cosh');
  }

  static sin(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'sin');
  }

  static sinh(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'sinh');
  }

  static tan(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'tan');
  }

  static tanh(value: DecimalTranscendentalInput): CompatBigNumber {
    return this.transcendental(value, 'tanh');
  }

  static log(
    value: DecimalTranscendentalInput,
    base?: DecimalTranscendentalInput | null
  ): CompatBigNumber {
    const operand = new this(value);
    if (base === undefined || base === null) return new this(operand.log10());

    const radix = new this(base);
    if (!radix.isFinite() || radix.isNegative() || radix.isZero() || radix.equals(1)) {
      return new this(NaN);
    }
    if (operand.isZero()) return new this(-Infinity);
    if (!operand.isFinite() && !operand.isNegative()) return new this(operand);
    return new this(operand.log(radix));
  }

  private static transcendental(
    value: DecimalTranscendentalInput,
    method:
      | 'sqrt'
      | 'cbrt'
      | 'exp'
      | 'ln'
      | 'log10'
      | 'log2'
      | 'acos'
      | 'acosh'
      | 'asin'
      | 'asinh'
      | 'atan'
      | 'atanh'
      | 'cos'
      | 'cosh'
      | 'sin'
      | 'sinh'
      | 'tan'
      | 'tanh'
  ): CompatBigNumber {
    const operand = new this(value);
    const result = operand[method]();
    return new this(operand.isZero() && operand.isNegative() && result.isZero() ? '-0' : result);
  }

  /** Return the Euclidean remainder at the compatibility instance's precision. */
  modulo(value: NativeBigNumber | number | string | bigint): CompatBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const divisor = new Ctor(value);
    const remainder = super.mod(divisor);
    if (divisor.isZero() || remainder.isNaN()) return new Ctor(NaN);
    if (this.isZero()) return new Ctor(this);

    const precision = Ctor.precision;
    if (remainder.isNegative() && divisor.isFinite()) {
      const previous = NativeBigNumber.config();
      try {
        NativeBigNumber.config({ precision, rounding: 'halfUp' });
        return new Ctor(remainder.add(divisor.abs()));
      } finally {
        NativeBigNumber.config(previous);
      }
    }
    return new Ctor(remainder.roundToPrecision(precision, 'halfUp'));
  }

  /** Apply the shim's string syntax at the native factory's parsing boundary. */
  static parseCompatString(value: string, parse: (text: string) => NativeBigNumber) {
    const parsed = parseDecimalArgument(value, parse, this);
    return new this(parsed.isZero() && hasNegativeZeroInput(value) ? '-0' : parsed);
  }

  declare sd: CompatBigNumber['precision'];

  /** Count significant digits with Decimal's optional 0/1 or boolean flag. */
  precision(includeIntegerZeros?: boolean | 0 | 1): number {
    if (
      includeIntegerZeros !== undefined &&
      typeof includeIntegerZeros !== 'boolean' &&
      includeIntegerZeros !== 0 &&
      includeIntegerZeros !== 1
    ) {
      throw new Error(`[DecimalError] Invalid argument: ${String(includeIntegerZeros)}`);
    }
    return this.significantDigits(Boolean(includeIntegerZeros));
  }

  /** Decimal.js reads the coefficient as base-10^7 words aligned to the exponent. */
  get d(): number[] | null {
    if (!this.isFinite()) return null;
    const mantissa = super.toExponential().split('e', 1)[0].replace(/[-.]/g, '');
    const wordSize = 7;
    const firstWordSize = (((this.e % wordSize) + wordSize) % wordSize) + 1;
    const words = [Number(mantissa.slice(0, firstWordSize).padEnd(firstWordSize, '0'))];
    for (let start = firstWordSize; start < mantissa.length; start += wordSize) {
      words.push(Number(mantissa.slice(start, start + wordSize).padEnd(wordSize, '0')));
    }
    return words;
  }

  override get e(): number {
    return this.isFinite() ? super.e : NaN;
  }

  get s(): number {
    return this.isNaN() ? NaN : this.isNegative() ? -1 : 1;
  }

  override toString(): string {
    return this.e <= -7 || this.e >= 21 ? this.toExponential() : this.toFixed();
  }

  /** Return the largest Decimal value, with positive zero above negative zero. */
  static max(...values: ConstructorParameters<typeof NativeBigNumber>[0][]): CompatBigNumber {
    return this.extremum(values, 1);
  }

  /** Return the smallest Decimal value, with negative zero below positive zero. */
  static min(...values: ConstructorParameters<typeof NativeBigNumber>[0][]): CompatBigNumber {
    return this.extremum(values, -1);
  }

  private static extremum(
    values: ConstructorParameters<typeof NativeBigNumber>[0][],
    direction: 1 | -1
  ): CompatBigNumber {
    let result = new this(values[0]);
    for (let index = 1; index < values.length; index += 1) {
      const candidate = new this(values[index]);
      if (candidate.isNaN()) result = candidate;
      if (result.isNaN()) continue;

      const order =
        candidate.compareTo(result) || Number(result.isNegative()) - Number(candidate.isNegative());
      if (order * direction > 0) result = candidate;
    }
    return result;
  }

  /** Keep every decimal digit when JavaScript coerces the value to text. */
  [Symbol.toPrimitive](hint: string): number | string {
    return hint === 'number' ? this.toNumber() : this.toString();
  }

  declare divToInt: CompatBigNumber['dividedToIntegerBy'];

  /** Truncate the quotient before rounding the integer to the instance precision. */
  dividedToIntegerBy(value: NativeBigNumber | number | string | bigint): CompatBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const divisor = new Ctor(value);
    const negative = this.isNegative() !== divisor.isNegative();
    const precision = Ctor.precision;
    const previous = NativeBigNumber.config();
    let quotient: NativeBigNumber;
    try {
      // Keep the first discarded digit for the final half-up rounding, while
      // discarding fractional quotient digits before that final rounding.
      NativeBigNumber.config({ precision: precision + 1, rounding: 'down' });
      quotient = super.divide(divisor).trunc().roundToPrecision(precision, 'halfUp');
    } finally {
      NativeBigNumber.config(previous);
    }
    if (quotient.isZero()) return new Ctor(negative ? '-0' : '0');
    if (!quotient.isFinite() && !quotient.isNaN()) {
      return new Ctor(negative ? '-Infinity' : 'Infinity');
    }
    return new Ctor(quotient);
  }

  override toJSON(): ReturnType<NativeBigNumber['toJSON']> {
    return compatJsonTag(super.toJSON());
  }

  declare toHex: CompatBigNumber['toHexadecimal'];

  override toHexadecimal(significantDigits?: number, roundingMode?: number): string {
    if (
      significantDigits !== undefined &&
      (!Number.isInteger(significantDigits) || significantDigits < 1 || significantDigits > 1e9)
    ) {
      throw new Error(`[DecimalError] Invalid argument: ${String(significantDigits)}`);
    }
    const modes = [
      'up',
      'down',
      'ceil',
      'floor',
      'halfUp',
      'halfDown',
      'halfEven',
      'halfCeil',
      'halfFloor',
    ] as const;
    if (
      significantDigits !== undefined &&
      roundingMode !== undefined &&
      (!Number.isInteger(roundingMode) || roundingMode < 0 || roundingMode >= modes.length)
    ) {
      throw new Error(`[DecimalError] Invalid argument: ${String(roundingMode)}`);
    }

    if (this.isZero() || !this.isFinite()) {
      const text = super.toHexadecimal(significantDigits);
      return negativeZeros.has(this) ? '-' + text : text;
    }

    const previous = NativeBigNumber.config();
    try {
      if (significantDigits !== undefined) {
        NativeBigNumber.config({ rounding: modes[roundingMode ?? 4] });
        return super.toHexadecimal(significantDigits);
      }
      const precision = (this.constructor as typeof CompatBigNumber).precision;
      NativeBigNumber.config({ rounding: 'down' });
      const scientific = super.toHexadecimal(Math.min(precision + 1, 1e9));
      return fixedHexFromScientific(scientific, precision);
    } finally {
      NativeBigNumber.config(previous);
    }
  }

  /** Identify a compatibility Decimal or a value carrying the Decimal.js brand. */
  static isDecimal = function isDecimalInstance(value: unknown): boolean {
    return (
      value instanceof CompatBigNumber ||
      (value !== null &&
        value !== undefined &&
        Reflect.get(Object(value), 'toStringTag') === '[object Decimal]')
    );
  };

  get toStringTag(): string {
    return '[object Decimal]';
  }

  get [Symbol.toStringTag](): string {
    return 'Decimal';
  }

  static override fromJSON(json: { value: string }): CompatBigNumber {
    return new CompatBigNumber(json.value);
  }

  static abs(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    const operand = new this(value);
    return new this(operand.isZero() ? 0 : operand.abs());
  }

  static ceil(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return this.roundInteger(value, 'ceil');
  }

  static floor(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return this.roundInteger(value, 'floor');
  }

  static round(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return this.roundInteger(value, 'round');
  }

  static trunc(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return this.roundInteger(value, 'trunc');
  }

  static sign(value: ConstructorParameters<typeof NativeBigNumber>[0]): number {
    const operand = new this(value);
    if (operand.isNaN()) return NaN;
    if (operand.isZero()) return operand.isNegative() ? -0 : 0;
    return operand.isNegative() ? -1 : 1;
  }

  private static roundInteger(
    value: ConstructorParameters<typeof NativeBigNumber>[0],
    method: 'ceil' | 'floor' | 'round' | 'trunc'
  ): CompatBigNumber {
    const operand = new this(value);
    const result = operand[method]();
    return new this(result.isZero() && operand.isNegative() ? '-0' : result);
  }
}

const precisionMethod = Object.getOwnPropertyDescriptor(CompatBigNumber.prototype, 'precision');
Object.defineProperties(CompatBigNumber.prototype, {
  precision: { ...precisionMethod, enumerable: true },
  sd: { ...precisionMethod, enumerable: true },
});

function isBridgeMatrix(value: object): value is {
  isMatrix?: boolean;
  map: (callback: (entry: unknown) => unknown) => unknown;
  forEach?: (callback: (entry: unknown) => void) => void;
} {
  const candidate = value as { isMatrix?: boolean; map?: unknown; forEach?: unknown };
  return candidate.isMatrix === true && typeof candidate.map === 'function';
}

/** When one operand is a BigNumber, mathjs promotes booleans to 0/1 BigNumbers. */
export function promoteBooleanScalarsForBigNumber(
  args: unknown[],
  BigNumberCtor: typeof CompatBigNumber,
  options?: { promoteTrailingBoolean?: boolean }
): unknown[] {
  let hasBigNumber = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (
      a instanceof BigNumberCtor ||
      a instanceof CompatBigNumber ||
      (a instanceof NativeBigNumber && isBigNumber(a)) ||
      isBigNumberLike(a)
    ) {
      hasBigNumber = true;
      break;
    }
  }
  if (!hasBigNumber) return args;
  let hasBoolean = false;
  for (let i = 0; i < args.length; i++) {
    if (typeof args[i] === 'boolean') {
      hasBoolean = true;
      break;
    }
  }
  if (!hasBoolean) return args;
  const trailingIncludeEnd = typeof args[args.length - 1] === 'boolean';
  return args.map((a, i) => {
    if (typeof a !== 'boolean') return a;
    if (!options?.promoteTrailingBoolean && trailingIncludeEnd && i === args.length - 1) {
      return a;
    }
    return new BigNumberCtor(a ? 1 : 0);
  });
}

/** Give a native decimal result the compatibility display convention (deep). */
export function compatDecimalResult(
  value: unknown,
  instanceCtor: CompatDecimalBigNumberCtor = CompatBigNumber
): unknown {
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  // Keep each compat instance's BigNumber class (#1780 — do not re-wrap with another instance's ctor),
  // but upgrade plain module-level CompatBigNumber instances to the owning instance's BigNumber class.
  if (value instanceof CompatBigNumber) {
    if (
      value.constructor === CompatBigNumber.prototype.constructor &&
      instanceCtor.prototype !== CompatBigNumber.prototype
    ) {
      return fixNegativeZeroExponent(new instanceCtor(compatDecimalText(value)));
    }
    return fixNegativeZeroExponent(value);
  }
  if (value instanceof NativeBigNumber) {
    if (value instanceof instanceCtor) {
      return fixNegativeZeroExponent(value as CompatBigNumber);
    }
    return fixNegativeZeroExponent(new instanceCtor(value.toString()));
  }
  if (Array.isArray(value)) {
    let changed = false;
    const mapped = value.map((entry) => {
      const next = compatDecimalResult(entry, instanceCtor);
      if (next !== entry) changed = true;
      return next;
    });
    return changed ? mapped : value;
  }
  if (isBridgeMatrix(value)) {
    const sparseValues = (value as { _values?: unknown[] | null })._values;
    if (sparseValues === null) {
      return value;
    }
    const cloneSparse: unknown = Reflect.get(value, 'clone');
    if (
      Reflect.get(value, 'isSparseMatrix') === true &&
      Array.isArray(sparseValues) &&
      typeof cloneSparse === 'function'
    ) {
      // A SparseMatrix keeps its layout: `map` visits every row of a column in order and
      // would sort the row indices of a column that mathjs left unsorted (the product of
      // two sparse matrices). Only the stored values change.
      let changed = false;
      const mapped = sparseValues.map((entry) => {
        const next = compatDecimalResult(entry, instanceCtor);
        if (next !== entry) changed = true;
        return next;
      });
      if (!changed) return value;
      const copy: unknown = Reflect.apply(cloneSparse, value, []);
      if (typeof copy !== 'object' || copy === null) return copy;
      Reflect.set(copy, '_values', mapped);
      return copy;
    }
    let changed = false;
    const mapped = value.map((entry) => {
      const next = compatDecimalResult(entry, instanceCtor);
      if (next !== entry) changed = true;
      return next;
    });
    return changed ? mapped : value;
  }
  if (isComplex(value)) {
    const re = compatDecimalResult(value.re, instanceCtor);
    const im = compatDecimalResult(value.im, instanceCtor);
    if (re === value.re && im === value.im) {
      return toCompatComplex(value);
    }
    if (typeof re === 'number' && typeof im === 'number') {
      return toCompatComplex(new Complex(re, im));
    }
    return toCompatComplex(
      Object.assign(Object.create(Object.getPrototypeOf(value) as object), value, { re, im })
    );
  }
  if (isUnit(value)) {
    const unit = value as { value: unknown; clone(): { value: unknown } };
    const wrapped = compatDecimalResult(unit.value, instanceCtor);
    if (wrapped !== unit.value) {
      const copy = unit.clone();
      copy.value = wrapped;
      return copy;
    }
    return value;
  }
  if (isBigNumber(value)) {
    return value;
  }
  if (isFraction(value) && !isMathjsFraction(value)) {
    const f = value as unknown as {
      numerator?: bigint;
      denominator?: bigint;
      valueOf(): unknown;
    };
    if (f.numerator !== undefined && f.denominator !== undefined) {
      return new mathjsFractionClass(f.numerator, f.denominator);
    }
    const raw = f.valueOf();
    if (typeof raw === 'object' && raw !== null && 'n' in raw && 'd' in raw) {
      const parts = raw as { n: bigint; d: bigint };
      return new mathjsFractionClass(parts.n, parts.d);
    }
    if (typeof raw === 'number' && Number.isInteger(raw)) {
      return new mathjsFractionClass(BigInt(raw), 1n);
    }
    const asFrac = value as { toString(): string };
    return new mathjsFractionClass(asFrac.toString());
  }
  return value;
}

// Core decimal operations are immutable and can return a freshly allocated native
// decimal. Keep their digits and the receiving decimal's display convention.
for (const name of Object.getOwnPropertyNames(NativeBigNumber.prototype)) {
  if (Object.hasOwn(CompatBigNumber.prototype, name)) continue;
  const descriptor = Object.getOwnPropertyDescriptor(NativeBigNumber.prototype, name);
  const method = descriptor?.value;
  if (typeof method !== 'function') continue;
  Object.defineProperty(CompatBigNumber.prototype, name, {
    ...descriptor,
    value(this: CompatBigNumber, ...args: unknown[]) {
      const ctor =
        typeof this.constructor === 'function'
          ? (this.constructor as CompatDecimalBigNumberCtor)
          : CompatBigNumber;
      return compatDecimalResult(Reflect.apply(method, this, args), ctor);
    },
  });
}

// mathjs 15.3.0 (decimal.js): `valueOf` is the decimal string, not a JS number.
Object.defineProperty(CompatBigNumber.prototype, 'valueOf', {
  value(this: CompatBigNumber): string {
    return compatDecimalText(this);
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatBigNumber.prototype, 'divToInt', {
  value: CompatBigNumber.prototype.dividedToIntegerBy,
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatBigNumber.prototype, 'toNumber', {
  value(this: CompatBigNumber): number {
    return negativeZeros.has(this) ? -0 : NativeBigNumber.prototype.valueOf.call(this);
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatBigNumber.prototype, 'clampedTo', {
  value: CompatBigNumber.prototype.clamp,
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatBigNumber, 'config', {
  value(config?: Parameters<typeof NativeBigNumber.config>[0]) {
    return NativeBigNumber.config(config);
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatBigNumber, 'name', {
  value: 'Decimal',
  configurable: true,
});

installDecimalMethodAliases(CompatBigNumber.prototype);

export { CompatBigNumber as BigNumber };

/** Constructor type for compat decimal normalization (#1780). */
export type CompatDecimalBigNumberCtor = new (
  ...args: ConstructorParameters<typeof CompatBigNumber>
) => CompatBigNumber;

/** Instance type for compat decimals (mathjs `BigNumber` / `math.bignumber()`). */
export type CompatBigNumberInstance = CompatBigNumber;

type CompatBignumberInvoke = (...args: unknown[]) => unknown;

/** Per-instance `bignumber()` using the instance BigNumber class (#1780). */
export function createCompatBignumberShim(
  BigNumberCtor: typeof CompatBigNumber,
  invokeNative: CompatBignumberInvoke
): (...args: unknown[]) => unknown {
  const promote = (value: unknown): unknown => {
    if (value instanceof BigNumberCtor) return value;
    if (isBigNumber(value)) {
      return new BigNumberCtor(compatDecimalText(value as CompatBigNumber));
    }
    return compatDecimalResult(value, BigNumberCtor);
  };
  return {
    bignumber(value: unknown, _second: unknown): unknown {
      if (arguments.length > 1) return Reflect.apply(invokeNative, undefined, arguments);
      if (arguments.length === 0) {
        return new BigNumberCtor(0);
      }
      if (value instanceof BigNumberCtor) {
        return value;
      }
      if (typeof value === 'bigint') {
        return new BigNumberCtor(value.toString());
      }
      const raw = invokeNative(value);
      if (Array.isArray(raw)) {
        return raw.map((entry) => promote(entry));
      }
      if (typeof raw === 'object' && raw !== null) {
        const matrix = raw as {
          isMatrix?: boolean;
          map?: (cb: (x: unknown) => unknown) => unknown;
        };
        if (matrix.isMatrix === true && typeof matrix.map === 'function') {
          return matrix.map((entry) => promote(entry));
        }
      }
      return promote(raw);
    },
  }.bignumber;
}
