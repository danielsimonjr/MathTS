import { MathError } from './MathError.js';

/**
 * The former name of {@link MathError}. It is the same class, so an error that
 * core throws as a `MathError` is `instanceof MathjsError`, and
 * `new MathjsError(message)` creates a `MathError`.
 *
 * Exported only from `@danielsimonjr/mathts-core/internal`, for the compat
 * package.
 *
 * @deprecated Use `MathError`.
 */
export const MathjsError = MathError;
/**
 * The former name of the {@link MathError} instance type.
 *
 * @deprecated Use `MathError`.
 */
export type MathjsError = MathError;
