import { jsonTagged } from '@danielsimonjr/mathts-core/internal';

/**
 * `JSON.stringify` replacer that preserves non-finite numbers and bigint values as tagged
 * objects (`{ mathts: 'number', value: 'Infinity' }`). `Complex` and `Fraction` already
 * serialize via their own `toJSON()`.
 */
export function replacer(_key: string, value: unknown): unknown {
  if (typeof value === 'number') {
    if (value === Infinity) return jsonTagged('number', { value: 'Infinity' });
    if (value === -Infinity) return jsonTagged('number', { value: '-Infinity' });
    if (Number.isNaN(value)) return jsonTagged('number', { value: 'NaN' });
  }
  if (typeof value === 'bigint') return jsonTagged('bigint', { value: String(value) });
  return value;
}
