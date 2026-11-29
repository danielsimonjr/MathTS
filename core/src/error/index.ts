/**
 * The canonical error hierarchy of MathTS (#1799). Every package takes its error
 * classes from here, so `instanceof` gives the same answer in all of them.
 *
 * - `MathError` (an `Error`): the base class, with `code`, `details`, `cause`.
 *   - `DomainError`, `NumericError`
 * - `ArgumentsError` (an `Error`), `DimensionError` and `IndexError`
 *   (`RangeError`s), `ParseError` (a `SyntaxError`): they keep the prototype
 *   chain of their mathjs counterpart and carry `code` and `isMathError`.
 * - The unit errors `UnitParseError`, `DimensionMismatchError` and
 *   `AmbiguousUnitError`, defined in `../types/unit/errors.ts`.
 *
 * `isMathError()` recognises all of them. `messages.ts` holds the codes and the
 * message templates.
 */
export { MathError } from './MathError.js';
export type { MathErrorOptions } from './MathError.js';
export { ArgumentsError } from './ArgumentsError.js';
export { DimensionError } from './DimensionError.js';
export { IndexError, createIndexError } from './IndexError.js';
export { DomainError } from './DomainError.js';
export type { DomainErrorParams } from './DomainError.js';
export { NumericError } from './NumericError.js';
export type { NumericErrorParams, NumericErrorReason } from './NumericError.js';
export { ParseError } from './ParseError.js';
export type { ParseErrorOptions } from './ParseError.js';
export {
  UnitParseError,
  DimensionMismatchError,
  AmbiguousUnitError,
} from '../types/unit/errors.js';
export { ERROR_CODES, formatErrorMessage, isErrorCode, isMathError } from './messages.js';
export type { ErrorCode, ErrorMessageParams, MathErrorLike } from './messages.js';
