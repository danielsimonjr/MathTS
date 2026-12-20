// type checks for all known types
//
// note that:
//
// - check by duck-typing on a property like `isUnit`, instead of checking instanceof.
//   instanceof cannot be used because that would not allow to pass data from
//   one instance of math.js to another since each has it's own instance of Unit.
// - check the `isUnit` property via the constructor, so there will be no
//   matches for "fake" instances like plain objects with a property `isUnit`.
//   That is important for security reasons.
// - It must not be possible to override the type checks used internally,
//   for security reasons, so these functions are not exposed in the expression
//   parser.

import {
  type BigNumber,
  type Unit,
  type Matrix,
  type DenseMatrix,
  type SparseMatrix,
  type Range,
  type Index,
} from '../../type-guards/is.js';
// The factory-only guards come straight from their defining module, not through the
// `type-guards/is.js` re-export, so the bundler does not tie them to the shared chunk
// that `internal` and `index` load.
export {
  type ResultSet,
  type Help,
  type Chain,
  type Node,
  type AccessorNode,
  type ArrayNode,
  type AssignmentNode,
  type BlockNode,
  type ConditionalNode,
  type ConstantNode,
  type FunctionAssignmentNode,
  type FunctionNode,
  type IndexNode,
  type ObjectNode,
  type OperatorNode,
  type ParenthesisNode,
  type RangeNode,
  type RelationalNode,
  type SymbolNode,
  type PartitionedMap,
  isResultSet,
  isHelp,
  isPartitionedMap,
  isAccessorNode,
  isArrayNode,
  isAssignmentNode,
  isBlockNode,
  isConditionalNode,
  isConstantNode,
  isFunctionAssignmentNode,
  isFunctionNode,
  isIndexNode,
  isNode,
  isObjectNode,
  isOperatorNode,
  isParenthesisNode,
  isRangeNode,
  isRelationalNode,
  isSymbolNode,
  isChain,
} from '../../type-guards/factory-type-guards.js';
export {
  isNumber,
  isBigInt,
  isComplex,
  isFraction,
  isString,
  isArray,
  isBoolean,
  isFunction,
  isDate,
  isRegExp,
  isObject,
  isMap,
  isNull,
  isUndefined,
} from '../../type-guards/is.js';
/**
 * Return true if `x` is a BigNumber.
 *
 * The test is by duck typing: `x` and its constructor prototype both have `isBigNumber`
 * set to true, or the constructor function `isDecimal` accepts `x`.
 */
export function isBigNumber(x: unknown): x is BigNumber & { toNumber(): number } {
  if (
    !x ||
    typeof x !== 'object' ||
    typeof (x as { constructor?: unknown }).constructor !== 'function'
  ) {
    return false;
  }

  const obj = x as {
    isBigNumber?: boolean;
    constructor: {
      prototype?: { isBigNumber?: boolean };
      isDecimal?: (v: unknown) => boolean;
    };
  };

  if (
    obj.isBigNumber === true &&
    typeof obj.constructor.prototype === 'object' &&
    obj.constructor.prototype?.isBigNumber === true
  ) {
    return true;
  }

  if (typeof obj.constructor.isDecimal === 'function' && obj.constructor.isDecimal(obj) === true) {
    return true;
  }

  return false;
}
/** Return true if `x` is an object whose constructor prototype has `isUnit` set to true. */
export function isUnit(x: unknown): x is Unit {
  if (!x || typeof x !== 'object') return false;
  const obj = x as { constructor?: { prototype?: { isUnit?: boolean } } };
  return obj.constructor?.prototype?.isUnit === true;
}
/** Return true if `x` is an object whose constructor prototype has `isMatrix` set to true. */
export function isMatrix(x: unknown): x is Matrix {
  if (!x || typeof x !== 'object') return false;
  const obj = x as { constructor?: { prototype?: { isMatrix?: boolean } } };
  return obj.constructor?.prototype?.isMatrix === true;
}

/**
 * Test whether a value is a collection: an Array or Matrix
 * @param {*} x
 * @returns {boolean} isCollection
 */
export function isCollection(x: unknown): x is unknown[] | Matrix {
  return Array.isArray(x) || isMatrix(x);
}

/**
 * Return true if `x` has `isDenseMatrix` set to true and its constructor prototype has
 * `isMatrix` set to true.
 */
export function isDenseMatrix(x: unknown): x is DenseMatrix {
  if (!x || typeof x !== 'object') return false;
  const obj = x as {
    isDenseMatrix?: boolean;
    constructor?: { prototype?: { isMatrix?: boolean } };
  };
  return obj.isDenseMatrix === true && obj.constructor?.prototype?.isMatrix === true;
}

/**
 * Return true if `x` has `isSparseMatrix` set to true and its constructor prototype has
 * `isMatrix` set to true.
 */
export function isSparseMatrix(x: unknown): x is SparseMatrix {
  if (!x || typeof x !== 'object') return false;
  const obj = x as {
    isSparseMatrix?: boolean;
    constructor?: { prototype?: { isMatrix?: boolean } };
  };
  return obj.isSparseMatrix === true && obj.constructor?.prototype?.isMatrix === true;
}

/** Return true if `x` is an object whose constructor prototype has `isRange` set to true. */
export function isRange(
  x: unknown
): x is Range & import('../matrix-model/matrix-types.js').RangeInterface {
  if (!x || typeof x !== 'object') return false;
  const obj = x as { constructor?: { prototype?: { isRange?: boolean } } };
  return obj.constructor?.prototype?.isRange === true;
}

/** Return true if `x` is an object whose constructor prototype has `isIndex` set to true. */
export function isIndex(x: unknown): x is Index {
  if (!x || typeof x !== 'object') return false;
  const obj = x as { constructor?: { prototype?: { isIndex?: boolean } } };
  return obj.constructor?.prototype?.isIndex === true;
}

/**
 * Return the type name of `x`.
 *
 * BigNumbers and matrices use their public type names. Other objects use the
 * constructor name when available. Primitives use the `typeof` result, with a
 * special case for `null`.
 */
export function typeOf(x: unknown): string {
  const t = typeof x;

  if (t === 'object') {
    if (x === null) return 'null';
    if (isBigNumber(x)) return 'BigNumber';
    if (isDenseMatrix(x)) return 'DenseMatrix';
    if (isSparseMatrix(x)) return 'SparseMatrix';
    const obj = x as { constructor?: { name?: string } };
    if (obj.constructor && obj.constructor.name) return obj.constructor.name;

    return 'Object'; // just in case
  }

  return t; // can be 'string', 'number', 'boolean', 'function', 'bigint', ...
}
