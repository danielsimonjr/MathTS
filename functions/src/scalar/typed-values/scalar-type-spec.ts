/**
 * Element types other than `number` for scalar trees (PySR `TypeSpec`), with complex
 * numbers built in.
 *
 * @packageDocumentation
 */

import { Complex, type SeededRng } from '@danielsimonjr/mathts-core';
import {
  getScalarOperator,
  scalarSymbols,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { roundToPrecision, type ScalarPrecision } from '../tape-engine/scalar-precision.js';

/** The operations of one element type. */
export interface ScalarTypeDefinition<T> {
  readonly name: string;
  /** The value of a literal in a tree. */
  readonly fromNumber: (value: number) => T;
  /** The operators by grammar name, for example `'+'` or `'sin'`. */
  readonly operators: Readonly<Record<string, (...args: T[]) => T>>;
  /** Loss of one row. */
  readonly loss: (prediction: T, target: T) => number;
  /** A random constant. */
  readonly sample: (rng: SeededRng) => T;
  /** `false` makes the row invalid. Default: every value is valid. */
  readonly isValid?: (value: T) => boolean;
  /**
   * The real components that a constant is fitted by, and the value for given components.
   * Set both, or neither: then constants change by `mutate` only.
   */
  readonly scalarConstants?: (value: T) => readonly number[];
  readonly withScalarConstants?: (value: T, components: readonly number[]) => T;
  /** A changed constant. Required without `scalarConstants`. */
  readonly mutate?: (value: T, rng: SeededRng, temperature: number) => T;
  /** Text of a constant in an equation. Default `String`. */
  readonly format?: (value: T) => string;
}

/**
 * An element type for {@link compileScalarTyped} and {@link searchTypedScalars}.
 *
 * @example
 * ```ts
 * import { compileScalarTyped, scalar, ScalarTypeSpec } from '@danielsimonjr/mathts-functions';
 * // Integers modulo 7.
 * const mod7 = new ScalarTypeSpec<number>({
 *   name: 'mod7',
 *   fromNumber: (x) => ((x % 7) + 7) % 7,
 *   operators: { '+': (a, b) => (a! + b!) % 7, '*': (a, b) => (a! * b!) % 7 },
 *   loss: (a, b) => (a === b ? 0 : 1),
 *   sample: (rng) => rng.nextInt(7),
 *   mutate: (x, rng) => (x + 1 + rng.nextInt(6)) % 7,
 * });
 * const tree = scalar.op('*', [scalar.symbol('x'), scalar.number(3)]);
 * compileScalarTyped(tree, { type: mod7, variables: ['x'] }).evaluate([[5]]).values; // [1]
 * ```
 */
export class ScalarTypeSpec<T> {
  readonly definition: ScalarTypeDefinition<T>;

  constructor(definition: ScalarTypeDefinition<T>) {
    if (definition === null || typeof definition !== 'object') {
      throw new TypeError('ScalarTypeSpec: definition must be an object');
    }
    const { name, operators, scalarConstants, withScalarConstants, mutate } = definition;
    if (typeof name !== 'string' || name === '') {
      throw new TypeError('ScalarTypeSpec: name must be a non-empty string');
    }
    for (const field of ['fromNumber', 'loss', 'sample'] as const) {
      if (typeof definition[field] !== 'function') {
        throw new TypeError(`ScalarTypeSpec: ${field} must be a function`);
      }
    }
    if (operators === null || typeof operators !== 'object') {
      throw new TypeError('ScalarTypeSpec: operators must be an object of functions');
    }
    for (const [op, apply] of Object.entries(operators)) {
      if (getScalarOperator(op) === undefined) {
        throw new RangeError(`ScalarTypeSpec: unknown operator '${op}'`);
      }
      if (typeof apply !== 'function') {
        throw new TypeError(`ScalarTypeSpec: operator '${op}' must be a function`);
      }
    }
    if ((scalarConstants === undefined) !== (withScalarConstants === undefined)) {
      throw new RangeError('ScalarTypeSpec: set scalarConstants and withScalarConstants together');
    }
    if (scalarConstants === undefined && mutate === undefined) {
      throw new RangeError('ScalarTypeSpec: a type without scalarConstants needs mutate');
    }
    this.definition = definition;
  }

  get name(): string {
    return this.definition.name;
  }

  /** The implementation of `op`. */
  operator(op: string): (...args: T[]) => T {
    const { operators, name } = this.definition;
    if (!Object.hasOwn(operators, op)) {
      throw new RangeError(`type '${name}' has no operator '${op}'`);
    }
    return operators[op]!;
  }
}

/** Options of {@link compileScalarTyped}. */
export interface CompileScalarTypedOptions<T> {
  readonly type: ScalarTypeSpec<T>;
  /** Names of the columns. */
  readonly variables: readonly string[];
  /** Values of the other names in the tree. */
  readonly constants?: Readonly<Record<string, T>>;
}

/** Values of a tree per row. */
export interface TypedBatchResult<T> {
  readonly values: T[];
  /** 0 where an operation gave a value that is not valid. */
  readonly valid: Uint8Array;
}

/** A tree that is ready to run on columns of `T`. */
export interface CompiledTypedScalar<T> {
  evaluate(columns: readonly (readonly T[])[], rows?: number): TypedBatchResult<T>;
}

/**
 * Compiles a scalar tree for columns of another element type.
 *
 * @throws RangeError when the type lacks an operator or a name has no value.
 *
 * @example
 * ```ts
 * import { compileScalarTyped, complexScalarType, scalar } from '@danielsimonjr/mathts-functions';
 * import { Complex } from '@danielsimonjr/mathts-core';
 * const x = scalar.symbol('x');
 * const square = compileScalarTyped(scalar.op('*', [x, x]), {
 *   type: complexScalarType(),
 *   variables: ['x'],
 * });
 * square.evaluate([[new Complex(0, 2)]]).values[0]; // -4 + 0i
 * ```
 */
export function compileScalarTyped<T>(
  node: ScalarNode,
  options: CompileScalarTypedOptions<T>
): CompiledTypedScalar<T> {
  const { type, variables, constants = {} } = options;
  if (!(type instanceof ScalarTypeSpec)) {
    throw new TypeError('compileScalarTyped: type must be a ScalarTypeSpec');
  }
  for (const name of scalarSymbols(node)) {
    if (!variables.includes(name) && !Object.hasOwn(constants, name)) {
      throw new RangeError(`compileScalarTyped: no value for symbol '${name}'`);
    }
  }
  const { fromNumber, isValid = () => true } = type.definition;
  /** Set to `false` by any invalid value of the row that is evaluated. */
  let ok = true;
  const checked = (value: T): T => {
    if (!isValid(value)) ok = false;
    return value;
  };
  type RowFunction = (columns: readonly (readonly T[])[], row: number) => T;
  const build = (n: ScalarNode): RowFunction => {
    if (n.kind === 'number') {
      const value = fromNumber(n.value);
      return () => checked(value);
    }
    if (n.kind === 'symbol') {
      const column = variables.indexOf(n.name);
      if (column >= 0) return (columns, row) => checked(columns[column]![row]!);
      const value = constants[n.name]!;
      return () => checked(value);
    }
    if (n.kind === 'call') {
      const apply = type.operator(n.fn);
      const arg = build(n.arg);
      return (columns, row) => checked(apply(arg(columns, row)));
    }
    const apply = type.operator(n.op);
    const args = n.args.map(build);
    if (n.op === '-' && args.length === 1) {
      const zero = fromNumber(0);
      return (columns, row) => checked(apply(zero, args[0]!(columns, row)));
    }
    const arity = getScalarOperator(n.op)?.arity ?? 2;
    if (args.length === arity) {
      return (columns, row) => checked(apply(...args.map((arg) => arg(columns, row))));
    }
    if (args.length < arity || arity !== 2) {
      throw new RangeError(`compileScalarTyped: '${n.op}' with ${args.length} arguments`);
    }
    // A longer sum or product folds from the left.
    return (columns, row) =>
      args.map((arg) => arg(columns, row)).reduce((left, right) => checked(apply(left, right)));
  };
  const run = build(node);
  return {
    evaluate(columns, rows = columns[0]?.length ?? 0) {
      if (columns.length !== variables.length) {
        throw new RangeError(
          `compileScalarTyped: ${variables.length} variables but ${columns.length} columns`
        );
      }
      if (columns.some((column) => column.length !== rows)) {
        throw new RangeError('compileScalarTyped: columns have different lengths');
      }
      const values: T[] = [];
      const valid = new Uint8Array(rows);
      for (let row = 0; row < rows; row += 1) {
        ok = true;
        values.push(run(columns, row));
        valid[row] = ok ? 1 : 0;
      }
      return { values, valid };
    },
  };
}

/** Methods of `Complex` that are unary scalar operators of the same name. */
const COMPLEX_METHODS = [
  'exp',
  'log',
  'log2',
  'log10',
  'sin',
  'cos',
  'tan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'asin',
  'acos',
  'atan',
  'asinh',
  'acosh',
  'atanh',
  'neg',
] as const;

/** Options of {@link complexScalarType}. */
export interface ComplexScalarTypeOptions {
  /** Bits of each component: 64 (default, NumPy `complex128`), 32 (`complex64`) or 16. */
  readonly precision?: ScalarPrecision;
}

/**
 * Complex numbers as element type: principal branches, loss `|prediction - target|^2`.
 * Constants are fitted by their real and imaginary part.
 */
export function complexScalarType(options: ComplexScalarTypeOptions = {}): ScalarTypeSpec<Complex> {
  const { precision = 64 } = options;
  if (precision !== 64 && precision !== 32 && precision !== 16) {
    throw new RangeError(`complexScalarType: precision must be 16, 32 or 64, got ${precision}`);
  }
  const round = (z: Complex): Complex =>
    precision === 64
      ? z
      : new Complex(roundToPrecision(z.re, precision), roundToPrecision(z.im, precision));
  const normal = (rng: SeededRng): number =>
    Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next());
  const operators: Record<string, (...args: Complex[]) => Complex> = {
    '+': (a, b) => round(a!.add(b!)),
    '-': (a, b) => round(a!.subtract(b!)),
    '*': (a, b) => round(a!.multiply(b!)),
    '/': (a, b) => round(a!.divide(b!)),
    '^': (a, b) => round(a!.pow(b!)),
    inv: (z) => round(z!.inverse()),
    square: (z) => round(z!.multiply(z!)),
    cube: (z) => round(z!.multiply(z!).multiply(z!)),
    abs: (z) => round(new Complex(z!.abs(), 0)),
  };
  for (const method of COMPLEX_METHODS) operators[method] = (z) => round(z![method]());
  return new ScalarTypeSpec<Complex>({
    name: `complex${2 * precision}`,
    fromNumber: (value) => round(new Complex(value, 0)),
    operators,
    loss: (prediction, target) => prediction.subtract(round(target)).abs2(),
    sample: (rng) => round(new Complex(normal(rng), normal(rng))),
    isValid: (z) => Number.isFinite(z.re) && Number.isFinite(z.im),
    scalarConstants: ({ re, im }) => [re, im],
    withScalarConstants: (_, [re, im]) => round(new Complex(re!, im)),
    mutate: (z, rng, temperature) =>
      round(
        new Complex(
          z.re + 0.25 * temperature * normal(rng),
          z.im + 0.25 * temperature * normal(rng)
        )
      ),
    format: (z) => z.toString(),
  });
}
