import { captureStack, formatErrorMessage, type ErrorCode } from './messages.js';

/**
 * Custom error type for a wrong number of arguments.
 *
 * The single canonical `ArgumentsError` of the monorepo (#1799; it lived in
 * `functions` before, #1567). `functions/src/error/ArgumentsError.ts` re-exports
 * this class, so `functions.ArgumentsError === core.ArgumentsError`. The message
 * text and the own properties equal those of the mathjs 15.3.0 class; `code` and
 * `isMathError` are prototype accessors, so the own keys do not change.
 *
 * @extends Error
 */
export class ArgumentsError extends Error {
  fn: string;
  count: number;
  min: number;
  max: number | undefined;
  isArgumentsError = true as const;

  /**
   * Create an ArgumentsError
   * @param fn     Function name
   * @param count  Actual argument count
   * @param min    Minimum required argument count
   * @param max    Maximum required argument count (optional)
   */
  constructor(fn: string, count: number, min: number, max?: number) {
    super(formatErrorMessage('ARGUMENTS_COUNT', { fn, count, min, max }));

    this.fn = fn;
    this.count = count;
    this.min = min;
    this.max = max;
    this.name = 'ArgumentsError';

    // Maintains proper stack trace for where error was thrown (V8)
    captureStack(this, ArgumentsError);
  }

  /** The machine-readable code: `ARGUMENTS_COUNT`. */
  get code(): ErrorCode {
    return 'ARGUMENTS_COUNT';
  }

  /** Brand of the MathTS error framework. */
  get isMathError(): true {
    return true;
  }
}
