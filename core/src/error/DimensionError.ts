import { captureStack, formatErrorMessage, type ErrorCode } from './messages.js';

/**
 * Create a range error with the message:
 *     'Dimension mismatch (<actual size> != <expected size>)'
 * Or with a custom message when called with a single string argument.
 *
 * The single canonical `DimensionError` for the whole monorepo (Bucket B, commit 1),
 * exposed via the `@danielsimonjr/mathts-core/internal` subpath. `expression/src/error/
 * DimensionError.ts` and `functions/src/error/DimensionError.ts` are now thin
 * re-export shims of this class — a `DimensionError` thrown in one package is
 * `instanceof DimensionError` in any other, since there is only ever one class
 * identity. `core/src/collections/array.ts` (and the ~20 other call sites across matrix algos,
 * subset, resize, concat, reshape, ...) all throw this same class.
 */
export class DimensionError extends RangeError {
  actual?: number | number[];
  expected?: number | number[];
  relation?: string;
  isDimensionError = true as const;

  /**
   * Create a DimensionError. When `actual` is a string and `expected` is not given, the string is the message.
   *
   * @param actual - The actual size or custom error message
   * @param expected - The expected size (optional if actual is a custom message)
   * @param relation - Optional relation between actual and expected size: '!=', '<', etc.
   */
  constructor(actual: number | number[] | string, expected?: number | number[], relation?: string) {
    let message: string;

    // Support custom message: new DimensionError('custom message')
    if (typeof actual === 'string' && expected === undefined) {
      message = actual;
    } else {
      // Standard usage: new DimensionError(actual, expected, relation)
      message = formatErrorMessage('DIMENSION_MISMATCH', {
        actual: actual as number | number[],
        expected,
        relation,
      });
    }

    super(message);

    this.name = 'DimensionError';

    // Only set actual/expected/relation if not using custom message
    if (typeof actual === 'string' && expected === undefined) {
      this.actual = undefined;
      this.expected = undefined;
      this.relation = undefined;
    } else {
      this.actual = actual as number | number[];
      this.expected = expected;
      this.relation = relation;
    }

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    captureStack(this, DimensionError);
  }

  /** The machine-readable code: `DIMENSION_MISMATCH`. */
  get code(): ErrorCode {
    return 'DIMENSION_MISMATCH';
  }

  /** Brand of the MathTS error framework. */
  get isMathError(): true {
    return true;
  }
}
