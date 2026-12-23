/**
 * Optimization variables, expressions and constraints, as in the problem-based workflow of the
 * MATLAB Optimization Toolbox. JavaScript has no operator overloading, so the arithmetic is a
 * set of methods.
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../optimize/validation.js';
import {
  SCALAR_SHAPE,
  elementCount,
  elementLabel,
  readNestedNumbers,
  nestValues,
  plainShape,
  readShape,
  sameSize,
  selectIndices,
  type ArrayIndex,
  type ArrayShape,
  type DimensionInput,
  type NestedNumbers,
} from './array-indexing.js';
import {
  SMOOTH_FUNCTIONS,
  ScalarTerm,
  TermEvaluator,
  ZERO_TERM,
  callTerm,
  cellTerm,
  collectCells,
  combineTerms,
  divideTerms,
  functionTerm,
  multiplyTerms,
  normTerm,
  raiseTerm,
  termText,
  type BlackBoxCall,
  type SmoothFunctionName,
  type VariableCell,
} from './scalar-terms.js';

/** A point: the value of each variable by name. */
export type OptimPoint = Readonly<Record<string, NestedNumbers>>;

/** Right-hand operand of expression arithmetic. */
export type ExpressionOperand = OptimizationExpression | NestedNumbers;

/** Owner of each variable element, so that an expression can name its variables. */
const OWNERS = new WeakMap<VariableCell, OptimizationVariable>();

/** The variables of some terms by name; two variables may not share a name. */
export function variablesOf(terms: Iterable<ScalarTerm>): Map<string, OptimizationVariable> {
  const found = new Map<string, OptimizationVariable>();
  for (const cell of collectCells(terms)) {
    const v = OWNERS.get(cell)!;
    const known = found.get(v.name);
    if (known && known !== v) {
      throw new RangeError(`optimvar: two different variables have the name "${v.name}"`);
    }
    found.set(v.name, v);
  }
  return new Map([...found].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Read the values that a point gives to variables. */
export function readVariableValues(
  fn: string,
  point: OptimPoint,
  variables: Iterable<OptimizationVariable>
): Map<string, number[]> {
  if (typeof point !== 'object' || point === null || Array.isArray(point)) {
    throw new TypeError(`${fn}: a point is an object with one value per variable name`);
  }
  const out = new Map<string, number[]>();
  for (const v of variables) {
    if (!Object.hasOwn(point, v.name)) {
      throw new TypeError(`${fn}: the point has no value for "${v.name}"`);
    }
    const { size, values } = readNestedNumbers(fn, point[v.name], v.name);
    if (!sameSize(size, v.size) && !(values.length === 1 && v.length === 1)) {
      throw new RangeError(
        `${fn}: "${v.name}" has size [${v.size.join(', ')}], the point gives [${size.join(', ')}]`
      );
    }
    if (values.some(Number.isNaN)) throw new RangeError(`${fn}: the value of "${v.name}" is NaN`);
    out.set(v.name, values);
  }
  return out;
}

/** Evaluator of terms at a point. */
export function evaluatorAt(
  fn: string,
  point: OptimPoint,
  terms: Iterable<ScalarTerm>
): TermEvaluator {
  const values = readVariableValues(fn, point, variablesOf(terms).values());
  return new TermEvaluator((c) => values.get(c.variable)![c.index]);
}

/**
 * An array of expressions in optimization variables, made by arithmetic on
 * {@link OptimizationVariable} objects or by `optimexpr`.
 *
 * Linear and quadratic parts stay exact, so a problem built from them runs on a linear or
 * quadratic solver.
 *
 * @example
 * const x = optimvar('x', 2);
 * const e = x.times([2, 3]).sum().plus(1); // 2 x₀ + 3 x₁ + 1
 * e.evaluate({ x: [1, 1] }); // 6
 */
export class OptimizationExpression {
  /** Length of each dimension; empty for a scalar. */
  readonly size: readonly number[];
  /** Names of the indices of each dimension. */
  readonly indexNames: readonly (readonly string[])[];
  /** The scalar terms in row-major order. */
  readonly terms: readonly ScalarTerm[];

  /**
   * Create an expression array. Use `optimexpr` or arithmetic on variables instead.
   *
   * @param shape - Size and index names.
   * @param terms - Terms in row-major order.
   */
  constructor(shape: ArrayShape, terms: readonly ScalarTerm[]) {
    this.size = shape.size.slice();
    this.indexNames = shape.indexNames.map((n) => n.slice());
    this.terms = terms;
  }

  /** Number of elements. */
  get length(): number {
    return elementCount(this.size);
  }

  /** The variables of the expression by name. */
  get variables(): Record<string, OptimizationVariable> {
    return Object.fromEntries(variablesOf(this.terms));
  }

  private map(f: (t: ScalarTerm) => ScalarTerm): OptimizationExpression {
    return new OptimizationExpression(this, this.terms.map(f));
  }

  private zip(
    other: ExpressionOperand,
    op: string,
    f: (a: ScalarTerm, b: ScalarTerm) => ScalarTerm
  ): OptimizationExpression {
    const b = toExpression(`OptimizationExpression.${op}`, other);
    if (this.size.length === 0) {
      return new OptimizationExpression(
        b,
        b.terms.map((t) => f(this.terms[0], t))
      );
    }
    if (b.size.length > 0 && !sameSize(this.size, b.size)) {
      throw new RangeError(
        `OptimizationExpression.${op}: sizes [${this.size.join(', ')}] and [${b.size.join(', ')}] differ`
      );
    }
    return new OptimizationExpression(
      this,
      this.terms.map((t, i) => f(t, b.size.length === 0 ? b.terms[0] : b.terms[i]))
    );
  }

  /** Elementwise sum. */
  plus(other: ExpressionOperand): OptimizationExpression {
    return this.zip(other, 'plus', (a, b) =>
      combineTerms([
        [1, a],
        [1, b],
      ])
    );
  }

  /** Elementwise difference. */
  minus(other: ExpressionOperand): OptimizationExpression {
    return this.zip(other, 'minus', (a, b) =>
      combineTerms([
        [1, a],
        [-1, b],
      ])
    );
  }

  /** Elementwise product. */
  times(other: ExpressionOperand): OptimizationExpression {
    return this.zip(other, 'times', multiplyTerms);
  }

  /** Elementwise quotient. */
  divide(other: ExpressionOperand): OptimizationExpression {
    return this.zip(other, 'divide', divideTerms);
  }

  /** The expression with the opposite sign. */
  negate(): OptimizationExpression {
    return this.map((t) => combineTerms([[-1, t]]));
  }

  /** Elementwise power with a constant exponent. */
  power(exponent: number): OptimizationExpression {
    if (typeof exponent !== 'number' || !Number.isFinite(exponent)) {
      throw new TypeError('OptimizationExpression.power: the exponent must be a finite number');
    }
    return this.map((t) => raiseTerm(t, exponent));
  }

  /** Elementwise smooth function: `exp`, `log`, `sqrt`, a trigonometric or hyperbolic one. */
  apply(name: SmoothFunctionName): OptimizationExpression {
    if (!Object.hasOwn(SMOOTH_FUNCTIONS, name)) {
      throw new TypeError(
        `OptimizationExpression.apply: unknown function "${String(name)}"; use fcn2optimexpr`
      );
    }
    return this.map((t) => functionTerm(name, t));
  }

  /**
   * Matrix product `this · other`. A vector on the left is a row, on the right a column, and
   * its dimension disappears from the result.
   */
  mtimes(other: ExpressionOperand): OptimizationExpression {
    return matrixProduct(this, toExpression('OptimizationExpression.mtimes', other));
  }

  /** Matrix product `other · this`. */
  premultiply(other: ExpressionOperand): OptimizationExpression {
    return matrixProduct(toExpression('OptimizationExpression.premultiply', other), this);
  }

  /** Scalar product of two arrays of equal size. */
  dot(other: ExpressionOperand): OptimizationExpression {
    return this.times(other).sum();
  }

  /** Sum of all elements, or along one dimension. */
  sum(dim?: number): OptimizationExpression {
    return this.reduce('sum', dim, (list) => combineTerms(list.map((t) => [1, t] as const)));
  }

  /** Product of all elements, or along one dimension. */
  prod(dim?: number): OptimizationExpression {
    const product = (list: readonly ScalarTerm[]): ScalarTerm => {
      if (list.length === 1) return list[0];
      const half = list.length >> 1;
      return multiplyTerms(product(list.slice(0, half)), product(list.slice(half)));
    };
    return this.reduce('prod', dim, product);
  }

  /** Euclidean norm of all elements. `x.norm().le(...)` makes a second-order cone constraint. */
  norm(): OptimizationExpression {
    return new OptimizationExpression(SCALAR_SHAPE, [normTerm(this.terms)]);
  }

  private reduce(
    op: string,
    dim: number | undefined,
    f: (list: readonly ScalarTerm[]) => ScalarTerm
  ): OptimizationExpression {
    if (dim === undefined) return new OptimizationExpression(SCALAR_SHAPE, [f(this.terms)]);
    if (!Number.isInteger(dim) || dim < 0 || dim >= this.size.length) {
      throw new RangeError(`OptimizationExpression.${op}: dimension ${dim} does not exist`);
    }
    const drop = <T>(list: readonly T[]): T[] => list.filter((_, d) => d !== dim);
    const inner = elementCount(this.size.slice(dim + 1));
    const groups = Array.from({ length: this.length / this.size[dim] }, () => [] as ScalarTerm[]);
    this.terms.forEach((t, i) => {
      groups[Math.floor(i / (inner * this.size[dim])) * inner + (i % inner)].push(t);
    });
    return new OptimizationExpression(
      { size: drop(this.size), indexNames: drop(this.indexNames) },
      groups.map(f)
    );
  }

  /** Transpose of a matrix; a vector becomes a matrix with one row. */
  transpose(): OptimizationExpression {
    if (this.size.length > 2) {
      throw new RangeError('OptimizationExpression.transpose: needs at most 2 dimensions');
    }
    if (this.size.length < 2) {
      return new OptimizationExpression(
        { size: [1, ...this.size], indexNames: [[], ...this.indexNames] },
        this.terms
      );
    }
    const [m, n] = this.size;
    return new OptimizationExpression(
      { size: [n, m], indexNames: [this.indexNames[1], this.indexNames[0]] },
      Array.from({ length: m * n }, (_, k) => this.terms[(k % m) * n + Math.floor(k / m)])
    );
  }

  /**
   * Elements by position or index name, one index per dimension. A list or `':'` keeps the
   * dimension.
   */
  at(...indices: ArrayIndex[]): OptimizationExpression {
    const { positions, shape } = selectIndices('OptimizationExpression.at', this, indices);
    return new OptimizationExpression(
      shape,
      positions.map((p) => this.terms[p])
    );
  }

  /** The same elements in row-major order with another size. */
  reshape(...size: number[]): OptimizationExpression {
    const shape = readShape('OptimizationExpression.reshape', size);
    if (elementCount(shape.size) !== this.length) {
      throw new RangeError('OptimizationExpression.reshape: the number of elements changes');
    }
    return new OptimizationExpression(shape, this.terms);
  }

  /** The constraint `this ≤ other`. */
  le(other: ExpressionOperand): OptimizationInequality {
    return new OptimizationInequality(...compare(this, other, 'le', '<='));
  }

  /** The constraint `this ≥ other`. */
  ge(other: ExpressionOperand): OptimizationInequality {
    return new OptimizationInequality(...compare(this, other, 'ge', '>='));
  }

  /** The constraint `this = other`. */
  eq(other: ExpressionOperand): OptimizationEquality {
    return new OptimizationEquality(...compare(this, other, 'eq', '=='));
  }

  /**
   * Value at a point, as MATLAB `evaluate(expr, pt)`.
   *
   * @param point - Value of each variable by name.
   * @returns A number, or nested arrays with the size of the expression.
   */
  evaluate(point: OptimPoint): NestedNumbers {
    const at = evaluatorAt('evaluate', point, this.terms);
    return nestValues(
      this.size,
      this.terms.map((t) => at.value(t))
    );
  }

  /**
   * Gradient of a scalar expression at a point, exact except for `fcn2optimexpr` parts, which
   * use central differences.
   *
   * @param point - Value of each variable by name.
   * @returns Partial derivatives with the size of each variable.
   */
  gradient(point: OptimPoint): Record<string, NestedNumbers> {
    if (this.length !== 1) {
      throw new RangeError('OptimizationExpression.gradient: the expression must be a scalar');
    }
    const g = evaluatorAt('gradient', point, this.terms).gradient(this.terms[0]);
    return Object.fromEntries(
      [...variablesOf(this.terms)].map(([name, v]) => [
        name,
        nestValues(
          v.size,
          v.cells.map((c) => g.get(c) ?? 0)
        ),
      ])
    );
  }

  /** Text of every element. */
  toString(): string {
    if (this.size.length === 0) return termText(this.terms[0]);
    return this.terms.map((t, i) => `${elementLabel('', this, i)}: ${termText(t)}`).join('\n');
  }
}

function matrixProduct(
  a: OptimizationExpression,
  b: OptimizationExpression
): OptimizationExpression {
  if (a.size.length === 0 || b.size.length === 0) return a.times(b);
  if (a.size.length > 2 || b.size.length > 2) {
    throw new RangeError('OptimizationExpression.mtimes: the operands need at most 2 dimensions');
  }
  const [m, k] = a.size.length === 1 ? [1, a.size[0]] : a.size;
  const [l, n] = b.size.length === 1 ? [b.size[0], 1] : b.size;
  if (k !== l) {
    throw new RangeError(`OptimizationExpression.mtimes: inner sizes ${k} and ${l} differ`);
  }
  const terms: ScalarTerm[] = [];
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      terms.push(
        combineTerms(
          Array.from({ length: k }, (_, p) => {
            const x = a.terms[i * k + p];
            const y = b.terms[p * n + j];
            if (x.degree === 0) return [x.constant, y] as const;
            if (y.degree === 0) return [y.constant, x] as const;
            return [1, multiplyTerms(x, y)] as const;
          })
        )
      );
    }
  }
  return new OptimizationExpression(
    {
      size: [...a.size.slice(0, -1), ...b.size.slice(1)],
      indexNames: [...a.indexNames.slice(0, -1), ...b.indexNames.slice(1)],
    },
    terms
  );
}

/** Read an operand: an expression, a number, or nested arrays of numbers. */
export function toExpression(fn: string, value: unknown): OptimizationExpression {
  if (value instanceof OptimizationExpression) return value;
  const { size, values } = readNestedNumbers(fn, value, 'the operand');
  if (values.some(Number.isNaN)) throw new RangeError(`${fn}: the operand holds NaN`);
  return new OptimizationExpression(
    plainShape(size),
    values.map((v) => new ScalarTerm(v))
  );
}

/** Type of an optimization variable. */
export type OptimVariableType = 'continuous' | 'integer' | 'semi-continuous' | 'semi-integer';

/** Options of {@link optimvar}. */
export interface OptimvarOptions {
  /**
   * `'continuous'` (default), `'integer'`, or a semi type, whose elements are 0 or within the
   * bounds.
   */
  type?: OptimVariableType;
  /** Lower bound: one number, or one per element. */
  lowerBound?: NestedNumbers;
  /** Upper bound: one number, or one per element. */
  upperBound?: NestedNumbers;
}

const TYPES: readonly OptimVariableType[] = [
  'continuous',
  'integer',
  'semi-continuous',
  'semi-integer',
];

let cellCounter = 0;

/**
 * An array of decision variables, made with {@link optimvar}. It is also an expression, so all
 * arithmetic methods apply.
 */
export class OptimizationVariable extends OptimizationExpression {
  /** Name; the key of the variable in points and solutions. */
  readonly name: string;
  /** Kind of values that the elements take. */
  type: OptimVariableType;
  /** The elements in row-major order. */
  readonly cells: readonly VariableCell[];
  private low: number[];
  private high: number[];

  /**
   * Create a variable. Use {@link optimvar} instead.
   *
   * @param name - Name.
   * @param shape - Size and index names.
   * @param options - Type and bounds.
   */
  constructor(name: string, shape: ArrayShape, options: OptimvarOptions = {}) {
    const cells = Array.from({ length: elementCount(shape.size) }, (_, index): VariableCell => ({
      id: cellCounter++,
      label: elementLabel(name, shape, index),
      variable: name,
      index,
    }));
    super(shape, cells.map(cellTerm));
    this.name = name;
    this.cells = cells;
    for (const c of cells) OWNERS.set(c, this);
    this.type = options.type ?? 'continuous';
    this.low = this.readBound('lowerBound', options.lowerBound ?? -Infinity);
    this.high = this.readBound('upperBound', options.upperBound ?? Infinity);
  }

  private readBound(label: string, value: NestedNumbers): number[] {
    const { size, values } = readNestedNumbers('optimvar', value, label);
    if (values.some(Number.isNaN)) throw new RangeError(`optimvar: ${label} is NaN`);
    if (size.length === 0) return new Array<number>(this.length).fill(values[0]);
    if (!sameSize(size, this.size)) {
      throw new RangeError(`optimvar: ${label} must be a number or have the variable's size`);
    }
    return values;
  }

  /** Lower bounds with the size of the variable. Assign a number or an array to change them. */
  get lowerBound(): NestedNumbers {
    return nestValues(this.size, this.low);
  }

  set lowerBound(value: NestedNumbers) {
    this.low = this.readBound('lowerBound', value);
  }

  /** Upper bounds with the size of the variable. Assign a number or an array to change them. */
  get upperBound(): NestedNumbers {
    return nestValues(this.size, this.high);
  }

  set upperBound(value: NestedNumbers) {
    this.high = this.readBound('upperBound', value);
  }

  /** Bounds of each element in row-major order. */
  flatBounds(): { lower: number[]; upper: number[] } {
    return { lower: this.low.slice(), upper: this.high.slice() };
  }
}

/** Split trailing options from dimension arguments. */
function splitArguments<O extends object>(
  args: readonly (DimensionInput | O)[]
): { dims: DimensionInput[]; options: O | undefined } {
  const last = args[args.length - 1];
  const isOptions = typeof last === 'object' && last !== null && !Array.isArray(last);
  return {
    dims: (isOptions ? args.slice(0, -1) : args) as DimensionInput[],
    options: isOptions ? (last as O) : undefined,
  };
}

/**
 * Create an optimization variable, as MATLAB `optimvar(name, n, ...)`.
 *
 * @param name - Name of the variable.
 * @param args - Dimensions (lengths or lists of index names), and options at the end.
 * @returns The variable; a scalar without dimensions.
 * @throws TypeError For an invalid name, type or option.
 * @example
 * optimvar('x', 3, { lowerBound: 0 });
 * optimvar('flow', ['north', 'south'], 4, { type: 'integer', lowerBound: 0, upperBound: 9 });
 */
export function optimvar(
  name: string,
  ...args: (DimensionInput | OptimvarOptions)[]
): OptimizationVariable {
  const fn = 'optimvar';
  if (typeof name !== 'string' || !/^[A-Za-z_]\w*$/.test(name) || name === '__proto__') {
    throw new TypeError(`${fn}: the name must be an identifier`);
  }
  const { dims, options } = splitArguments<OptimvarOptions>(args);
  const shape = readShape(fn, dims);
  if (options) {
    assertKnownOptions(fn, options, new Set(['type', 'lowerBound', 'upperBound']));
    if (options.type !== undefined && !TYPES.includes(options.type)) {
      throw new TypeError(`${fn}: unknown type "${String(options.type)}"`);
    }
  }
  return new OptimizationVariable(name, shape, options);
}

/** An expression array whose elements can be assigned, made with {@link optimexpr}. */
export class OptimizationExpressionArray extends OptimizationExpression {
  private readonly slots: ScalarTerm[];

  /**
   * Create an array of zeros. Use {@link optimexpr} instead.
   *
   * @param shape - Size and index names.
   */
  constructor(shape: ArrayShape) {
    const slots = new Array<ScalarTerm>(elementCount(shape.size)).fill(ZERO_TERM);
    super(shape, slots);
    this.slots = slots;
  }

  /**
   * Assign elements, as MATLAB `expr(i, j) = value`.
   *
   * @param indices - One index, or a list with one index per dimension.
   * @param value - Expression or numbers.
   * @returns The array.
   */
  set(indices: ArrayIndex | readonly ArrayIndex[], value: ExpressionOperand): this {
    const list = this.size.length === 1 ? [indices as ArrayIndex] : [indices].flat(1);
    const fn = 'OptimizationExpressionArray.set';
    const { positions, shape } = selectIndices(fn, this, list as ArrayIndex[]);
    const v = toExpression(fn, value);
    if (v.size.length > 0 && !sameSize(v.size, shape.size)) {
      throw new RangeError(`${fn}: the value has the wrong size`);
    }
    positions.forEach((p, i) => (this.slots[p] = v.terms[v.size.length === 0 ? 0 : i]));
    return this;
  }
}

/**
 * Create an array of zero expressions to fill in with `set`, as MATLAB `optimexpr(n, ...)`.
 *
 * @param dims - Dimensions: lengths or lists of index names.
 * @returns The array.
 * @example
 * const x = optimvar('x', 3);
 * const e = optimexpr(2);
 * e.set(0, x.at(0).plus(x.at(1))).set(1, x.at(2).times(4));
 */
export function optimexpr(...dims: DimensionInput[]): OptimizationExpressionArray {
  return new OptimizationExpressionArray(readShape('optimexpr', dims));
}

/** Relation of a constraint element. */
export type ConstraintRelation = '<=' | '>=' | '==';

/** One scalar constraint `term (relation) 0`. */
export interface ConstraintElement {
  /** Left side minus right side. */
  term: ScalarTerm;
  /** Relation of the term to zero. */
  relation: ConstraintRelation;
}

function compare(
  a: OptimizationExpression,
  other: ExpressionOperand,
  op: string,
  relation: ConstraintRelation
): [ArrayShape, ConstraintElement[]] {
  const b = toExpression(`OptimizationExpression.${op}`, other);
  for (const t of [...a.terms, ...b.terms]) {
    if (!Number.isFinite(t.constant)) {
      throw new RangeError(`OptimizationExpression.${op}: both sides must be finite`);
    }
  }
  const d = a.minus(b);
  return [d, d.terms.map((term) => ({ term, relation }))];
}

/**
 * An array of constraints, made with the comparison methods of expressions or with
 * `optimconstr`. Equalities and inequalities can stand in one array.
 */
export class OptimizationConstraint {
  /** Length of each dimension; empty for a scalar. */
  readonly size: readonly number[];
  /** Names of the indices of each dimension. */
  readonly indexNames: readonly (readonly string[])[];
  /** The elements in row-major order; `null` where nothing has been assigned. */
  protected readonly slots: (ConstraintElement | null)[];

  /**
   * Create a constraint array. Use `optimconstr` or the comparison methods instead.
   *
   * @param shape - Size and index names.
   * @param elements - Elements in row-major order.
   */
  constructor(shape: ArrayShape, elements?: readonly (ConstraintElement | null)[]) {
    this.size = shape.size.slice();
    this.indexNames = shape.indexNames.map((n) => n.slice());
    this.slots =
      elements?.slice() ?? new Array<ConstraintElement | null>(elementCount(shape.size)).fill(null);
  }

  /** Number of elements. */
  get length(): number {
    return this.slots.length;
  }

  /** The elements in row-major order; `null` where nothing has been assigned. */
  get elements(): readonly (ConstraintElement | null)[] {
    return this.slots;
  }

  /** The variables of the constraints by name. */
  get variables(): Record<string, OptimizationVariable> {
    return Object.fromEntries(variablesOf(this.slots.flatMap((e) => (e ? [e.term] : []))));
  }

  /** Whether an element may stand in this array. */
  protected accepts(_relation: ConstraintRelation): boolean {
    return true;
  }

  /** Elements by position or index name. */
  at(...indices: ArrayIndex[]): OptimizationConstraint {
    const { positions, shape } = selectIndices('OptimizationConstraint.at', this, indices);
    return new OptimizationConstraint(
      shape,
      positions.map((p) => this.slots[p])
    );
  }

  /**
   * Assign elements, as MATLAB `constr(i) = x(i) <= 3`.
   *
   * @param indices - One index, or a list with one index per dimension.
   * @param value - Constraint.
   * @returns The array.
   * @throws TypeError For a relation that this array does not hold.
   */
  set(indices: ArrayIndex | readonly ArrayIndex[], value: OptimizationConstraint): this {
    const fn = `${this.constructor.name}.set`;
    if (!(value instanceof OptimizationConstraint)) {
      throw new TypeError(`${fn}: the value must be a constraint`);
    }
    for (const e of value.slots) {
      if (e && !this.accepts(e.relation)) {
        throw new TypeError(`${fn}: this array does not hold "${e.relation}" constraints`);
      }
    }
    const list = this.size.length === 1 ? [indices as ArrayIndex] : [indices].flat(1);
    const { positions, shape } = selectIndices(fn, this, list as ArrayIndex[]);
    if (value.size.length > 0 && !sameSize(value.size, shape.size)) {
      throw new RangeError(`${fn}: the value has the wrong size`);
    }
    positions.forEach((p, i) => (this.slots[p] = value.slots[value.size.length === 0 ? 0 : i]));
    return this;
  }

  /**
   * Violation of each constraint at a point: `max(0, left - right)` for `≤`, `|left - right|`
   * for `=`. An unassigned element has violation 0.
   */
  infeasibility(point: OptimPoint): NestedNumbers {
    const at = evaluatorAt(
      'infeasibility',
      point,
      this.slots.flatMap((e) => (e ? [e.term] : []))
    );
    return nestValues(
      this.size,
      this.slots.map((e) => (e ? elementViolation(e, at.value(e.term)) : 0))
    );
  }

  /** Text of every element. */
  toString(): string {
    return this.slots
      .map((e, i) => {
        const label = this.size.length > 0 ? `${elementLabel('', this, i)}: ` : '';
        if (!e) return `${label}(empty)`;
        const { constant, linear, quadratic, atoms } = e.term;
        const left = termText(new ScalarTerm(0, linear, quadratic, atoms));
        return `${label}${left} ${e.relation} ${0 - constant}`;
      })
      .join('\n');
  }
}

/** Violation of one constraint element with the value of its term. */
export const elementViolation = (e: ConstraintElement, v: number): number =>
  e.relation === '==' ? Math.abs(v) : Math.max(0, e.relation === '<=' ? v : -v);

/** An array of equality constraints. */
export class OptimizationEquality extends OptimizationConstraint {
  /** Whether an element may stand in this array. */
  protected override accepts(relation: ConstraintRelation): boolean {
    return relation === '==';
  }
}

/** An array of inequality constraints. */
export class OptimizationInequality extends OptimizationConstraint {
  /** Whether an element may stand in this array. */
  protected override accepts(relation: ConstraintRelation): boolean {
    return relation !== '==';
  }
}

/**
 * Create an empty constraint array to fill in with `set`, as MATLAB `optimconstr(n, ...)`. It
 * holds equalities and inequalities.
 *
 * @param dims - Dimensions: lengths or lists of index names.
 * @returns The array.
 * @example
 * const x = optimvar('x', 3);
 * const steps = optimconstr(2);
 * for (let i = 0; i < 2; i++) steps.set(i, x.at(i).le(x.at(i + 1)));
 */
export function optimconstr(...dims: DimensionInput[]): OptimizationConstraint {
  return new OptimizationConstraint(readShape('optimconstr', dims));
}

/**
 * Create an empty array of equalities to fill in with `set`, as MATLAB `optimeq(n, ...)`.
 *
 * @param dims - Dimensions: lengths or lists of index names.
 * @returns The array.
 */
export function optimeq(...dims: DimensionInput[]): OptimizationEquality {
  return new OptimizationEquality(readShape('optimeq', dims));
}

/**
 * Create an empty array of inequalities to fill in with `set`, as MATLAB `optimineq(n, ...)`.
 *
 * @param dims - Dimensions: lengths or lists of index names.
 * @returns The array.
 */
export function optimineq(...dims: DimensionInput[]): OptimizationInequality {
  return new OptimizationInequality(readShape('optimineq', dims));
}

/** Options of {@link fcn2optimexpr}. */
export interface Fcn2optimexprOptions {
  /** Size of the result (default `[]`, a scalar). */
  outputSize?: readonly number[];
}

/**
 * Turn a function of numbers into an expression, as MATLAB `fcn2optimexpr(fcn, ...)`. The
 * solver treats it as a black box and differentiates it with central differences.
 *
 * @param fcn - Called with one argument per input, each a number or nested arrays.
 * @param inputs - Expressions, variables or numbers.
 * @param options - Size of the result.
 * @returns The expression.
 * @throws RangeError At evaluation, when the function returns another size.
 * @example
 * const x = optimvar('x', 2);
 * fcn2optimexpr((v) => Math.hypot(v[0], v[1]), [x]).evaluate({ x: [3, 4] }); // 5
 */
export function fcn2optimexpr(
  fcn: (...args: never[]) => NestedNumbers,
  inputs: readonly ExpressionOperand[],
  options: Fcn2optimexprOptions = {}
): OptimizationExpression {
  const fn = 'fcn2optimexpr';
  if (typeof fcn !== 'function') throw new TypeError(`${fn}: fcn must be a function`);
  if (!Array.isArray(inputs)) throw new TypeError(`${fn}: inputs must be a list`);
  assertKnownOptions(fn, options, new Set(['outputSize']));
  const shape = readShape(fn, options.outputSize ?? []);
  const count = elementCount(shape.size);
  const args = inputs.map((v) => toExpression(fn, v));
  const invoke = fcn as (...args: NestedNumbers[]) => NestedNumbers;
  const call: BlackBoxCall = {
    name: fcn.name || 'fcn',
    inputs: args.flatMap((a) => a.terms),
    run: (x) => {
      let from = 0;
      const y = invoke(
        ...args.map((a) => {
          const part = nestValues(a.size, x.slice(from, from + a.length));
          from += a.length;
          return part;
        })
      );
      const { size, values } = readNestedNumbers(fn, y, 'the function value');
      if (!sameSize(size, shape.size)) {
        throw new RangeError(
          `${fn}: the function returned size [${size.join(', ')}], expected [${shape.size.join(', ')}]`
        );
      }
      return values;
    },
  };
  return new OptimizationExpression(
    shape,
    Array.from({ length: count }, (_, i) => callTerm(call, i))
  );
}
