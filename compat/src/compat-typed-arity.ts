import { setFunctionMetadata } from './function-metadata.js';

/** Normalize the arity of dispatchers built by a compat-owned typed registry. */
export function withMathjsTypedArity<T extends (...args: never[]) => unknown>(typed: T): T {
  return new Proxy(typed, {
    apply(target, receiver, args) {
      const dispatch = Reflect.apply(target, receiver, args);
      return typeof dispatch === 'function' && dispatch.length !== 2
        ? setFunctionMetadata(dispatch, 'length', 2)
        : dispatch;
    },
  });
}
