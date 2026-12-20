/**
 * Decimal.js coefficient, exponent and sign fields (`d`, `e`, `s`) as the compat and mathjs
 * decimals expose them at runtime. The native MathTS `BigNumber` declaration that some compat
 * decimal methods return does not name them, so tests read them through this checked view.
 */
export interface DecimalInternals {
  d?: (number | undefined)[] | null;
  e: number;
  s: number;
  readonly constructor: unknown;
  valueOf(): string;
  toJSON(): unknown;
}

function isDecimalInternals(value: unknown): value is DecimalInternals {
  return (
    (typeof value === 'object' || typeof value === 'function') &&
    value !== null &&
    'd' in value &&
    'e' in value &&
    's' in value &&
    'valueOf' in value
  );
}

/** View a decimal through its runtime `d`, `e` and `s` fields, keeping its identity. */
export function decimalInternals<T extends object>(value: T): T & DecimalInternals {
  if (!isDecimalInternals(value)) throw new TypeError('Expected a decimal with d, e and s fields');
  return value;
}
