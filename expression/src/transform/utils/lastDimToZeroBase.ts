import { isCollection } from '../../utils/is.js';
import { dimToZeroBase, isNumberOrBigNumber } from './dimToZeroBase.js';
/**
 * Change last argument dim from one-based to zero-based.
 */
export function lastDimToZeroBase(args: unknown[]): unknown[] {
  // The last number among the arguments after the collection is the dimension, as in
  // mathjs 15.3.0: `std(A, dim, normalization)` has it before the normalization (#1788).
  if (args.length >= 2 && isCollection(args[0])) {
    for (let i = args.length - 1; i >= 1; i--) {
      const dim = args[i];
      if (isNumberOrBigNumber(dim)) {
        args = args.slice();
        args[i] = dimToZeroBase(dim);
        break;
      }
    }
  }
  return args;
}
