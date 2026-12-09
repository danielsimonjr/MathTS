import { Decimal } from 'decimal.js';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import {
  BigNumber as NativeBigNumber,
  Complex,
  isBigNumber,
  isComplex,
  isFraction,
  isUnit,
} from '@danielsimonjr/mathts-core';
import { bignumber as nativeBignumber, runWithConfig } from '@danielsimonjr/mathts-functions';
import { decimalRoundingFromCode, readRadixLiteral } from '@danielsimonjr/mathts-core/internal';
import {
  decimalFieldDisplayValue,
  makeDecimalFieldsMutable,
  installDecimalFieldBacking,
  readDecimal,
  preserveZeroAddOrder,
} from '@danielsimonjr/mathts-core/internal/decimal-fields';
import { toCompatComplex } from './mathjs-complex-prototype.js';
import { isMathjsFraction, mathjsFractionClass } from './mathjs-fraction-class.js';
import { isBigNumberLike } from './foreign-decimal.js';
import { compatJsonTag } from './json-type-key.js';

type DecimalInput = ConstructorParameters<typeof NativeBigNumber>[0];

// Native decimals canonicalize zero. Keep its sign on compatibility values only.
export const decimalExponentBound = 9e15;

const cloneValues = new WeakSet<NativeBigNumber>();

/** Build the digit string for a coefficient array whose leading word was deleted. */
function leadingHoleDigits(words: number[]): string | undefined {
  let digits = 'undefined';
  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    if (!Number.isInteger(word) || word < 0 || word >= 1e7) return undefined;
    if (i === words.length - 1 && word === 0) return undefined;
    digits += String(word).padStart(7, '0');
  }
  return digits.replace(/0+$/, '');
}

/** Format the terminating Decimal display case after its leading coefficient word is deleted. */
function leadingHoleText(
  words: number[],
  e: number,
  expNeg: number,
  expPos: number,
  fixedPlaces?: number
) {
  if (!Number.isSafeInteger(e)) return undefined;
  const digits = leadingHoleDigits(words);
  if (digits === undefined) return undefined;
  if (e <= expNeg || e >= expPos)
    return digits[0] + '.' + digits.slice(1) + 'e' + (e >= 0 ? '+' : '') + e;
  if (e < 0) return '0.' + '0'.repeat(-e - 1) + digits;
  if (e + 1 >= digits.length) {
    const intPart = digits.padEnd(e + 1, '0');
    return fixedPlaces !== undefined && fixedPlaces > 0
      ? intPart + '.' + '0'.repeat(fixedPlaces)
      : intPart;
  }
  return digits.slice(0, e + 1) + '.' + digits.slice(e + 1);
}

function isHole(value: unknown): value is CompatBigNumber & { d: number[] } {
  return (
    value instanceof CompatBigNumber &&
    Array.isArray(value.d) &&
    value.d.length > 0 &&
    !(0 in value.d)
  );
}

function validatePlaces(n: number | undefined, min: number, mode?: number): n is number {
  if (n === undefined) return false;
  validateDecimalInteger(n, min, 1e9);
  if (mode !== undefined) validateDecimalInteger(mode, 0, 8);
  return true;
}

function cloneHole(value: CompatBigNumber & { d: number[] }, sign = value.s): CompatBigNumber {
  const Ctor = value.constructor as typeof CompatBigNumber;
  const copy = new Ctor(sign);
  copy.e = value.e;
  copy.d = value.d.slice();
  return copy;
}

const negativeZeros = new WeakSet<NativeBigNumber>();

export const decimalNotationDefaults = { toExpNeg: -7, toExpPos: 21 };

/** Exact decimal input for adapters where arithmetic distinguishes the two zeros. */
export function compatDecimalText(value: { toString(): string }): string {
  return negativeZeros.has(value as NativeBigNumber) ? '-0' : value.toString();
}

function hasNegativeZeroInput(value: unknown): boolean {
  if (typeof value === 'string') return value.trimStart().startsWith('-');
  return Object.is(value, -0) || negativeZeros.has(value as NativeBigNumber);
}

function invalidDecimalArgument(value: string): Error {
  return new Error(`[DecimalError] Invalid argument: ${value}`);
}

function validateDecimalInteger(value: number, min: number, max: number): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw invalidDecimalArgument(String(value));
  }
}

function invalidConstructorArgument(value: string): Error {
  return invalidDecimalArgument(value.replace(/^[+-]/, ''));
}

function normalizeDecimalArgument(value: string): string {
  const normalized = value.replace(/(?<=\d)_(?=\d)/g, '');
  if (
    normalized !== normalized.trim() ||
    (/^[+-]?(?:nan|infinity)$/i.test(normalized) && !/^[+-]?(?:NaN|Infinity)$/.test(normalized))
  ) {
    throw invalidConstructorArgument(normalized);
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
  const value = NativeBigNumber.fromBinaryFraction(mantissa, scale + exponent);

  // MathJS keeps the full product for small exponents and uses a 20-digit factor for large ones.
  const small = Math.abs(exponent) < 54;
  const factor = small
    ? NativeBigNumber.parse(String(2 ** exponent))
    : NativeBigNumber.fromBinaryFraction(1n, -exponent).roundToPrecision(20);
  const precision = small ? value.significantDigits() + factor.significantDigits() : ctor.precision;
  return value.multiplyAtPrecision(factor, precision);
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
    if (error instanceof SyntaxError) throw invalidConstructorArgument(normalized);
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
  clampedTo: 'clamp',
  dp: 'decimalPlaces',
  divToInt: 'dividedToIntegerBy',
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
  modulo: 'mod',
  naturalExponential: 'exp',
  naturalLogarithm: 'ln',
  sine: 'sin',
  tangent: 'tan',
  toDP: 'toDecimalPlaces',
  toSD: 'toSignificantDigits',
} as const satisfies Record<string, keyof CompatBigNumber>;

/** Install aliases after the canonical methods have their per-instance precision wrappers. */
export function installDecimalMethodAliases(prototype: CompatBigNumber): void {
  const toJSON = prototype.toJSON;
  const valueOf = prototype.valueOf;
  Object.defineProperty(prototype, 'toJSON', {
    get(this: CompatBigNumber) {
      return cloneValues.has(this) ? valueOf : toJSON;
    },
    set(this: CompatBigNumber, value: unknown) {
      Object.defineProperty(this, 'toJSON', {
        value,
        configurable: true,
        writable: true,
        enumerable: true,
      });
    },
    configurable: true,
  });
  for (const [alias, method] of Object.entries(decimalMethodAliases)) {
    Object.defineProperty(prototype, alias, {
      value: prototype[method],
      writable: true,
      configurable: true,
    });
  }
}

/** A MathTS decimal with the default string notation used by mathjs. */
class CompatBigNumber extends NativeBigNumber {
  static rounding = 4;
  static crypto = false;
  static toExpNeg = decimalNotationDefaults.toExpNeg;
  static toExpPos = decimalNotationDefaults.toExpPos;

  declare absoluteValue: NativeBigNumber['abs'];
  declare comparedTo: NativeBigNumber['cmp'];
  declare dp: NativeBigNumber['decimalPlaces'];
  declare modulo: CompatBigNumber['mod'];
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
  declare toDP: CompatBigNumber['toDecimalPlaces'];
  declare toSD: CompatBigNumber['toSignificantDigits'];

  /** Add two operands with Decimal's signed-zero convention. */
  static add(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    return new this(left).add(new this(right));
  }

  /** Sum Decimal values and round the final result at the constructor precision. */
  static sum(...values: DecimalInput[]): CompatBigNumber {
    return new this(factory_compatBridge.sumDecimal(this, values, Decimal));
  }

  /** Subtract two operands with Decimal's signed-zero convention. */
  static sub(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    return new this(left).subtract(new this(right));
  }

  /** Multiply two operands and preserve the sign of a zero result. */
  static mul(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    return new this(left).multiply(new this(right));
  }

  /** Divide two operands and preserve the signs of zero and infinity. */
  static div(left: DecimalInput, right: DecimalInput): CompatBigNumber {
    return new this(left).divide(new this(right));
  }

  override add(value: Parameters<NativeBigNumber['add']>[0]): CompatBigNumber {
    return this.signedArithmetic(value, 'add');
  }

  override subtract(value: Parameters<NativeBigNumber['subtract']>[0]): CompatBigNumber {
    return this.signedArithmetic(value, 'subtract');
  }

  override multiply(value: Parameters<NativeBigNumber['multiply']>[0]): CompatBigNumber {
    return this.signedArithmetic(value, 'multiply');
  }

  override divide(value: Parameters<NativeBigNumber['divide']>[0]): CompatBigNumber {
    return this.signedArithmetic(value, 'divide');
  }

  private signedArithmetic(
    value: Parameters<NativeBigNumber['multiply']>[0],
    operation: 'add' | 'subtract' | 'multiply' | 'divide'
  ): CompatBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const publicOperand = super.ensureBigNumber(value);
    const operand = readDecimal(publicOperand);
    const receiver = readDecimal(this);
    const negativeZero = hasNegativeZeroInput(value);
    const additive = operation === 'add' || operation === 'subtract';
    if (additive && receiver.isZero() && operand.isZero()) {
      return new Ctor(this.isNegative() && negativeZero === (operation === 'add') ? -0 : 0);
    }
    const result = receiver[operation](operand);
    const output = new Ctor(
      additive ? result : super.withProductSign(result, operand, negativeZero)
    );
    if (additive) preserveZeroAddOrder(output, this, publicOperand);
    return output;
  }

  constructor(value?: ConstructorParameters<typeof NativeBigNumber>[0]) {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'bigint' &&
      !isBigNumber(value)
    ) {
      throw invalidConstructorArgument(String(value));
    }
    const parsed =
      typeof value === 'string'
        ? parseDecimalArgument(value, parseConstructorString, new.target)
        : NativeBigNumber.from(value);
    const bounded = readDecimal(parsed.withExponentBounds(new.target.minE, new.target.maxE));
    super(bounded);
    if (
      NativeBigNumber.prototype.isZero.call(this) &&
      (hasNegativeZeroInput(value) || parsed.isNegative())
    ) {
      negativeZeros.add(this);
    }
    makeDecimalFieldsMutable(NativeBigNumber, this, negativeZeros);
    if (new.target !== CompatBigNumber && new.target.prototype === CompatBigNumber.prototype) {
      cloneValues.add(this);
    }
  }

  static minE = -decimalExponentBound;
  static maxE = decimalExponentBound;
  static modulo = 9;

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
    return new this(value).mod(divisor as NonNullable<DecimalInput>);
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
    if (lower.compareTo(upper) > 0) {
      throw invalidDecimalArgument(compatDecimalText(upper));
    }
    if (isHole(this)) {
      if (this.compareTo(lower) < 0) return lower;
      if (this.compareTo(upper) > 0) return upper;
      return cloneHole(this);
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

  override pow(exponent: Parameters<NativeBigNumber['pow']>[0]): CompatBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const power = NativeBigNumber.from(exponent);
    if (isHole(this)) {
      return power.isZero() ? new Ctor(1) : new Ctor(NaN);
    }
    if (this.isZero() || power.isZero() || !this.isFinite() || !power.isFinite()) {
      return CompatBigNumber.pow.call(Ctor, this, power);
    }
    return new Ctor(super.pow(exponent));
  }

  override isZero(): boolean {
    return isHole(this) ? false : super.isZero();
  }

  override isNegative(): boolean {
    return super.isNegative() || negativeZeros.has(this);
  }

  override isPositive(): boolean {
    return !this.isNegative() && !this.isNaN();
  }

  override abs(): CompatBigNumber {
    if (isHole(this)) return cloneHole(this, 1);
    const Ctor = this.constructor as typeof CompatBigNumber;
    return new Ctor(this.isZero() ? 0 : super.abs());
  }

  override negate(): CompatBigNumber {
    if (isHole(this)) return cloneHole(this, -this.s);
    const Ctor = this.constructor as typeof CompatBigNumber;
    return new Ctor(this.isZero() ? -this.toNumber() : super.negate());
  }

  override round(places?: number, mode?: Parameters<NativeBigNumber['round']>[1]): NativeBigNumber {
    const result = super.round(places, mode);
    if (!result.isZero() || !this.isNegative()) return result;
    return new (this.constructor as typeof CompatBigNumber)(-0);
  }

  override toDecimalPlaces(places?: number, mode?: number): NativeBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    if (isHole(this)) {
      if (!validatePlaces(places, 0, mode)) return cloneHole(this);
      const sd = places + this.e + 1;
      if (sd > 0) return this.toSignificantDigits(sd, mode);
      const s = this.s < 0 ? '-' : '';
      return NativeBigNumber.from(`${s}0.01`)
        .toDecimalPlaces(0, mode ?? Ctor.rounding)
        .isZero()
        ? new Ctor(s ? -0 : 0)
        : new Ctor(`${s}1e${-places}`);
    }
    return new Ctor(places === undefined ? this : super.roundDecimalPlaces(places, mode, 1e9));
  }

  override toNearest(
    step?: NativeBigNumber | string | number | bigint | null,
    mode?: number
  ): NativeBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const unit = new Ctor(step ?? 1);
    if (isHole(this)) {
      if (unit.isZero()) return new Ctor(this.s < 0 ? -0 : 0);
      return this.divide(unit).round().multiply(unit);
    }
    if (step == null) mode = undefined;
    if (mode !== undefined) validateDecimalInteger(mode, 0, 8);
    const result = super.toNearest(unit, mode ?? Ctor.rounding);
    return new Ctor(
      result.isZero() && this.isNegative() ? -0 : negativeZeros.has(this) ? result.negate() : result
    );
  }

  declare static sqrt: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static cbrt: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static exp: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static ln: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static log10: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static log2: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static acos: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static acosh: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static asin: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static asinh: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static atan: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static atanh: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static cos: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static cosh: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static sin: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static sinh: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static tan: (value: DecimalTranscendentalInput) => CompatBigNumber;

  declare static tanh: (value: DecimalTranscendentalInput) => CompatBigNumber;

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

  /** Return the remainder using the Decimal constructor's quotient mode. */
  override mod(value: Parameters<NativeBigNumber['mod']>[0] | bigint): CompatBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const divisor = new Ctor(value as DecimalInput);
    if (isHole(this)) {
      if (divisor.isNaN() || divisor.isZero()) return new Ctor(NaN);
      return cloneHole(this);
    }
    const remainder =
      Ctor.modulo === 9
        ? super.euclideanMod(divisor)
        : super.remainderWithQuotientRounding(divisor, decimalRoundingFromCode(Ctor.modulo));
    return new Ctor(remainder);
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
      throw invalidDecimalArgument(String(includeIntegerZeros));
    }
    if (isHole(this)) {
      let n = 1 + 7 * (this.d.length - 1);
      for (let w = this.d.length > 1 ? this.d[this.d.length - 1] : 0; w > 0 && w % 10 === 0; n--) {
        w = Math.floor(w / 10);
      }
      return includeIntegerZeros && this.e + 1 > n ? this.e + 1 : n;
    }
    return this.significantDigits(Boolean(includeIntegerZeros));
  }

  override toSignificantDigits(n?: number, mode?: number): NativeBigNumber {
    const Ctor = this.constructor as typeof CompatBigNumber;
    const words = this.d;
    if (
      Array.isArray(words) &&
      (hasSingleCoefficientHole(words) || hasValidLeadingCoefficientHole(words))
    ) {
      validatePlaces(n, 1, mode);
      const digits = n ?? Ctor.precision;
      // Decimal counts a missing leading word as one digit.
      if (digits >= 1 + 7 * (words.length - 1)) {
        if (this.e > Ctor.maxE) return new Ctor(this.s * Infinity);
        if (this.e < Ctor.minE) return new Ctor(this.s < 0 ? -0 : 0);
        const copy = new Ctor(this.s);
        copy.e = this.e;
        copy.d = words.slice();
        return copy;
      }
      const rounding = n === undefined ? Ctor.rounding : (mode ?? Ctor.rounding);
      if (
        Number.isInteger(digits) &&
        digits > 0 &&
        Number.isInteger(rounding) &&
        rounding >= 0 &&
        rounding <= 8
      ) {
        const index = Math.ceil(digits / 7);
        const offset = (digits - 1) % 7;
        const word = words[index];
        const place = 10 ** (6 - offset);
        const digit = Math.floor(word / place) % 10;
        const sticky = word % place !== 0 || words.length > index + 1;
        const retained = offset === 0 ? (words[index - 1] ?? 0) : Math.floor(word / (10 * place));
        // The retained digit's parity, next digit and sticky bit determine rounding.
        // Use native decimal rounding on that information without decoding the hole.
        const parity = retained % 2;
        const sign = this.s < 0 ? '-' : '';
        const sample = NativeBigNumber.from(`${sign}${parity}.${digit}${sticky ? 1 : 0}`);
        const rounded = sample.toDecimalPlaces(0, rounding);
        return rounded.abs().toNumber() > parity
          ? new Ctor(`${sign}1e${this.e + 1 - digits}`)
          : new Ctor(sign ? -0 : 0);
      }
    }
    return new Ctor(
      n === undefined
        ? super.roundToPrecision(Ctor.precision)
        : super.roundSignificant(n, mode, 1e9)
    );
  }

  declare d: number[] | null;
  declare s: number;
  // The native prototype has a read-only exponent. Decimal instances shadow it
  // with a writable data property, including when reassigning a deleted field.
  override get e(): number {
    return Object.getOwnPropertyDescriptor(this, 'e')?.value;
  }

  set e(value: number) {
    Object.defineProperty(this, 'e', {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }

  override toFixed(places?: number, mode?: number): string {
    if (isHole(this)) {
      if (validatePlaces(places, 0, mode)) {
        const r = this.toDecimalPlaces(places, mode);
        if (!isHole(r)) return r.toFixed(places, mode);
      }
      const text = leadingHoleText(this.d, this.e, -Infinity, Infinity, places);
      if (text !== undefined) return this.s < 0 ? '-' + text : text;
    }
    return super.formatFixed(places, mode, 1e9);
  }

  override toExponential(places?: number, mode?: number): string {
    if (isHole(this)) {
      if (validatePlaces(places, 0, mode) && this.d.length > 1) {
        return this.toSignificantDigits(places + 1, mode).toExponential(places, mode);
      }
      const text = leadingHoleText(this.d, this.e, Infinity, -Infinity);
      if (text !== undefined) return this.s < 0 ? '-' + text : text;
    }
    return super.toExponential(places, mode);
  }

  override toPrecision(digits?: number, mode?: number): string {
    if (isHole(this)) {
      if (validatePlaces(digits, 1, mode) && this.d.length > 1) {
        return this.toSignificantDigits(digits, mode).toPrecision(digits, mode);
      }
      return this.toString();
    }
    return super.formatPrecision(
      digits,
      mode,
      (this.constructor as typeof CompatBigNumber).toExpNeg
    );
  }

  override compareTo(other: Parameters<NativeBigNumber['compareTo']>[0]): number {
    const a = isHole(this);
    const b = isHole(other);
    if (a && b) return 0;
    const Ctor = this.constructor as typeof CompatBigNumber;
    return a
      ? new Ctor(0).compareTo(other)
      : b
        ? this.compareTo(new Ctor(0))
        : super.compareTo(other);
  }

  override equals(o: Parameters<NativeBigNumber['equals']>[0]): boolean {
    return this.compareTo(o) === 0;
  }

  override lessThan(o: Parameters<NativeBigNumber['lessThan']>[0]): boolean {
    return this.compareTo(o) < 0;
  }

  override lte(o: Parameters<NativeBigNumber['lte']>[0]): boolean {
    return this.compareTo(o) <= 0;
  }

  override greaterThan(o: Parameters<NativeBigNumber['greaterThan']>[0]): boolean {
    return this.compareTo(o) > 0;
  }

  override gte(o: Parameters<NativeBigNumber['gte']>[0]): boolean {
    return this.compareTo(o) >= 0;
  }

  override toFraction(
    maxDenominator?: Parameters<NativeBigNumber['toFraction']>[0]
  ): ReturnType<NativeBigNumber['toFraction']> {
    if (isHole(this)) {
      throw invalidDecimalArgument(leadingHoleDigits(this.d) ?? 'undefined');
    }
    return super.toFraction(maxDenominator);
  }

  override toString(): string {
    const { toExpNeg, toExpPos } = this.constructor as typeof CompatBigNumber;
    if (this.d?.length && !(0 in this.d)) {
      const text = leadingHoleText(this.d, this.e, toExpNeg, toExpPos);
      if (text !== undefined) return this.s < 0 ? '-' + text : text;
    }
    const display = decimalFieldDisplayValue(NativeBigNumber, this);
    return super.formatNotation.call(display ?? this, toExpNeg, toExpPos);
  }

  /** Return the largest Decimal value, with positive zero above negative zero. */
  static max(...values: ConstructorParameters<typeof NativeBigNumber>[0][]): CompatBigNumber {
    // The body is inline: the published shell's prototype is Function.prototype,
    // so a private helper on the implementation class is not visible here.
    let result = new this(values[0]);
    for (let index = 1; index < values.length; index += 1) {
      const candidate = new this(values[index]);
      if (candidate.isNaN()) result = candidate;
      if (result.isNaN()) continue;
      const order =
        candidate.compareTo(result) || Number(result.isNegative()) - Number(candidate.isNegative());
      if (order > 0) result = candidate;
    }
    return result;
  }

  /** Return the smallest Decimal value, with negative zero below positive zero. */
  static min(...values: ConstructorParameters<typeof NativeBigNumber>[0][]): CompatBigNumber {
    let result = new this(values[0]);
    for (let index = 1; index < values.length; index += 1) {
      const candidate = new this(values[index]);
      if (candidate.isNaN()) result = candidate;
      if (result.isNaN()) continue;
      const order =
        candidate.compareTo(result) || Number(result.isNegative()) - Number(candidate.isNegative());
      if (order < 0) result = candidate;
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
    if (isHole(this)) return new Ctor(this.divide(divisor).trunc());
    const negative = this.isNegative() !== divisor.isNegative();
    const quotient = factory_compatBridge.roundedIntegerQuotient(
      this,
      divisor,
      Ctor.precision,
      Ctor.rounding
    );
    if (quotient.isZero()) return new Ctor(negative ? -0 : 0);
    if (quotient.isInfinite()) {
      return new Ctor(negative ? -Infinity : Infinity);
    }
    return new Ctor(quotient);
  }

  override toJSON(): ReturnType<NativeBigNumber['toJSON']> {
    return compatJsonTag(super.toJSON());
  }

  declare toHex: CompatBigNumber['toHexadecimal'];

  override toHexadecimal(significantDigits?: number, roundingMode?: number): string {
    return this.formatCompatRadix(16, '0x', significantDigits, roundingMode);
  }

  override toBinary(significantDigits?: number, roundingMode?: number): string {
    return this.formatCompatRadix(2, '0b', significantDigits, roundingMode);
  }

  override toOctal(significantDigits?: number, roundingMode?: number): string {
    return this.formatCompatRadix(8, '0o', significantDigits, roundingMode);
  }

  private formatCompatRadix(
    radix: 2 | 8 | 16,
    prefix: string,
    significantDigits?: number,
    roundingMode?: number
  ): string {
    if (significantDigits !== undefined) validateDecimalInteger(significantDigits, 1, 1e9);
    if (isHole(this)) {
      const s = (this.s < 0 ? '-' : '') + prefix;
      const fixed = leadingHoleText(this.d, this.e, -Infinity, Infinity) ?? '';
      const dot = fixed.indexOf('.');
      if (dot < 0) return s + (significantDigits === undefined ? '' : 'p+0');
      const frac = fixed.slice(dot + 1);
      const n = Math.floor((frac.length * Math.LN10) / Math.log(radix));
      const ok = /^\d+$/.test(frac);
      if (significantDigits !== undefined) return `${s}${ok ? '1' : '.'}p-${ok ? n : n + 1}`;
      const tail = ok
        ? radix === 2
          ? '0'.repeat(Math.max(0, n - 1)) + '1'
          : '0'.repeat(n) + '1'.repeat((this.constructor as typeof CompatBigNumber).precision)
        : '0'.repeat(n);
      return `${s}0.${tail}`;
    }
    const text =
      significantDigits === undefined
        ? super.toFixedRadix(
            radix,
            prefix,
            this.isZero() || !this.isFinite()
              ? 1
              : (this.constructor as typeof CompatBigNumber).precision
          )
        : super.toRadixWithRounding(radix, prefix, significantDigits, roundingMode);
    return negativeZeros.has(this) ? '-' + text : text;
  }

  static random(places = this.precision): CompatBigNumber {
    validateDecimalInteger(places, 1, 1e9);
    return new this(factory_compatBridge.randomBigNumber(places, this.crypto));
  }

  /** Identify a compatibility Decimal or a value carrying the Decimal.js brand. */
  static isDecimal = function isDecimalInstance(value: unknown): boolean {
    return (
      value instanceof CompatBigNumber ||
      (value as { toStringTag?: unknown } | null | undefined)?.toStringTag === '[object Decimal]'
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
    return new this(value).abs();
  }

  static ceil(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return new this(new this(value).ceil());
  }

  static floor(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return new this(new this(value).floor());
  }

  static round(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return new this(new this(value).round());
  }

  static trunc(value: ConstructorParameters<typeof NativeBigNumber>[0]): CompatBigNumber {
    return new this(new this(value).trunc());
  }

  static sign(value: ConstructorParameters<typeof NativeBigNumber>[0]): number {
    const operand = new this(value);
    if (operand.isNaN()) return NaN;
    return (operand.isNegative() ? -1 : 1) * (operand.isZero() ? 0 : 1);
  }
}

const decimalPrototype = CompatBigNumber.prototype;
installDecimalFieldBacking(decimalPrototype);
const precisionMethod = Object.getOwnPropertyDescriptor(decimalPrototype, 'precision');
Object.defineProperties(decimalPrototype, {
  precision: { ...precisionMethod, enumerable: true },
  sd: { ...precisionMethod, enumerable: true },
});

function isBridgeMatrix(value: unknown): value is {
  isMatrix?: boolean;
  map: (callback: (entry: unknown) => unknown) => unknown;
  forEach?: (callback: (entry: unknown) => void) => void;
} {
  const candidate = value as { isMatrix?: boolean; map?: unknown } | null | undefined;
  return candidate?.isMatrix === true && typeof candidate.map === 'function';
}

/** When one operand is a BigNumber, mathjs promotes booleans to 0/1 BigNumbers. */
export function promoteBooleanScalarsForBigNumber(
  args: unknown[],
  BigNumberCtor: typeof CompatBigNumber,
  options?: { promoteTrailingBoolean?: boolean }
): unknown[] {
  if (!args.some((arg) => arg instanceof NativeBigNumber || isBigNumberLike(arg))) return args;
  if (!args.some((arg) => typeof arg === 'boolean')) return args;
  return args.map((a, i) => {
    if (typeof a !== 'boolean') return a;
    if (!options?.promoteTrailingBoolean && i === args.length - 1) {
      return a;
    }
    return new BigNumberCtor(a ? 1 : 0);
  });
}

let namedBigNumber: CompatDecimalBigNumberCtor = CompatBigNumber;

/** Record the public constructor for converting results on the named surface. */
export function bindNamedBigNumber(constructor: CompatDecimalBigNumberCtor): void {
  namedBigNumber = constructor;
}

/** True when a unary BigNumber call returned a BigNumber owned by the operand's constructor. */
export function keepsUnaryBigNumberOwner(args: readonly unknown[], result: unknown): boolean {
  return (
    args.length === 1 &&
    isBigNumber(args[0]) &&
    isBigNumber(result) &&
    result.constructor === args[0].constructor
  );
}

/** Give a native decimal result the compatibility display convention (deep). */
export function compatDecimalResult(
  value: unknown,
  instanceCtor: CompatDecimalBigNumberCtor = namedBigNumber
): unknown {
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  // Keep each compat instance's BigNumber class (#1780 — do not re-wrap with another instance's ctor),
  // but upgrade plain module-level CompatBigNumber instances to the owning instance's BigNumber class.
  if (value instanceof CompatBigNumber) {
    if (
      (value.constructor === decimalPrototype.constructor ||
        value.constructor === namedBigNumber) &&
      value.constructor !== instanceCtor
    ) {
      return new instanceCtor(compatDecimalText(value));
    }
    return value;
  }
  if (value instanceof NativeBigNumber) {
    return new instanceCtor(value);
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
const signedZeroTrigMethods = new Set([
  'sin',
  'tan',
  'asin',
  'atan',
  'sinh',
  'tanh',
  'asinh',
  'atanh',
]);
for (const name of Object.getOwnPropertyNames(NativeBigNumber.prototype)) {
  if (Object.hasOwn(decimalPrototype, name)) continue;
  const descriptor = Object.getOwnPropertyDescriptor(NativeBigNumber.prototype, name);
  const method = descriptor?.value;
  if (typeof method !== 'function') continue;
  const preservesZeroSign = signedZeroTrigMethods.has(name);
  Object.defineProperty(decimalPrototype, name, {
    ...descriptor,
    value(this: CompatBigNumber, ...args: unknown[]) {
      const ctor =
        typeof this.constructor === 'function'
          ? (this.constructor as CompatDecimalBigNumberCtor)
          : CompatBigNumber;
      if (preservesZeroSign && negativeZeros.has(this)) return new ctor(-0);
      return compatDecimalResult(Reflect.apply(method, this, args), ctor);
    },
  });
}

function hasSingleCoefficientHole(words: number[] | null | undefined): boolean {
  return Array.isArray(words) && words.length === 1 && !(0 in words);
}

const isCoeffWord = (word: number): boolean => Number.isInteger(word) && word >= 0 && word < 1e7;

function hasValidLeadingCoefficientHole(words: number[] | null | undefined): words is number[] {
  return (
    Array.isArray(words) &&
    words.length > 1 &&
    !(0 in words) &&
    words.at(-1) !== 0 &&
    words.findIndex((word, index) => index > 0 && !isCoeffWord(word)) < 0
  );
}

function isIntactFiniteWords(
  words: number[] | null | undefined,
  strict: boolean
): words is number[] {
  return !!(
    words &&
    (words[0] || (words.length === 1 && words[0] === 0)) &&
    !(words as (number | undefined)[]).includes(undefined) &&
    (!strict || words.every(isCoeffWord))
  );
}

// The four native arithmetic methods also serve the Decimal aliases (plus, minus, times, div).
for (const op of ['add', 'subtract', 'multiply', 'divide'] as const) {
  const ordinary = decimalPrototype[op];
  Object.defineProperty(decimalPrototype, op, {
    ...Object.getOwnPropertyDescriptor(decimalPrototype, op),
    value(this: CompatBigNumber, arg: ConstructorParameters<typeof NativeBigNumber>[0]) {
      const right = arg instanceof CompatBigNumber ? arg : undefined;
      let ctor: typeof CompatBigNumber | undefined;
      let leftHole = hasSingleCoefficientHole(this.d);
      let rightHole = hasSingleCoefficientHole(right?.d);
      if (
        !leftHole &&
        (this.s === 1 || this.s === -1) &&
        hasValidLeadingCoefficientHole(this.d) &&
        (!right || !right.d || isIntactFiniteWords(right.d, op === 'divide'))
      ) {
        leftHole = true;
      } else if (
        !rightHole &&
        right &&
        (right.s === 1 || right.s === -1) &&
        hasValidLeadingCoefficientHole(right.d) &&
        (!this.d || isIntactFiniteWords(this.d, op === 'divide'))
      ) {
        ctor = this.constructor as typeof CompatBigNumber;
        if (right.e >= ctor.minE && right.e <= ctor.maxE) rightHole = true;
      }
      if (!leftHole && !rightHole) return Reflect.apply(ordinary, this, [arg]);
      const Ctor = ctor ?? (this.constructor as typeof CompatBigNumber);
      if (leftHole && rightHole) {
        // The receiving class clamps the right operand first. In range, two missing
        // words divide to NaN. Other operations treat the right word as signed zero.
        const { e, s } = right!;
        if (op === 'divide' && e >= Ctor.minE && e <= Ctor.maxE) return new Ctor(NaN);
        return this[op](new Ctor(s * (e > Ctor.maxE ? Infinity : 0)));
      }
      const hole = leftHole ? this : right!;
      const sign = hole.s;
      const intact = leftHole ? right : this;
      if ((intact?.d as (number | undefined)[] | null)?.includes(undefined)) {
        return Reflect.apply(ordinary, this, [arg]);
      }
      if (rightHole && hole.e > Ctor.maxE) {
        return Reflect.apply(ordinary, this, [new Ctor(sign * Infinity)]);
      }
      const other = leftHole ? new Ctor(arg) : this;
      if (other.isNaN()) return new Ctor(NaN);
      const productSign = sign * other.s;
      if (op === 'divide' && rightHole && hole.e < Ctor.minE && other.isZero())
        return new Ctor(NaN);
      if (op === 'divide')
        return new Ctor(
          productSign * ((leftHole ? !other.isFinite() : other.isZero()) ? 0 : Infinity)
        );
      if (op === 'multiply') return new Ctor(other.isFinite() ? (productSign < 0 ? -0 : 0) : NaN);
      const otherSign = leftHole && op === 'subtract' ? -other.s : other.s;
      const holeSign = rightHole && op === 'subtract' ? -sign : sign;
      if (!other.isZero()) {
        const value = otherSign === other.s ? other : other.negate();
        return new Ctor(
          value.roundToPrecision(Ctor.precision, decimalRoundingFromCode(Ctor.rounding))
        );
      }
      if (otherSign !== holeSign) return new Ctor(Ctor.rounding === 3 ? -0 : 0);
      if (rightHole) return new Ctor(otherSign < 0 ? -0 : 0);
      if (hole.d!.length > 1) return decimalPrototype.toSignificantDigits.call(hole);
      const copy = new Ctor(sign);
      copy.e = hole.e;
      delete copy.d![0];
      return copy;
    },
  });
}

// mathjs 15.3.0 (decimal.js): `valueOf` is the decimal string, not a JS number.
Object.defineProperty(decimalPrototype, 'valueOf', {
  value(this: CompatBigNumber): string {
    const text = this.toString();
    return negativeZeros.has(this) && !text.startsWith('-') ? `-${text}` : text;
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(decimalPrototype, 'toNumber', {
  value(this: CompatBigNumber): number {
    if (isHole(this)) return NaN;
    const display = decimalFieldDisplayValue(NativeBigNumber, this);
    const number = NativeBigNumber.prototype.valueOf.call(display ?? this);
    return negativeZeros.has(this) ? -0 : number;
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(CompatBigNumber, 'name', { value: 'Decimal', configurable: true });

installDecimalMethodAliases(decimalPrototype);
factory_compatBridge.installDecimalTranscendentals(CompatBigNumber);

for (const [name, kind] of [
  ['sqrt', 0],
  ['squareRoot', 0],
  ['exp', 1],
  ['naturalExponential', 1],
  ['ln', 2],
  ['naturalLogarithm', 2],
  ['log', 3],
  ['logarithm', 3],
] as const) {
  const ordinary = Reflect.get(decimalPrototype, name);
  if (typeof ordinary !== 'function') continue;
  Object.defineProperty(decimalPrototype, name, {
    ...Object.getOwnPropertyDescriptor(decimalPrototype, name),
    value(this: CompatBigNumber, ...args: unknown[]) {
      if (!isHole(this)) return Reflect.apply(ordinary, this, args);
      const Ctor = this.constructor as typeof CompatBigNumber;
      if (kind === 3) return Reflect.apply(CompatBigNumber.log, Ctor, [new Ctor(0), ...args]);
      return kind === 0 ? cloneHole(this) : new Ctor(kind === 1 ? 1 : -Infinity);
    },
  });
}

/**
 * mathjs `Decimal.clone` returns a function whose `[[Prototype]]` is
 * `Function.prototype` and whose `prototype` property is writable. A class
 * keeps the parent constructor on its chain and a non-writable `prototype`.
 * The shell copies the class's own static descriptors and constructs the class.
 */
/** Own static order of mathjs 15.3.0 `Decimal.clone`, after `length`, `name`, and `prototype`. */
const DECIMAL_STATIC_ORDER = [
  'ROUND_UP',
  'ROUND_DOWN',
  'ROUND_CEIL',
  'ROUND_FLOOR',
  'ROUND_HALF_UP',
  'ROUND_HALF_DOWN',
  'ROUND_HALF_EVEN',
  'ROUND_HALF_CEIL',
  'ROUND_HALF_FLOOR',
  'EUCLID',
  'set',
  'config',
  'clone',
  'isDecimal',
  'abs',
  'acos',
  'acosh',
  'add',
  'asin',
  'asinh',
  'atan',
  'atanh',
  'atan2',
  'cbrt',
  'ceil',
  'clamp',
  'cos',
  'cosh',
  'div',
  'exp',
  'floor',
  'hypot',
  'ln',
  'log',
  'log10',
  'log2',
  'max',
  'min',
  'mod',
  'mul',
  'pow',
  'random',
  'round',
  'sign',
  'sin',
  'sinh',
  'sqrt',
  'sub',
  'sum',
  'tan',
  'tanh',
  'trunc',
  'precision',
  'rounding',
  'toExpNeg',
  'toExpPos',
  'maxE',
  'minE',
  'modulo',
  'crypto',
  'fromJSON',
] as const;

function objectPrototype(value: object): object | null {
  const parent: unknown = Object.getPrototypeOf(value);
  if (typeof parent === 'object' || typeof parent === 'function') return parent;
  return null;
}

function decimalStaticDescriptor(Ctor: object, key: string): PropertyDescriptor | undefined {
  let owner: object | null = Ctor;
  while (owner !== null && owner !== Function.prototype) {
    if (Object.prototype.hasOwnProperty.call(owner, key)) {
      return Object.getOwnPropertyDescriptor(owner, key);
    }
    owner = objectPrototype(owner);
  }
  return undefined;
}

function isPublishedDecimal(value: object): value is typeof CompatBigNumber {
  return (
    typeof Reflect.get(value, 'sqrt') === 'function' &&
    typeof Reflect.get(value, 'atan2') === 'function'
  );
}

/**
 * Publish a Decimal constructor whose `[[Prototype]]` is `Function.prototype` and whose
 * `prototype` property is writable, matching mathjs 15.3.0. The class stays the implementation.
 *
 * @param Ctor - The class that `new` constructs.
 * @returns The function callers import as `BigNumber`.
 */
export function exposeDecimalConstructor(Ctor: typeof CompatBigNumber): typeof CompatBigNumber {
  let published: typeof CompatBigNumber | undefined;
  function Decimal(value?: ConstructorParameters<typeof CompatBigNumber>[0]): CompatBigNumber {
    const args = arguments.length === 0 ? [] : [value];
    const shell = published ?? Decimal;
    if (!new.target) return Reflect.construct(shell, args) as CompatBigNumber;
    // The returned constructor is a Proxy (precision writes sync onto `Ctor`).
    // `new` of that Proxy, and `new Decimal` of the inner function, must use
    // `Ctor` as `new.target` so decimal.js does not treat the Proxy as the
    // implementation. A clone shares `Ctor.prototype` and must keep its own
    // `new.target` (clone settings and string `toJSON`). A subclass does too.
    const isPublishedShell = new.target === shell || new.target === Decimal;
    const instance = Reflect.construct(
      Ctor,
      args,
      isPublishedShell ? Ctor : new.target
    ) as CompatBigNumber;
    // decimal.js writes `this.constructor = Decimal` on every instance, including subclasses.
    // `Decimal.clone()` then overwrites constructor with the clone function.
    Object.assign(instance, { constructor: published ?? Decimal });
    return instance;
  }
  for (const key of DECIMAL_STATIC_ORDER) {
    const descriptor = decimalStaticDescriptor(Ctor, key);
    if (!descriptor) continue;
    Object.defineProperty(Decimal, key, { ...descriptor, enumerable: true });
  }
  Decimal.prototype = Ctor.prototype;
  // decimal.js and mathjs 15.3.0 use Function.prototype. Native helpers
  // (`fromNumber`, `ln2At`, …) stay on the implementation class, which is not
  // on this chain, so they are not visible through the published constructor.
  // Symbol keys (the per-instance precision reader) are not string own names.
  for (const key of Reflect.ownKeys(Ctor)) {
    if (typeof key !== 'symbol' || Object.hasOwn(Decimal, key)) continue;
    const descriptor = Object.getOwnPropertyDescriptor(Ctor, key);
    if (descriptor) Object.defineProperty(Decimal, key, descriptor);
  }
  Object.setPrototypeOf(Decimal, Function.prototype);
  const shell = Decimal;
  if (!isPublishedDecimal(shell)) {
    throw new Error('BigNumber constructor is missing Decimal statics');
  }
  published = shell;
  const syncedSettings = new Set<string>([
    'precision',
    'rounding',
    'toExpNeg',
    'toExpPos',
    'maxE',
    'minE',
    'modulo',
    'crypto',
  ]);
  // Decimal.js reads these fields on the class. The public constructor is the shell, and
  // mathjs stores them as writable data properties, so a set on the shell updates the class.
  const exposed = new Proxy(published, {
    set(target, key, value, receiver) {
      const wrote = Reflect.set(target, key, value, receiver);
      if (wrote && typeof key === 'string' && syncedSettings.has(key)) {
        Object.defineProperty(Ctor, key, {
          configurable: true,
          enumerable: true,
          writable: true,
          value,
        });
      }
      return wrote;
    },
  });
  if (!isPublishedDecimal(exposed)) {
    throw new Error('BigNumber constructor is missing Decimal statics');
  }
  const constructorDescriptor = Object.getOwnPropertyDescriptor(Ctor.prototype, 'constructor');
  if (constructorDescriptor) {
    Object.defineProperty(Ctor.prototype, 'constructor', {
      ...constructorDescriptor,
      value: exposed,
    });
  }
  published = exposed;
  return exposed;
}

/** Instance type of the public BigNumber constructor. The value is a function shell. */
export type BigNumber = CompatBigNumber;

export const BigNumber = /* #__PURE__ */ exposeDecimalConstructor(CompatBigNumber);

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
      if (Array.isArray(raw)) return raw.map(promote);
      if (isBridgeMatrix(raw)) return raw.map(promote);
      return promote(raw);
    },
  }.bignumber;
}
