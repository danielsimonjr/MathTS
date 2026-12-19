import { errorTransform } from '../../transform/callbacks/errorTransform.js';
import { strictCustoms, type Customs } from '../../sandbox/customs.js';
import { describeType } from './describeType.js';
import { getStringSubset, type IndexLike } from './stringSubset.js';

/**
 * Make the `access` function that the expression nodes use to read a part of a value.
 * The `subset` dependency reads a part of an Array.
 * The `access` function reads a Matrix subset, a string subset or an object property.
 * It throws a TypeError for a numeric index on an object and for other value types.
 * Before it throws an IndexError again, it changes the indices to one-based.
 */
export function accessFactory({
  subset,
  customs = strictCustoms,
  compat = false,
}: {
  subset: (...args: unknown[]) => unknown;
  /** The member-access helpers of the caller's policy. */
  customs?: Customs;
  /** Use the mathjs 15.3.0 messages. */
  compat?: boolean;
}) {
  const { getSafeProperty } = customs;
  /**
   * Retrieve part of an object:
   *
   * - Retrieve a property from an object
   * - Retrieve a part of a string
   * - Retrieve a matrix subset
   *
   * @param {Object | Array | Matrix | string} object
   * @param {Index} index
   * @return {Object | Array | Matrix | string} Returns the subset
   */
  return function access(
    object: unknown,
    index: { isObjectProperty: () => boolean; getObjectProperty: () => string | null }
  ) {
    try {
      if (Array.isArray(object)) {
        return subset(object, index);
      } else if (object && typeof (object as { subset?: unknown }).subset === 'function') {
        // Matrix
        return (object as { subset: (...a: unknown[]) => unknown }).subset(index);
      } else if (typeof object === 'string') {
        if (!isStringIndex(index)) throw new TypeError('Index expected');
        return getStringSubset(object, index);
      } else if (typeof object === 'object') {
        if (!index.isObjectProperty()) {
          throw new TypeError(
            compat
              ? 'Cannot apply a numeric index as object property'
              : `Cannot apply a numeric index as object property (object is ${describeType(object)})`
          );
        }

        return getSafeProperty(object, index.getObjectProperty());
      } else {
        throw new TypeError(
          compat
            ? 'Cannot apply index: unsupported type of object'
            : `Cannot apply index: unsupported type of object (got ${describeType(object)})`
        );
      }
    } catch (err) {
      throw errorTransform(err);
    }
  };
}

function isStringIndex(index: object): index is IndexLike {
  return (
    'isScalar' in index &&
    'size' in index &&
    'min' in index &&
    'max' in index &&
    'dimension' in index &&
    typeof index.isScalar === 'function' &&
    typeof index.size === 'function' &&
    typeof index.min === 'function' &&
    typeof index.max === 'function' &&
    typeof index.dimension === 'function'
  );
}
