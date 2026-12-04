import { BigNumber, isBigNumber } from '@danielsimonjr/mathts-core';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';
import type { Decimal } from 'decimal.js';

// The constructor has validated the literal. Only the mantissa determines whether
// it was exactly zero before exponent bounds were applied. Hexadecimal e is a digit.
const exactZeroLiteral = /^[+-]?(?:[0._]+(?:e[+-]?[\d_]+)?|0[box][0._]+(?:p[+-]?[\d_]+)?)$/i;

const specialLiteral = /^[+-]?(?:Infinity|NaN)$/;

type DecimalInput = ConstructorParameters<typeof BigNumber>[0];

interface DecimalSumConstructor {
  new (value: DecimalInput): BigNumber;
  precision: number;
  rounding: number;
  minE: number;
  maxE: number;
}

/** Accumulate decimal terms with native MathTS and round once at the constructor precision. */
export function sumDecimal(
  Constructor: DecimalSumConstructor,
  inputs: readonly DecimalInput[],
  reference: typeof Decimal
): BigNumber | string | number {
  const { minE, maxE, precision, rounding } = Constructor;
  const customBounds = minE !== -9e15 || maxE !== 9e15;
  const exactWordGap = Math.ceil(precision / 7) + 1;
  const first = new Constructor(inputs[0]);
  let total = new BigNumber(first);
  let negativeZero = first.isNegative();
  for (let index = 1; index < inputs.length && !total.isNaN(); index++) {
    const input = inputs[index];
    let term = new Constructor(input);
    // A later operand can cross the constructor bounds and still affect cancellation.
    const isLiteral = typeof input === 'string';
    let termIsZero = term.isZero();
    const uncertainZero =
      termIsZero && (isLiteral ? !exactZeroLiteral.test(input) : Boolean(input));
    // RegExp.test also accepts numeric inputs by converting them to their decimal text.
    if (
      customBounds &&
      (uncertainZero ||
        (!term.isFinite() &&
          !((isLiteral || typeof input === 'number') && specialLiteral.test(input as string))))
    ) {
      // The owner validated the syntax. Reparse ordinary decimal strings without its bounds.
      if (isLiteral && !/[^\d.e+-]/i.test(input)) term = new BigNumber(input);
      termIsZero = term.isZero();
      if (!term.isFinite() || termIsZero) {
        return sumWithBoundedAlignment();
      }
    }
    const operand = new BigNumber(term);
    if (!total.isFinite() || !operand.isFinite()) {
      // Decimal.sum applies exponent bounds to its first input and final result.
      // A later finite literal can look infinite after the constructor applies bounds.
      if (operand.isInfinite() && !specialLiteral.test(input as string)) {
        return sumWithBoundedAlignment();
      }
      total = total.add(operand);
      continue;
    }
    // Opposite signs subtract magnitudes, which Decimal aligns by one extra base-1e7 word.
    const wordGap = Math.abs(Math.floor(total.e / 7) - Math.floor(term.e / 7));
    if (
      (termIsZero && isLiteral && uncertainZero) ||
      (!total.isZero() &&
        !termIsZero &&
        wordGap > exactWordGap &&
        (wordGap > exactWordGap + 1 || total.isNegative() === operand.isNegative()))
    ) {
      return sumWithBoundedAlignment();
    }

    const savedPrecision = BigNumber.precision;
    let next: BigNumber | undefined;
    BigNumber.config({ precision: Infinity });
    try {
      next = total.add(operand);
    } catch (error) {
      // Aligned native coefficients can exceed the engine's BigInt size limit.
      if (!(error instanceof RangeError)) throw error;
    } finally {
      BigNumber.config({ precision: savedPrecision });
    }
    // A native exponent boundary must not erase a term that can cancel in the final sum.
    if (!next || !next.isFinite() || (next.isZero() && !total.eq(operand.neg()))) {
      return sumWithBoundedAlignment();
    }
    if (next.isZero()) {
      const bothZero = total.isZero() && termIsZero;
      negativeZero =
        rounding === 3
          ? !bothZero || negativeZero || term.isNegative()
          : bothZero && negativeZero && term.isNegative();
    }
    total = next;
  }
  return total.isZero()
    ? negativeZero
      ? -0
      : 0
    : total.roundToPrecision(precision, decimalRoundingFromCode(rounding));

  function sumWithBoundedAlignment(): string {
    const Reference = reference.clone({
      precision,
      rounding: rounding as Decimal.Rounding,
      minE,
      maxE,
    });
    return Reference.sum(
      ...inputs.map((input) => {
        if (!isBigNumber(input)) return input as Decimal.Value;
        return input.isZero() && input.isNegative() ? '-0' : input.toString();
      })
    ).valueOf();
  }
}
