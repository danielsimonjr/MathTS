/** Give the callback of a freshly built compatibility class its MathJS name descriptor. */
export function nameUndefinedFunction<T extends object>(nodeClass: T): T {
  Object.defineProperty(Reflect.get(nodeClass, 'onUndefinedFunction'), 'name', { value: '' });
  return nodeClass;
}

/** Resolve the bound class's fallback through the public named constructor. */
export function bindUndefinedFunction(nodeClass: object, target: object, owner: object): void {
  Object.defineProperty(nodeClass, 'onUndefinedFunction', {
    get() {
      const callback: unknown = Reflect.get(target, 'onUndefinedFunction', owner);
      return typeof callback === 'function'
        ? (name: string) => Reflect.apply(callback, owner, [name])
        : callback;
    },
  });
}
