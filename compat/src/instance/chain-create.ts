import { NEW_OPERATOR_MESSAGE } from './constructors-without-new.js';
/**
 * `createChain` — the GC12 fluent `chain` API factory (mathjs 15.3.0 Chain
 * parity, #1575 G20), split beside the method helpers in
 * {@link ./chain-methods.ts}.
 */
import { setFunctionMetadata } from '../function-metadata.js';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { attachImportProxies, chainify, chainMethod } from './chain-methods.js';
import type {
  Chain,
  CompatChainCtor,
  CompatChainFactory,
  CompatChainInstance,
  CreateChainOptions,
  FormatFn,
  TypedLike,
} from '../types/chain-types.js';

const { isChain: isChainValue } = factory_compatBridge.checks;

/** Reads the typed dispatcher off a math-like instance when one is available, so
 * `createChain` can resolve methods against the instance's own typed functions
 * instead of a fresh compat dispatcher. Returns `undefined` when `value` exposes
 * no `isTypedFunction`/`resolve` pair. */
export function chainTypedFromInstance(value: unknown): TypedLike | undefined {
  if (
    value !== null &&
    typeof value === 'object' &&
    typeof Reflect.get(value, 'isTypedFunction') === 'function' &&
    typeof Reflect.get(value, 'resolve') === 'function'
  ) {
    return value as TypedLike;
  }
  return undefined;
}

/** Builds the mathjs-style fluent `chain` API over a math-like namespace: returns
 * the `chain(value)` factory and the named `Chain` constructor, with lazy method
 * proxies for every function of the namespace (and functions added later via the
 * instance's `import` event when `options.on` is given). */
export function createChain(
  math: Record<string, unknown>,
  options?: CreateChainOptions
): {
  chain: CompatChainFactory;
  Chain: CompatChainCtor;
} {
  const format: FormatFn =
    options?.format ?? ((value) => String(factory_compatBridge.string(value)));
  const typed: TypedLike =
    options?.typed ?? (factory_compatBridge.createCompatTyped() as TypedLike);

  class ChainClass implements CompatChainInstance {
    declare readonly type: 'Chain';
    declare isChain: true;
    value: unknown;

    constructor(value?: unknown) {
      const wrapped = isChainValue(value) ? (value as CompatChainInstance).value : value;
      this.value = wrapped;
    }

    done(): unknown {
      return this.value;
    }

    valueOf(): unknown {
      return this.value;
    }

    toString(): string {
      return format(this.value, {});
    }

    toJSON(): { mathjs: 'Chain'; value: unknown } {
      return {
        mathjs: 'Chain',
        value: this.value,
      };
    }
  }

  Object.assign(ChainClass.prototype, { type: 'Chain', isChain: true });

  function chainValue(value?: unknown): Chain {
    const inner = new ChainClass(value);
    return new Proxy(inner, {
      get(target, prop, receiver) {
        if (typeof prop === 'symbol' || prop in target) {
          const member = Reflect.get(target, prop, receiver);
          const descriptor = Object.getOwnPropertyDescriptor(ChainClass.prototype, prop);
          return typeof member === 'function' &&
            typeof prop === 'string' &&
            prop !== 'constructor' &&
            !Object.hasOwn(target, prop) &&
            !descriptor?.get &&
            !descriptor?.enumerable
            ? member.bind(target)
            : member;
        }
        const fn = math[prop];
        if (typeof fn === 'function') {
          return (...rest: unknown[]) =>
            chainify(
              chain,
              fn as (...args: unknown[]) => unknown & { name?: string },
              typed,
              target.value,
              rest
            );
        }
        return undefined;
      },
    }) as Chain;
  }

  const chain = typed('chain', { '': chainValue, any: chainValue });
  setFunctionMetadata(chain, 'length', 2);

  function chainNew(this: ChainClass, value?: unknown): Chain {
    if (new.target === undefined) {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    }
    return chain(value);
  }
  chainNew.prototype = ChainClass.prototype;
  ChainClass.prototype.constructor = chainNew;
  setFunctionMetadata(chainNew, 'name', 'Chain');

  const constructor = chainNew as typeof chainNew & CompatChainCtor;
  constructor.fromJSON = (json) => chain(json.value) as CompatChainInstance & Chain;
  attachImportProxies(constructor, options?.on, chain, typed);
  constructor.createProxy = function (name, operation) {
    if (typeof name !== 'string' || typeof operation !== 'function') return;
    Object.defineProperty(ChainClass.prototype, name, {
      value: chainMethod(chain, operation, typed),
      writable: true,
      configurable: true,
      enumerable: true,
    });
  };

  return {
    chain: chain as typeof chain & CompatChainFactory,
    Chain: constructor,
  };
}
