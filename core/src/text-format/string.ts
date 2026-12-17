/**
 * Generic-value string formatting — canonical copy.
 *
 * Consolidated onto core (Bucket B, slice 1): `expression/src/utils/string.ts` and
 * `functions/src/utils/string.ts` carried duplicate bodies (mathjs-derived, dead `.ts→.ts`
 * sync residue) for `format`/`stringify`/`compareText`/`escape`. This is the ONE
 * implementation; both packages import it from `@danielsimonjr/mathts-core/internal`
 * (see `number.ts`/`object.ts` and the `project-all-libraries-build-on-core` principle;
 * expression's re-export shim `expression/src/utils/string.ts` was deleted in #2757 PR #33).
 * Proven equivalent to both prior copies via a fast-check property harness
 * (`core/tests/helpers/equivalence.ts`) before the redirect — see
 * `functions/tests/shared/dedup-bucketB-equivalence.test.ts`. `endsWith` is NOT redefined here:
 * both prior copies' local `endsWith` were already identical to (and hence redundant with)
 * `../type-guards/shared.ts`'s `endsWith`, already exported from `internal.ts` — packages redirect to that.
 *
 * NOTE: exported as `formatGeneric` from `internal.ts` (aliased) — `../numeric/number.ts` already
 * publicly exports a `format` for plain numbers, and `export *` from both modules in the
 * same barrel would collide (TS2308). Each package's `utils/string.ts` shim re-imports the
 * aliased name and re-exports it as `format`, preserving the original local export name.
 */
import { isBigNumber, isString, typeOf } from '../type-guards/is.js';
import { format as formatNumber, type FormatOptions } from '../numeric/number.js';
import { format as formatBigNumber } from './bignumber-formatter.js';

/**
 * Formatting options accepted by the generic `format` helper. Extends the
 * numeric {@link FormatOptions} with the string-level `truncate` and the
 * fraction rendering mode, or is a precision number, or a custom formatter.
 */
export type GeneralFormatOptions =
  | number
  | ((value: unknown) => string)
  | (FormatOptions & {
      truncate?: number;
      fraction?: 'ratio' | 'decimal';
    });

/** Duck-typed shape of an object that can render itself to a string. */
interface FormattableObject {
  format?: (options?: unknown) => string;
  toString: (options?: unknown) => string;
  [key: string]: unknown;
}

/**
 * Format a value of any type into a string.
 *
 * Usage:
 *     math.format(value)
 *     math.format(value, precision)
 *     math.format(value, options)
 *
 * When value is a function:
 *
 * - When the function has a property `syntax`, it returns this
 *   syntax description.
 * - In other cases, a string `'function'` is returned.
 *
 * When `value` is an Object:
 *
 * - When the object contains a property `format` being a function, this
 *   function is invoked as `value.format(options)` and the result is returned.
 * - When the object has its own `toString` method, this method is invoked
 *   and the result is returned.
 * - In other cases the function will loop over all object properties and
 *   return JSON object notation like '{"a": 2, "b": 3}'.
 *
 * Example usage:
 *     math.format(2/7)                // '0.2857142857142857'
 *     math.format(math.pi, 3)         // '3.14'
 *     math.format(new Complex(2, 3))  // '2 + 3i'
 *     math.format('hello')            // '"hello"'
 *
 * @param value - Value to be stringified
 * @param options - Optional.
 *     Formatting options. See src/utils/number.js:format for a
 *     description of the available options controlling number output.
 *     This generic "format" also supports the option property `truncate: NN`
 *     giving the maximum number NN of characters to return (if there would
 *     have been more, they are deleted and replaced by an ellipsis).
 * @return {string} str
 */
export function format(value: unknown, options?: unknown): string {
  const result: string = _format(value, options);
  if (options && typeof options === 'object' && 'truncate' in options) {
    const truncate = (options as { truncate?: number }).truncate;
    if (typeof truncate === 'number' && result.length > truncate) {
      return result.substring(0, truncate - 3) + '...';
    }
  }
  return result;
}

function _format(value: unknown, options?: unknown): string {
  if (typeof value === 'number') {
    return formatNumber(value, options as GeneralFormatOptions);
  }

  if (isBigNumber(value)) {
    return formatBigNumber(value, options);
  }

  // note: we use unsafe duck-typing here to check for Fractions, this is
  // ok here since we're only invoking toString or concatenating its values
  // A core Fraction (bigint numerator and denominator). Its toString gives the decimal
  // form (mathjs 'decimal' output), so the ratio default is written here.
  if (isCoreFraction(value)) {
    if (!options || (options as { fraction?: string }).fraction !== 'decimal') {
      if (value.denominator === 1n) return `${value.numerator}`;
      return `${value.numerator}/${value.denominator}`;
    }
    return value.toString();
  }

  if (looksLikeFraction(value)) {
    if (!options || (options as { fraction?: string }).fraction !== 'decimal') {
      // output as ratio, like '1/3'
      // Convert sign to BigInt to avoid "Cannot mix BigInt and other types" error
      // when n is a BigInt (as in local Fraction implementation)
      const signedNumerator =
        typeof value.n === 'bigint' ? BigInt(value.s) * value.n : value.s * value.n;
      return `${signedNumerator}/${value.d}`;
    } else {
      // output as decimal, like '0.(3)'
      return value.toString();
    }
  }

  if (Array.isArray(value)) {
    return formatArray(value, options);
  }

  if (isString(value)) {
    return stringify(value);
  }

  if (typeof value === 'function') {
    const syntax = (value as { syntax?: unknown }).syntax;
    return syntax ? String(syntax) : 'function';
  }

  if (value && typeof value === 'object') {
    const obj = value as FormattableObject;
    if (typeof obj.format === 'function') {
      return obj.format(options);
    } else if (obj.toString(options) !== {}.toString()) {
      // this object has a non-native toString method, use that one
      return obj.toString(options);
    } else {
      const entries = Object.keys(obj).map((key) => {
        return stringify(key) + ': ' + format(obj[key], options);
      });

      return '{' + entries.join(', ') + '}';
    }
  }

  return String(value);
}

/**
 * Stringify a value into a string enclosed in double quotes.
 * Unescaped double quotes and backslashes inside the value are escaped.
 * @param value
 * @return {string}
 */
export function stringify(value: unknown): string {
  const text = String(value);
  let escaped = '';
  let i = 0;
  while (i < text.length) {
    const c = text.charAt(i);
    escaped += c in controlCharacters ? (controlCharacters as Record<string, string>)[c] : c;
    i++;
  }

  return '"' + escaped + '"';
}

const controlCharacters = {
  '"': '\\"',
  '\\': '\\\\',
  '\b': '\\b',
  '\f': '\\f',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
};

/**
 * Escape special HTML characters
 * @param value
 * @return {string}
 */
export function escape(value: unknown): string {
  let text = String(value);
  text = text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return text;
}

/**
 * Recursively format an n-dimensional matrix
 * Example output: "[[1, 2], [3, 4]]"
 * @param array
 * @param options - Optional. Formatting options. See
 *                                                lib/utils/number:format for a
 *                                                description of the available
 *                                                options.
 * @returns {string} str
 */
function formatArray(array: unknown, options?: unknown): string {
  if (Array.isArray(array)) {
    let str = '[';
    const len = array.length;
    for (let i = 0; i < len; i++) {
      if (i !== 0) {
        str += ', ';
      }
      str += formatArray(array[i], options);
    }
    str += ']';
    return str;
  } else {
    return format(array, options);
  }
}

/** Check whether a value is a core Fraction (bigint numerator and denominator fields). */
function isCoreFraction(value: unknown): value is { numerator: bigint; denominator: bigint } {
  const frac = value as { numerator?: unknown; denominator?: unknown } | null;
  return (
    typeof frac === 'object' &&
    frac !== null &&
    typeof frac.numerator === 'bigint' &&
    typeof frac.denominator === 'bigint' &&
    typeof (value as { toString?: unknown }).toString === 'function'
  );
}

/**
 * Check whether a value looks like a Fraction (unsafe duck-type check)
 * @param value
 * @return {boolean}
 */
function looksLikeFraction(value: unknown): value is { s: bigint; n: bigint; d: bigint } {
  const frac = value as { s?: unknown; n?: unknown; d?: unknown } | null;
  return (
    (!!frac &&
      typeof frac === 'object' &&
      typeof frac.s === 'bigint' &&
      typeof frac.n === 'bigint' &&
      typeof frac.d === 'bigint') ||
    false
  );
}

/**
 * Compare two strings
 * @param x
 * @param y
 * @returns {number}
 */
export function compareText(x: unknown, y: unknown): number {
  // we don't want to convert numbers to string, only accept string input
  if (!isString(x)) {
    throw new TypeError(
      'Unexpected type of argument in function compareText ' +
        '(expected: string or Array or Matrix, actual: ' +
        typeOf(x) +
        ', index: 0)'
    );
  }
  if (!isString(y)) {
    throw new TypeError(
      'Unexpected type of argument in function compareText ' +
        '(expected: string or Array or Matrix, actual: ' +
        typeOf(y) +
        ', index: 1)'
    );
  }

  return x === y ? 0 : x > y ? 1 : -1;
}
