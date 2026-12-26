/**
 * Create an idempotent registration for the numeric prototypes supplied by a host.
 * The classes already brand instances. Some mathjs factories also read the type
 * name directly from a prototype, before an instance exists.
 */
export function createNativeTypeRegistration(classes: {
  Complex: { prototype: object };
  Fraction: { prototype: object };
  BigNumber: { prototype: object };
}): () => void {
  let registered = false;
  return function registerNativeTypes() {
    if (registered) return;
    for (const name of ['Complex', 'Fraction', 'BigNumber'] as const) {
      const { prototype } = classes[name];
      if (!('type' in prototype)) {
        // A value-only descriptor is immutable and non-enumerable.
        Object.defineProperty(prototype, 'type', { value: name });
      }
    }
    registered = true;
  };
}
