import { setFunctionMetadata } from '../function-metadata.js';
import { IndexError as NativeIndexError } from '@danielsimonjr/mathts-core/internal';
import { NEW_OPERATOR_MESSAGE } from '../instance/constructors-without-new.js';

const indexPrototype = /* #__PURE__ */ Object.assign(new RangeError(), {
  constructor: RangeError,
  name: 'IndexError',
  isIndexError: true,
});

/** Project a native index error onto the MathJS range-error shape. */
export function projectIndexError(error: NativeIndexError): Error {
  return Object.assign(Object.create(indexPrototype), {
    index: error.index,
    min: error.min,
    max: error.max,
    message: error.message,
    stack: new Error().stack,
  }) as Error;
}

/** Construct a shim index error using the native message and bounds. */
export const CompatIndexError = /* #__PURE__ */ (() => {
  const target = function IndexError(...args: ConstructorParameters<typeof NativeIndexError>) {
    if (!new.target) throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    return projectIndexError(new NativeIndexError(...args));
  };
  setFunctionMetadata(target, 'name', 'IndexError');
  Object.defineProperty(target, 'length', { value: 3 });
  target.prototype = indexPrototype;
  return target as typeof target & typeof NativeIndexError;
})();
