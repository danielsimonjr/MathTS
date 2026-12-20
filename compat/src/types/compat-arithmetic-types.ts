/**
 * The declared types of the arithmetic functions of the compat root (#1787, #1853).
 *
 * The functions themselves are those of the default compat instance, built from the
 * mathjs 15.3.0 factories (`named-dispatch-exports.ts`). These are the types that the
 * earlier hand-written shims declared, kept so that the published declarations of the
 * named exports, of the `shims` namespace and of `MathInstance` do not change.
 *
 * @packageDocumentation
 */
import type { BigNumber, Complex, TypedFunction, UnitInstance } from '@danielsimonjr/mathts-core';
import type { BigNumber as CompatBigNumber } from '../bignumber/bignumber.js';
import type { CollectionMatrix, MathArray, MathNumericType } from './collection-types.js';
import type { CompatFractionValue } from '../fraction/fraction-class.js';
import type { CompatComplexValue } from '../complex/complex-class.js';
import type {
  BridgeMatrix,
  PublicAbs,
  PublicAdd,
  PublicExp,
  PublicLog,
  PublicSqrt,
  bernoulli,
  dotDivide,
  dotMultiply,
  dotPow,
  multiply,
  polynomialRoot,
  subtract,
} from '@danielsimonjr/mathts-functions';

// The native dispatcher ends with an unknown catch-all. Keep the concrete
// overloads in order and validate text literals on the instance boundary.
type ConcreteCalls<List> = List extends [infer Head, ...infer Tail]
  ? Head extends [infer Args extends unknown[], infer Result]
    ? unknown extends Args[0] | Args[1]
      ? ConcreteCalls<Tail>
      : ((...args: Args) => Result) & ConcreteCalls<Tail>
    : never
  : unknown;
type NumericOperand<T> = T extends string
  ? string extends T
    ? T
    : T extends `${number}`
      ? T
      : never
  : T;
type InstanceArithmetic<Fn> = Pick<Fn, keyof Fn> &
  ConcreteCalls<import('./compat-types.js').ChainOverloads<Fn>> & {
    (a: object, b: unknown, ...rest: unknown[]): unknown;
    (a: unknown, b: object, ...rest: unknown[]): unknown;
    <const A, const B>(
      a: A & NumericOperand<A>,
      b: B & NumericOperand<B>,
      ...rest: unknown[]
    ): unknown;
  };

/** Add with numeric text conversion on an instance. */
export type InstanceAdd = NumberMatrixBinary & NumericText & InstanceArithmetic<PublicAdd>;
/** Multiply with numeric text conversion on an instance. */
export type InstanceMultiply = MatrixMultiply & NumericText & InstanceArithmetic<typeof multiply>;
type NumericText = <const A extends number | string, const B extends number | string>(
  a: A & NumericOperand<A>,
  b: B & NumericOperand<B>,
  ...rest: (string | number)[]
) => number;

/** Text operands of the variadic arithmetic convert to numbers. */
type NumericStringArithmetic = (
  left: string | number,
  right: string | number,
  ...rest: (string | number)[]
) => number;
type OneArg = <T>(value: T) => T;
type NumberMatrixBinary = (
  left: CollectionMatrix<number>,
  right: CollectionMatrix<number>
) => CollectionMatrix<number>;

/** `add`: variadic, text operands convert. */
export type CompatAdd = CompatNamespaceAdd & OneArg;
/** `shims.add`. */
export type CompatNamespaceAdd = NumberMatrixBinary & NumericStringArithmetic & PublicAdd;
/** `subtract`. */
export type CompatSubtract = NumberMatrixBinary & typeof subtract;
// Retain the native overloads and metadata while replacing its unrestricted dispatch signature.
type BinaryMultiply = typeof multiply extends infer Direct & ((...args: unknown[]) => unknown)
  ? Direct & ((left: unknown, right: unknown, ...rest: unknown[]) => unknown)
  : never;

/** Multiplying a vector or matrix by a two-dimensional array preserves the output storage. */
export type CompatMultiply = MatrixMultiply & NumericStringArithmetic & BinaryMultiply;
type MatrixMultiply = {
  (left: number[][], right: number[][]): number[][];
  (left: number[], right: number[][]): number[];
  (left: MathNumericType[], right: MathArray[]): MathNumericType[];
  (left: BridgeMatrix, right: MathArray[]): BridgeMatrix;
  (left: CollectionMatrix, right: CollectionMatrix): CollectionMatrix;
  (left: BridgeMatrix, right: BridgeMatrix): BridgeMatrix;
};
/**
 * Element-wise binary operators: a number pair gives `Scalar`, a collection operand
 * maps element-wise and keeps its storage (a matrix operand gives a matrix).
 */
type ElementwiseCollections<Scalar> = {
  (left: UnitInstance, right: number): UnitInstance;
  (left: MathArray<number>, right: number | MathArray<number>): MathArray<Scalar>;
  (left: number, right: MathArray<number>): MathArray<Scalar>;
  (
    left: CollectionMatrix<number>,
    right: number | MathArray<number> | CollectionMatrix<number>
  ): CollectionMatrix<Scalar>;
  (left: number | MathArray<number>, right: CollectionMatrix<number>): CollectionMatrix<Scalar>;
  (left: BridgeMatrix, right: number | MathArray<number> | BridgeMatrix): CollectionMatrix;
  (left: number | MathArray<number>, right: BridgeMatrix): CollectionMatrix;
};
/** `dotDivide` and `dotMultiply`: exact types keep their type, a number times a Unit is a Unit. */
type ElementwiseProductQuotient = {
  (left: number, right: number): number;
  (left: CompatBigNumber, right: CompatBigNumber): CompatBigNumber;
  (left: CompatFractionValue, right: CompatFractionValue): CompatFractionValue;
  (left: number, right: UnitInstance): UnitInstance;
  (left: CollectionMatrix<number>, right: UnitInstance): CollectionMatrix;
} & ElementwiseCollections<number>;
/** `dotMultiply`. */
export type CompatDotMultiply = ElementwiseProductQuotient & typeof dotMultiply;
/** `dotDivide`. */
export type CompatDotDivide = ElementwiseProductQuotient & typeof dotDivide;
/** `dotPow`: a negative base with a fractional exponent is Complex in both runtimes (`dotPow(-8, 1/3)`). */
export type CompatDotPow = ((left: number, right: number) => number | Complex) &
  ((left: CompatComplexValue, right: number | CompatComplexValue) => CompatComplexValue) &
  ElementwiseCollections<number | Complex> &
  typeof dotPow;
/** `sqrt`. */
export type CompatSqrt = ((value: CompatBigNumber) => CompatBigNumber | CompatComplexValue) &
  ((value: BigNumber) => BigNumber | Complex) &
  PublicSqrt;
/** `abs`: a Fraction or BigNumber keeps its type. */
export type CompatAbs = {
  (value: CompatFractionValue): CompatFractionValue;
  (value: CompatBigNumber): CompatBigNumber;
} & PublicAbs;
/** `cube`: a BigNumber, Fraction or Unit keeps its type (`8 m^3` from `2 m` in both runtimes). */
export type CompatCube = {
  (value: CompatBigNumber): CompatBigNumber;
  (value: CompatFractionValue): CompatFractionValue;
  (value: UnitInstance): UnitInstance;
  (value: number): number;
  (value: Complex): Complex;
};
/** `cbrt`: the principal cube root of a BigNumber is a BigNumber, of a Unit a Unit. */
export type CompatCbrt = {
  (value: CompatBigNumber): CompatBigNumber;
  (value: UnitInstance): UnitInstance;
  (value: number): number;
  (value: Complex, allRoots?: false): Complex;
  (value: Complex, allRoots: true): CollectionMatrix<Complex>;
  (value: Complex, allRoots?: boolean): Complex | CollectionMatrix<Complex>;
};
/** `exp`. */
export type CompatExp = ((value: CompatBigNumber) => CompatBigNumber) & PublicExp;

/** The two-argument arctangent of real numbers returns a numeric angle. */
export type CompatAtan2 = ((y: number, x: number) => number) & TypedFunction;

/** Bernoulli numbers retain decimal precision or exact rational arithmetic. */
export type CompatBernoulli = {
  (index: number): number;
  (index: CompatBigNumber): CompatBigNumber;
  (index: CompatFractionValue | bigint): CompatFractionValue;
} & typeof bernoulli;
/** `log`. */
export type CompatLog = PublicLog;
/**
 * `divide`: the operand types decide the result in both runtimes (mathjs 15.3.0
 * `divide(Unit, Unit): Unit | number`, `divide(Unit, number): Unit`,
 * `divide(number, number): number`); a collection divided by a number keeps its storage.
 */
export type CompatDivide = {
  (left: UnitInstance, right: UnitInstance): UnitInstance | number;
  (left: UnitInstance, right: number): UnitInstance;
  (left: number, right: UnitInstance): UnitInstance;
  (left: number, right: number): number;
  (left: CompatBigNumber, right: CompatBigNumber): CompatBigNumber;
  (left: CompatFractionValue, right: CompatFractionValue): CompatFractionValue;
  (left: MathArray<number>, right: number): MathArray<number>;
  (left: CollectionMatrix<number>, right: number): CollectionMatrix<number>;
} & CompatTypedArithmetic;
/** `pow`, `fix`, `gcd`, `lcm`, `invmod`, `round`, `floor` and `ceil`. */
export type CompatTypedArithmetic = TypedFunction;

/** GCD reduces BigNumbers and computes elementwise results across multiple number collections. */
export type CompatGcd = {
  // A single list reduces to one value; scalars reduce variadically (mathjs 15.3.0 `gcd<T>(...args: T[]): T`).
  (values: readonly number[]): number;
  (values: readonly CompatBigNumber[]): CompatBigNumber;
  (left: number, right: number, ...rest: number[]): number;
  (values: readonly CompatFractionValue[]): CompatFractionValue;
  (
    left: CompatFractionValue,
    right: CompatFractionValue,
    ...rest: CompatFractionValue[]
  ): CompatFractionValue;
  // A list with scalars maps element-wise: `gcd([4, 6], 3)` and `gcd(3, [4, 6])` are `[1, 3]` in both runtimes.
  (values: MathArray<number>, right: number, ...rest: number[]): MathArray<number>;
  (left: number, values: MathArray<number>): MathArray<number>;
  (left: CompatBigNumber, right: CompatBigNumber, ...rest: CompatBigNumber[]): CompatBigNumber;
  (
    matrices: [CollectionMatrix<number>, CollectionMatrix<number>, ...CollectionMatrix<number>[]]
  ): CollectionMatrix<number>;
  (left: number[][], right: number[][], ...rest: number[][][]): number[][];
} & CompatTypedArithmetic;

/** LCM of two or more values; a collection operand maps element-wise and keeps its storage. */
export type CompatLcm = {
  (left: number, right: number, ...rest: number[]): number;
  (left: CompatBigNumber, right: CompatBigNumber, ...rest: CompatBigNumber[]): CompatBigNumber;
  (
    left: CompatFractionValue,
    right: CompatFractionValue,
    ...rest: CompatFractionValue[]
  ): CompatFractionValue;
  (left: MathArray<number> | number, right: MathArray<number>): MathArray<number>;
  (left: MathArray<number>, right: number): MathArray<number>;
  (
    left: CollectionMatrix<number>,
    right: CollectionMatrix<number> | MathArray<number> | number
  ): CollectionMatrix<number>;
  (left: MathArray<number> | number, right: CollectionMatrix<number>): CollectionMatrix<number>;
} & Pick<TypedFunction, keyof TypedFunction>;

/**
 * `hypot` of scalars or of one list (mathjs 15.3.0 `hypot<T>(...args: T[]): T` and
 * `hypot<T>(args: T[]): T`); a mixed number/BigNumber list keeps the native result.
 */
export type CompatHypot = {
  (first: number, ...rest: number[]): number;
  (first: CompatBigNumber, ...rest: CompatBigNumber[]): CompatBigNumber;
  (values: readonly number[] | CollectionMatrix<number>): number;
  (values: readonly CompatBigNumber[]): CompatBigNumber;
  // A list mixing numbers and BigNumbers converts to BigNumber in both runtimes.
  (
    values: readonly (number | CompatBigNumber)[] | CollectionMatrix<number | CompatBigNumber>
  ): CompatBigNumber;
} & Pick<TypedFunction, keyof TypedFunction>;

/** Roots of a linear, quadratic, or cubic polynomial in ascending coefficient order. */
export type CompatPolynomialRoot = ((
  constantCoeff: number | Complex,
  linearCoeff: number | Complex,
  quadraticCoeff?: number | Complex,
  cubicCoeff?: number | Complex
) => (number | CompatComplexValue)[]) &
  typeof polynomialRoot;

type RoundingCollection = readonly unknown[] | BridgeMatrix;

/** Rounding a scalar at every supplied decimal count follows the precision collection's shape. */
export type CompatRounding = {
  (value: CompatBigNumber, decimals?: number | CompatBigNumber): CompatBigNumber;
  (value: number, decimals: number[]): number[];
  (value: number, decimals: MathArray<number>): MathArray<number>;
  (value: number, decimals: CollectionMatrix<number>): CollectionMatrix<number>;
  (value: number | BigNumber, decimals: MathArray<number>): MathArray;
  (value: number | BigNumber, decimals: CollectionMatrix<number>): CollectionMatrix;
  // Rounding a numeric collection keeps its storage (mathjs 15.3.0 `ceil<T extends MathCollection>`).
  <E extends MathNumericType>(
    value: MathArray<E>,
    decimals?: number | CompatBigNumber
  ): MathArray<E>;
  <E extends MathNumericType>(
    value: CollectionMatrix<E>,
    decimals?: number | CompatBigNumber
  ): CollectionMatrix<E>;
  // A Unit is rounded in the valueless unit it names: `ceil(unit('5.2cm'), unit('cm'))`.
  (value: UnitInstance, valuelessUnit: UnitInstance): UnitInstance;
  (
    value: UnitInstance,
    decimals: number | CompatBigNumber,
    valuelessUnit: UnitInstance
  ): UnitInstance;
  // A collection of decimal counts is supported only when rounding a scalar, and a
  // Unit needs a valueless unit (both runtimes throw `Too few arguments`).
  <Args extends unknown[]>(
    ...args: Args extends [RoundingCollection, RoundingCollection] | [UnitInstance] ? never : Args
  ): unknown;
} & Pick<TypedFunction, keyof TypedFunction>;
