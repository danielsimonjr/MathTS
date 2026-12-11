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
import type { BigNumber as CompatBigNumber } from './bignumber.js';
import type { CollectionMatrix, MathArray, MathNumericType } from './collection-types.js';
import type { MathjsFraction } from './mathjs-fraction-class.js';
import type { MathjsComplexValue } from './mathjs-complex-class.js';
import type {
  BridgeMatrix,
  PublicAbs,
  PublicAdd,
  PublicExp,
  PublicLog,
  PublicSqrt,
  bernoulli,
  dotMultiply,
  multiply,
  polynomialRoot,
  subtract,
} from '@danielsimonjr/mathts-functions';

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
export type CompatMultiply = {
  (left: number[][], right: number[][]): number[][];
  (left: number[], right: number[][]): number[];
  (left: MathNumericType[], right: MathArray[]): MathNumericType[];
  (left: BridgeMatrix, right: MathArray[]): BridgeMatrix;
  (left: CollectionMatrix, right: CollectionMatrix): CollectionMatrix;
  (left: BridgeMatrix, right: BridgeMatrix): BridgeMatrix;
} & NumericStringArithmetic &
  BinaryMultiply;
/** `dotMultiply`. */
export type CompatDotMultiply = typeof dotMultiply;
/** `sqrt`. */
export type CompatSqrt = ((value: CompatBigNumber) => CompatBigNumber | MathjsComplexValue) &
  ((value: BigNumber) => BigNumber | Complex) &
  PublicSqrt;
/** `abs`: a Fraction or BigNumber keeps its type. */
export type CompatAbs = {
  (value: MathjsFraction): MathjsFraction;
  (value: CompatBigNumber): CompatBigNumber;
} & PublicAbs;
/** `exp`. */
export type CompatExp = ((value: CompatBigNumber) => CompatBigNumber) & PublicExp;

/** The two-argument arctangent of real numbers returns a numeric angle. */
export type CompatAtan2 = ((y: number, x: number) => number) & TypedFunction;

/** Bernoulli numbers retain decimal precision or exact rational arithmetic. */
export type CompatBernoulli = {
  (index: number): number;
  (index: CompatBigNumber): CompatBigNumber;
  (index: MathjsFraction | bigint): MathjsFraction;
} & typeof bernoulli;
/** `log`. */
export type CompatLog = PublicLog;
/** `divide`, `pow`, `fix`, `gcd`, `lcm`, `invmod`, `round`, `floor` and `ceil`. */
export type CompatTypedArithmetic = TypedFunction;

/** GCD reduces BigNumbers and computes elementwise results across multiple number collections. */
export type CompatGcd = {
  (left: CompatBigNumber, right: CompatBigNumber, ...rest: CompatBigNumber[]): CompatBigNumber;
  (
    matrices: [CollectionMatrix<number>, CollectionMatrix<number>, ...CollectionMatrix<number>[]]
  ): CollectionMatrix<number>;
  (left: number[][], right: number[][], ...rest: number[][][]): number[][];
} & CompatTypedArithmetic;

/** Roots of a linear, quadratic, or cubic polynomial in ascending coefficient order. */
export type CompatPolynomialRoot = ((
  constantCoeff: number | Complex,
  linearCoeff: number | Complex,
  quadraticCoeff?: number | Complex,
  cubicCoeff?: number | Complex
) => (number | MathjsComplexValue)[]) &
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
