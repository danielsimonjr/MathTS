/**
 * The type tag of a serialized MathTS value.
 *
 * A value's `toJSON()` returns a plain object whose first property names the type:
 * `{ mathts: 'Complex', re: 1, im: 2 }`. mathjs, and MathTS before this key was
 * renamed, write the same shape under the key `mathjs`. Every reader accepts both
 * keys; the writer uses one key for the whole process.
 *
 * This module is the single place that knows the key names. A `toJSON()` builds its
 * result with {@link jsonTagged}, and a reviver reads the type with
 * {@link readJsonTypeTag}.
 */

/** The key that MathTS writes. */
export const JSON_TYPE_KEY = 'mathts';

/** The key that mathjs writes. Readers accept it; the compat package writes it. */
export const LEGACY_JSON_TYPE_KEY = 'mathjs';

/** A key that can carry the type tag. */
export type JsonTypeKey = typeof JSON_TYPE_KEY | typeof LEGACY_JSON_TYPE_KEY;

/**
 * The type tag of a serialized value: the type name under one of the two keys.
 * `T` is the type name (`'Complex'`, `'Unit'`, ...).
 */
export type JsonTypeTag<T extends string = string> =
  { readonly mathts: T; readonly mathjs?: never } | { readonly mathjs: T; readonly mathts?: never };

/** A serialized value: the type tag followed by the fields of the type. */
export type JsonTagged<T extends string = string, F extends object = object> = JsonTypeTag<T> & F;

let writeKey: JsonTypeKey = JSON_TYPE_KEY;

/** The key that `toJSON()` writes in this process. The default is `'mathts'`. */
export function getJsonTypeKey(): JsonTypeKey {
  return writeKey;
}

/**
 * Choose the key that every `toJSON()` and the JSON replacer write, for the whole
 * process. The mathjs compatibility package selects `'mathjs'` when it loads, so its
 * output equals that of mathjs; the classes are shared with the native packages, so
 * the choice cannot be made for one instance.
 *
 * @throws A `TypeError` when `key` is neither `'mathts'` nor `'mathjs'`.
 */
export function setJsonTypeKey(key: JsonTypeKey): void {
  if (key !== JSON_TYPE_KEY && key !== LEGACY_JSON_TYPE_KEY) {
    throw new TypeError(`JSON type key must be 'mathts' or 'mathjs' (got ${String(key)})`);
  }
  writeKey = key;
}

/**
 * Build a serialized value with the requested type key, followed by `fields`.
 * Omit the key to use the process default.
 */
export function jsonTagged<T extends string, F extends object>(
  type: T,
  fields: F,
  key: JsonTypeKey = writeKey
): JsonTagged<T, F> {
  return { [key]: type, ...fields } as JsonTagged<T, F>;
}

/** Whether `key` is one of the two type-tag keys. */
export function isJsonTypeKey(key: string): key is JsonTypeKey {
  return key === JSON_TYPE_KEY || key === LEGACY_JSON_TYPE_KEY;
}

/**
 * The key under which `value` carries its type tag: `'mathts'` when present, else
 * `'mathjs'`, else `undefined`. Only own properties count, so a key inherited from
 * a polluted prototype is not a tag.
 */
export function findJsonTypeKey(value: unknown): JsonTypeKey | undefined {
  if (value === null || typeof value !== 'object') return undefined;
  if (Object.hasOwn(value, JSON_TYPE_KEY)) return JSON_TYPE_KEY;
  if (Object.hasOwn(value, LEGACY_JSON_TYPE_KEY)) return LEGACY_JSON_TYPE_KEY;
  return undefined;
}

/**
 * The type name that a serialized value carries, under either key. `undefined` when
 * `value` has no tag or the tag is not a string.
 */
export function readJsonTypeTag(value: unknown): string | undefined {
  const key = findJsonTypeKey(value);
  if (key === undefined) return undefined;
  const tag: unknown = Reflect.get(value as object, key);
  return typeof tag === 'string' ? tag : undefined;
}
