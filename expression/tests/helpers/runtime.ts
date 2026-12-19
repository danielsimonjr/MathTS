/** Exercise JavaScript callers that supply invalid arguments to a typed API. */
export function invoke(target: unknown, receiver: unknown, ...args: unknown[]): unknown {
  if (typeof target !== 'function') throw new Error('Expected a callable test target');
  return Reflect.apply(target, receiver, args);
}

/** Keep invalid constructor arguments intact for runtime validation. */
export function construct(target: new (...args: never[]) => object, ...args: unknown[]): unknown {
  return Reflect.construct(target, args);
}

/** Read subtype fields without claiming that every node has the same shape. */
export function field(value: unknown, ...path: PropertyKey[]): unknown {
  for (const key of path) {
    if (value === null || (typeof value !== 'object' && typeof value !== 'function'))
      throw new Error('Missing parent for ' + String(key));
    value = Reflect.get(value, key);
  }
  return value;
}
