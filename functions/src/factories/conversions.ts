import {
  factoryScope,
  type CoreComplex,
  type DenseMatrix,
  SparseMatrix,
  type BridgeMatrix,
  type CoreBigNumber,
  CoreFraction,
  isNativeSparseMatrix,
  isDenseMatrix,
  coreIsMatrix,
  typedCombinationsWithRep,
  typedCombinations,
  MAX_LOOP_ORDER,
  factory,
  type TypedBuilder,
  product,
  type FactoryFunction,
  createParse,
  coreTyped,
  createMean,
  type MathNode,
  readRadixLiteral,
  radixLiteralDecimalText,
  fractionNumDen,
  boxForScalarConversion,
  parseFractionInput,
  coreIsBigNumber,
  coreIsFraction,
  formatNumber,
  readDecimal,
} from './dependencies.js';
import { type ScalarValue } from './tiers/tier-01.js';

// ---------------------------------------------------------------------------
// Type-conversion functions (EXPANSION_PLAN W9)
// Collision-free named exports — the scope already holds the constructors.
// ---------------------------------------------------------------------------

export const complex = factoryScope.complex as {
  (re?: number | string | bigint | boolean | null | ScalarValue, im?: number): CoreComplex;
  (value: readonly unknown[]): unknown[];
  (value: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix;
  (value: unknown): CoreComplex | unknown[] | BridgeMatrix;
};
export const fraction = factoryScope.fraction as {
  (
    n: number | bigint | string | boolean | CoreBigNumber | CoreFraction,
    d?: number | bigint
  ): CoreFraction;
  (value: readonly unknown[]): unknown[];
  (value: BridgeMatrix): BridgeMatrix;
  (value: unknown): CoreFraction | unknown[] | BridgeMatrix;
};
/**
 * Convert a value to BigNumber. An Array or a Matrix converts element by element, a Unit
 * converts its value, a Fraction and a bigint convert without loss, and null gives 0.
 */
export const bignumber = factoryScope.bignumber as {
  (x?: number | string | bigint | boolean | null | CoreBigNumber | CoreFraction): CoreBigNumber;
  (value: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix;
  /** A collection (an array, a matrix, a unit) converts element by element. */
  (x: object): unknown;
};
/**
 * A dense matrix, or a sparse matrix when `format` is `'sparse'`. `datatype` sets the datatype
 * of the result (a matrix argument keeps its own when none is given); `matrix(format, datatype)`
 * is an empty matrix of that datatype.
 */
export const matrix = factoryScope.matrix as (
  data?: unknown,
  format?: string,
  datatype?: string
) => BridgeMatrix;
/**
 * A sparse matrix. The four call forms are `sparse()`, `sparse(datatype)` (an empty matrix of
 * that datatype), `sparse(data)` and `sparse(data, datatype)`. A datatype sets the datatype of
 * the result and converts the stored entries to it, as `matrix(data, 'sparse', datatype)` does.
 * A string first argument together with a datatype throws a TypeError, as in mathjs, which has
 * no `string, string` form.
 */
export function sparse(data: DenseMatrix | SparseMatrix, datatype?: undefined): SparseMatrix;
export function sparse(data?: unknown, datatype?: string): BridgeMatrix;
export function sparse(data?: unknown, datatype?: string): BridgeMatrix | SparseMatrix {
  if (typeof data === 'string') {
    if (datatype !== undefined) {
      throw new TypeError(
        'Too many arguments in function sparse (expected: 1, actual: 2): a datatype string takes no second argument'
      );
    }
    return matrix('sparse', data);
  }
  if (datatype === undefined) {
    if (isNativeSparseMatrix(data)) return data.clone();
    if (isDenseMatrix(data)) return SparseMatrix.fromDense(data);
    return (factoryScope.createSparseMatrix as (d?: unknown) => BridgeMatrix)(data);
  }
  if (data === undefined || data === null) return matrix('sparse', datatype);
  return matrix(data, 'sparse', datatype);
}
/**
 * Map a conversion over an array or a matrix, element-wise. The function returns `undefined`
 * when `x` is not an array and not a matrix. The caller then converts the scalar itself.
 */
function mapCollection(x: unknown, convert: (v: unknown) => unknown): unknown {
  if (Array.isArray(x)) return x.map((v) => convert(v));
  if (coreIsMatrix(x)) {
    return (x as { map(cb: (v: unknown) => unknown): unknown }).map((v) => convert(v));
  }
  return undefined;
}

/** Accumulate the decimal binomial coefficient in mathjs order, rounding each operation. */
function compatDecimalCombinations(n: CoreBigNumber, k: CoreBigNumber, replacement: boolean) {
  const nativeCount = replacement ? typedCombinationsWithRep : typedCombinations;
  if (
    !n.isInteger() ||
    !k.isInteger() ||
    n.isNegative() ||
    k.isNegative() ||
    (replacement ? n.isZero() : k.gt(n))
  )
    return nativeCount(n, k);
  const Decimal = n.constructor as typeof CoreBigNumber;
  // Compatibility decimals rebuild their coefficient fields on every operation.
  // The loop keeps the mathjs order and the per-step rounding on the native decimal,
  // then wraps the result once in the caller's constructor.
  const nn = readDecimal(n);
  const kk = readDecimal(k);
  const other = replacement ? nn.minus(1) : nn.minus(kk);
  const [smaller, larger] = kk.lt(other) ? [kk, other] : [other, kk];
  const iterations = larger.toNumber();
  if (smaller.isZero()) return new Decimal(1);
  if (iterations > MAX_LOOP_ORDER) return nativeCount(n, k);
  const NativeDecimal = smaller.constructor as new (value: number) => CoreBigNumber;
  let result = new NativeDecimal(1);
  for (let i = 1; i <= iterations; i++) {
    result = result.times(smaller.plus(i)).div(i);
  }
  return new Decimal(result);
}

const createSelectedCombinations = /* #__PURE__ */ factory(
  'combinations',
  ['typed'],
  ({ typed }: { typed: TypedBuilder }) =>
    typed('combinations', {
      'number, number': (n: number, k: number) => {
        if (!Number.isSafeInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) {
          return typedCombinations(n, k);
        }
        const count = Math.min(k, n - k);
        let result = 1;
        let divisor = 2;
        for (let i = 1; i <= count && Number.isFinite(result); i++) {
          result *= n - count + i;
          while (divisor <= count && result % divisor === 0) {
            result /= divisor;
            divisor++;
          }
        }
        // Any product of 171 consecutive positive integers starting at 2 overflows.
        const denominator = count - divisor >= 170 ? Infinity : product(divisor, count);
        return result / denominator;
      },
      'BigNumber, BigNumber': (n: CoreBigNumber, k: CoreBigNumber) =>
        compatDecimalCombinations(n, k, false),
    })
);

const createSelectedCombinationsWithRep = /* #__PURE__ */ factory(
  'combinationsWithRep',
  ['typed'],
  ({ typed }: { typed: TypedBuilder }) =>
    typed('combinationsWithRep', {
      'number, number': (n: number, k: number) => {
        const last = n + k - 1;
        if (
          n < 1 ||
          k < 0 ||
          !Number.isInteger(n) ||
          !Number.isInteger(k) ||
          !Number.isSafeInteger(last)
        ) {
          return typedCombinationsWithRep(n, k);
        }
        const count = Math.min(n - 1, k);
        if (count > 170) return NaN;
        return product(last - count + 1, last) / product(1, count);
      },
      'BigNumber, BigNumber': (n: CoreBigNumber, k: CoreBigNumber) =>
        compatDecimalCombinations(n, k, true),
    })
);

const createSelectedParse: FactoryFunction<ReturnType<typeof createParse>> =
  /* #__PURE__ */ factory('parse', createParse.dependencies, (deps: Record<string, unknown>) => {
    const parse = createParse(Object.assign(Object.create(deps), { compatSyntax: true }));
    const typed = deps.typed as typeof coreTyped;
    typed.addConversion(
      { from: 'string', to: 'Node', convert: (value) => parse(value as string) },
      { override: true }
    );
    return parse;
  });

const createSelectedMean = /* #__PURE__ */ factory(
  'mean',
  ['typed', 'add', 'divide'],
  (deps: Parameters<typeof createMean>[0]) =>
    createMean({ ...deps, parseNumberWithConfig: (value: string) => value })
);

const createSelectedCompile = /* #__PURE__ */ factory(
  'compile',
  ['typed', 'parse'],
  ({ typed, parse }: { typed: TypedBuilder; parse: (text: string) => MathNode }) => {
    const compile = (text: string) => parse(text).compile();
    const compileCollection = (input: unknown): unknown =>
      Array.isArray(input) || coreIsMatrix(input)
        ? mapCollection(input, compileCollection)
        : compile(input as string);
    return typed('compile', {
      string: compile,
      'Array | Matrix': compileCollection,
    });
  }
);

const createSelectedEvaluate = /* #__PURE__ */ factory(
  'evaluate',
  ['typed', 'parse'],
  ({ typed, parse }: { typed: TypedBuilder; parse: (text: string) => MathNode }) => {
    type Scope = Parameters<ReturnType<MathNode['compile']>['evaluate']>[0];
    const evaluate = (text: string, scope: Scope) => parse(text).compile().evaluate(scope);
    const evaluateCollection = (input: unknown, scope: Scope): unknown =>
      Array.isArray(input) || coreIsMatrix(input)
        ? mapCollection(input, (value) => evaluateCollection(value, scope))
        : evaluate(input as string, scope);
    return typed('evaluate', {
      string: (text: string) => evaluate(text, {}),
      'string, Map | Object': evaluate,
      'Array | Matrix': (value: unknown) => evaluateCollection(value, {}),
      'Array | Matrix, Map | Object': evaluateCollection,
    });
  }
);

/** The call forms of {@link number}. */
interface NumberFunction {
  (x?: number | string | boolean | bigint | null | CoreBigNumber | CoreFraction): number;
  (x: unknown, valuelessUnit: string): number;
  (x: readonly unknown[]): number[];
  (x: unknown, valuelessUnit?: string): unknown;
}

/**
 * Read the text of a number: `'NaN'` gives NaN, and a text that is not a number throws. A binary,
 * octal or hexadecimal text reads as the same literal does in an expression: a fraction part
 * (`'0b1.1'` is 1.5) and a word-size suffix (`'0xffi8'` is -1, two's complement) are read, and a
 * malformed one (`'0x1p3'`, `'0xffn'`, `'0x1ffi8'`) throws.
 */
function numberOfText(x: string): number {
  if (x === 'NaN') return NaN;
  const radix = readRadixLiteral(x);
  if (radix !== undefined) {
    if (!radix.ok) {
      throw new SyntaxError(
        radix.reason === 'range'
          ? `String "${x}" is out of range`
          : `String "${x}" is not a valid number`
      );
    }
    return Number(radixLiteralDecimalText(radix.literal));
  }
  const n = Number(x);
  if (Number.isNaN(n)) throw new SyntaxError(`String "${x}" is not a valid number`);
  return n;
}

/**
 * The fallback of `number`: a BigNumber or a Fraction of another library has the marker but not
 * the brand of core, and converts through its value. Any other value has no signature, so the
 * call throws the TypeError that mathjs throws.
 */
function numberOfOtherValue(x: unknown): number {
  const o = (x ?? {}) as { isBigNumber?: boolean; isFraction?: boolean; valueOf(): unknown };
  if (o.isBigNumber === true || o.isFraction === true) return Number(o.valueOf());
  const actual =
    x === undefined || x === null ? String(x) : ((x as { type?: string }).type ?? typeof x);
  throw new TypeError(
    'Unexpected type of argument in function number (expected: number or string or boolean or ' +
      `BigNumber or Fraction or Unit or Array or Matrix or null or bigint, actual: ${actual}, index: 0)`
  );
}

const numberRadices: Record<string, number> = { '0b': 2, '0o': 8, '0x': 16 };

/**
 * Read a decimal or radix mathjs number literal, including a fraction part (`0x1.8`) and an
 * optional `i{bitwidth}` suffix (two's complement), with the mathjs 15.3.0 results and error
 * messages (#2844). `@danielsimonjr/mathts-compat` reads its expression literals with it.
 *
 * @param text - The literal text.
 * @returns The number.
 */
export function selectedNumberOfText(text: string): number {
  const radixFraction = /(0[box])([0-9a-fA-F]*)\.([0-9a-fA-F]*)/.exec(text);
  if (radixFraction) {
    const [, prefix, whole, digits] = radixFraction;
    const radix = numberRadices[prefix];
    let result = parseInt(whole, radix);
    for (let index = 0; index < digits.length; index++) {
      result += parseInt(digits[index], radix) / radix ** (index + 1);
    }
    if (Number.isNaN(result)) throw new SyntaxError(`String "${text}" is not a valid number`);
    return result;
  }

  const sized = /(0[box][0-9a-fA-F]*)i([0-9]*)/.exec(text);
  if (!sized) return numberOfText(text);
  const [, literal, size] = sized;
  const value = numberOfText(literal);
  const width = Number(size);
  if (value > 2 ** width - 1) throw new SyntaxError(`String "${literal}" is out of range`);
  return value >= 2 ** (width - 1) ? value - 2 ** width : value;
}

const createSelectedNumber = /* #__PURE__ */ factory(
  'number',
  ['typed'],
  ({ typed }: { typed: TypedBuilder }) => {
    return Object.assign(
      typed('number', {
        '': () => 0,
        number: (value: number) => value,
        string: selectedNumberOfText,
        BigNumber: (value: CoreBigNumber) => value.toNumber(),
        bigint: (value: bigint) => Number(value),
        Fraction: (value: CoreFraction) => value.valueOf(),
        Unit: typed.referToSelf((self) => (value: unknown) => {
          const unit = value as { clone(): { value: unknown }; value: unknown };
          const clone = unit.clone();
          clone.value = self(unit.value);
          return clone;
        }),
        null: () => 0,
        'Unit, string | Unit': (value: { toNumber(unit: unknown): number }, unit: unknown) =>
          value.toNumber(unit),
        'Array | Matrix': typed.referToSelf(
          (self) => (value: unknown) => mapCollection(value, (entry) => self(entry))
        ),
      }),
      { fromJSON: ({ value }: { value: string }) => parseFloat(value) }
    );
  }
);

function convertUnitValue(
  convert: (value: unknown) => unknown,
  unit: { value: unknown; clone(): { value: unknown } }
): unknown {
  const copy = unit.clone();
  copy.value = convert(unit.value);
  return copy;
}

const createSelectedBignumber = /* #__PURE__ */ factory(
  'bignumber',
  ['typed', 'BigNumber'],
  ({ typed, BigNumber }: { typed: TypedBuilder; BigNumber: typeof CoreBigNumber }) =>
    typed('bignumber', {
      '': () => new BigNumber(0),
      number: (value: number) => new BigNumber(String(value)),
      string: (value: string) => new BigNumber(value),
      BigNumber: (value: CoreBigNumber) => value,
      bigint: (value: bigint) => new BigNumber(String(value)),
      Unit: typed.referToSelf(
        (self) => (value: unknown) =>
          convertUnitValue(self, value as Parameters<typeof convertUnitValue>[1])
      ),
      Fraction: (value: CoreFraction & { n?: bigint; d?: bigint; s?: bigint }) => {
        const [numerator, denominator] = fractionNumDen(value);
        return new BigNumber(String(numerator)).dividedBy(new BigNumber(String(denominator)));
      },
      null: () => new BigNumber(0),
      'Array | Matrix': typed.referToSelf(
        (self) => (value: unknown) =>
          mapCollection(boxForScalarConversion(value), (entry) => self(entry))
      ),
    })
);

const createSelectedFraction = /* #__PURE__ */ factory(
  'fraction',
  ['typed', 'Fraction'],
  ({ typed, Fraction }: { typed: TypedBuilder; Fraction: typeof CoreFraction }) => {
    const fromFractionJsNotation = (value: string | number): CoreFraction => {
      const { s, n, d } = parseFractionInput(value);
      return new Fraction(s * n, d);
    };

    return typed('fraction', {
      number: (value: number) => {
        if (!Number.isFinite(value))
          throw new Error(`${value} cannot be represented as a fraction`);
        return fromFractionJsNotation(value);
      },
      string: (value: string) => {
        try {
          return new Fraction(value);
        } catch {
          return fromFractionJsNotation(value);
        }
      },
      'number, number': (numerator: number, denominator: number) =>
        new Fraction(numerator, denominator),
      'bigint, bigint': (numerator: bigint, denominator: bigint) =>
        new Fraction(numerator, denominator),
      null: () => new Fraction(0),
      BigNumber: (value: CoreBigNumber) => new Fraction(value.toString()),
      bigint: (value: bigint) => new Fraction(value),
      Fraction: (value: CoreFraction) => value,
      Unit: typed.referToSelf(
        (self) => (value: unknown) =>
          convertUnitValue(self, value as Parameters<typeof convertUnitValue>[1])
      ),
      Object: (value: {
        n?: bigint | number | string;
        d?: bigint | number | string;
        s?: number | bigint;
      }) => {
        if (value.n === undefined || value.d === undefined) throw new Error('Invalid argument');
        const numerator = value.s !== undefined && value.s < 0 ? -BigInt(value.n) : value.n;
        return new Fraction(numerator, value.d);
      },
      any: (value: unknown) => {
        if ((value as { isBigNumber?: boolean } | null)?.isBigNumber === true) {
          return new Fraction(String(value));
        }
        throw new TypeError('Invalid argument');
      },
      'Array | Matrix': typed.referToSelf(
        (self) => (value: unknown) =>
          mapCollection(boxForScalarConversion(value), (entry) => self(entry))
      ),
    });
  }
);

const createSelectedComplex = /* #__PURE__ */ factory(
  'complex',
  ['typed', 'Complex'],
  ({ typed, Complex }: { typed: TypedBuilder; Complex: typeof CoreComplex }) => {
    return typed('complex', {
      '': () => Complex.ZERO,
      number: (value: number) => new Complex(value, 0),
      'number, number': (re: number, im: number) => new Complex(re, im),
      'BigNumber, BigNumber': (re: CoreBigNumber, im: CoreBigNumber) =>
        new Complex(re.toNumber(), im.toNumber()),
      Fraction: (value: CoreFraction) => new Complex(value.valueOf(), 0),
      Complex: (value: CoreComplex) => new Complex(value.re, value.im),
      string: (value: string) => {
        const result = Complex.parse(value);
        return new Complex(result.re, result.im);
      },
      null: () => new Complex(0, 0),
      Object: (value: Record<string, number>) => {
        if ('re' in value && 'im' in value) return new Complex(value.re, value.im);
        const polar = 'r' in value && 'phi' in value;
        if (!polar && !('abs' in value && 'arg' in value)) {
          throw new Error(
            'Expected object with properties (re and im) or (r and phi) or (abs and arg)'
          );
        }
        const result = polar
          ? Complex.fromPolar(value.r, value.phi)
          : Complex.fromPolar(value.abs, value.arg);
        return new Complex(result.re, result.im);
      },
      'Array | Matrix': typed.referToSelf(
        (self) => (value: unknown) =>
          mapCollection(boxForScalarConversion(value), (entry) => self(entry))
      ),
    });
  }
);

const numberBuilder = coreTyped as TypedBuilder;

/** The signatures of `number` with one argument, each also with `undefined` as the second. */
function numberSignatures(): Record<string, unknown> {
  const oneArgument: Record<string, unknown> = {
    number: (x: number) => x,
    string: numberOfText,
    'boolean | bigint': (x: boolean | bigint) => Number(x),
    null: () => 0,
    'BigNumber | Fraction': (x: CoreBigNumber | CoreFraction) => Number(x.valueOf()),
    // mathjs gives the same unit and converts its value to a number.
    Unit: numberBuilder.referToSelf((self) => (x: unknown) => {
      const clone = (x as { clone(): { value: unknown } }).clone();
      clone.value = self((x as { value: unknown }).value);
      return clone;
    }),
    'Array | Matrix': numberBuilder.referToSelf(
      (self) => (x: unknown) => mapCollection(x, (v) => self(v))
    ),
    any: numberOfOtherValue,
  };
  const signatures: Record<string, unknown> = { '': () => 0, ...oneArgument };
  for (const [types, implementation] of Object.entries(oneArgument)) {
    signatures[`${types}, undefined`] = implementation;
  }
  // A unit and a collection of units read their number in a named unit.
  signatures['Unit, string | Unit'] = numberBuilder.referToSelf(
    (self) => (x: unknown, valuelessUnit: unknown) =>
      self((x as { toNumeric(u: unknown): unknown }).toNumeric(valuelessUnit))
  );
  signatures['Array | Matrix, string | Unit'] = numberBuilder.referToSelf(
    (self) => (x: unknown, valuelessUnit: unknown) =>
      mapCollection(x, (v) => self(v, valuelessUnit))
  );
  return signatures;
}

/**
 * Convert a value to a number, as mathjs `number` does. A string that is not a number throws
 * (`'NaN'` gives NaN). A unit with a valueless unit gives its value in that unit. A unit alone
 * gives the same unit with a number value. An array or a matrix converts element-wise.
 *
 * The function is a typed-function, as in mathjs. The callback adapters of `map`, `forEach`,
 * `filter`, the Matrix methods and `evaluate` read its signatures, so `map(x, number)` passes the
 * value alone. With a plain function whose second parameter is optional, the adapters passed the
 * index as the unit (#1160). `number(undefined)`, `number({})` and `number(complex)` throw a
 * TypeError, as in mathjs.
 */
export const number = numberBuilder('number', numberSignatures()) as NumberFunction;

/** `string` of an array keeps its shape: `string([1, [2]])` is `['1', ['2']]` in both runtimes. */
export type StringResult<T> = T extends readonly unknown[]
  ? { -readonly [K in keyof T]: StringResult<T[K]> }
  : string;

/** Convert a value to a string, as mathjs `string` does. An array or a matrix converts element-wise. */
export function string(x: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix;
export function string(x: readonly (readonly (readonly unknown[])[])[]): string[][][];
export function string(x: readonly (readonly unknown[])[]): string[][];
export function string<T extends readonly unknown[]>(x: T): StringResult<T>;
export function string(x?: unknown): string;
export function string(x?: unknown): unknown {
  if (x === undefined) return '';
  const mapped = mapCollection(boxForScalarConversion(x), (v) => string(v));
  if (mapped !== undefined) return mapped;
  return String(x);
}

/**
 * Convert a value to a boolean, as mathjs `boolean` does. The strings `'true'` and `'false'`
 * (any case) give the matching value. Another string must be a number. Otherwise, the call throws. A zero
 * BigNumber, Fraction or bigint is false. An array or a matrix converts element-wise.
 */
export function boolean(x: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix;
export function boolean(x: readonly (readonly (readonly unknown[])[])[]): boolean[][][];
export function boolean(x: readonly (readonly unknown[])[]): boolean[][];
export function boolean(x: readonly unknown[]): boolean[];
export function boolean(x?: unknown): boolean;
export function boolean(x?: unknown): unknown {
  if (x === undefined || x === null) return false;
  const mapped = mapCollection(boxForScalarConversion(x), (v) => boolean(v));
  if (mapped !== undefined) return mapped;
  if (typeof x === 'string') {
    const lower = x.toLowerCase();
    if (lower === 'true') return true;
    if (lower === 'false') return false;
    const n = x === '' ? NaN : Number(x);
    if (Number.isNaN(n)) throw new Error(`Cannot convert "${x}" to a boolean`);
    return n !== 0;
  }
  if (coreIsBigNumber(x)) return !x.isZero();
  if (coreIsFraction(x)) return x.numerator !== 0n;
  if (typeof x === 'bigint') return x !== 0n;
  return Boolean(x);
}
/** Round n/d to the nearest integer, half away from zero (mathjs `bigint` rounding). */
const roundRatio = (n: bigint, d: bigint): bigint => {
  const neg = n < 0n !== d < 0n;
  const an = n < 0n ? -n : n;
  const ad = d < 0n ? -d : d;
  const q = (2n * an + ad) / (2n * ad);
  return neg ? -q : q;
};

/** An array of bigints, nested to the depth of the converted array. */
type BigintArray = bigint[] | BigintArray[];

/** A matrix of bigints, as `bigint` returns for a matrix input. */
interface BigintMatrix extends BridgeMatrix {
  toArray(): BigintArray;
  valueOf(): BigintArray;
  clone(): BigintMatrix;
}

/**
 * Convert a value to a bigint. A non-integer rounds to the nearest integer, half away from
 * zero, as mathjs does. A BigNumber and a Fraction convert exactly, with no float step.
 * An array or a matrix converts element-wise.
 */
export function bigint(x: DenseMatrix | SparseMatrix | BridgeMatrix): BigintMatrix;
export function bigint(
  x?: number | string | boolean | bigint | null | CoreBigNumber | CoreFraction
): bigint;
export function bigint(x: readonly unknown[]): BigintArray;
export function bigint(x: unknown): unknown;
export function bigint(x?: unknown): unknown {
  if (x === undefined || x === null) return 0n;
  const mapped = mapCollection(boxForScalarConversion(x), (v) => bigint(v));
  if (mapped !== undefined) return mapped;
  if (coreIsFraction(x)) {
    const [numerator, denominator] = fractionNumDen(x);
    return roundRatio(numerator, denominator);
  }
  if (coreIsBigNumber(x)) {
    // BigNumber.toString() is plain decimal text (no exponent), which Fraction.parse reads exactly.
    const f = CoreFraction.parse(x.toString());
    return roundRatio(f.numerator, f.denominator);
  }
  if (typeof x === 'number' && Number.isFinite(x) && !Number.isInteger(x)) {
    return BigInt(Math.sign(x) * Math.round(Math.abs(x)));
  }
  return BigInt(x as never);
}

const createSelectedBigint = /* #__PURE__ */ factory(
  'bigint',
  ['typed'],
  ({ typed }: { typed: TypedBuilder }) =>
    Object.assign(
      typed('bigint', {
        '': () => 0n,
        'bigint | number | BigNumber | Fraction | string | boolean | null': bigint,
        'Array | Matrix': typed.referToSelf(
          (self) => (value) => mapCollection(boxForScalarConversion(value), (v) => self(v))
        ),
      }),
      { fromJSON: ({ value }: { value: string }) => BigInt(value) }
    )
);

const createSelectedBoolean = /* #__PURE__ */ factory(
  'boolean',
  ['typed'],
  ({ typed }: { typed: TypedBuilder }) =>
    typed('boolean', {
      '': () => false,
      'boolean | number | null | BigNumber | string': boolean,
      'Array | Matrix': typed.referToSelf(
        (self) => (value) => mapCollection(boxForScalarConversion(value), (v) => self(v))
      ),
    })
);

const createSelectedString = /* #__PURE__ */ factory(
  'string',
  ['typed'],
  ({ typed }: { typed: TypedBuilder }) =>
    typed('string', {
      '': () => '',
      number: formatNumber,
      'null | boolean | string': String,
      'Array | Matrix': typed.referToSelf(
        (self) => (value) => mapCollection(boxForScalarConversion(value), (v) => self(v))
      ),
      any: (value: unknown) => {
        if (!coreIsBigNumber(value)) return String(value);
        return value.e <= -7 || value.e >= 21 ? value.toExponential() : value.toFixed();
      },
    })
);

export {
  createSelectedMean,
  createSelectedNumber,
  createSelectedBignumber,
  createSelectedFraction,
  createSelectedComplex,
  createSelectedParse,
  createSelectedCompile,
  createSelectedEvaluate,
  createSelectedCombinations,
  createSelectedCombinationsWithRep,
  createSelectedString,
  createSelectedBoolean,
  createSelectedBigint,
};
