import { setFunctionMetadata } from '../function-metadata.js';
import { ArgumentsError as NativeArgumentsError } from '@danielsimonjr/mathts-core/internal';
import { NEW_OPERATOR_MESSAGE } from '../instance/constructors-without-new.js';

const argumentsPrototype = /* #__PURE__ */ Object.assign(new Error(), {
  constructor: Error,
  name: 'ArgumentsError',
  isArgumentsError: true,
});

/** Project a native arguments error onto the MathJS error shape. */
export function projectArgumentsError(error: NativeArgumentsError): Error {
  return Object.assign(Object.create(argumentsPrototype), {
    fn: error.fn,
    count: error.count,
    min: error.min,
    max: error.max,
    message: error.message,
    stack: new Error().stack,
  }) as Error;
}

/** Construct a shim arguments error using the native message and arity bounds. */
export const CompatArgumentsError = /* #__PURE__ */ (() => {
  const target = function ArgumentsError(
    ...args: ConstructorParameters<typeof NativeArgumentsError>
  ) {
    if (!new.target) throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    return projectArgumentsError(new NativeArgumentsError(...args));
  };
  setFunctionMetadata(target, 'name', 'ArgumentsError');
  Object.defineProperty(target, 'length', { value: 4 });
  target.prototype = argumentsPrototype;
  return target as typeof target & typeof NativeArgumentsError;
})();
