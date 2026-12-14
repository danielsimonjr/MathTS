/**
 * Typed error classes for the Unit. Kept in their own module (with no Unit
 * imports) so both the merged `Unit` (`Unit.ts`) and the `core/src/types/unit/unit-reexports.ts`
 * compatibility surface can import them without a circular dependency, and so
 * callers can `catch (e) { if (e instanceof UnitParseError) … }` as before the
 * two Unit implementations merged.
 *
 * They belong to the error framework of `core/src/error/` (#1799): each has a
 * catalog `code` and the `isMathError` brand as prototype accessors, and
 * `core/src/error/index.ts` re-exports them.
 */
import { formatErrorMessage, type ErrorCode } from '../../error/messages.js';

/** Thrown when a unit notation string cannot be parsed against the registry. */
export class UnitParseError extends Error {
  readonly name = 'UnitParseError';
  constructor(message: string) {
    super(message);
  }

  /** The machine-readable code: `UNIT_PARSE`. */
  get code(): ErrorCode {
    return 'UNIT_PARSE';
  }

  /** Brand of the MathTS error framework. */
  get isMathError(): true {
    return true;
  }
}

/** Thrown when an operation requires two units to share a base dimension and they do not. */
export class DimensionMismatchError extends Error {
  readonly name = 'DimensionMismatchError';
  constructor(message: string) {
    super(message);
  }

  /** The machine-readable code: `UNIT_DIMENSION_MISMATCH`. */
  get code(): ErrorCode {
    return 'UNIT_DIMENSION_MISMATCH';
  }

  /** Brand of the MathTS error framework. */
  get isMathError(): true {
    return true;
  }
}

/**
 * Thrown when a unit token has two or more readings with different dimension
 * vectors. `readings` lists every reading, sorted, so the caller can choose.
 * `hint` is the last sentence of the message.
 */
export class AmbiguousUnitError extends UnitParseError {
  readonly token: string;
  readonly readings: readonly string[];

  constructor(
    token: string,
    readings: readonly string[],
    hint = 'Write the product with "*" or use a single unit.'
  ) {
    const sortedReadings = Object.freeze([...readings].sort());
    super(formatErrorMessage('UNIT_AMBIGUOUS', { token, readings: sortedReadings, hint }));
    (this as { name: string }).name = 'AmbiguousUnitError';
    this.token = token;
    this.readings = sortedReadings;
  }

  /** The machine-readable code: `UNIT_AMBIGUOUS`. */
  override get code(): ErrorCode {
    return 'UNIT_AMBIGUOUS';
  }
}
