export { isMatrix } from '@danielsimonjr/mathts-core/internal';
/** Check for an array of numeric rows. */
export function isNumberRows(value: unknown): value is number[][] {
  return (
    Array.isArray(value) &&
    value.every((row) => Array.isArray(row) && row.every((v) => typeof v === 'number'))
  );
}
