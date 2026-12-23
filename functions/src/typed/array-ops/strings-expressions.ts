/**
 * PTC Mathcad string utilities and symbolic expression variable inspection (`#1608`).
 *
 * Covers:
 * - String utilities: `strConcat` (Mathcad `concat`; leaves mathjs matrix `concat` untouched),
 *   `num2str`, `str2num`, `str2vec`, `vec2str`, `strlen`, `substr`, `search` / `strSearch`
 * - Expression variable helpers: `getVariables`, `hasVariables` (leaves `variables` /
 *   `scalarSymbols` untouched; accepts both expression strings and `MathNode` ASTs)
 */
import {
  isBigNumber,
  isComplex,
  isFraction,
  type BigNumber,
  type Complex,
  type Fraction,
} from '@danielsimonjr/mathts-core';
import {
  assertInt,
  assertNonNegInt,
  describeValueType,
  isArrayContainer,
  toFlatNd,
  type ArrayOpsInput,
} from './helpers.js';

/** Scalar numeric value accepted by {@link num2str}. */
export type Num2StrInput = number | bigint | BigNumber | Fraction | Complex;

/** Structural interface for an expression AST node accepted by {@link getVariables} and {@link hasVariables}. */
export interface VariableInspectableNode {
  /** Marker identifying a MathTS expression AST node. */
  readonly isNode: boolean;
  /** Depth-first AST traversal callback. */
  traverse(callback: (node: unknown, path: string | null, parent: unknown) => void): void;
}

/** Input accepted by {@link getVariables} and {@link hasVariables}. */
export type VariableQueryInput = string | VariableInspectableNode;

/** Return true when `value` is a traversable `MathNode` AST object. */
function isInspectableNode(value: unknown): value is VariableInspectableNode {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'isNode' in value &&
    (value as { isNode?: unknown }).isNode === true &&
    'traverse' in value &&
    typeof (value as { traverse?: unknown }).traverse === 'function'
  );
}

// =============================================================================
// Mathcad string utilities (rows 28, 44, 46, 48, 49, 50, 51, 52)
// =============================================================================

/**
 * Concatenate zero or more strings, matching PTC Mathcad `concat(S1, S2, ...)`.
 *
 * Exported as `strConcat` so mathjs's array/matrix `concat` remains untouched.
 *
 * @param parts - Strings to concatenate in order.
 * @returns Concatenated string.
 * @throws TypeError if any argument is not a `string`.
 */
export function strConcat(...parts: string[]): string {
  for (let i = 0; i < parts.length; i++) {
    if (typeof parts[i] !== 'string') {
      throw new TypeError(
        `strConcat: argument ${i} must be a string, got ${describeValueType(parts[i])}`
      );
    }
  }
  return parts.join('');
}

/** Format a real JS number with optional significant-digit precision. */
function formatRealForNum2Str(v: number, precision: number | undefined): string {
  if (!Number.isFinite(v)) return String(v);
  const normalized = v === 0 ? 0 : v;
  if (precision === undefined) return String(normalized);
  return Number(normalized.toPrecision(precision)).toString();
}

/**
 * Convert a numeric scalar (`number`, `bigint`, `BigNumber`, `Fraction`, or `Complex`)
 * to its string representation, matching PTC Mathcad / MATLAB `num2str`.
 *
 * @param x - Numeric scalar value to format.
 * @param precision - Optional positive integer significant-digit count (`1..100`).
 * @returns Formatted string representation of `x`.
 * @throws TypeError if `x` is not numeric or `precision` is not a number.
 * @throws RangeError if `precision` is not an integer in `[1, 100]`.
 */
export function num2str(x: Num2StrInput, precision?: number): string {
  let prec: number | undefined;
  if (precision !== undefined) {
    prec = assertInt('num2str', 'precision', precision);
    if (prec < 1 || prec > 100) {
      throw new RangeError('num2str: precision must be an integer between 1 and 100');
    }
  }
  if (typeof x === 'number') {
    return formatRealForNum2Str(x, prec);
  }
  if (typeof x === 'bigint') {
    return prec === undefined ? x.toString() : formatRealForNum2Str(Number(x), prec);
  }
  if (isBigNumber(x)) {
    if (x.isNaN()) return 'NaN';
    if (!x.isFinite()) return x.isNegative() ? '-Infinity' : 'Infinity';
    return prec === undefined ? x.toString() : x.toPrecision(prec);
  }
  if (isFraction(x)) {
    return prec === undefined ? x.toString() : formatRealForNum2Str(x.valueOf(), prec);
  }
  if (isComplex(x)) {
    const reStr = formatRealForNum2Str(x.re, prec);
    if (x.im === 0) return reStr;
    if (x.re === 0) return `${formatRealForNum2Str(x.im, prec)}i`;
    if (Number.isNaN(x.im)) return `${reStr} + NaNi`;
    if (x.im < 0) return `${reStr} - ${formatRealForNum2Str(-x.im, prec)}i`;
    return `${reStr} + ${formatRealForNum2Str(x.im, prec)}i`;
  }
  throw new TypeError(`num2str: expected a numeric scalar, got ${describeValueType(x)}`);
}

const STRICT_NUMERIC_LITERAL =
  /^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|infinity|inf|nan)$/i;

/**
 * Convert a numeric string to a JavaScript `number`, matching PTC Mathcad `str2num`.
 *
 * Leading/trailing whitespace is trimmed. Supports decimal integers, floating-point values,
 * scientific notation, `±Infinity` / `±Inf`, and `NaN`. Unlike `Number("")`, blank or
 * non-numeric strings throw a `RangeError` rather than silently returning `0` or `NaN`.
 *
 * @param str - String containing a numeric literal.
 * @returns Parsed `number`.
 * @throws TypeError if `str` is not a `string`.
 * @throws RangeError if `str` is empty or does not represent a valid number.
 */
export function str2num(str: string): number {
  if (typeof str !== 'string') {
    throw new TypeError(`str2num: expected a string, got ${describeValueType(str)}`);
  }
  const trimmed = str.trim();
  if (trimmed.length === 0 || !STRICT_NUMERIC_LITERAL.test(trimmed)) {
    throw new RangeError(`str2num: invalid numeric string "${str}"`);
  }
  const lower = trimmed.toLowerCase();
  if (lower === 'nan' || lower === '+nan' || lower === '-nan') return NaN;
  if (lower === 'inf' || lower === '+inf' || lower === 'infinity' || lower === '+infinity') {
    return Infinity;
  }
  if (lower === '-inf' || lower === '-infinity') {
    return -Infinity;
  }
  return Number(trimmed);
}

/**
 * Return the length (number of UTF-16 code units) of a string, matching PTC Mathcad `strlen`.
 *
 * @param str - Input string.
 * @returns Non-negative integer string length.
 * @throws TypeError if `str` is not a `string`.
 */
export function strlen(str: string): number {
  if (typeof str !== 'string') {
    throw new TypeError(`strlen: expected a string, got ${describeValueType(str)}`);
  }
  return str.length;
}

/**
 * Extract a substring of `str` starting at 0-based index `start` with length `count`,
 * matching PTC Mathcad `substr(S, m, n)`.
 *
 * @param str - Input string.
 * @param start - 0-based non-negative integer starting index.
 * @param count - Non-negative integer number of characters to extract.
 * @returns Extracted substring.
 * @throws TypeError if `str` is not a string or `start`/`count` is not a number.
 * @throws RangeError if `start` or `count` is negative or non-integer.
 */
export function substr(str: string, start: number, count: number): string {
  if (typeof str !== 'string') {
    throw new TypeError(`substr: expected a string, got ${describeValueType(str)}`);
  }
  const m = assertNonNegInt('substr', 'start', start);
  const n = assertNonNegInt('substr', 'count', count);
  return str.slice(m, m + n);
}

/**
 * Search for the first occurrence of substring `sub` in `str` starting at 0-based position
 * `startIndex`, matching PTC Mathcad `search(S, SubS, m)`.
 *
 * Returns `-1` when `sub` is not found or `startIndex > str.length`.
 *
 * @param str - String to search within.
 * @param sub - Substring to search for.
 * @param startIndex - 0-based non-negative integer starting position (default `0`).
 * @returns 0-based index of the first match, or `-1` if not found.
 * @throws TypeError if `str` or `sub` is not a string, or `startIndex` is not a number.
 * @throws RangeError if `startIndex` is negative or non-integer.
 */
export function search(str: string, sub: string, startIndex = 0): number {
  if (typeof str !== 'string') {
    throw new TypeError(`search: expected a string for str, got ${describeValueType(str)}`);
  }
  if (typeof sub !== 'string') {
    throw new TypeError(`search: expected a string for sub, got ${describeValueType(sub)}`);
  }
  const m = assertNonNegInt('search', 'startIndex', startIndex);
  if (m > str.length) return -1;
  return str.indexOf(sub, m);
}

/**
 * Convert a string into a vector of UTF-16/ASCII integer character codes,
 * matching PTC Mathcad `str2vec`.
 *
 * @param str - Input string.
 * @returns Array of integer character codes (`[]` for `""`).
 * @throws TypeError if `str` is not a `string`.
 */
export function str2vec(str: string): number[] {
  if (typeof str !== 'string') {
    throw new TypeError(`str2vec: expected a string, got ${describeValueType(str)}`);
  }
  const out = new Array<number>(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i);
  }
  return out;
}

/**
 * Convert a vector of integer character codes (`0..65535`) into a string,
 * matching PTC Mathcad `vec2str`.
 *
 * Accepts a 1-D array, TypedArray, or 1-D / row / column Matrix or Tensor.
 *
 * @param vec - Vector of integer character codes in `[0, 65535]`.
 * @returns Decoded string (`""` for empty vector).
 * @throws TypeError if `vec` is not a 1-D vector container or contains non-numbers.
 * @throws RangeError if `vec` is ragged, has invalid rank, or any code is non-integer or outside `[0, 65535]`.
 */
export function vec2str(vec: ArrayOpsInput): string {
  if (!isArrayContainer(vec)) {
    throw new TypeError(
      `vec2str: expected an array, TypedArray, Matrix, or Tensor, got ${describeValueType(vec)}`
    );
  }
  const flat = toFlatNd('vec2str', vec);
  const rank = flat.shape.length;
  const isRowOrCol2D = rank === 2 && (flat.shape[0] <= 1 || flat.shape[1] <= 1);
  if (rank !== 1 && !isRowOrCol2D) {
    throw new RangeError(`vec2str: expected a 1-D vector (got shape [${flat.shape.join(', ')}])`);
  }
  const codes = new Array<number>(flat.data.length);
  for (let i = 0; i < flat.data.length; i++) {
    const raw = flat.data[i];
    if (typeof raw !== 'number') {
      throw new TypeError(
        `vec2str: vector elements must be integer character codes, got ${describeValueType(raw)}`
      );
    }
    if (!Number.isInteger(raw) || raw < 0 || raw > 0xffff) {
      throw new RangeError(`vec2str: character code ${raw} must be an integer in [0, 65535]`);
    }
    codes[i] = raw;
  }
  const CHUNK = 8192;
  let result = '';
  for (let i = 0; i < codes.length; i += CHUNK) {
    result += String.fromCharCode(...codes.slice(i, i + CHUNK));
  }
  return result;
}

// =============================================================================
// Mathcad symbolic expression variable queries (rows 31 & 34)
// =============================================================================

const KNOWN_CONSTANTS = new Set([
  'pi',
  'PI',
  'e',
  'E',
  'i',
  'tau',
  'phi',
  'LN2',
  'LN10',
  'LOG2E',
  'LOG10E',
  'SQRT2',
  'SQRT1_2',
  'Infinity',
  'NaN',
  'true',
  'false',
  'null',
  'undefined',
]);

/** Extract sorted unique free variable names from an expression string. */
function extractStringVariables(expr: string): string[] {
  // Blank string literals and numeric literals (including scientific notation like 1e-3).
  const stripped = expr
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ' ')
    .replace(/(?<![A-Za-z_\d.])(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/g, ' ');
  const vars = new Set<string>();
  const identRe = /[A-Za-z_]\w*/g;
  let match: RegExpExecArray | null;
  while ((match = identRe.exec(stripped)) !== null) {
    const name = match[0];
    const afterIdx = match.index + name.length;
    // Skip identifiers immediately followed by '(' (function calls) or preceded by '.' (member access).
    const prevChar = match.index > 0 ? stripped[match.index - 1] : '';
    let look = afterIdx;
    while (look < stripped.length && /\s/.test(stripped[look])) look++;
    const isCall = stripped[look] === '(';
    if (prevChar === '.' || isCall || KNOWN_CONSTANTS.has(name)) {
      continue;
    }
    vars.add(name);
  }
  return [...vars].sort();
}

/** Extract sorted unique free variable names from a parsed `MathNode` AST. */
function extractAstVariables(root: VariableInspectableNode): string[] {
  const vars = new Set<string>();
  root.traverse((node, _path, parent) => {
    if (typeof node !== 'object' || node === null) return;
    const rec = node as { isSymbolNode?: unknown; name?: unknown };
    if (rec.isSymbolNode !== true || typeof rec.name !== 'string') return;
    // Ignore the function symbol of a FunctionNode (`sin(x)` -> skip `sin`).
    if (typeof parent === 'object' && parent !== null) {
      const parentRec = parent as { isFunctionNode?: unknown; fn?: unknown };
      if (parentRec.isFunctionNode === true && parentRec.fn === node) {
        return;
      }
    }
    if (!KNOWN_CONSTANTS.has(rec.name)) {
      vars.add(rec.name);
    }
  });
  return [...vars].sort();
}

/**
 * Return the sorted unique free variable names appearing in an expression string or
 * parsed `MathNode` AST, matching PTC Mathcad `getVariables`.
 *
 * Function call identifiers (such as `sin(...)`, `erf(...)`) and built-in constants
 * (`pi`, `e`, `i`, `tau`, `phi`, `Infinity`, `NaN`, etc.) are excluded.
 *
 * @param expr - Expression string or parsed `MathNode` AST.
 * @returns Sorted array of unique free variable names (`[]` if constant or empty).
 * @throws TypeError if `expr` is neither a `string` nor a `MathNode`.
 */
export function getVariables(expr: VariableQueryInput): string[] {
  if (typeof expr === 'string') {
    return extractStringVariables(expr);
  }
  if (isInspectableNode(expr)) {
    return extractAstVariables(expr);
  }
  throw new TypeError(
    `getVariables: expected an expression string or MathNode, got ${describeValueType(expr)}`
  );
}

/**
 * Return `true` if an expression string or parsed `MathNode` AST contains at least one
 * free variable, matching PTC Mathcad `hasVariables`.
 *
 * @param expr - Expression string or parsed `MathNode` AST.
 * @returns `true` if `getVariables(expr).length > 0`, else `false`.
 * @throws TypeError if `expr` is neither a `string` nor a `MathNode`.
 */
export function hasVariables(expr: VariableQueryInput): boolean {
  return getVariables(expr).length > 0;
}
