import { bindUndefinedCallback } from '../expression/compat-function-node-callback.js';

type AnyClass = new (...args: unknown[]) => object;

/** Materialize named AST statics on the stand-in before reflecting or locking the class. */
function astClassProperties(
  target: AnyClass,
  resolve: () => AnyClass,
  superclass: object | null,
  owner: () => AnyClass
): ProxyHandler<AnyClass> {
  if (superclass) Reflect.setPrototypeOf(target, superclass);
  let ready = false;
  const materialize = () => {
    if (!ready) {
      const nodeClass = resolve();
      const descriptors = Object.getOwnPropertyDescriptors(nodeClass);
      for (const key of Object.keys(descriptors)) {
        Object.defineProperty(target, key, descriptors[key]!);
        if (key === 'onUndefinedSymbol' || key === 'onUndefinedFunction') {
          bindUndefinedCallback(nodeClass, target, owner(), key);
        }
      }
      ready = true;
    }
    return target;
  };

  return {
    /** Forward native policy symbols used to validate compatible expression classes. */
    get: (_target, key, receiver) =>
      typeof key === 'symbol' && !Reflect.has(materialize(), key)
        ? Reflect.get(resolve(), key)
        : Reflect.get(materialize(), key, receiver),
    has: (_target, key) => Reflect.has(materialize(), key),
    ownKeys: () => Reflect.ownKeys(materialize()),
    getOwnPropertyDescriptor: (_target, key) =>
      Reflect.getOwnPropertyDescriptor(materialize(), key),
    set: (_target, key, value, receiver) => Reflect.set(materialize(), key, value, receiver),
    defineProperty: (_target, key, descriptor) =>
      Reflect.defineProperty(materialize(), key, descriptor),
    deleteProperty: (_target, key) => Reflect.deleteProperty(materialize(), key),
    preventExtensions: () => Reflect.preventExtensions(materialize()),
  };
}

/** Forward construction, calls, statics and prototype access to a named default class. */
export function defaultInstanceClass<T>(
  name: string,
  getInstance: () => Record<string, unknown>,
  astSuperclass?: object | null
): T {
  const resolve = (): AnyClass => getInstance()[name] as AnyClass;
  const standIn = function (): void {} as unknown as AnyClass;
  const properties: ProxyHandler<AnyClass> =
    astSuperclass !== undefined
      ? astClassProperties(standIn, resolve, astSuperclass, () => proxy)
      : {
          get: (_target, key) => Reflect.get(resolve(), key),
          has: (_target, key) => Reflect.has(resolve(), key),
          set: (_target, key, value) => Reflect.set(resolve(), key, value),
          getPrototypeOf: () => Reflect.getPrototypeOf(resolve()),
          ownKeys: () => Reflect.ownKeys(resolve()),
          getOwnPropertyDescriptor: (_target, key) => {
            const descriptor = Reflect.getOwnPropertyDescriptor(resolve(), key);
            return descriptor !== undefined && key === 'prototype'
              ? { ...descriptor, writable: true }
              : descriptor && { ...descriptor, configurable: true };
          },
        };
  const proxy: AnyClass = new Proxy(standIn, {
    construct: (_target, args: unknown[], newTarget) => {
      const Target = resolve();
      return Reflect.construct(Target, args, newTarget === proxy ? Target : newTarget);
    },
    apply: (_target, thisArg, args: unknown[]) =>
      Reflect.apply(resolve() as unknown as (...a: unknown[]) => unknown, thisArg, args),
    ...properties,
  });
  return proxy as unknown as T;
}
