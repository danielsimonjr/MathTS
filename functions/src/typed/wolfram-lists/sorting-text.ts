/**
 * Wolfram Language sorting, string-character, and browser-safe text/list parsing
 * primitives: `ReverseSort`, `ReverseSortBy`, `NumericalSort`, `AlphabeticSort`,
 * `LexicographicSort`, `Characters`, `CharacterRange`, `FindList`, and `ReadList`
 * (`#1613`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalOptions,
} from '../array-creation/helpers.js';
import {
  assertArrayInput,
  assertFunctionInput,
  assertOptionalMaxCount,
  extractNumericalValue,
  wolframCanonicalCompare,
  wolframLexicographicCompare,
} from './helpers.js';

/** Options controlling matching behavior in {@link findList}. */
export interface WolframFindListOptions {
  /** Case-insensitive string matching. Defaults to `false`. */
  readonly ignoreCase?: boolean;
  /** Match only at the beginning of each line. Defaults to `false`. */
  readonly anchoredSearch?: boolean;
  /** Match only on word boundaries. Defaults to `false`. */
  readonly wordSearch?: boolean;
}

/** Scalar element types supported by {@link readList}. */
export type WolframReadListScalarType =
  'Number' | 'Real' | 'Integer' | 'Word' | 'String' | 'Character' | 'Record' | 'Byte';

/** Element or tuple-record specification accepted by {@link readList}. */
export type WolframReadListType = WolframReadListScalarType | readonly WolframReadListScalarType[];

/**
 * Return a new array sorted in descending order, matching Wolfram `ReverseSort[list, p?]`.
 *
 * Uses Wolfram canonical ordering by default, or negates the provided ascending comparator `compare`.
 *
 * @param list - Input array (not mutated).
 * @param compare - Optional ascending comparator `(a, b) => number` (reversed automatically).
 * @returns New array sorted in descending order.
 * @throws TypeError if `list` is not an array or `compare` is provided and not a function.
 */
export function reverseSort<T>(list: readonly T[], compare?: (a: T, b: T) => number): T[] {
  const arr = assertArrayInput<T>('reverseSort', 'list', list);
  if (compare !== undefined) {
    assertFunctionInput('reverseSort', 'compare', compare);
  }
  const cmp = compare ?? wolframCanonicalCompare;
  return arr.slice().sort((a, b) => -cmp(a, b));
}

/**
 * Return a new array sorted in descending order by `keyFn` (or key pipeline `[f1, f2, ...]`),
 * matching Wolfram `ReverseSortBy[list, f]`.
 *
 * Uses stable Schwartzian-transform sorting so `keyFn` is called once per element.
 *
 * @param list - Input array (not mutated).
 * @param keyFn - Key function `(value, index) => key` or non-empty array of key functions.
 * @param compare - Optional ascending key comparator `(ka, kb) => number` (reversed automatically).
 * @returns New array sorted in descending key order.
 * @throws TypeError if `list` is not an array or `keyFn`/`compare` has an invalid type.
 * @throws RangeError if an empty array of key functions is supplied.
 */
export function reverseSortBy<T>(
  list: readonly T[],
  keyFn: ((value: T, index: number) => unknown) | readonly ((value: T, index: number) => unknown)[],
  compare?: (a: unknown, b: unknown) => number
): T[] {
  const arr = assertArrayInput<T>('reverseSortBy', 'list', list);
  if (compare !== undefined) {
    assertFunctionInput('reverseSortBy', 'compare', compare);
  }
  const cmp = compare ?? wolframCanonicalCompare;

  let fns: readonly ((value: T, index: number) => unknown)[];
  if (Array.isArray(keyFn)) {
    if (keyFn.length === 0) {
      throw new RangeError('reverseSortBy: key function array must not be empty');
    }
    for (let i = 0; i < keyFn.length; i++) {
      assertFunctionInput('reverseSortBy', `keyFn[${i}]`, keyFn[i]);
    }
    fns = keyFn;
  } else {
    fns = [
      assertFunctionInput('reverseSortBy', 'keyFn', keyFn) as (value: T, index: number) => unknown,
    ];
  }

  const decorated = arr.map((item, idx) => ({
    item,
    idx,
    keys: fns.map((f) => f(item, idx)),
  }));

  decorated.sort((a, b) => {
    for (let k = 0; k < fns.length; k++) {
      const rel = cmp(a.keys[k], b.keys[k]);
      if (rel !== 0) return -rel;
    }
    return a.idx - b.idx;
  });

  return decorated.map((d) => d.item);
}

/**
 * Return a new array sorted by numerical value, matching Wolfram `NumericalSort[list]`.
 *
 * Compares `number`, `bigint`, `Fraction`, `BigNumber`, and numeric string representations
 * by numerical magnitude (`-Infinity < finite < +Infinity < NaN`), falling back to canonical
 * order for non-numeric elements.
 *
 * @param list - Input array (not mutated).
 * @returns New array sorted in ascending numerical order.
 * @throws TypeError if `list` is not an array.
 */
export function numericalSort<T>(list: readonly T[]): T[] {
  const arr = assertArrayInput<T>('numericalSort', 'list', list);
  const decorated = arr.map((item, idx) => ({
    item,
    idx,
    num: extractNumericalValue(item),
  }));

  decorated.sort((a, b) => {
    if (a.num !== null && b.num !== null) {
      if (typeof a.item === 'bigint' && typeof b.item === 'bigint') {
        return a.item < b.item ? -1 : a.item > b.item ? 1 : a.idx - b.idx;
      }
      const aNaN = Number.isNaN(a.num);
      const bNaN = Number.isNaN(b.num);
      if (aNaN && bNaN) return a.idx - b.idx;
      if (aNaN) return 1;
      if (bNaN) return -1;
      if (a.num !== b.num) return a.num < b.num ? -1 : 1;
      return a.idx - b.idx;
    }
    if (a.num !== null) return -1;
    if (b.num !== null) return 1;
    const rel = wolframCanonicalCompare(a.item, b.item);
    return rel !== 0 ? rel : a.idx - b.idx;
  });

  return decorated.map((d) => d.item);
}

/**
 * Return a new array of strings sorted in alphabetical order, matching Wolfram
 * `AlphabeticSort[list, lang?]`.
 *
 * Uses `Intl.Collator` with lowercase-before-uppercase (`caseFirst: 'lower'`), matching
 * Wolfram's English ordering (`"a" < "A" < "b" < "B"`).
 *
 * @param list - Array of strings (not mutated).
 * @param locale - Optional BCP 47 locale tag (defaults to `'en'`).
 * @returns New alphabetically sorted string array.
 * @throws TypeError if `list` is not an array of strings or `locale` is not a string.
 */
export function alphabeticSort(list: readonly string[], locale = 'en'): string[] {
  const arr = assertArrayInput<unknown>('alphabeticSort', 'list', list);
  if (typeof locale !== 'string' || locale.length === 0) {
    throw new TypeError('alphabeticSort: locale must be a non-empty string');
  }
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'string') {
      throw new TypeError(`alphabeticSort: list[${i}] must be a string`);
    }
  }
  const collator = new Intl.Collator(locale, {
    sensitivity: 'variant',
    caseFirst: 'lower',
    numeric: false,
  });
  return (arr as readonly string[]).slice().sort((a, b) => collator.compare(a, b));
}

/**
 * Return a new array sorted in strict lexicographic order (comparing nested lists
 * element-by-element from left to right, with shorter prefixes first), matching
 * Wolfram `LexicographicSort[list]`.
 *
 * @param list - Input array (not mutated).
 * @returns New lexicographically sorted array.
 * @throws TypeError if `list` is not an array.
 */
export function lexicographicSort<T>(list: readonly T[]): T[] {
  const arr = assertArrayInput<T>('lexicographicSort', 'list', list);
  return arr.slice().sort(wolframLexicographicCompare);
}

/**
 * Split a string into an array of single Unicode characters (code points),
 * matching Wolfram `Characters[string]`.
 *
 * Properly preserves astral-plane characters (surrogate pairs) as single entries.
 *
 * @param str - Input string.
 * @returns Array of single Unicode characters.
 * @throws TypeError if `str` is not a string.
 */
export function characters(str: string): string[] {
  if (typeof str !== 'string') {
    throw new TypeError('characters: str must be a string');
  }
  return Array.from(str);
}

/** Resolve a 1-character string or Unicode code point integer for `characterRange`. */
function resolveCodePoint(fn: string, name: string, value: unknown): number {
  if (typeof value === 'number') {
    const cp = assertNonNegInt(fn, name, value);
    if (cp > 0x10ffff) {
      throw new RangeError(`${fn}: ${name} code point ${cp} exceeds Unicode maximum 0x10FFFF`);
    }
    return cp;
  }
  if (typeof value === 'string') {
    const chars = Array.from(value);
    if (chars.length !== 1) {
      throw new RangeError(`${fn}: ${name} must be a single Unicode character`);
    }
    const cp = chars[0].codePointAt(0);
    if (cp === undefined) {
      throw new RangeError(`${fn}: ${name} is not a valid Unicode character`);
    }
    return cp;
  }
  throw new TypeError(`${fn}: ${name} must be a single-character string or non-negative integer`);
}

/**
 * Generate an inclusive array of Unicode characters from `start` through `end`,
 * matching Wolfram `CharacterRange[c1, c2]`.
 *
 * Accepts either single-character strings (`'a'`, `'e'`) or integer Unicode code points
 * (`65`, `69`). Returns `[]` when `start > end`, and skips lone UTF-16 surrogate code
 * points (`0xD800`–`0xDFFF`) if a wide numeric range crosses that block.
 *
 * @param start - Starting character or Unicode code point.
 * @param end - Ending character or Unicode code point (inclusive).
 * @returns Array of single Unicode characters.
 * @throws TypeError if `start` or `end` is neither a string nor a number.
 * @throws RangeError if string length != 1, code point is out of Unicode range, or range exceeds allocation limits.
 */
export function characterRange(start: string | number, end: string | number): string[] {
  const cpStart = resolveCodePoint('characterRange', 'start', start);
  const cpEnd = resolveCodePoint('characterRange', 'end', end);
  if (cpStart > cpEnd) {
    return [];
  }
  const span = cpEnd - cpStart + 1;
  assertAllocSize('characterRange', [span]);

  const out: string[] = [];
  for (let cp = cpStart; cp <= cpEnd; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    out.push(String.fromCodePoint(cp));
  }
  return out;
}

/** Escape regex metacharacters for literal word-boundary / anchored searches. */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Build a line matcher for `findList`. */
function buildLineMatcher(
  pattern: string | readonly string[] | RegExp | ((line: string, index: number) => boolean),
  ignoreCase: boolean,
  anchoredSearch: boolean,
  wordSearch: boolean
): (line: string, index: number) => boolean {
  if (typeof pattern === 'function') {
    return (line, idx) => Boolean(pattern(line, idx));
  }
  if (pattern instanceof RegExp) {
    const flags = ignoreCase && !pattern.flags.includes('i') ? `${pattern.flags}i` : pattern.flags;
    const cleanFlags = flags.replace(/[gy]/g, '');
    const re = new RegExp(pattern.source, cleanFlags);
    return (line) => re.test(line);
  }

  const needles: readonly string[] =
    typeof pattern === 'string'
      ? [pattern]
      : Array.isArray(pattern)
        ? pattern
        : (() => {
            throw new TypeError(
              'findList: pattern must be a string, string[], RegExp, or predicate function'
            );
          })();

  for (let i = 0; i < needles.length; i++) {
    if (typeof needles[i] !== 'string') {
      throw new TypeError(`findList: pattern[${i}] must be a string`);
    }
  }

  if (wordSearch || anchoredSearch) {
    const regexes = needles.map((needle) => {
      const body = escapeRegExp(needle);
      const wrapped = wordSearch ? `\\b${body}\\b` : body;
      const anchored = anchoredSearch ? `^${wrapped}` : wrapped;
      return new RegExp(anchored, ignoreCase ? 'i' : '');
    });
    return (line) => regexes.some((re) => re.test(line));
  }

  const prepared = ignoreCase ? needles.map((n) => n.toLowerCase()) : needles;
  return (line) => {
    const hay = ignoreCase ? line.toLowerCase() : line;
    for (let i = 0; i < prepared.length; i++) {
      if (hay.includes(prepared[i])) return true;
    }
    return false;
  };
}

/**
 * Search lines of an in-memory text string or line array for matching records,
 * providing a browser-safe counterpart to Wolfram `FindList[source, pattern, n?]`.
 *
 * @param source - Multiline string or array of line strings.
 * @param pattern - Substring, array of substrings, `RegExp`, or predicate `(line, index) => boolean`.
 * @param maxCount - Optional maximum number of matching lines to return (default `Infinity`).
 * @param options - Optional `{ ignoreCase, anchoredSearch, wordSearch }` flags.
 * @returns Array of matching lines in source order.
 * @throws TypeError if `source`, `pattern`, or `options` has an invalid type.
 * @throws RangeError if `maxCount` is negative or non-integer.
 */
export function findList(
  source: string | readonly string[],
  pattern: string | readonly string[] | RegExp | ((line: string, index: number) => boolean),
  maxCount?: number,
  options?: WolframFindListOptions
): string[] {
  let lines: readonly string[];
  if (typeof source === 'string') {
    if (source.length === 0) {
      lines = [];
    } else {
      const splitLines = source.split(/\r?\n/);
      if (
        splitLines.length > 0 &&
        splitLines[splitLines.length - 1] === '' &&
        source.endsWith('\n')
      ) {
        splitLines.pop();
      }
      lines = splitLines;
    }
  } else if (Array.isArray(source)) {
    for (let i = 0; i < source.length; i++) {
      if (typeof source[i] !== 'string') {
        throw new TypeError(`findList: source[${i}] must be a string`);
      }
    }
    lines = source;
  } else {
    throw new TypeError('findList: source must be a string or an array of strings');
  }

  const limit = assertOptionalMaxCount('findList', 'maxCount', maxCount);
  const opts = assertOptionalOptions('findList', options);
  const ignoreCase = assertOptionalBoolean('findList', 'ignoreCase', opts?.ignoreCase, false);
  const anchoredSearch = assertOptionalBoolean(
    'findList',
    'anchoredSearch',
    opts?.anchoredSearch,
    false
  );
  const wordSearch = assertOptionalBoolean('findList', 'wordSearch', opts?.wordSearch, false);

  const matches = buildLineMatcher(pattern, ignoreCase, anchoredSearch, wordSearch);
  const out: string[] = [];
  if (limit === 0) {
    return out;
  }
  for (let i = 0; i < lines.length; i++) {
    if (matches(lines[i], i)) {
      out.push(lines[i]);
      if (out.length >= limit) break;
    }
  }
  return out;
}

const VALID_READ_TYPES = new Set<string>([
  'Number',
  'Real',
  'Integer',
  'Word',
  'String',
  'Character',
  'Record',
  'Byte',
]);

/** Parse one numeric token (supporting both standard `1.5e-3` and Wolfram `1.5*^-3` syntax). */
function parseNumericToken(token: string, kind: 'Number' | 'Real' | 'Integer'): number {
  const normalized = token.replace('*^', 'e');
  if (kind === 'Integer') {
    if (!/^[+-]?\d+$/.test(normalized)) {
      throw new RangeError(`readList: invalid Integer token "${token}"`);
    }
    const n = Number(normalized);
    if (!Number.isSafeInteger(n)) {
      throw new RangeError(`readList: Integer token "${token}" exceeds safe integer range`);
    }
    return n;
  }
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)) {
    throw new RangeError(`readList: invalid ${kind} token "${token}"`);
  }
  const n = Number(normalized);
  if (Number.isNaN(n)) {
    throw new RangeError(`readList: invalid ${kind} token "${token}"`);
  }
  return n;
}

/** Split text into lines matching Wolfram `ReadList[..., String | Record]`. */
function splitSourceLines(source: string): string[] {
  if (source.length === 0) return [];
  const lines = source.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === '' && source.endsWith('\n')) {
    lines.pop();
  }
  return lines;
}

/**
 * Parse structured tokens or records from an in-memory string, providing a browser-safe
 * counterpart to Wolfram `ReadList[StringToStream[source], type, n?]`.
 *
 * Supported types: `'Number'` (default), `'Real'`, `'Integer'`, `'Word'`, `'String'` (lines),
 * `'Record'` (lines), `'Character'`, `'Byte'` (UTF-8 bytes), or a tuple of scalar types such
 * as `['Word', 'Number']` to read repeating structured records.
 *
 * @param source - Input string to parse.
 * @param type - Element type or record tuple of types (defaults to `'Number'`).
 * @param maxCount - Optional maximum number of items/records to read (defaults to `Infinity`).
 * @returns Array of parsed elements or tuple records.
 * @throws TypeError if `source` is not a string or `type` is unsupported.
 * @throws RangeError if numeric parsing fails, a tuple specification is empty, or `maxCount` is invalid.
 */
export function readList(
  source: string,
  type: WolframReadListType = 'Number',
  maxCount?: number
): unknown[] {
  if (typeof source !== 'string') {
    throw new TypeError('readList: source must be a string');
  }
  const limit = assertOptionalMaxCount('readList', 'maxCount', maxCount);
  if (limit === 0) {
    return [];
  }

  if (Array.isArray(type)) {
    if (type.length === 0) {
      throw new RangeError('readList: record type tuple must not be empty');
    }
    for (let i = 0; i < type.length; i++) {
      const t = type[i];
      if (typeof t !== 'string' || !VALID_READ_TYPES.has(t)) {
        throw new TypeError(`readList: unsupported record field type "${String(t)}"`);
      }
      if (t === 'String' || t === 'Record' || t === 'Character' || t === 'Byte') {
        throw new TypeError(`readList: tuple record does not support non-token type "${t}"`);
      }
    }
    const tokens = source.trim().length === 0 ? [] : source.trim().split(/\s+/);
    const width = type.length;
    const maxRecords = Math.min(limit, Math.floor(tokens.length / width));
    const records: unknown[][] = [];
    for (let r = 0; r < maxRecords; r++) {
      const row = new Array<unknown>(width);
      for (let c = 0; c < width; c++) {
        const tok = tokens[r * width + c];
        const fieldType = type[c];
        if (fieldType === 'Word') {
          row[c] = tok;
        } else {
          row[c] = parseNumericToken(tok, fieldType as 'Number' | 'Real' | 'Integer');
        }
      }
      records.push(row);
    }
    return records;
  }

  if (typeof type !== 'string' || !VALID_READ_TYPES.has(type)) {
    throw new TypeError(`readList: unsupported type "${String(type)}"`);
  }

  if (type === 'String' || type === 'Record') {
    const lines = splitSourceLines(source);
    return Number.isFinite(limit) ? lines.slice(0, limit) : lines;
  }
  if (type === 'Character') {
    const chars = Array.from(source);
    return Number.isFinite(limit) ? chars.slice(0, limit) : chars;
  }
  if (type === 'Byte') {
    const encoded = new TextEncoder().encode(source);
    const len = Math.min(encoded.length, limit);
    const out = new Array<number>(len);
    for (let i = 0; i < len; i++) {
      out[i] = encoded[i];
    }
    return out;
  }

  const trimmed = source.trim();
  if (trimmed.length === 0) {
    return [];
  }
  const tokens = trimmed.split(/\s+/);
  const count = Math.min(tokens.length, limit);
  if (type === 'Word') {
    return tokens.slice(0, count);
  }
  const out = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    out[i] = parseNumericToken(tokens[i], type as 'Number' | 'Real' | 'Integer');
  }
  return out;
}
