import { jsonTagged, type JsonTypeKey } from '@danielsimonjr/mathts-core/internal';

/**
 * `JSON.stringify` replacer that preserves non-finite numbers and bigint values as tagged
 * objects (`{ mathts: 'number', value: 'Infinity' }`). `Complex` and `Fraction` already
 * serialize via their own `toJSON()`.
 */
export function replacer(_key: string, value: unknown): unknown {
  return replaceJsonPrimitive(value);
}

/** Encode exceptional JSON primitives with an optional explicit type key. */
export function replaceJsonPrimitive(value: unknown, key?: JsonTypeKey): unknown {
  if (typeof value === 'number') {
    if (value === Infinity) return jsonTagged('number', { value: 'Infinity' }, key);
    if (value === -Infinity) return jsonTagged('number', { value: '-Infinity' }, key);
    if (Number.isNaN(value)) return jsonTagged('number', { value: 'NaN' }, key);
  }
  if (typeof value === 'bigint') return jsonTagged('bigint', { value: String(value) }, key);
  return value;
}
