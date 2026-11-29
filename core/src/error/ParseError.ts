import { captureStack, formatErrorMessage, type ErrorCode } from './messages.js';

/** Options of the {@link ParseError} constructor. */
export interface ParseErrorOptions {
  /** The zero-based offset of the problem in the source text. */
  offset?: number;
  /** The source text. With `offset`, it gives `line` and `column`. */
  expression?: string;
  /** The error that led to this one. */
  cause?: unknown;
}

/**
 * A syntax problem in source text, with its position (code `PARSE_ERROR`).
 *
 * It is a `SyntaxError` subclass, and with an `offset` its message ends in
 * ` (char N)` and it has the 1-based `char` property, as the syntax errors of
 * the mathjs 15.3.0 parser do. The expression parser of `mathts-expression`
 * throws it; `ParseError.from` wraps the plain `SyntaxError` of another parser
 * and attaches the position metadata.
 *
 * @extends SyntaxError
 */
export class ParseError extends SyntaxError {
  /** The zero-based offset of the problem, when known. */
  readonly offset: number | undefined;
  /** The 1-based character position (`offset + 1`), when known. */
  readonly char: number | undefined;
  /** The 1-based line of the problem, when `offset` and `expression` are known. */
  readonly line: number | undefined;
  /** The 1-based column of the problem, when `offset` and `expression` are known. */
  readonly column: number | undefined;
  /** The source text, when given. */
  readonly expression: string | undefined;

  /**
   * Create a ParseError.
   *
   * @param message - The description of the problem, without the position suffix.
   * @param options - The position, the source text and the cause.
   */
  constructor(message: string, options: ParseErrorOptions = {}) {
    const { offset, expression, cause } = options;
    super(
      formatErrorMessage('PARSE_ERROR', { message, offset }),
      cause === undefined ? undefined : { cause }
    );
    this.name = 'ParseError';
    this.offset = offset;
    this.char = offset === undefined ? undefined : offset + 1;
    this.expression = expression;
    if (offset !== undefined && expression !== undefined) {
      const before = expression.slice(0, offset);
      this.line = before.split('\n').length;
      this.column = offset - before.lastIndexOf('\n');
    } else {
      this.line = undefined;
      this.column = undefined;
    }
    captureStack(this, ParseError);
  }

  /** The machine-readable code: `PARSE_ERROR`. */
  get code(): ErrorCode {
    return 'PARSE_ERROR';
  }

  /** Brand of the MathTS error framework. */
  get isMathError(): true {
    return true;
  }

  /**
   * Wrap a `SyntaxError` of a parser in a ParseError. A message that ends in
   * ` (char N)`, the form of the mathjs parser, gives the position. The original
   * error becomes the `cause`.
   *
   * @param error - The syntax error to wrap.
   * @param expression - The source text that was parsed.
   * @returns The ParseError. Its message equals the message of `error`.
   */
  static from(error: SyntaxError, expression?: string): ParseError {
    const suffix = /^([\s\S]*) \(char ([1-9]\d*)\)$/.exec(error.message);
    return suffix
      ? new ParseError(suffix[1], { offset: Number(suffix[2]) - 1, expression, cause: error })
      : new ParseError(error.message, { expression, cause: error });
  }
}
