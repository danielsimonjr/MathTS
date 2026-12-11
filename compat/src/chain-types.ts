/**
 * Type surface of the GC12 fluent `chain` API (mathjs 15.3.0 Chain parity,
 * #1575 G20). Declared beside {@link ./chain.ts} so the runtime module stays
 * executable-code only.
 */
import type { BridgeMatrix } from '@danielsimonjr/mathts-functions';
import type { VectorCallback } from './compat-vector-callback-types.js';
import type { BigNumber } from './bignumber.js';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathNumericType,
  MathScalarType,
} from './collection-types.js';
import type { mathjsFractionClass as Fraction } from './mathjs-fraction-class.js';
import type { MathNode, MathScope } from './expression-types.js';
import type { mathTyped } from '@danielsimonjr/mathts-core';

/**
 * mathjs 15.3.0 `MathJsChain` (`types/index.d.ts`; `testTypes.ts` writes
 * `chain(1).add(2).done()`). This is {@link Chain}, the type `chain()` returns.
 * Its method index is `(...args: unknown[]) => Chain`, so `add` and `done` are
 * callable. A mapped `(...args: unknown[]) => MathJsChain` over `MathJsInstance`
 * is not a type `chain(1)` can inhabit: numeric `done()` returns the held value
 * and drops that index. Intersecting the mapped type back on widens every method
 * and accepts calls the numeric overloads reject.
 *
 * The fluent chain object mathjs `chain()` returns: every instance method returns
 * another `Chain` (via `ChainMethods`), and `done()` unwraps the held value.
 */
export type Chain = ChainMethods & ChainUnwrap;

/**
 * Public mathjs 15.3.0 `MathJsChain<TValue>`: a {@link Chain} whose `done()`
 * returns the held value type and whose typed methods carry it. `MathJsChain`
 * with no argument (or `unknown`) is the open {@link Chain}; `MathJsChain<number>` is not assignable to `MathJsChain<string>`.
 */
export type MathJsChain<TValue = unknown> = unknown extends TValue
  ? Chain
  : { done(): TValue } & ValueChainMethods<TValue> & Chain;

/** Methods whose result on number arguments is a number (mathjs 15.3.0 declarations). */
type NumberPreservingMethod =
  | 'abs'
  | 'cbrt'
  | 'ceil'
  | 'clone'
  | 'cube'
  | 'exp'
  | 'expm1'
  | 'fix'
  | 'floor'
  | 'round'
  | 'sqrt'
  | 'square'
  | 'unaryMinus';

/** A chain method that keeps a number chain numeric and otherwise stays an open {@link Chain}. */
interface NumberChainMethod {
  (...args: number[]): MathJsChain<number>;
  (...args: unknown[]): Chain;
}

/** Binary methods: the chain supplies the first operand, so one more is required. */
type NumberBinaryMethod = 'add' | 'divide' | 'mod' | 'multiply' | 'subtract';

/** A binary chain method that keeps a number chain numeric. */
interface NumberBinaryChainMethod {
  (first: number, ...rest: number[]): MathJsChain<number>;
  (first: unknown, ...rest: unknown[]): Chain;
}

/** `format` always holds a string, whatever the chain held before. */
interface FormatChainMethod {
  format(...args: unknown[]): MathJsChain<string>;
}

/** Methods with a known result for the held value type `T`; `T` propagates through them. */
type ValueChainMethods<T> = FormatChainMethod &
  ([T] extends [number]
    ? { [K in NumberPreservingMethod]: NumberChainMethod } & {
        [K in NumberBinaryMethod]: NumberBinaryChainMethod;
      }
    : unknown);

/** A parsed or resolved expression retains its scalar or list shape when unwrapped. */
type NodeChain<T extends MathNode | MathNode[]> = {
  resolve(scope?: MathScope): NodeChain<T>;
  done(): T;
} & Chain;

type FractionPartInput = number | bigint | BigNumber | Fraction | MathCollection<MathScalarType>;
type FractionPartValue<T> =
  T extends CollectionMatrix<MathScalarType>
    ? CollectionMatrix<bigint>
    : T extends MathArray<MathScalarType>
      ? MathArray<bigint>
      : bigint;

/** These scalar functions reject a chain holding an array or matrix. */
type CollectionChain = Record<
  'cbrt' | 'cube' | 'exp' | 'expm1',
  (this: never, ...args: unknown[]) => Chain
> &
  Chain;

/** Scalar dimensions use the configured matrix storage when creating ones or zeros. */
type ScalarSizeBuilders<T> = T extends number | BigNumber
  ? Record<
      'ones' | 'zeros',
      {
        (): FractionPartChain<MathCollection<T extends number ? number : BigNumber>>;
        (format: string): Chain;
      }
    >
  : unknown;

/** Adding numbers to a held number keeps the fluent result numeric. */
type NumberAddition<T> = T extends number
  ? {
      add(first: number, ...rest: number[]): FractionPartChain<number>;
      add(first: unknown, ...rest: unknown[]): Chain;
    }
  : unknown;

/** Numerators and denominators have bigint elements and retain the collection storage. */
type FractionPartChain<T, R = FractionPartValue<T>> = {
  done(): T;
  num(): FractionPartChain<R>;
  den(): FractionPartChain<R>;
} & NumberAddition<T> &
  ValueChainMethods<T> &
  ScalarSizeBuilders<T> &
  (T extends MathCollection<MathScalarType> ? CollectionChain : Chain);

/** Filtering keeps the vector element type but can change its length. */
type FilteredVectorChain<V extends MathNumericType[]> = {
  filter(predicate: VectorCallback<V[number], boolean> | RegExp): FilteredVectorChain<V[number][]>;
  // Built-in predicates expose the typed dispatcher, which has an unknown call result.
  filter(
    predicate: typeof import('@danielsimonjr/mathts-functions').isPositive
  ): FilteredVectorChain<V[number][]>;
} & FractionPartChain<V>;

/** The chain operations with a known result for specific input types. */
export interface CompatChainFactory {
  <T extends string | string[]>(
    value: T
  ): {
    parse(options?: unknown): NodeChain<T extends string ? MathNode : MathNode[]>;
  } & Chain;
  <T extends MathNode | MathNode[]>(
    value: T
  ): NodeChain<T extends MathNode ? MathNode : MathNode[]>;
  <V extends MathNumericType[]>(value: V): FilteredVectorChain<V>;
  <T extends FractionPartInput>(value: T): FractionPartChain<T>;
  (value: BridgeMatrix): CollectionChain;
  (value?: unknown): Chain;
}

/** Method index for {@link Chain}: any method name resolves to a chain-returning
 * function, so the type stays open like mathjs's own `Chain` declaration. */
export interface ChainMethods {
  [method: string]: (...args: unknown[]) => Chain;
}

/** The fixed non-method surface of a {@link Chain}: unwrappers plus the mathjs
 * serialization brand fields. */
export interface ChainUnwrap {
  done(): unknown;
  valueOf(): unknown;
  toString(): string;
  toJSON(): { mathjs: 'Chain'; value: unknown };
  type: 'Chain';
  isChain: true;
  value: unknown;
}

/** Renders a chain value to a string, as `Chain.toString` does — the compat
 * instance's `format` by default, overridable through `createChain` options. */
export type FormatFn = (value: unknown, options?: Record<string, unknown>) => string;

/** The slice of the core typed dispatcher a chain needs: recognize typed functions
 * and resolve the single implementation matching a call's argument list. */
export type TypedLike = typeof mathTyped & {
  isTypedFunction: (value: unknown) => boolean;
  resolve: (
    fn: unknown,
    args: unknown[]
  ) => { params: unknown[]; implementation: (...args: unknown[]) => unknown } | null;
};

/** The runtime shape a created chain object carries before the proxy wraps it. */
export interface CompatChainInstance {
  type: 'Chain';
  isChain: true;
  value: unknown;
  done(): unknown;
  valueOf(): unknown;
  toString(): string;
  toJSON(): { mathjs: 'Chain'; value: unknown };
}

/** Constructor surface of the concrete `Chain` class handed out by
 * `createChain`: constructible with an optional initial value, with the
 * mathjs `Chain.fromJSON` static. */
export interface CompatChainCtor {
  new (value?: unknown): CompatChainInstance & Chain;
  fromJSON(json: { value: unknown }): CompatChainInstance & Chain;
  /** Install a fluent method on chains created by this constructor. */
  createProxy(name: string, operation: (...args: never[]) => unknown): void;
}

/** Options for `createChain`: override the `format` used by `Chain.toString`, the
 * typed dispatcher used for method resolution, and the instance's `on` used to
 * pick up `import`-ed functions as chain methods. */
export interface CreateChainOptions {
  format?: FormatFn;
  typed?: TypedLike;
  on?: (event: string, callback: (...args: unknown[]) => void) => void;
}
