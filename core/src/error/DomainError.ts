import { MathError } from './MathError.js';
import { formatErrorMessage } from './messages.js';

/** Structured description of a domain failure. */
export interface DomainErrorParams {
  /** The function whose domain was left. */
  fn?: string;
  /** The offending value. */
  value?: string | number | bigint;
  /** A description of the domain, such as `x > 0`. */
  domain?: string;
  /** The complete message. The default is the catalog text built from the other fields. */
  message?: string;
}

/**
 * An argument lies outside the mathematical domain of a function (code
 * `DOMAIN_ERROR`), for example a negative value where only positive values have
 * a result.
 *
 * @extends MathError
 */
export class DomainError extends MathError {
  /** The function whose domain was left, when known. */
  readonly fn: string | undefined;
  /** The offending value, when known. */
  readonly value: string | number | bigint | undefined;
  /** The description of the domain, when known. */
  readonly domain: string | undefined;

  /**
   * Create a DomainError.
   *
   * @param messageOrParams - A complete message, or the structured description. The catalog builds the message from the description unless it holds a `message`.
   * @param options - The error that led to this one.
   */
  constructor(messageOrParams: string | DomainErrorParams, options: { cause?: unknown } = {}) {
    const params = typeof messageOrParams === 'string' ? {} : messageOrParams;
    super(
      typeof messageOrParams === 'string'
        ? messageOrParams
        : (messageOrParams.message ?? formatErrorMessage('DOMAIN_ERROR', messageOrParams)),
      { code: 'DOMAIN_ERROR', cause: options.cause }
    );
    this.name = 'DomainError';
    this.fn = params.fn;
    this.value = params.value;
    this.domain = params.domain;
  }
}
