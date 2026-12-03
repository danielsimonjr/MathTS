/** Defer creation of the default compatibility API until its first use. */
export function lazyDefaultObject<T extends object>(build: () => T): T {
  let instance: T | undefined;
  const resolve = () => (instance ??= build());
  const target = {} as T;

  function mirrorProperty(key: PropertyKey): PropertyDescriptor | undefined {
    const descriptor = Reflect.getOwnPropertyDescriptor(resolve(), key);
    if (descriptor && (!descriptor.configurable || !Reflect.isExtensible(target))) {
      Reflect.defineProperty(target, key, descriptor);
    }
    return descriptor;
  }

  function mirrorExtensibility(): void {
    const actual = resolve();
    if (Reflect.isExtensible(actual) || !Reflect.isExtensible(target)) return;
    Object.defineProperties(target, Object.getOwnPropertyDescriptors(actual));
    Reflect.setPrototypeOf(target, Reflect.getPrototypeOf(actual));
    Reflect.preventExtensions(target);
  }

  return new Proxy(target, {
    get: (_target, key, receiver) => Reflect.get(resolve(), key, receiver),
    set(_target, key, value, receiver) {
      const set = Reflect.set(resolve(), key, value, receiver);
      if (set) mirrorProperty(key);
      return set;
    },
    has: (_target, key) => Reflect.has(resolve(), key),
    ownKeys: () => Reflect.ownKeys(resolve()),
    getOwnPropertyDescriptor: (_target, key) => mirrorProperty(key),
    defineProperty(_target, key, descriptor) {
      const defined = Reflect.defineProperty(resolve(), key, descriptor);
      if (defined) mirrorProperty(key);
      return defined;
    },
    deleteProperty: (_target, key) =>
      Reflect.deleteProperty(resolve(), key) && Reflect.deleteProperty(target, key),
    getPrototypeOf: () => Reflect.getPrototypeOf(resolve()),
    setPrototypeOf: (_target, prototype) =>
      Reflect.setPrototypeOf(resolve(), prototype) && Reflect.setPrototypeOf(target, prototype),
    isExtensible() {
      mirrorExtensibility();
      return Reflect.isExtensible(target);
    },
    preventExtensions() {
      if (!Reflect.preventExtensions(resolve())) return false;
      mirrorExtensibility();
      return true;
    },
  });
}
