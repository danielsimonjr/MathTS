/**
 * Shared utility functions used across core utility modules.
 * This file must have ZERO imports from other core utility files
 * to serve as the base of the dependency graph and break circular imports.
 */

/**
 * A safe hasOwnProperty
 * @param object
 * @param property
 */
export function hasOwnProperty(object: unknown, property: string): boolean {
  return !!object && Object.hasOwnProperty.call(object, property);
}

/**
 * True for every name that lives on `Object.prototype` or `Function.prototype`.
 *
 * Use it where a walker reads `target[key]` and then recurses or assigns into the result
 * (`deepExtend`), or stores a key in a lookup table that is also read with `in` (unit names): for
 * these keys the read returns a shared builtin (`Object`, `Function.prototype.call`, ...), so a
 * write would reach every object in the realm. It also matches ordinary data keys such as `name`,
 * `length` and `constructor`, so a shallow copy must use {@link isPrototypeKey} instead.
 */
export function isPollutingKey(prop: string): boolean {
  return prop in Object.prototype || prop in Function.prototype;
}

/**
 * True for the one key that a plain `target[key] = value` cannot store as data: `__proto__` runs
 * the `Object.prototype` setter and replaces the target's `[[Prototype]]`.
 *
 * The shallow copiers (`clone`, `mapObject`, `extend`, `deepFlatten`) write into an object they
 * own and never read through the key, so this is the only key they must skip; `name`, `length`,
 * `constructor` and the other names {@link isPollutingKey} also matches are copied as data.
 */
export function isPrototypeKey(prop: string): boolean {
  return prop === '__proto__';
}

/**
 * True when `text` ends with `search`. (Equivalent to `String.prototype.endsWith`;
 * kept as a named helper so relocated modules read the same as their mathjs origin.)
 */
export function endsWith(text: string, search: string): boolean {
  const start = text.length - search.length;
  return text.substring(start, text.length) === search;
}

/**
 * Warn to the console at most once per distinct message, deduped for the process
 * lifetime. Used for deprecation notices (e.g. `Unit.toNumber`).
 */
export const warnOnce = (() => {
  const seen: Record<string, boolean> = {};

  return function warnOnce(...args: unknown[]): void {
    const message = args.join(', ');
    if (!seen[message]) {
      seen[message] = true;
      console.warn('Warning:', ...args);
    }
  };
})();

/** A function whose results are cached; clear the cache with `delete fn.cache`. */
export interface MemoizedFunction {
  (...args: unknown[]): unknown;
  cache?: Map<string, unknown>;
}

/**
 * Memoize a pure function, caching results in a `Map` keyed by a string hash of the
 * arguments (default `JSON.stringify`; override via `hasher`). Pass `limit` to bound
 * the cache to N most-recently-used entries (LRU eviction via `Map` insertion order —
 * on a hit the key is moved to the most-recent end; on overflow the oldest key is
 * dropped); omit for an unbounded cache. The cache is exposed as `fn.cache` and can be
 * reset with `delete fn.cache` — the next call lazily recreates it. (The relocated
 * `Unit` relies on that reset when `createUnit`/`deleteUnit` invalidate the unit-name
 * lookup cache, and passes `limit: 100` to bound the parse cache.)
 */
export function memoize(
  fn: (...args: unknown[]) => unknown,
  { hasher, limit }: { hasher?: (args: unknown[]) => string; limit?: number } = {}
): MemoizedFunction {
  const hash = hasher ?? ((args: unknown[]): string => JSON.stringify(args));
  const maxSize = limit == null ? Number.POSITIVE_INFINITY : limit;

  const memoized: MemoizedFunction = function (...args: unknown[]): unknown {
    if (!(memoized.cache instanceof Map)) {
      memoized.cache = new Map<string, unknown>();
    }
    const cache = memoized.cache;
    const key = hash(args);
    if (cache.has(key)) {
      const value = cache.get(key);
      // touch: move to the most-recently-used end
      cache.delete(key);
      cache.set(key, value);
      return value;
    }
    const value = fn.apply(fn, args);
    cache.set(key, value);
    if (cache.size > maxSize) {
      // evict the least-recently-used (first) entry
      cache.delete(cache.keys().next().value as string);
    }
    return value;
  };

  return memoized;
}

/**
 * Returns `true` if the passed object appears to be a Map (i.e. duck typing).
 *
 * Methods looked for are `get`, `set`, `keys` and `has`.
 *
 * It lives in this import-free base module so both `./is.ts` and
 * `./factory-type-guards.ts` can use it without a cycle between those two.
 *
 * @param object
 * @returns
 */
export function isMap(object: unknown): object is Map<unknown, unknown> {
  // We can use the fast instanceof, or a slower duck typing check.
  // The duck typing method needs to cover enough methods to not be confused with DenseMatrix.
  if (!object) {
    return false;
  }
  const o = object as Record<string, unknown>;
  return (
    object instanceof Map ||
    (typeof o.set === 'function' &&
      typeof o.get === 'function' &&
      typeof o.keys === 'function' &&
      typeof o.has === 'function')
  );
}
