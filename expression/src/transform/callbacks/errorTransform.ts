import { IndexError } from '@danielsimonjr/mathts-core/internal';

interface IndexErrorLike {
  isIndexError?: boolean;
  index: number;
  min: number;
  max?: number;
}

/**
 * Transform zero-based indices to one-based indices in errors
 * @param {Error} err
 * @returns {Error | IndexError} Returns the transformed error
 */
export function errorTransform(err: unknown): unknown {
  const e = err as IndexErrorLike;
  if (e && e.isIndexError) {
    if (e.max === undefined) {
      // An error without an upper bound keeps none. The constructor reads a missing third
      // argument as the two-argument form `IndexError(index, max)`, so construct with an
      // unreachable bound (the message is then that of the lower bound or of the index)
      // and drop it, as mathjs 15.3.0 does (`IndexError(index + 1, min + 1, undefined)`).
      const out = new IndexError(e.index + 1, e.min + 1, Number.POSITIVE_INFINITY);
      out.max = undefined;
      return out;
    }
    return new IndexError(e.index + 1, e.min + 1, e.max + 1);
  }

  return err;
}
