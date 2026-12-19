import { setFunctionMetadata } from '../function-metadata.js';
import { DimensionError as NativeDimensionError } from '@danielsimonjr/mathts-core/internal';
import { NEW_OPERATOR_MESSAGE } from '../instance/constructors-without-new.js';

const dimensionPrototype = /* #__PURE__ */ Object.assign(new RangeError(), {
  constructor: RangeError,
  name: 'DimensionError',
  isDimensionError: true,
});

/** Project a native dimension error onto the MathJS range-error shape. */
export function projectDimensionError(error: NativeDimensionError): Error {
  return Object.assign(Object.create(dimensionPrototype), {
    actual: error.actual,
    expected: error.expected,
    relation: error.relation,
    message: error.message,
    stack: new Error().stack,
  }) as Error;
}

/** Construct a shim dimension error using the native message and operands. */
export const CompatDimensionError = /* #__PURE__ */ (() => {
  const target = function DimensionError(
    ...args: ConstructorParameters<typeof NativeDimensionError>
  ) {
    if (!new.target) throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    return projectDimensionError(new NativeDimensionError(...args));
  };
  setFunctionMetadata(target, 'name', 'DimensionError');
  Object.defineProperty(target, 'length', { value: 3 });
  target.prototype = dimensionPrototype;
  return target as typeof target & typeof NativeDimensionError;
})();
