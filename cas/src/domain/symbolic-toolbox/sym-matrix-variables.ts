/**
 * Matrix variables that stay whole in an expression (`symmatrix`), functions of them
 * (`symfunmatrix`), and their expansion into scalar symbols.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { isSymMatrixValue } from '../../../../functions/src/shared/sym-brand.js';
import {
  isSymbolicMatrixInput,
  SymbolicMatrix,
  type SymMatrixInput,
} from '../symbolic-matrix/symbolic-matrix.js';
import { SymFunction, type SymInput, toExprString } from './sym-core.js';

/** The tree of a matrix expression. */
type MatrixNode =
  | { readonly op: 'variable'; readonly name: string }
  | { readonly op: 'constant'; readonly value: SymbolicMatrix }
  | { readonly op: 'plus' | 'minus' | 'times'; readonly args: readonly SymMatrixExpr[] }
  | { readonly op: 'scale'; readonly factor: string; readonly args: readonly SymMatrixExpr[] }
  | { readonly op: 'power'; readonly exponent: number; readonly args: readonly SymMatrixExpr[] }
  | {
      readonly op: 'transpose' | 'ctranspose' | 'inv' | 'det' | 'trace';
      readonly args: readonly SymMatrixExpr[];
    };

/** A matrix, a matrix expression, or a table of entries. */
export type SymMatrixOperand = SymMatrixExpr | SymMatrixInput;

const isName = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z_]\w*$/.test(v);

/** The entries `A1_1, A1_2, ...` that a variable stands for, as in `sym('A', [m, n])`. */
const entriesOf = (name: string, rows: number, cols: number): string[][] =>
  Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (__, j) => `${name}${i + 1}_${j + 1}`)
  );

/**
 * An expression in matrix variables, as {@link symmatrix} creates it. It knows its size, and its
 * operations check the sizes but do not compute entries: {@link symmatrix2sym} does that.
 */
export class SymMatrixExpr {
  /** `[rows, columns]`. */
  readonly size: readonly [number, number];
  readonly node: MatrixNode;

  constructor(node: MatrixNode, size: readonly [number, number]) {
    this.node = node;
    this.size = Object.freeze([size[0], size[1]] as const);
  }

  private operand(value: SymMatrixOperand): SymMatrixExpr {
    return value instanceof SymMatrixExpr ? value : symmatrix(value);
  }

  private square(name: string): number {
    if (this.size[0] !== this.size[1]) {
      throw notSquareError(`${name}: matrix must be square (got ${this.size.join('x')})`);
    }
    return this.size[0];
  }

  private combine(other: SymMatrixOperand, op: 'plus' | 'minus'): SymMatrixExpr {
    const b = this.operand(other);
    if (this.size.join() !== b.size.join()) {
      throw new RangeError(
        `${op}: the sizes ${this.size.join('x')} and ${b.size.join('x')} differ`
      );
    }
    return new SymMatrixExpr({ op, args: [this, b] }, this.size);
  }

  /** The sum of two matrices. */
  add(other: SymMatrixOperand): SymMatrixExpr {
    return this.combine(other, 'plus');
  }

  /** The difference of two matrices. */
  sub(other: SymMatrixOperand): SymMatrixExpr {
    return this.combine(other, 'minus');
  }

  /** The matrix product. */
  mul(other: SymMatrixOperand): SymMatrixExpr {
    const b = this.operand(other);
    if (this.size[1] !== b.size[0]) {
      throw new RangeError(
        `times: the sizes ${this.size.join('x')} and ${b.size.join('x')} do not match`
      );
    }
    return new SymMatrixExpr({ op: 'times', args: [this, b] }, [this.size[0], b.size[1]]);
  }

  /** The product with a scalar expression. */
  scale(factor: SymInput): SymMatrixExpr {
    const text = toExprString(factor);
    if (text === '') throw new TypeError('scale: the factor is empty');
    return new SymMatrixExpr({ op: 'scale', factor: text, args: [this] }, this.size);
  }

  /** An integer power of a square matrix. */
  pow(exponent: number): SymMatrixExpr {
    this.square('power');
    if (!Number.isInteger(exponent)) throw new RangeError('power: the exponent must be an integer');
    return new SymMatrixExpr({ op: 'power', exponent, args: [this] }, this.size);
  }

  /** The transpose. */
  transpose(): SymMatrixExpr {
    return new SymMatrixExpr({ op: 'transpose', args: [this] }, [this.size[1], this.size[0]]);
  }

  /** The conjugate transpose. */
  ctranspose(): SymMatrixExpr {
    return new SymMatrixExpr({ op: 'ctranspose', args: [this] }, [this.size[1], this.size[0]]);
  }

  /** The inverse of a square matrix. */
  inv(): SymMatrixExpr {
    this.square('inv');
    return new SymMatrixExpr({ op: 'inv', args: [this] }, this.size);
  }

  /** The determinant, as a matrix with one entry. */
  det(): SymMatrixExpr {
    this.square('det');
    return new SymMatrixExpr({ op: 'det', args: [this] }, [1, 1]);
  }

  /** The trace, as a matrix with one entry. */
  trace(): SymMatrixExpr {
    this.square('trace');
    return new SymMatrixExpr({ op: 'trace', args: [this] }, [1, 1]);
  }

  /** The expression in the notation of MATLAB, such as `A*B.' + C`. */
  toString(): string {
    return print(this, 0);
  }
}

function print(e: SymMatrixExpr, outer: number): string {
  const n = e.node;
  const wrap = (text: string, own: number): string => (own < outer ? `(${text})` : text);
  switch (n.op) {
    case 'variable':
      return n.name;
    case 'constant':
      return n.value.toString();
    case 'plus':
      return wrap(`${print(n.args[0], 1)} + ${print(n.args[1], 1)}`, 1);
    case 'minus':
      return wrap(`${print(n.args[0], 1)} - ${print(n.args[1], 2)}`, 1);
    case 'times':
      return wrap(`${print(n.args[0], 2)}*${print(n.args[1], 3)}`, 2);
    case 'scale': {
      const f = /^(?:\w+|\d+\.\d+)$/.test(n.factor) ? n.factor : `(${n.factor})`;
      return wrap(`${f}*${print(n.args[0], 3)}`, 2);
    }
    case 'power':
      return wrap(`${print(n.args[0], 4)}^${n.exponent < 0 ? `(${n.exponent})` : n.exponent}`, 3);
    case 'transpose':
      return `${print(n.args[0], 4)}.'`;
    case 'ctranspose':
      return `${print(n.args[0], 4)}'`;
    default:
      return `${n.op}(${print(n.args[0], 0)})`;
  }
}

/** Replace each variable by the given expression, or by its entries. */
function evaluateMatrix(
  e: SymMatrixExpr,
  values: ReadonlyMap<string, SymbolicMatrix>
): SymbolicMatrix {
  const n = e.node;
  if (n.op === 'variable') {
    return values.get(n.name) ?? new SymbolicMatrix(entriesOf(n.name, e.size[0], e.size[1]));
  }
  if (n.op === 'constant') return n.value;
  const [a, b] = n.args.map((x) => evaluateMatrix(x, values));
  switch (n.op) {
    case 'plus':
      return a.add(b);
    case 'minus':
      return a.sub(b);
    case 'times':
      return a.mul(b);
    case 'scale': {
      const diagonal = a
        .toArray()
        .map((_, i, all) => all.map((__, j) => (i === j ? n.factor : '0')));
      return new SymbolicMatrix(diagonal).mul(a);
    }
    case 'power':
      return a.pow(n.exponent);
    case 'transpose':
      return a.transpose();
    case 'ctranspose':
      return a.ctranspose();
    case 'inv':
      return a.inv();
    case 'det':
      return new SymbolicMatrix([[a.det()]]);
    case 'trace':
      return new SymbolicMatrix([[a.trace()]]);
  }
}

/** The variables of an expression with their sizes, by name. */
function variablesOf(
  e: SymMatrixExpr,
  out = new Map<string, readonly [number, number]>()
): Map<string, readonly [number, number]> {
  const n = e.node;
  if (n.op === 'variable') {
    const old = out.get(n.name);
    if (old !== undefined && old.join() !== e.size.join()) {
      throw new RangeError(`the matrix variable ${n.name} has two sizes`);
    }
    out.set(n.name, e.size);
  } else if (n.op !== 'constant') n.args.forEach((x) => variablesOf(x, out));
  return out;
}

/**
 * Create a matrix variable (MATLAB `symmatrix`): a name for a whole matrix of a known size, or turn a
 * matrix of entries into a matrix expression.
 *
 * @param value - Name of the variable, or a matrix of entries
 * @param size - `[rows, columns]`, or one number for a square matrix; default `[1, 1]`
 *
 * @example
 * const A = symmatrix('A', [2, 3]);
 * const B = symmatrix('B', [3, 2]);
 * A.mul(B).add([[1, 0], [0, 1]]).toString() // => 'A*B + [[1, 0], [0, 1]]'
 */
export function symmatrix(
  value: string | SymMatrixInput,
  size: number | readonly [number, number] = 1
): SymMatrixExpr {
  if (typeof value !== 'string') {
    if (!isSymMatrixValue(value) && !isSymbolicMatrixInput(value) && !Array.isArray(value)) {
      throw new TypeError('symmatrix: expected a name or a matrix of entries');
    }
    const m = value instanceof SymbolicMatrix ? value : new SymbolicMatrix(entriesTable(value));
    return new SymMatrixExpr({ op: 'constant', value: m }, [m.rows, m.cols]);
  }
  if (!isName(value)) throw new TypeError(`symmatrix: '${value}' is not a name`);
  const [m, n] = typeof size === 'number' ? [size, size] : size;
  if (![m, n].every((v) => Number.isInteger(v) && v >= 1)) {
    throw new RangeError('symmatrix: the sizes must be positive integers');
  }
  return new SymMatrixExpr({ op: 'variable', name: value }, [m, n]);
}

const entriesTable = (value: SymMatrixInput): ConstructorParameters<typeof SymbolicMatrix>[0] =>
  isSymMatrixValue(value) ? value.entries : value;

/**
 * Write a matrix expression with scalar symbols (MATLAB `symmatrix2sym`): the variable `A` becomes the
 * matrix of `A1_1, A1_2, ...`, and the operations are carried out.
 *
 * @example
 * symmatrix2sym(symmatrix('A', 2).transpose()).toArray()
 * // => [['A1_1', 'A2_1'], ['A1_2', 'A2_2']]
 */
export function symmatrix2sym(X: SymMatrixExpr): SymbolicMatrix {
  if (!(X instanceof SymMatrixExpr)) {
    throw new TypeError('symmatrix2sym: expected a matrix expression from symmatrix');
  }
  variablesOf(X);
  return evaluateMatrix(X, new Map());
}

/** A function of matrix variables, as {@link symfunmatrix} creates it. */
export class SymMatrixFunction {
  readonly name: string;
  /** The matrix variables, in order. */
  readonly inputs: readonly SymMatrixExpr[];
  readonly formula: SymMatrixExpr;

  constructor(name: string, inputs: readonly SymMatrixExpr[], formula: SymMatrixExpr) {
    this.name = name;
    this.inputs = Object.freeze([...inputs]);
    this.formula = formula;
  }

  /** The value for matrices of entries; each must have the size of its variable. */
  call(...values: SymMatrixOperand[]): SymbolicMatrix {
    if (values.length !== this.inputs.length) {
      throw new RangeError(
        `${this.name}: expected ${this.inputs.length} matrices, got ${values.length}`
      );
    }
    const map = new Map<string, SymbolicMatrix>();
    this.inputs.forEach((input, k) => {
      const given = values[k];
      const m =
        given instanceof SymMatrixExpr ? symmatrix2sym(given) : symmatrix2sym(symmatrix(given));
      if (m.rows !== input.size[0] || m.cols !== input.size[1]) {
        throw new RangeError(`${this.name}: argument ${k + 1} must be ${input.size.join('x')}`);
      }
      map.set(String(input), m);
    });
    return evaluateMatrix(this.formula, map);
  }

  /** `f(A, B) = formula`. */
  toString(): string {
    return `${this.name}(${this.inputs.join(', ')}) = ${String(this.formula)}`;
  }
}

/**
 * Create a function of matrix variables (MATLAB `symfunmatrix`).
 *
 * @param formula - A matrix expression
 * @param inputs - The matrix variables that are the arguments, in order
 * @param name - The name of the function, default `'f'`
 *
 * @example
 * const [A, B] = [symmatrix('A', 2), symmatrix('B', 2)];
 * const f = symfunmatrix(A.mul(B).sub(B.mul(A)), [A, B]);
 * f.call([[0, 1], [0, 0]], [[0, 0], [1, 0]]).toArray() // => [['1', '0'], ['0', '-1']]
 */
export function symfunmatrix(
  formula: SymMatrixOperand,
  inputs: SymMatrixExpr | readonly SymMatrixExpr[],
  name = 'f'
): SymMatrixFunction {
  const caller = 'symfunmatrix';
  if (!isName(name)) throw new TypeError(`${caller}: '${String(name)}' is not a name`);
  const list = inputs instanceof SymMatrixExpr ? [inputs] : inputs;
  if (!Array.isArray(list) || list.length === 0) {
    throw new TypeError(`${caller}: expected a list of matrix variables`);
  }
  for (const v of list as readonly unknown[]) {
    if (!(v instanceof SymMatrixExpr) || v.node.op !== 'variable') {
      throw new TypeError(`${caller}: an argument must be a matrix variable from symmatrix`);
    }
  }
  if (new Set(list.map(String)).size !== list.length) {
    throw new RangeError(`${caller}: the names of the arguments must differ`);
  }
  const body = formula instanceof SymMatrixExpr ? formula : symmatrix(formula);
  const sizes = variablesOf(body);
  for (const v of list as readonly SymMatrixExpr[]) {
    const used = sizes.get(String(v));
    if (used !== undefined && used.join() !== v.size.join()) {
      throw new RangeError(`${caller}: the matrix variable ${String(v)} has two sizes`);
    }
  }
  return new SymMatrixFunction(name, list, body);
}

/**
 * Write a function of matrix variables as functions of their entries (MATLAB `symfunmatrix2symfun`).
 *
 * @returns A matrix of symbolic functions, one for each entry of the value. Each has all entries
 *   `A1_1, A1_2, ...` as arguments, variable by variable and row by row.
 *
 * @example
 * const A = symmatrix('A', 2);
 * symfunmatrix2symfun(symfunmatrix(A.det(), A))[0][0].call(1, 2, 3, 4).expr // => '-2'
 */
export function symfunmatrix2symfun(f: SymMatrixFunction): SymFunction[][] {
  if (!(f instanceof SymMatrixFunction)) {
    throw new TypeError('symfunmatrix2symfun: expected a function from symfunmatrix');
  }
  const params = f.inputs.flatMap((v) => entriesOf(String(v), v.size[0], v.size[1]).flat());
  return evaluateMatrix(f.formula, new Map())
    .toArray()
    .map((row) => row.map((entry) => new SymFunction(f.name, params, entry)));
}
