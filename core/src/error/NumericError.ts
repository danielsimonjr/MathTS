import { MathError } from './MathError.js';
import { formatErrorMessage, type ErrorCode } from './messages.js';

/** The kinds of numeric failure that have a code of their own. */
export type NumericErrorReason = 'singular' | 'convergence' | 'overflow' | 'precision';

/** Structured description of a numeric failure. */
export interface NumericErrorParams {
  /** The kind of failure. */
  reason: NumericErrorReason;
  /** The function that failed. */
  fn?: string;
  /** For `convergence`: the number of iterations that ran. */
  iterations?: number;
  /** The complete message. The default is the catalog text built from the other fields. */
  message?: string;
}

const REASON_CODES = {
  singular: 'SINGULAR_MATRIX',
  convergence: 'NO_CONVERGENCE',
  overflow: 'NUMERIC_OVERFLOW',
  precision: 'PRECISION_LOSS',
} as const satisfies Record<NumericErrorReason, ErrorCode>;

/**
 * Build the catalog message of a structured numeric failure.
 *
 * @param params - The structured description.
 * @returns The message.
 */
function numericMessage(params: NumericErrorParams): string {
  if (params.message !== undefined) return params.message;
  if (params.reason === 'convergence') {
    return formatErrorMessage('NO_CONVERGENCE', { fn: params.fn, iterations: params.iterations });
  }
  return formatErrorMessage(REASON_CODES[params.reason], { fn: params.fn });
}

/**
 * A computation failed numerically: a singular matrix (`SINGULAR_MATRIX`), an
 * iteration that did not converge (`NO_CONVERGENCE`), an overflow
 * (`NUMERIC_OVERFLOW`) or a loss of precision (`PRECISION_LOSS`). A NumericError
 * built from a plain message has the code `NUMERIC_ERROR`.
 *
 * @extends MathError
 */
export class NumericError extends MathError {
  /** The kind of failure, when the error was built from a structured description. */
  readonly reason: NumericErrorReason | undefined;
  /** The function that failed, when known. */
  readonly fn: string | undefined;
  /** The number of iterations that ran, when known. */
  readonly iterations: number | undefined;

  /**
   * Create a NumericError.
   *
   * @param messageOrParams - A complete message, or the structured description. The catalog builds the message from the description unless it holds a `message`.
   * @param options - The error that led to this one.
   */
  constructor(messageOrParams: string | NumericErrorParams, options: { cause?: unknown } = {}) {
    const params = typeof messageOrParams === 'string' ? undefined : messageOrParams;
    super(params === undefined ? (messageOrParams as string) : numericMessage(params), {
      code: params === undefined ? 'NUMERIC_ERROR' : REASON_CODES[params.reason],
      cause: options.cause,
    });
    this.name = 'NumericError';
    this.reason = params?.reason;
    this.fn = params?.fn;
    this.iterations = params?.iterations;
  }
}
