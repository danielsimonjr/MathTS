import type { BigNumber } from './bignumber/bignumber.js';

const wordSize = 7;
const nativeFields = ['_sign', '_coefficient', '_exponent', '_isNaN', '_isInfinite'] as const;

const backing = new WeakMap<BigNumber, () => BigNumber>();

/** Return the synchronized native value for compatibility arithmetic. */
export function readDecimal(value: BigNumber): BigNumber {
  return backing.get(value)?.() ?? value;
}

/** Keep native arithmetic fields off the reflected surface of compatibility decimals. */
export function installDecimalFieldBacking(prototype: BigNumber): void {
  for (const field of nativeFields) {
    Object.defineProperty(prototype, field, {
      get(this: BigNumber) {
        return Reflect.get(backing.get(this)!(), field);
      },
      configurable: true,
    });
  }
  Object.defineProperty(prototype, 'type', { value: 'BigNumber', configurable: true });
}

type Fields = BigNumber & {
  s: number;
  e: number;
  d: number[] | null;
};

function decode(
  BigNumber: typeof import('./bignumber/bignumber.js').BigNumber,
  { s, e, d }: Fields,
  useDisplayOrder = false
): BigNumber {
  if (d === null) return new BigNumber(s * Infinity);
  if (!d?.length || (s !== 1 && s !== -1) || !Number.isSafeInteger(e)) return new BigNumber(NaN);
  const leadingWord = String(d[0]);
  const coefficient =
    leadingWord +
    d
      .slice(1)
      .map((word) => String(word).padStart(wordSize, '0'))
      .join('');
  const exponent = useDisplayOrder
    ? e - leadingWord.length + 1 - wordSize * (d.length - 1)
    : wordSize * (Math.floor(e / wordSize) - d.length + 1);
  return BigNumber.parse(`${s < 0 ? '-' : ''}${coefficient}e${exponent}`);
}

function decimalFieldOrderOffset(value: BigNumber): number {
  if (!backing.has(value)) return 0;
  const { d, e } = value as Fields;
  if (!d?.[0] || !Number.isSafeInteger(e)) return 0;
  return e - (wordSize * Math.floor(e / wordSize) + String(d[0]).length - 1);
}

/** Retain the edited coefficient display order when a zero leaves the magnitude unchanged. */
export function preserveZeroAddOrder(result: BigNumber, left: BigNumber, right: BigNumber): void {
  const leftOffset = decimalFieldOrderOffset(left);
  const rightOffset = decimalFieldOrderOffset(right);
  const offset =
    leftOffset && right.isZero() ? leftOffset : rightOffset && left.isZero() ? rightOffset : 0;
  if (offset && result.isFinite()) (result as Fields).e += offset;
}

/** Resolve a nonzero decimal's display order after an explicit edit of its coefficient fields. */
export function decimalFieldDisplayValue(
  BigNumber: typeof import('./bignumber/bignumber.js').BigNumber,
  value: BigNumber
): BigNumber | undefined {
  if (decimalFieldOrderOffset(value) === 0) return undefined;
  // Synchronize the native coefficient and signed-zero state before formatting.
  BigNumber.prototype.isZero.call(value);
  return decode(BigNumber, value as Fields, true);
}

function sameWords(digits: number[] | null, snapshot: number[] | null): boolean {
  if (!digits || !snapshot) return digits === snapshot;
  const length = digits.length;
  if (length !== snapshot.length) return false;
  for (let i = 0; i < length; i++) {
    if (i in digits && digits[i] !== snapshot[i]) return false;
  }
  return true;
}

/** Attach mutable coefficient fields to a native-backed decimal. */
export function makeDecimalFieldsMutable(
  BigNumber: typeof import('./bignumber/bignumber.js').BigNumber,
  value: BigNumber,
  zeroSigns: WeakSet<BigNumber>
): Fields {
  const native = new BigNumber(value);
  const sign = value.isNaN() ? NaN : value.isNegative() ? -1 : 1;
  const exponent = native.isFinite() ? native.e : NaN;
  const digits = native.coefficientWords(wordSize);
  Object.assign(value, { constructor: value.constructor, s: sign, e: exponent, d: digits });

  Reflect.deleteProperty(value, 'type');
  Reflect.deleteProperty(value, 'isBigNumber');
  const fields = value as Fields;
  let snapshot = digits?.slice() ?? null;
  let lastSign = sign;
  let lastExponent = exponent;
  let current = native;
  function read(): BigNumber {
    const digits = fields.d;
    const sameDigits = sameWords(digits, snapshot);
    if (!Object.is(fields.s, lastSign) || !Object.is(fields.e, lastExponent) || !sameDigits) {
      current = decode(BigNumber, fields);
      snapshot = digits?.slice() ?? null;
      lastSign = fields.s;
      lastExponent = fields.e;
      if (lastSign === -1 && current.isZero()) zeroSigns.add(value);
      else zeroSigns.delete(value);
    }
    return current;
  }

  backing.set(value, read);
  for (const field of nativeFields) Reflect.deleteProperty(value, field);
  return fields;
}
