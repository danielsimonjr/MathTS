import type { mathTyped } from '@danielsimonjr/mathts-core';
import { compatFractionClass } from '../fraction/fraction-class.js';
import { setFunctionMetadata } from '../function-metadata.js';

type Registry = {
  (...args: never[]): unknown;
  create(): Registry;
};

/** Normalize the arity of dispatchers built by a compat-owned typed registry. */
export function withCompatTypedArity<T extends (...args: never[]) => unknown>(typed: T): T {
  const registry = typed as T & Registry;
  const createChild = registry.create;
  registry.create = function create(this: Registry) {
    return withCompatTypedArity(createChild.call(this));
  };
  return new Proxy(typed, {
    apply(target, receiver, args) {
      const dispatch = Reflect.apply(target, receiver, args);
      return typeof dispatch === 'function' && dispatch.length !== 2
        ? setFunctionMetadata(dispatch, 'length', 2)
        : dispatch;
    },
  });
}

/** Register exact bigint conversions after number so its safe conversion takes precedence. */
export function installBigintConversions<T extends Pick<typeof mathTyped, 'addConversion'>>(
  typed: T,
  BigNumber: new (value: string) => unknown
): T {
  for (const [to, Constructor] of [
    ['BigNumber', BigNumber],
    ['Fraction', compatFractionClass],
  ] as const) {
    typed.addConversion(
      { from: 'bigint', to, convert: (value: unknown) => new Constructor(String(value)) },
      { override: true }
    );
  }
  return typed;
}
