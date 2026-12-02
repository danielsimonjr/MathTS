type AnyClass = new (...args: unknown[]) => object;

let resolveDefaultInstance: (() => Record<string, unknown>) | undefined;

/** Bind the lazy default-instance resolver used by named class stand-ins. */
export function bindDefaultInstanceResolver(resolve: () => Record<string, unknown>): void {
  resolveDefaultInstance = resolve;
}

/** Forward construction, calls, statics and prototype access to a named default class. */
export function defaultInstanceClass<T>(name: string): T {
  const resolve = (): AnyClass => {
    if (resolveDefaultInstance === undefined) {
      throw new Error('compat default instance source is not bound by src/index.ts');
    }
    return resolveDefaultInstance()[name] as AnyClass;
  };
  const standIn = function (): void {} as unknown as AnyClass;
  const proxy: AnyClass = new Proxy(standIn, {
    construct: (_target, args: unknown[], newTarget) => {
      const Target = resolve();
      return Reflect.construct(Target, args, newTarget === proxy ? Target : newTarget);
    },
    apply: (_target, thisArg, args: unknown[]) =>
      Reflect.apply(resolve() as unknown as (...a: unknown[]) => unknown, thisArg, args),
    get: (_target, key) => Reflect.get(resolve(), key),
    has: (_target, key) => Reflect.has(resolve(), key),
    getPrototypeOf: () => Reflect.getPrototypeOf(resolve()),
    ownKeys: () => Reflect.ownKeys(resolve()),
    getOwnPropertyDescriptor: (_target, key) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(resolve(), key);
      return descriptor !== undefined && key === 'prototype'
        ? { ...descriptor, writable: true }
        : descriptor && { ...descriptor, configurable: true };
    },
  });
  return proxy as unknown as T;
}
