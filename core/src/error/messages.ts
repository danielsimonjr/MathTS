/**
 * The message catalog of the MathTS error framework (#1799).
 *
 * Every canonical error class takes its human-readable `message` from
 * {@link formatErrorMessage} and exposes the same {@link ErrorCode} as a
 * machine-readable `code`. The templates of `ARGUMENTS_COUNT`,
 * `DIMENSION_MISMATCH` and `INDEX_OUT_OF_RANGE` reproduce the mathjs 15.3.0 text
 * byte for byte; `core/tests/error/` pins them against the mathjs classes.
 *
 * This module imports nothing, so any module of the package can use it without
 * creating an import cycle.
 */

/** Machine-readable identifier of an error of the framework. */
export type ErrorCode =
  | 'MATH_ERROR'
  | 'FACTORY_MISSING_DEPENDENCIES'
  | 'ARGUMENTS_COUNT'
  | 'DIMENSION_MISMATCH'
  | 'INDEX_OUT_OF_RANGE'
  | 'DOMAIN_ERROR'
  | 'NUMERIC_ERROR'
  | 'SINGULAR_MATRIX'
  | 'NO_CONVERGENCE'
  | 'NUMERIC_OVERFLOW'
  | 'PRECISION_LOSS'
  | 'PARSE_ERROR'
  | 'UNIT_PARSE'
  | 'UNIT_DIMENSION_MISMATCH'
  | 'UNIT_AMBIGUOUS';

/** Every {@link ErrorCode}, in catalog order. */
export const ERROR_CODES: readonly ErrorCode[] = Object.freeze([
  'MATH_ERROR',
  'FACTORY_MISSING_DEPENDENCIES',
  'ARGUMENTS_COUNT',
  'DIMENSION_MISMATCH',
  'INDEX_OUT_OF_RANGE',
  'DOMAIN_ERROR',
  'NUMERIC_ERROR',
  'SINGULAR_MATRIX',
  'NO_CONVERGENCE',
  'NUMERIC_OVERFLOW',
  'PRECISION_LOSS',
  'PARSE_ERROR',
  'UNIT_PARSE',
  'UNIT_DIMENSION_MISMATCH',
  'UNIT_AMBIGUOUS',
] satisfies ErrorCode[]);

/** A code whose message is free text supplied by the caller. */
interface FreeTextParams {
  /** The complete message. */
  message: string;
}

/** A numeric failure inside a named function. */
interface NumericFailureParams {
  /** The function that failed. */
  fn?: string;
}

/** The parameters that each {@link ErrorCode} template takes. */
export interface ErrorMessageParams {
  MATH_ERROR: FreeTextParams;
  FACTORY_MISSING_DEPENDENCIES: {
    /** The name of the function that the factory creates. */
    name: string;
    /** The names of the dependencies that the scope does not hold. */
    missing: readonly string[];
  };
  ARGUMENTS_COUNT: {
    /** The function name. */
    fn: string;
    /** The number of arguments that the caller passed. */
    count: number;
    /** The smallest accepted number of arguments. */
    min: number;
    /** The largest accepted number of arguments, when it differs from `min`. */
    max?: number | null;
  };
  DIMENSION_MISMATCH: {
    /** The actual size. */
    actual: number | readonly number[];
    /** The expected size. */
    expected?: number | readonly number[];
    /** The relation between the two sizes. The default is `!=`. */
    relation?: string;
  };
  INDEX_OUT_OF_RANGE: {
    /** The index. */
    index: number;
    /** The smallest valid index. */
    min?: number;
    /** The upper bound (excluded). */
    max?: number;
  };
  DOMAIN_ERROR: {
    /** The function whose domain was left. */
    fn?: string;
    /** The offending value. */
    value?: string | number | bigint;
    /** A description of the domain, such as `x > 0`. */
    domain?: string;
  };
  NUMERIC_ERROR: FreeTextParams;
  SINGULAR_MATRIX: NumericFailureParams;
  NO_CONVERGENCE: NumericFailureParams & {
    /** The number of iterations that ran. */
    iterations?: number;
  };
  NUMERIC_OVERFLOW: NumericFailureParams;
  PRECISION_LOSS: NumericFailureParams;
  PARSE_ERROR: {
    /** The description of the syntax problem. */
    message: string;
    /** The zero-based offset of the problem in the source text. */
    offset?: number;
  };
  UNIT_PARSE: FreeTextParams;
  UNIT_DIMENSION_MISMATCH: FreeTextParams;
  UNIT_AMBIGUOUS: {
    /** The unit token that has several readings. */
    token: string;
    /** The readings, in the order to print. */
    readings: readonly string[];
    /** The closing sentence of the message. */
    hint: string;
  };
}

/**
 * Format a size as mathjs does: a number as is, an array as `[a, b]`.
 *
 * @param size - The size to format.
 * @returns The formatted size.
 */
function formatSize(size: number | readonly number[] | undefined): string {
  return Array.isArray(size) ? '[' + size.join(', ') + ']' : String(size);
}

/**
 * Append ` in function <fn>` to a sentence when a function name is known.
 *
 * @param text - The sentence.
 * @param fn - The function name.
 * @returns The sentence, with the function name when given.
 */
function inFunction(text: string, fn: string | undefined): string {
  return fn === undefined ? text : text + ' in function ' + fn;
}

const TEMPLATES: { readonly [C in ErrorCode]: (params: ErrorMessageParams[C]) => string } = {
  MATH_ERROR: (p) => p.message,
  FACTORY_MISSING_DEPENDENCIES: (p) =>
    `Cannot create function "${p.name}", ` +
    `some dependencies are missing: ${p.missing.map((d) => `"${d}"`).join(', ')}.`,
  ARGUMENTS_COUNT: (p) =>
    'Wrong number of arguments in function ' +
    p.fn +
    ' (' +
    p.count +
    ' provided, ' +
    p.min +
    (p.max !== undefined && p.max !== null ? '-' + p.max : '') +
    ' expected)',
  DIMENSION_MISMATCH: (p) =>
    'Dimension mismatch (' +
    formatSize(p.actual) +
    ' ' +
    (p.relation || '!=') +
    ' ' +
    formatSize(p.expected) +
    ')',
  INDEX_OUT_OF_RANGE: (p) => {
    if (p.min !== undefined && p.index < p.min) {
      return 'Index out of range (' + p.index + ' < ' + p.min + ')';
    }
    if (p.max !== undefined && p.index >= p.max) {
      return 'Index out of range (' + p.index + ' > ' + (p.max - 1) + ')';
    }
    return 'Index out of range (' + p.index + ')';
  },
  DOMAIN_ERROR: (p) => {
    const subject = p.value === undefined ? 'Argument' : 'Value ' + String(p.value);
    const where = p.fn === undefined ? 'the domain' : 'the domain of function ' + p.fn;
    return subject + ' is outside ' + where + (p.domain === undefined ? '' : ' (' + p.domain + ')');
  },
  NUMERIC_ERROR: (p) => p.message,
  SINGULAR_MATRIX: (p) => inFunction('Matrix is singular', p.fn),
  NO_CONVERGENCE: (p) =>
    inFunction('No convergence', p.fn) +
    (p.iterations === undefined ? '' : ' after ' + p.iterations + ' iterations'),
  NUMERIC_OVERFLOW: (p) => inFunction('Numeric overflow', p.fn),
  PRECISION_LOSS: (p) => inFunction('Loss of precision', p.fn),
  PARSE_ERROR: (p) => (p.offset === undefined ? p.message : `${p.message} (char ${p.offset + 1})`),
  UNIT_PARSE: (p) => p.message,
  UNIT_DIMENSION_MISMATCH: (p) => p.message,
  UNIT_AMBIGUOUS: (p) => `Unit "${p.token}" is ambiguous: ${p.readings.join(' or ')}. ${p.hint}`,
};

/**
 * Build the human-readable message of an error code. The result depends only on
 * the arguments, so the same call always gives the same text.
 *
 * @param code - The error code.
 * @param params - The parameters of the template of that code.
 * @returns The message.
 * @example
 * formatErrorMessage('INDEX_OUT_OF_RANGE', { index: 5, min: 0, max: 3 });
 * // 'Index out of range (5 > 2)'
 */
export function formatErrorMessage<C extends ErrorCode>(
  code: C,
  params: ErrorMessageParams[C]
): string {
  return TEMPLATES[code](params);
}

/**
 * Report whether a value is an {@link ErrorCode}.
 *
 * @param value - The value to test.
 * @returns `true` when the value is one of the catalog codes.
 */
export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value);
}

/** The members that every error of the framework carries. */
export interface MathErrorLike extends Error {
  /** The machine-readable code. */
  readonly code: ErrorCode;
  /** Brand of the framework. */
  readonly isMathError: true;
}

/**
 * Report whether a value is an error of the MathTS error framework: an `Error`
 * that carries the `isMathError` brand and a catalog `code`. `DimensionError` and
 * `IndexError` are `RangeError` subclasses and `ParseError` is a `SyntaxError`
 * subclass, so this guard, not `instanceof MathError`, is the test that covers
 * the whole hierarchy.
 *
 * @param value - The value to test.
 * @returns `true` when the value is an error of the framework.
 */
export function isMathError(value: unknown): value is MathErrorLike {
  if (!(value instanceof Error)) return false;
  const candidate = value as Error & { isMathError?: unknown; code?: unknown };
  return candidate.isMathError === true && isErrorCode(candidate.code);
}

/** Any constructor, as the `constructorOpt` argument of `Error.captureStackTrace`. */
type AnyConstructor = abstract new (...args: never[]) => unknown;

/**
 * Point the stack trace of an error at the caller of its constructor (V8 only;
 * a no-op on other engines).
 *
 * @param error - The error under construction.
 * @param constructorOpt - The constructor to hide from the trace.
 */
export function captureStack(error: Error, constructorOpt: AnyConstructor): void {
  const errorCtor = Error as unknown as {
    captureStackTrace?(targetObject: object, constructorOpt?: AnyConstructor): void;
  };
  if (errorCtor.captureStackTrace) {
    errorCtor.captureStackTrace(error, constructorOpt);
  }
}
