type FactoryFn = { isFactory?: boolean; fn?: string };

/** True when `value` is a mathjs-style factory object accepted by `create`. */
export function isCompatFactory(value: unknown): value is FactoryFn {
  return (
    typeof value === 'function' &&
    (value as FactoryFn).isFactory === true &&
    typeof (value as FactoryFn).fn === 'string'
  );
}

/** The `isFactory` test of mathjs 15.3.0. */
export function isFactoryWithDependencies(value: unknown): value is {
  (deps: Record<string, unknown>): unknown;
  fn: string;
  dependencies: readonly string[];
} {
  return (
    typeof value === 'function' &&
    typeof (value as { fn?: unknown }).fn === 'string' &&
    Array.isArray((value as { dependencies?: unknown }).dependencies)
  );
}

/** The `deepFlatten` of mathjs 15.3.0: a later leaf of the same name replaces an earlier one. */
function deepFlattenInto(nested: unknown, flat: Record<string, unknown>): void {
  for (const key in nested as Record<string, unknown>) {
    if (!Object.hasOwn(nested as Record<string, unknown>, key)) continue;
    const value = (nested as Record<string, unknown>)[key];
    if (typeof value === 'object' && value !== null) deepFlattenInto(value, flat);
    else flat[key] = value;
  }
}

/**
 * Reads the tag that mathjs reads to tell an ES module; on `null` the read throws. The
 * parameter has the name of the mathjs one: a JavaScriptCore message quotes it.
 */
function readModuleTag(object: unknown): unknown {
  return (object as { [Symbol.toStringTag]: unknown })[Symbol.toStringTag];
}

/**
 * Throw what mathjs 15.3.0 `create` throws for a `null` among the imported values.
 * mathjs imports `Object.values(deepFlatten(factories))`; for each value, in order, it
 * reads `value[Symbol.toStringTag]` before it tests for a factory, and on `null` that
 * read throws a TypeError. The first value that is no factory and not `null` throws
 * `Factory, Object, or Array expected` in the factory loader, so the scan stops there.
 *
 * @param factories - The first argument of `create`.
 */
export function assertNoNullImport(factories: unknown): void {
  const flat: Record<string, unknown> = {};
  deepFlattenInto(factories, flat);
  for (const value of Object.values(flat)) {
    if (value === null) readModuleTag(value);
    if (!isFactoryWithDependencies(value)) return;
  }
}
