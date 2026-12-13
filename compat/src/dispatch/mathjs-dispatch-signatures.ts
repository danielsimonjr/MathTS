/**
 * The signature tables of mathjs 15.3.0, where a factory of the functions package
 * defines another table (#1787).
 *
 * A factory of the functions package may accept more than mathjs does (`sqrt` of a
 * bigint or a Fraction), list its signatures in another order, implement a signature
 * with a method that only the native Fraction class has, or compute a result more
 * accurately than mathjs does. The table of a typed function decides which calls it
 * accepts and what its errors list, so compat edits the table before the function is
 * built: it drops the signatures that mathjs does not have, restores the mathjs
 * order, and replaces the implementations whose result differs from mathjs.
 */
import {
  BigNumber as NativeBigNumber,
  Complex,
  isBigNumber,
  isMatrix,
} from '@danielsimonjr/mathts-core';
import { reshape as reshapeArray } from '@danielsimonjr/mathts-core/internal';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { tryDecimalJsBinary } from '../parity/mathjs-parity-1787-arithmetic.js';
import { compatComplexPow } from '../complex/mathjs-compat-pow.js';
import { isBigNumberLike } from '../parity/mathjs-parity-g02.js';
import { complexJsLog } from '../complex/complex-js-inverse-hyperbolic.js';
import { complexJsDivide } from '../complex/mathjs-complex.js';
import { withMathjsErrors } from '../errors/error-mapping.js';

/** What an implementation of {@link SignatureEdit.replace} can reach. */
export interface SignatureContext {
  /** A function of the bundle, resolved at call time. */
  call(name: string, ...args: unknown[]): unknown;
  /** Read a dependency for an implementation that calls it without a receiver. */
  resolve(name: string): unknown;
  /** A class of the instance (`Fraction`, `BigNumber`, ...). */
  construct(name: string, ...args: unknown[]): unknown;
  /** A field of the live config of the instance. */
  config(key: string): unknown;
}

function complexLog10(context: SignatureContext, re: number, im: number): unknown {
  const logarithm = complexJsLog(re, im);
  const result = complexJsDivide(logarithm, { re: Math.LN10, im: 0 });
  return context.construct('Complex', result.re, result.im);
}

type Implementation = (...args: never[]) => unknown;

/**
 * Builds the implementation of one signature. `original` is the implementation of
 * the functions factory, for a replacement that only adds a check before it.
 */
type Replacement = (context: SignatureContext, original: unknown) => Implementation;

function rejectBigIntRest(name: string): Replacement {
  return (_context, original) =>
    (values: unknown): unknown => {
      if (Array.isArray(values) && values.some((value) => typeof value === 'bigint')) {
        throw new Error(`Parameters in function ${name} must be positive integers`);
      }
      return (original as (values: unknown) => unknown)(values);
    };
}

/** The edit of one signature table. */
interface SignatureEdit {
  /** Signatures that mathjs 15.3.0 does not define. */
  drop?: readonly string[];
  /** Rename a native signature while retaining its implementation. */
  rename?: Readonly<Record<string, string>>;
  /** The signatures in mathjs order; a signature that is not listed keeps its place after them. */
  order?: readonly string[];
  /** Implementations for the classes and the numeric conventions of a mathjs instance. */
  replace?: Readonly<Record<string, Replacement>>;
}

/** A Fraction of fraction.js, as mathjs 15.3.0 uses it. */
interface MathjsFractionLike {
  s: bigint;
  n: bigint;
  d: bigint;
  ceil(places?: number): MathjsFractionLike;
  floor(places?: number): MathjsFractionLike;
  pow(exponent: MathjsFractionLike): MathjsFractionLike | null;
  valueOf(): number;
}

/** The decimal methods that the replacements call. */
interface DecimalLike {
  isNegative(): boolean;
  isInteger(): boolean;
  toNumber(): number;
}

interface MatrixLike {
  size(): number[];
  toArray(): unknown[];
  valueOf(): unknown;
}

/**
 * Run a computation of the native decimal class at a given precision. The methods
 * are called on the native prototype, because a method of the BigNumber class of an
 * instance applies the precision of that instance again.
 */
function atPrecision<T>(precision: number, run: () => T): T {
  const previous = NativeBigNumber.precision;
  if (previous === precision) return run();
  NativeBigNumber.config({ precision });
  try {
    return run();
  } finally {
    NativeBigNumber.config({ precision: previous });
  }
}

const nativeDecimal = NativeBigNumber.prototype;

/**
 * `ceil(x, n)` and `floor(x, n)` of two BigNumbers. mathjs 15.3.0 computes the
 * shift `10^n` with a decimal.js constant of the default precision, 20 digits,
 * whatever the precision of the instance is.
 */
function shiftedRounding(name: 'ceil' | 'floor'): Replacement {
  return (context) => (x: NativeBigNumber, n: NativeBigNumber) => {
    const shift = atPrecision(20, () => nativeDecimal.pow.call(new NativeBigNumber(10), n));
    const rounded = context.call(name, x.mul(shift)) as NativeBigNumber;
    return rounded.div(shift);
  };
}

/** mathjs 15.3.0 `nthRoot` of two BigNumbers (`_bigNthRoot`). */
const bigNthRoot: Replacement = (context) => (a: NativeBigNumber, rootArg: NativeBigNumber) => {
  const precision = NativeBigNumber.precision;
  let root = rootArg;
  const inverse = root.isNegative();
  if (inverse) root = root.neg();
  if (root.isZero()) throw new Error('Root must be non-zero');
  if (a.isNegative() && !nativeDecimal.mod.call(root.abs(), 2).equals(1)) {
    throw new Error('Root must be odd when a is negative.');
  }
  if (a.isZero()) return inverse ? context.construct('BigNumber', Infinity) : 0;
  if (!a.isFinite()) return inverse ? context.construct('BigNumber', 0) : a;
  // decimal.js computes with the precision of the class of the receiver: the two
  // divisions have a receiver of precision + 2, the power has the receiver `a`.
  const one = new NativeBigNumber(1);
  const exponent = atPrecision(precision + 2, () => nativeDecimal.div.call(one, root));
  let x = atPrecision(precision, () => nativeDecimal.pow.call(nativeDecimal.abs.call(a), exponent));
  if (a.isNegative()) x = x.neg();
  const result = inverse ? atPrecision(precision + 2, () => nativeDecimal.div.call(one, x)) : x;
  return context.construct('BigNumber', result.toPrecision(precision));
};

/** mathjs 15.3.0 `hypot` of a list of values (`_hypot`). */
function mathjsHypot(context: SignatureContext, args: unknown[]): unknown {
  let result: unknown = 0;
  let largest: unknown = 0;
  for (const arg of args) {
    if (typeof arg === 'object' && arg !== null && Reflect.get(arg, 'isComplex') === true) {
      throw new TypeError('Unexpected type of argument to hypot');
    }
    const value = context.call('abs', arg);
    // mathjs tests the result for truthiness: for an Array operand it is an Array.
    if (context.call('smaller', largest, value)) {
      const ratio = context.call('divideScalar', largest, value);
      result = context.call('multiplyScalar', result, context.call('multiplyScalar', ratio, ratio));
      result = context.call('addScalar', result, 1);
      largest = value;
    } else if (context.call('isPositive', value)) {
      const ratio = context.call('divideScalar', value, largest);
      result = context.call('addScalar', result, context.call('multiplyScalar', ratio, ratio));
    } else {
      result = context.call('addScalar', result, value);
    }
  }
  return context.call('multiplyScalar', largest, context.call('sqrt', result));
}

function isNonFiniteNumber(value: unknown): boolean {
  if (typeof value === 'number') return !Number.isFinite(value);
  return value instanceof NativeBigNumber && !value.isFinite();
}

const hypotOf: Replacement = (context) => (args: unknown[]) => mathjsHypot(context, args);

/**
 * `x + y` and `x - y` of two BigNumbers. A decimal of the decimal.js package that the
 * caller constructed is no BigNumber of the instance; mathjs calls its `plus` or
 * `minus` method, which converts the other operand.
 */
function decimalJsScalar(op: 'add' | 'sub'): Replacement {
  return (_context, original) => (x: unknown, y: unknown) => {
    const foreign = isBigNumberLike(x) || isBigNumberLike(y) ? tryDecimalJsBinary(op, x, y) : null;
    return foreign !== null ? foreign : (original as (a: unknown, b: unknown) => unknown)(x, y);
  };
}

function flattenDeep(value: unknown, out: unknown[] = []): unknown[] {
  if (Array.isArray(value)) {
    for (const entry of value) flattenDeep(entry, out);
  } else {
    out.push(value);
  }
  return out;
}

function isOneDimensional(array: unknown[]): boolean {
  return !array.some((entry) => Array.isArray(entry));
}

/**
 * `norm` of a vector for a numeric `p`, as mathjs 15.3.0 computes it: the sum of
 * `abs(x)^p` raised to `1/p`, without the scaling of the native kernel. Any other
 * operand goes to the implementation of the functions factory.
 */
function vectorNormOr(fromArray: boolean): Replacement {
  return (context, original) =>
    (x: unknown, ...rest: unknown[]) => {
      const matrix = (fromArray ? context.call('matrix', x) : x) as MatrixLike;
      const p = rest.length === 0 || rest[0] === 'fro' ? 2 : rest[0];
      if (
        matrix.size().length === 1 &&
        typeof p === 'number' &&
        !Number.isNaN(p) &&
        Number.isFinite(p) &&
        // A non-finite entry keeps the IEEE 754 rule of compat (#1259), for norm.
        !matrix.toArray().some(isNonFiniteNumber)
      ) {
        if (p === 0) return Number.POSITIVE_INFINITY;
        let sum: unknown = 0;
        (
          matrix as unknown as {
            forEach(callback: (value: unknown) => void, skipZeros: boolean): void;
          }
        ).forEach((value) => {
          sum = context.call('add', context.call('pow', context.call('abs', value), p), sum);
        }, true);
        return context.call('pow', sum, 1 / p);
      }
      return (original as (...args: unknown[]) => unknown)(x, ...rest);
    };
}

const SHIFT_ORDER: readonly string[] = [
  'number,number',
  'BigNumber,BigNumber',
  'bigint,bigint',
  'SparseMatrix,number',
  'SparseMatrix,BigNumber',
  'DenseMatrix,number',
  'DenseMatrix,BigNumber',
  'Array,number',
  'Array,BigNumber',
  'number,SparseMatrix',
  'BigNumber,SparseMatrix',
  'number,DenseMatrix',
  'BigNumber,DenseMatrix',
  'number,Array',
  'BigNumber,Array',
  'DenseMatrix,DenseMatrix',
  'Array,Array',
  'Array,DenseMatrix',
  'DenseMatrix,Array',
  'SparseMatrix,SparseMatrix',
  'DenseMatrix,SparseMatrix',
  'Array,SparseMatrix',
  'SparseMatrix,DenseMatrix',
  'SparseMatrix,Array',
];

const projectSignatureErrors: Replacement = (_context, implementation) =>
  withMathjsErrors(implementation as Implementation);

type ExactReshape = (context: SignatureContext, value: unknown, sizes: unknown[]) => unknown;

function withExactReshapeDimensions(exact: ExactReshape): Replacement {
  return (context, original) =>
    withMathjsErrors((value: unknown, sizes: unknown[]) =>
      sizes.some((dim) => (isBigNumber(dim) || isBigNumberLike(dim)) && String(dim) === '-1')
        ? exact(context, value, sizes)
        : (original as (value: unknown, sizes: unknown[]) => unknown)(value, sizes)
    );
}

const reshapeArrayWithExactDimensions = withExactReshapeDimensions((context, value, sizes) => {
  const isInteger = context.resolve('isInteger') as (value: unknown) => boolean;
  sizes.forEach((size) => {
    if (!isInteger(size)) throw new TypeError('Invalid size for dimension: ' + (size as number));
  });
  return reshapeArray(value as unknown[], sizes as number[]);
});

const reshapeMatrixWithExactDimensions = withExactReshapeDimensions((_context, value, sizes) =>
  (value as { reshape(sizes: unknown[], copy: boolean): unknown }).reshape(sizes, true)
);

function isEmptyStatisticsArray(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  for (const item of value) {
    if (!isEmptyStatisticsArray(item)) return false;
  }
  return true;
}

function isStatisticsMatrix(value: unknown): value is MatrixLike {
  // Selected compatibility matrices need not expose the native rows/cols fields.
  return isMatrix(value) || factory_compatBridge.checks.isMatrix(value);
}

/** Detect an empty collection in a compatibility statistics signature. */
export function isEmptyStatisticsInput(value: unknown): boolean {
  return isEmptyStatisticsArray(value) || (isStatisticsMatrix(value) && value.size().includes(0));
}

const adaptMadSignature: Replacement = (_context, implementation) => (value: unknown) => {
  let result: unknown;
  try {
    result = (implementation as (input: unknown) => unknown)(value);
  } catch (error) {
    if (error instanceof SyntaxError) {
      const match = /^String "([\s\S]*)" is not a valid number$/.exec(error.message);
      const entries = isStatisticsMatrix(value) ? value.valueOf() : value;
      if (match && flattenDeep(entries).length > 1) {
        throw new Error(`Cannot convert "${match[1]}" to a number`);
      }
    }
    if (
      error instanceof TypeError &&
      error.cause instanceof TypeError &&
      error.cause.message.includes('median')
    ) {
      throw new TypeError(error.message);
    }
    throw error;
  }
  if (Number.isNaN(result) && isEmptyStatisticsInput(value)) {
    throw new Error('Cannot calculate median absolute deviation (mad) of an empty array');
  }
  return result;
};

const SIGNATURE_EDITS: Readonly<Record<string, SignatureEdit>> = {
  reshape: {
    replace: {
      'Array,Array': reshapeArrayWithExactDimensions,
      'Matrix,Array': reshapeMatrixWithExactDimensions,
    },
  },
  identity: {
    drop: [
      'bigint',
      'bigint,string',
      'number,bigint',
      'bigint,number',
      'bigint,bigint',
      'bigint,BigNumber',
      'BigNumber,bigint',
      'number,bigint,string',
      'bigint,number,string',
      'bigint,bigint,string',
      'bigint,BigNumber,string',
      'BigNumber,bigint,string',
    ],
  },
  ones: {
    rename: { '...number|bigint|BigNumber|string': '...number|BigNumber|string' },
    replace: {
      '...number|bigint|BigNumber|string': rejectBigIntRest('ones'),
    },
  },
  format: { drop: ['any,bigint'] },
  gamma: { drop: ['bigint'] },
  matrix: {
    replace: {
      Array: projectSignatureErrors,
      'Array,string': projectSignatureErrors,
      'Array,string,string': projectSignatureErrors,
    },
  },
  subset: {
    replace: {
      'Matrix,Index': projectSignatureErrors,
      'Matrix,Index,any,any': projectSignatureErrors,
      'Object,Index': projectSignatureErrors,
      'Object,Index,any': projectSignatureErrors,
      'string,Index': projectSignatureErrors,
      'string,Index,string': projectSignatureErrors,
      'string,Index,string,string': projectSignatureErrors,
    },
  },
  lgamma: { drop: ['bigint'] },
  zeta: { drop: ['bigint'] },
  dot: {
    drop: [
      'SparseMatrix,Array',
      'SparseMatrix,DenseMatrix',
      'Array,SparseMatrix',
      'DenseMatrix,SparseMatrix',
    ],
  },
  zeros: {
    rename: { '...number|bigint|BigNumber|string': '...number|BigNumber|string' },
    replace: {
      '...number|bigint|BigNumber|string': rejectBigIntRest('zeros'),
    },
  },
  quantileSeq: {
    drop: [
      'Array,bigint',
      'Matrix,bigint',
      'Array,bigint,number',
      'Matrix,bigint,number',
      'Array,bigint,boolean',
      'Matrix,bigint,boolean',
      'Array,bigint,boolean,number',
      'Matrix,bigint,boolean,number',
    ],
  },
  sum: { drop: ['string'] },
  prod: {
    drop: ['string'],
    replace: Object.fromEntries(
      ['Array,number', 'Array,BigNumber', 'Matrix,number', 'Matrix,BigNumber'].map((signature) => [
        signature,
        () => () => {
          throw new Error('prod(A, dim) is not yet supported');
        },
      ])
    ),
  },
  mad: {
    replace: { Array: adaptMadSignature, Matrix: adaptMadSignature, '...': adaptMadSignature },
  },
  factorial: {
    drop: ['bigint'],
    replace: { number: projectSignatureErrors, BigNumber: projectSignatureErrors },
  },
  sqrt: { drop: ['bigint', 'Fraction'] },
  cbrt: { drop: ['number,boolean'] },
  fraction: { drop: ['any'] },
  unaryMinus: { drop: ['boolean'] },
  multiply: {
    order: [
      'number,number',
      'Complex,Complex',
      'BigNumber,BigNumber',
      'bigint,bigint',
      'Fraction,Fraction',
      'number,Unit',
      'Fraction,Unit',
      'BigNumber,Unit',
      'Complex,Unit',
      'Unit,number',
      'Unit,Fraction',
      'Unit,BigNumber',
      'Unit,Complex',
      'Unit,Unit',
      'Array,Array',
      'Matrix,Matrix',
      'Matrix,Array',
      'Array,Matrix',
      'SparseMatrix,any',
      'DenseMatrix,any',
      'any,SparseMatrix',
      'any,DenseMatrix',
      'Array,any',
      'any,Array',
      'any,any',
      'any,any,...any',
    ],
  },
  multinomial: { order: ['...number|BigNumber|bigint|Fraction', 'Array', 'Matrix'] },
  stirlingS2: {
    order: [
      'number,number',
      'number,BigNumber',
      'number,bigint',
      'BigNumber,number',
      'BigNumber,BigNumber',
      'BigNumber,bigint',
      'bigint,number',
      'bigint,BigNumber',
      'bigint,bigint',
    ],
  },
  leftShift: { order: SHIFT_ORDER },
  rightArithShift: { order: SHIFT_ORDER },
  rightLogShift: { order: SHIFT_ORDER },
  fix: {
    replace: {
      Fraction: () => (x: MathjsFractionLike) => (x.s < 0n ? x.ceil() : x.floor()),
      'Fraction,number': (context) => (x: MathjsFractionLike, n: unknown) =>
        context.call(x.s < 0n ? 'ceil' : 'floor', x, n),
      'Fraction,BigNumber': (context) => (x: MathjsFractionLike, n: unknown) =>
        context.call(x.s < 0n ? 'ceil' : 'floor', x, n),
    },
  },
  sign: {
    replace: {
      Fraction: (context) => (x: MathjsFractionLike) =>
        context.construct('Fraction', x.n === 0n ? 0 : x.s),
    },
  },
  ceil: { replace: { 'BigNumber,BigNumber': shiftedRounding('ceil') } },
  floor: { replace: { 'BigNumber,BigNumber': shiftedRounding('floor') } },
  round: {
    replace: {
      // decimal.js `toDecimalPlaces` rejects a negative number of decimals.
      'BigNumber,BigNumber': (_context, original) => (x: unknown, n: DecimalLike) => {
        if (n.isInteger() && n.isNegative()) {
          throw new Error(`[DecimalError] Invalid argument: ${n.toNumber()}`);
        }
        return (original as (a: unknown, b: unknown) => unknown)(x, n);
      },
    },
  },
  log10: {
    replace: {
      number: (context, original) => (x: number) =>
        x >= 0 || context.config('predictable') === true
          ? (original as (value: number) => unknown)(x)
          : complexLog10(context, x, 0),
      BigNumber: (context, original) => (x: DecimalLike) =>
        !x.isNegative() || context.config('predictable') === true
          ? (original as (value: DecimalLike) => unknown)(x)
          : complexLog10(context, x.toNumber(), 0),
      Complex: (context) => (x: Complex) => complexLog10(context, x.re, x.im),
    },
  },
  nthRoot: {
    replace: {
      BigNumber: (context, original) => {
        const root = bigNthRoot(context, original) as (a: unknown, b: unknown) => unknown;
        return (x: unknown) => root(x, new NativeBigNumber(2));
      },
      'BigNumber,BigNumber': bigNthRoot,
    },
  },
  hypot: {
    replace: {
      '...number|BigNumber': hypotOf,
      Array: hypotOf,
      Matrix: (context) => (matrix: MatrixLike) =>
        mathjsHypot(context, flattenDeep(matrix.toArray())),
    },
  },
  pow: {
    replace: {
      'number,number': (context, original) => (base: number, exponent: number) => {
        if (
          base === -Infinity &&
          Number.isFinite(exponent) &&
          !Number.isInteger(exponent) &&
          context.config('predictable') !== true
        ) {
          const result = compatComplexPow(new Complex(base, 0), new Complex(exponent, 0));
          return context.construct('Complex', result.re, result.im);
        }
        return (original as (base: number, exponent: number) => unknown)(base, exponent);
      },
      // fraction.js `pow` gives null for an irrational result.
      'Fraction,Fraction': (context) => (x: MathjsFractionLike, y: MathjsFractionLike) => {
        const result = x.pow(y);
        if (result != null) return result;
        if (context.config('predictable') === true) {
          throw new Error('Result of pow is non-rational and cannot be expressed as a fraction');
        }
        return context.call('pow', x.valueOf(), y.valueOf());
      },
    },
  },
  addScalar: { replace: { 'BigNumber,BigNumber': decimalJsScalar('add') } },
  subtractScalar: { replace: { 'BigNumber,BigNumber': decimalJsScalar('sub') } },
  gcd: {
    replace: {
      // mathjs passes the message to ArgumentsError, whose first parameter is the function name.
      Array: (context) => (array: unknown[]) => {
        const first = array[0];
        if (array.length === 1 && Array.isArray(first) && isOneDimensional(first)) {
          return context.call('gcd', ...first);
        }
        if (isOneDimensional(array)) return context.call('gcd', ...array);
        throw context.construct('ArgumentsError', 'gcd() supports only 1d matrices!');
      },
    },
  },
  norm: {
    replace: {
      Array: vectorNormOr(true),
      Matrix: vectorNormOr(false),
      'Array,number': vectorNormOr(true),
      'Array,string': vectorNormOr(true),
      'Matrix,number': vectorNormOr(false),
      'Matrix,string': vectorNormOr(false),
    },
  },
  unaryPlus: {
    replace: {
      // decimal.js reports a string that is no number with its own error.
      string: (_context, original) => (x: string) => {
        try {
          return (original as (value: string) => unknown)(x);
        } catch (error) {
          if (error instanceof SyntaxError && error.message.startsWith('BigNumber cannot parse')) {
            throw new Error(`[DecimalError] Invalid argument: ${x}`);
          }
          throw error;
        }
      },
    },
  },
};

/** One signature with its implementation. */
type Entry = [signature: string, implementation: unknown];

/** `'A | B, C'` as its signatures of single types: `A,C` and `B,C`. */
function atomicSignatures(signature: string): string[] {
  const params = signature.split(',').map((param) => param.trim());
  let combos: string[][] = [[]];
  for (const param of params) {
    if (param.startsWith('...')) {
      // A rest parameter keeps its union: typed-function does not split it.
      const rest = param.replace(/\s+/g, '');
      combos = combos.map((combo) => [...combo, rest]);
      continue;
    }
    const types = param.split('|').map((type) => type.trim());
    combos = combos.flatMap((combo) => types.map((type) => [...combo, type]));
  }
  return combos.map((combo) => combo.join(','));
}

/**
 * The signatures that one argument of a `typed` call contributes: a map of
 * signatures, or a typed function, whose signatures `typed` merges.
 */
function signatureMapOf(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null) return value as Record<string, unknown>;
  if (typeof value === 'function') {
    const signatures = (value as { signatures?: unknown }).signatures;
    if (typeof signatures === 'object' && signatures !== null) {
      return signatures as Record<string, unknown>;
    }
  }
  return undefined;
}

/**
 * The arguments of a `typed(name, ...signatureMaps)` call, with the table of the
 * function edited to the table of mathjs 15.3.0. A function without an edit keeps
 * its arguments.
 *
 * @param args - The arguments of the `typed` call.
 * @param context - What a replaced implementation can reach.
 * @returns The arguments to pass on.
 */
export function editSignatureTable(args: unknown[], context: SignatureContext): unknown[] {
  const name = args[0];
  if (typeof name !== 'string' || !Object.hasOwn(SIGNATURE_EDITS, name)) return args;
  const maps: Record<string, unknown>[] = [];
  for (const arg of args.slice(1)) {
    const map = signatureMapOf(arg);
    if (!map) return args;
    maps.push(map);
  }
  const edit = SIGNATURE_EDITS[name];

  let entries: Entry[] = [];
  const seen = new Set<string>();
  for (const map of maps) {
    for (const [signature, implementation] of Object.entries(map)) {
      for (const atomic of atomicSignatures(signature)) {
        if (seen.has(atomic)) continue;
        seen.add(atomic);
        entries.push([atomic, implementation]);
      }
    }
  }

  if (name === 'rightLogShift') {
    // MathJS binds number and BigNumber to the same collection implementation.
    // Recursive scalar calls handle the unsupported BigNumber shift count.
    const callbacks = new Map(entries);
    entries = entries.map(([signature, implementation]) => [
      signature,
      callbacks.get(signature.replace('BigNumber', 'number')) ?? implementation,
    ]);
  }
  if (edit.drop) {
    const drop = new Set(edit.drop);
    entries = entries.filter(([signature]) => !drop.has(signature));
  }
  const { rename, replace } = edit;
  if (rename || replace) {
    entries = entries.map(([signature, implementation]) => [
      rename?.[signature] ?? signature,
      replace && Object.hasOwn(replace, signature)
        ? replace[signature](context, implementation)
        : implementation,
    ]);
  }
  const order = edit.order;
  if (order) {
    const position = new Map(order.map((signature, index) => [signature, index]));
    const rank = (signature: string): number => position.get(signature) ?? order.length;
    entries = entries
      .map((entry, index) => ({ entry, index }))
      .sort((a, b) => rank(a.entry[0]) - rank(b.entry[0]) || a.index - b.index)
      .map(({ entry }) => entry);
  }
  return [name, Object.fromEntries(entries)];
}
