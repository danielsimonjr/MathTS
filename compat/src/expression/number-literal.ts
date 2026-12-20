import { selectedNumberOfText } from '@danielsimonjr/mathts-functions/internal/factories';

/**
 * mathjs 15.3.0 number literal parsing for compat parse/evaluate (#1786).
 *
 * The reader is `selectedNumberOfText` of `@danielsimonjr/mathts-functions`, the string form of
 * its selected `number` (#2844). Compat kept its own copy before.
 */

/** Parse a decimal or radix mathjs number literal, including optional `i{bitwidth}` suffix. */
export const parseCompatNumberLiteral = selectedNumberOfText;

/** Wrap the scope `number` helper used by expression `numeric()`. */
export function createParseScopeNumber(
  instanceNumber: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    if (args.length === 1 && typeof args[0] === 'string') {
      return parseCompatNumberLiteral(args[0] as string);
    }
    return instanceNumber(...args);
  };
}

/** `numeric()` for parse scope: strings route through {@link parseCompatNumberLiteral}. */
export function createParseScopeNumeric(
  parseNumber: (...args: unknown[]) => unknown,
  baseNumeric: (value: unknown, outputType?: string) => unknown,
  toFraction?: (value: unknown) => unknown
): (value: unknown, outputType?: string) => unknown {
  return (value: unknown, outputType?: string): unknown => {
    if (typeof value === 'string' && (outputType === 'number' || outputType === undefined)) {
      return parseNumber(value);
    }
    // mathjs `numeric(text, 'Fraction')` is `fraction(text)` of the instance, so a literal
    // that the Fraction class cannot read (`1e3`, `0x1F`) throws its `Invalid argument`.
    if (typeof value === 'string' && outputType === 'Fraction' && toFraction !== undefined) {
      return toFraction(value);
    }
    return baseNumeric(value, outputType);
  };
}
