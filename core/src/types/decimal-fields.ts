import type { BigNumber } from './bignumber.js';

const wordSize = 7;
const nativeFields = ['_sign', '_coefficient', '_exponent', '_isNaN', '_isInfinite'] as const;

type Fields = BigNumber & {
  s: number;
  e: number;
  d: number[] | null;
};

function decode(
  BigNumber: typeof import('./bignumber.js').BigNumber,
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

/** Resolve a nonzero decimal's display order after an explicit edit of its coefficient fields. */
export function decimalFieldDisplayValue(
  BigNumber: typeof import('./bignumber.js').BigNumber,
  value: BigNumber
): BigNumber | undefined {
  if (!Object.hasOwn(value, 'd')) return undefined;
  const fields = value as Fields;
  const { d, e } = fields;
  if (!d?.[0] || !Number.isSafeInteger(e)) return undefined;
  const wordOrder = wordSize * Math.floor(e / wordSize) + String(d[0]).length - 1;
  if (e === wordOrder) return undefined;
  // Synchronize the native coefficient and signed-zero state before formatting.
  BigNumber.prototype.isZero.call(value);
  return decode(BigNumber, fields, true);
}

/** Attach mutable coefficient fields on demand to a native-backed decimal. */
export function makeDecimalFieldsMutable(
  BigNumber: typeof import('./bignumber.js').BigNumber,
  value: BigNumber,
  zeroSigns: WeakSet<BigNumber>
): Fields {
  const native = new BigNumber(value);
  const sign = value.isNaN() ? NaN : value.isNegative() ? -1 : 1;
  const exponent = native.isFinite() ? native.e : NaN;
  const digits = native.coefficientWords(wordSize);
  const descriptor = { configurable: true, enumerable: true, writable: true };
  Object.defineProperties(value, {
    constructor: { ...descriptor, value: value.constructor },
    s: { ...descriptor, value: sign },
    e: { ...descriptor, value: exponent },
    d: { ...descriptor, value: digits },
  });

  Object.defineProperties(value, {
    type: { enumerable: false },
    isBigNumber: { enumerable: false },
  });
  const fields = value as Fields;
  let snapshot = digits?.slice() ?? null;
  let lastSign = sign;
  let lastExponent = exponent;
  let current = native;
  function read(): BigNumber {
    const digits = fields.d;
    const sameDigits =
      digits === null
        ? snapshot === null
        : snapshot?.length === digits?.length &&
          digits?.every((digit, index) => digit === snapshot?.[index]);
    if (fields.s !== lastSign || !Object.is(fields.e, lastExponent) || !sameDigits) {
      current = decode(BigNumber, fields);
      snapshot = digits?.slice() ?? null;
      lastSign = fields.s;
      lastExponent = fields.e;
      if (lastSign === -1 && current.isZero()) zeroSigns.add(value);
      else zeroSigns.delete(value);
    }
    return current;
  }

  for (const field of nativeFields) {
    Object.defineProperty(value, field, {
      configurable: true,
      enumerable: false,
      get: () => Reflect.get(read(), field),
    });
  }
  return fields;
}
