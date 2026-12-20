/**
 * mathjs 15.3.0 Fraction `format`, `string`, `print`, and Fraction-config
 * `parse().toString()` parity (#1579, #1586) — compat wrappers only; native
 * {@link @danielsimonjr/mathts-core} Fraction formatting is unchanged.
 */
import { setFunctionShape, withLazyTypedSurface } from '../function-metadata.js';
import {
  isBigNumber,
  isFraction as isCoreFraction,
  isMatrix,
  isSparseMatrix,
  isUnit,
  type Fraction,
} from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import type { StringOptions } from '@danielsimonjr/mathts-expression';
import Frac from 'fraction.js';
import { isCompatFractionValue } from './fraction-class.js';
import { FRACTION_TO_BIGNUMBER_ERROR } from '../parity/parity-g02.js';

function isCompatFraction(value: unknown): value is Fraction {
  return isCompatFractionValue(value) || isCoreFraction(value);
}

function formatFractionRatio(value: Fraction): string {
  const js = value as Fraction & { n?: bigint; d?: bigint; s?: bigint };
  if (js.n !== undefined && js.d !== undefined) {
    const sign = js.s !== undefined && js.s < 0n ? '-' : '';
    const n = js.n < 0n ? -js.n : js.n;
    return `${sign}${n}/${js.d}`;
  }
  return `${value.numerator}/${value.denominator}`;
}

/** mathjs shows integral unit magnitudes as `n/1` (e.g. `5/1 cm`). */
function promoteUnitMagnitudeRatio(rendered: string): string {
  const match = /^(-?\d+)(\s+.+)$/.exec(rendered);
  if (!match) {
    return rendered;
  }
  return `${match[1]}/1${match[2]}`;
}

function arrayContainsFraction(value: unknown[]): boolean {
  for (const entry of value) {
    if (isCompatFraction(entry)) {
      return true;
    }
    if (Array.isArray(entry) && arrayContainsFraction(entry)) {
      return true;
    }
  }
  return false;
}

function matrixContainsFraction(value: {
  toArray?: () => unknown;
  forEach?: (callback: (entry: unknown) => void) => void;
}): boolean {
  if (typeof value.forEach === 'function' && isSparseMatrix(value)) {
    let found = false;
    value.forEach((entry) => {
      if (isCompatFraction(entry)) {
        found = true;
      }
    });
    return found;
  }
  const data = typeof value.toArray === 'function' ? value.toArray() : undefined;
  return Array.isArray(data) && arrayContainsFraction(data);
}

function fractionOptionsUseDecimal(options: unknown): boolean {
  return (
    typeof options === 'object' &&
    options !== null &&
    (options as { fraction?: string }).fraction === 'decimal'
  );
}

/** Decimal string via fraction.js — the same helper mathjs 15.3.0 uses internally. */
export function compatFractionDecimalString(numerator: bigint, denominator: bigint): string {
  return new Frac(numerator, denominator).toString();
}

/** Decimal `string()` output for any fraction-like value. */
export function compatFractionDecimalStringFromValue(value: Fraction): string {
  const js = value as Fraction & { n?: bigint; d?: bigint; s?: bigint };
  if (js.n !== undefined && js.d !== undefined) {
    return compatFractionDecimalString((js.s ?? 1n) * js.n, js.d);
  }
  return compatFractionDecimalString(value.numerator, value.denominator);
}

type NativeFormat = (value: unknown, options?: unknown) => string;

function formatCompatArray(array: unknown[], options: unknown, nativeFormat: NativeFormat): string {
  const parts: string[] = [];
  for (let i = 0; i < array.length; i++) {
    if (i !== 0) {
      parts.push(', ');
    }
    parts.push(formatCompatValue(array[i], options, nativeFormat));
  }
  return `[${parts.join('')}]`;
}

function formatSparseCompat(
  value: {
    size(): number[];
    density(): number;
    forEach(callback: (entry: unknown, index: number[]) => void): void;
  },
  options: unknown,
  nativeFormat: NativeFormat
): string {
  const [rows, columns] = value.size();
  let result =
    'Sparse Matrix [' +
    formatCompatValue(rows, options, nativeFormat) +
    ' x ' +
    formatCompatValue(columns, options, nativeFormat) +
    '] density: ' +
    formatCompatValue(value.density(), options, nativeFormat) +
    '\n';
  value.forEach((entry, index) => {
    // mathjs CSC format lists stored entries only (implicit numeric zeros omitted).
    if (entry === 0 || entry === 0n) {
      return;
    }
    result +=
      '\n    (' +
      formatCompatValue(index[0], options, nativeFormat) +
      ', ' +
      formatCompatValue(index[1], options, nativeFormat) +
      ') ==> ' +
      formatCompatValue(entry, options, nativeFormat);
  });
  return result;
}

function bigNumberFormatOptions(options: unknown): unknown {
  const { notation = 'auto', precision, ...rest } = normalizeCompatFormatOptions(options);
  if (precision === undefined) return options;
  if (typeof precision !== 'number') {
    throw new Error('Option "precision" must be a number or BigNumber');
  }

  if (notation === 'bin' || notation === 'oct' || notation === 'hex') {
    return { notation, ...rest };
  }

  // The exponential formatter gives its decimal kernel one digit before the point.
  const digits = notation === 'exponential' ? precision - 1 : precision;
  const minimum = notation === 'fixed' || notation === 'exponential' ? 0 : 1;
  if (
    (notation === 'auto' ||
      notation === 'fixed' ||
      notation === 'exponential' ||
      notation === 'engineering') &&
    (!Number.isInteger(digits) || digits < minimum || digits > 1e9)
  ) {
    throw new Error(`[DecimalError] Invalid argument: ${digits}`);
  }
  return options;
}

function formatCompatValue(value: unknown, options: unknown, nativeFormat: NativeFormat): string {
  if (isBigNumber(value) && typeof options !== 'function') {
    return value.isFinite()
      ? nativeFormat(value, bigNumberFormatOptions(options))
      : value.toString();
  }
  if (isCompatFraction(value) && !fractionOptionsUseDecimal(options)) {
    return formatFractionRatio(value);
  }
  if (Array.isArray(value)) {
    if (!arrayContainsFraction(value)) {
      return nativeFormat(value, options);
    }
    return formatCompatArray(value, options, nativeFormat);
  }
  if (isSparseMatrix(value)) {
    if (
      !matrixContainsFraction(
        value as {
          toArray?: () => unknown;
          forEach?: (callback: (entry: unknown) => void) => void;
        }
      )
    ) {
      return nativeFormat(value, options);
    }
    return formatSparseCompat(
      value as {
        size(): number[];
        density(): number;
        forEach(callback: (entry: unknown, index: number[]) => void): void;
      },
      options,
      nativeFormat
    );
  }
  if (isMatrix(value)) {
    if (
      !matrixContainsFraction(
        value as {
          toArray?: () => unknown;
          forEach?: (callback: (entry: unknown) => void) => void;
        }
      )
    ) {
      return nativeFormat(value, options);
    }
    return formatCompatValue((value as { toArray(): unknown }).toArray(), options, nativeFormat);
  }
  if (isUnit(value)) {
    const unit = value as { format?: (opts?: unknown) => string; value?: unknown };
    if (typeof unit.format === 'function') {
      const rendered = unit.format(options);
      if (isCompatFraction(unit.value)) {
        return promoteUnitMagnitudeRatio(rendered);
      }
      return rendered;
    }
    return nativeFormat(value, options);
  }
  return nativeFormat(value, options);
}

function formatOptionsToNumber(precision: unknown): unknown {
  if (isBigNumber(precision)) {
    return precision.toNumber();
  }
  return precision;
}

/** Coerce `format` options like mathjs: numeric second arg and BigNumber precision (#1575 G20). */
export function normalizeCompatFormatOptions(options: unknown): Record<string, unknown> {
  if (options === undefined) {
    return {};
  }
  if (typeof options === 'number') {
    return { precision: options };
  }
  if (isBigNumber(options)) {
    return { precision: options.toNumber() };
  }
  if (options !== null && typeof options === 'object') {
    const merged = { ...(options as Record<string, unknown>) };
    if (merged.precision !== undefined) {
      merged.precision = formatOptionsToNumber(merged.precision);
    }
    return merged;
  }
  return {};
}

const FORMAT_MODE_OPTION_KEYS = [
  'notation',
  'wordSize',
  'lowerExp',
  'upperExp',
  'fraction',
  'truncate',
] as const;

function shouldInjectConfigFormatPrecision(
  value: unknown,
  opts: unknown,
  configPrecision?: number
): boolean {
  if (
    configPrecision === undefined ||
    !isBigNumber(value) ||
    opts === null ||
    typeof opts !== 'object'
  ) {
    return false;
  }
  const record = opts as Record<string, unknown>;
  if (record.precision !== undefined) {
    return false;
  }
  for (const key of FORMAT_MODE_OPTION_KEYS) {
    if (record[key] !== undefined) {
      return false;
    }
  }
  return true;
}

/**
 * Instance `format(value, options?)` option merge (#1778): mathjs applies
 * `config.precision` only for `format(bignumber)` with no second argument — not
 * when an options object omits `precision` (engineering notation, fixed complex, …).
 */
export function normalizeInstanceFormatOptions(
  value: unknown,
  options: unknown,
  configPrecision?: number
): unknown {
  if (options !== undefined) {
    if (typeof options === 'function' || typeof options === 'number') {
      return options;
    }
    const normalized = normalizeCompatFormatOptions(options);
    const opts = Object.keys(normalized).length > 0 ? normalized : options;
    if (shouldInjectConfigFormatPrecision(value, opts, configPrecision)) {
      return { ...(opts as Record<string, unknown>), precision: configPrecision };
    }
    return opts;
  }
  if (configPrecision !== undefined && isBigNumber(value)) {
    return { precision: configPrecision };
  }
  return undefined;
}

type BaseFormatFn = (...args: unknown[]) => string;

function withoutNonFiniteRadixPrefix(text: string): string {
  return /^-?0[bxo](?:NaN|Infinity)$/.test(text) ? text.replace(/0[bxo]/, '') : text;
}

function setFormatMetadata<T extends object>(wrapped: T, native: { name: string }): T {
  return Object.assign(setFunctionShape(wrapped, native.name, 2), native);
}

/** Normalize MathJS word sizes and non-finite values at the radix format boundary. */
export function createCompatBaseFormat<T extends BaseFormatFn>(nativeFn: T): T {
  const wrapped = (...args: unknown[]): string => {
    const [value, size] = args;
    if (args.length === 1 && isCompatFraction(value)) {
      throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
    }
    if (args.length === 2) {
      const wordSize = isBigNumber(size) ? size.toNumber() : size;
      const numericSize =
        typeof wordSize === 'number' || typeof wordSize === 'boolean'
          ? Number(wordSize)
          : typeof wordSize === 'string' && !Number.isNaN(Number(wordSize))
            ? Number(wordSize)
            : undefined;
      if (numericSize !== undefined) {
        if (isCompatFraction(value)) {
          throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
        }
        const nonFinite =
          (typeof value === 'number' && !Number.isFinite(value)) ||
          (isBigNumber(value) && !value.isFinite()) ||
          (typeof value === 'string' && Math.abs(Number(value)) === Infinity);
        if (!numericSize || nonFinite) return withoutNonFiniteRadixPrefix(nativeFn(value));
        if (Number.isInteger(numericSize) && numericSize > 0) return nativeFn(value, numericSize);

        // Validate the value first, including strings that cannot convert to a number.
        nativeFn(value);
        if (!Number.isInteger(numericSize)) throw new Error('size must be an integer');
        throw new Error('size must be in greater than 0');
      }
    }
    return withoutNonFiniteRadixPrefix(nativeFn(...args));
  };
  let typed: object | undefined;
  return withLazyTypedSurface(
    setFunctionShape(wrapped, nativeFn.name, 2),
    () =>
      (typed ??= factory_compatBridge.createCompatTyped()(nativeFn.name, {
        'number | BigNumber': wrapped,
        'number | BigNumber, number | BigNumber': wrapped,
      }))
  ) as T;
}

/** Wrap the native `format` so Fraction ratios and units match mathjs 15.3.0 (#1579). */
export function createCompatFormat(nativeFormat: NativeFormat): NativeFormat {
  const wrapped = (...args: unknown[]): string => {
    if (args.length === 0) {
      return (nativeFormat as (...a: unknown[]) => string)();
    }
    if (args.length > 2) {
      return (nativeFormat as (...a: unknown[]) => string)(...args);
    }
    const [value, options] = args;
    if (typeof options === 'function' || typeof options === 'number') {
      // Public value formatters receive the original positional precision.
      return formatCompatValue(value, options, nativeFormat);
    }
    const normalized = normalizeCompatFormatOptions(options);
    const formatOptions =
      options === undefined ? undefined : Object.keys(normalized).length > 0 ? normalized : options;
    return formatCompatValue(value, formatOptions, nativeFormat);
  };
  return setFormatMetadata(wrapped, nativeFormat) as NativeFormat;
}

type NativeString = (value: unknown) => unknown;

function stringCompatValue(value: unknown, nativeString: NativeString): unknown {
  if (isCompatFraction(value)) {
    return compatFractionDecimalStringFromValue(value);
  }
  if (Array.isArray(value)) {
    if (!arrayContainsFraction(value)) {
      return nativeString(value);
    }
    return value.map((entry) => stringCompatValue(entry, nativeString));
  }
  if (isMatrix(value)) {
    if (
      !matrixContainsFraction(
        value as {
          toArray?: () => unknown;
          forEach?: (callback: (entry: unknown) => void) => void;
        }
      )
    ) {
      return nativeString(value);
    }
    return (value as { map: (fn: (entry: unknown) => unknown) => unknown }).map((entry) =>
      stringCompatValue(entry, nativeString)
    );
  }
  return nativeString(value);
}

/**
 * Wrap the native `string` so it matches mathjs 15.3.0 (#1775): no arguments
 * returns `''` (the typed `''` signature of `createString`), and more than one
 * argument throws the typed-function "Too many arguments" TypeError instead of
 * silently converting the first argument. Fraction decimals keep the #1579
 * parity wrapper.
 */
export function createCompatString(nativeString: NativeString): NativeString {
  const wrapped = (...args: unknown[]): unknown => {
    if (args.length === 0) return '';
    if (args.length > 1) {
      throw Object.assign(
        new TypeError(
          `Too many arguments in function string (expected: 1, actual: ${args.length})`
        ),
        { data: { category: 'tooManyArgs', fn: 'string', index: args.length, expectedLength: 1 } }
      );
    }
    return stringCompatValue(args[0], nativeString);
  };
  return setFormatMetadata(wrapped, nativeString) as NativeString;
}

type PrintFn = (template: string, values: unknown, options?: unknown) => string;

const PRINT_TEMPLATE = /\$([\w.]+)/g;

function resolvePrintValuesContainer(values: unknown): Record<string, unknown> | unknown[] {
  if (isMatrix(values)) {
    return (values as { toArray: () => unknown }).toArray() as unknown[];
  }
  return values as Record<string, unknown> | unknown[];
}

function interpolatePrint(
  template: string,
  values: Record<string, unknown> | unknown[],
  options: unknown,
  format: NativeFormat
): string {
  return template.replace(PRINT_TEMPLATE, (original: string, key: string): string => {
    const keys = key.split('.');
    let value: unknown = (values as Record<string, unknown>)[keys.shift()!];
    if (value !== undefined && isMatrix(value)) {
      value = (value as { toArray: () => unknown }).toArray();
    }
    while (keys.length && value !== undefined) {
      const k = keys.shift();
      value = k ? (value as Record<string, unknown>)[k] : (value as string) + '.';
    }
    if (value !== undefined) {
      if (typeof value === 'string') {
        return value;
      }
      return format(value, options);
    }
    return original;
  });
}

/** Wrap `print` so Fraction placeholders and the wrong-first-arg error match mathjs (#1579). */
export function createCompatPrint(nativePrint: PrintFn, nativeFormat: NativeFormat): PrintFn {
  const format = createCompatFormat(nativeFormat);
  const invoke = (...args: unknown[]): string =>
    (nativePrint as (...a: unknown[]) => string)(...args);
  const wrapped = function print(...args: unknown[]) {
    try {
      if (args.length < 2 || args.length > 3) {
        return invoke(...args);
      }
      const template = args[0];
      const values = args[1];
      const options = args[2];
      if (typeof template === 'string' && values != null && typeof values === 'object') {
        return interpolatePrint(template, resolvePrintValuesContainer(values), options, format);
      }
      return invoke(...args);
    } catch (error) {
      if (
        error instanceof TypeError &&
        error.message.includes('function print') &&
        error.message.includes('expected: string') &&
        !error.message.includes('string or boolean')
      ) {
        throw new TypeError(
          error.message.replace(/\bexpected: string\b/, 'expected: string or boolean')
        );
      }
      throw error;
    }
  };
  return setFormatMetadata(wrapped, nativePrint) as PrintFn;
}

/** {@link StringOptions} for Fraction-config ConstantNode ratio output (#1586). */
export function fractionCompatConstantStringOptions(options?: StringOptions): StringOptions {
  const prior = typeof options?.handler === 'function' ? options.handler : undefined;
  return {
    ...options,
    handler: (node, opts) => {
      const chained = prior?.(node, opts);
      if (chained !== undefined) {
        return chained;
      }
      const constant = node as { isConstantNode?: boolean; value?: unknown };
      if (constant.isConstantNode && isCompatFraction(constant.value)) {
        return formatFractionRatio(constant.value);
      }
      return undefined;
    },
  };
}

type ParseableNode = { toString(options?: StringOptions): string };

/** Proxy a parsed node so `toString()` matches mathjs under Fraction config (#1586). */
export function wrapParseNodeForCompatToString<T extends ParseableNode>(
  node: T,
  numberMode: string | undefined
): T {
  if (numberMode !== 'Fraction') {
    return node;
  }
  const native = node.toString.bind(node);
  return new Proxy(node, {
    get(target, prop, receiver) {
      if (prop === 'toString') {
        return (options?: StringOptions) => native(fractionCompatConstantStringOptions(options));
      }
      const value = Reflect.get(target, prop, receiver);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  }) as T;
}
