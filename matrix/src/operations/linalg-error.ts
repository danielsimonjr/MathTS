/**
 * The error of a failed matrix computation (#1704): NumPy and SciPy `LinAlgError`.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core';

/**
 * NumPy name of `NumericError`, which the solvers throw for a singular matrix and for an iteration
 * that does not converge. `error.reason` tells the two apart. This is the same class, not a
 * subclass, so `instanceof` accepts both names.
 */
export const LinAlgError = NumericError;

/** Instance type of `LinAlgError`. */
export type LinAlgError = NumericError;
