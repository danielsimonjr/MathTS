import { captureStack, type ErrorCode } from './messages.js';

/** Options of the {@link MathError} constructor. */
export interface MathErrorOptions {
  /** The machine-readable code. The default is the default code of the class. */
  code?: ErrorCode;
  /** Structured data about the failure. */
  details?: Readonly<Record<string, unknown>>;
  /** The error that led to this one. */
  cause?: unknown;
}

/**
 * Base class of the MathTS error framework (#1799): an `Error` with a
 * machine-readable `code`, optional structured `details` and an optional `cause`.
 *
 * `DomainError` and `NumericError` extend it. `ArgumentsError` (an `Error`),
 * `DimensionError` and `IndexError` (`RangeError`s) and `ParseError` (a
 * `SyntaxError`) keep the prototype chains of their mathjs counterparts, so they
 * do not extend it; they carry the same `code` and `isMathError` members, and
 * `isMathError()` recognises all of them.
 *
 * @extends Error
 */
export class MathError extends Error {
  /** The machine-readable code. */
  readonly code: ErrorCode;
  /** Structured data about the failure, when given. */
  readonly details?: Readonly<Record<string, unknown>>;
  /** Brand of the framework. */
  readonly isMathError = true as const;

  /**
   * Create a MathError.
   *
   * @param message - The human-readable message.
   * @param options - The code, the details and the cause.
   */
  constructor(message: string, options: MathErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'MathError';
    this.code = options.code ?? 'MATH_ERROR';
    if (options.details !== undefined) this.details = options.details;
    captureStack(this, new.target);
  }
}
