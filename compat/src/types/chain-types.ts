/**
 * Type surface of the GC12 fluent `chain` API (mathjs 15.3.0 Chain parity,
 * #1575 G20). Declared beside {@link ./chain.ts} so the runtime module stays
 * executable-code only.
 */
import type { BridgeMatrix, StringResult } from '@danielsimonjr/mathts-functions';
import type { VectorCallback } from './compat-vector-callback-types.js';
import type { BigNumber } from '../bignumber/bignumber.js';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathNumericType,
  MathScalarType,
} from './collection-types.js';
import type { mathjsFractionClass as Fraction } from '../fraction/mathjs-fraction-class.js';
import type { MathNode, MathScope } from './expression-types.js';
import type { mathTyped } from '@danielsimonjr/mathts-core';
import type { MathJsInstance } from '../instance/instance-core.js';
import type { CompatIndexToken } from '../instance/instance-symbols.js';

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
 * returns the held value type and whose methods carry the result type of the
 * matching instance overload. `MathJsChain` with no argument (or `unknown`) is
 * the open {@link Chain}; `MathJsChain<number>` is not assignable to
 * `MathJsChain<string>`.
 */
export type MathJsChain<TValue = unknown> = unknown extends TValue
  ? Chain
  : [TValue] extends [Fraction]
    ? FractionRejects & Omit<ValueChain<TValue>, 'cbrt'> & OpenChainBody
    : ValueChain<TValue> & OpenChainBody;

/**
 * The call signatures of `Fn` as `[parameters, result]` pairs in declaration
 * order. Matching one pattern with 40 signatures reads the last 40 overloads
 * of `Fn`; a function with fewer repeats its first signature in the free slots.
 */
type ChainOverloads<Fn> = Fn extends {
  (...args: infer A1): infer R1;
  (...args: infer A2): infer R2;
  (...args: infer A3): infer R3;
  (...args: infer A4): infer R4;
  (...args: infer A5): infer R5;
  (...args: infer A6): infer R6;
  (...args: infer A7): infer R7;
  (...args: infer A8): infer R8;
  (...args: infer A9): infer R9;
  (...args: infer A10): infer R10;
  (...args: infer A11): infer R11;
  (...args: infer A12): infer R12;
  (...args: infer A13): infer R13;
  (...args: infer A14): infer R14;
  (...args: infer A15): infer R15;
  (...args: infer A16): infer R16;
  (...args: infer A17): infer R17;
  (...args: infer A18): infer R18;
  (...args: infer A19): infer R19;
  (...args: infer A20): infer R20;
  (...args: infer A21): infer R21;
  (...args: infer A22): infer R22;
  (...args: infer A23): infer R23;
  (...args: infer A24): infer R24;
  (...args: infer A25): infer R25;
  (...args: infer A26): infer R26;
  (...args: infer A27): infer R27;
  (...args: infer A28): infer R28;
  (...args: infer A29): infer R29;
  (...args: infer A30): infer R30;
  (...args: infer A31): infer R31;
  (...args: infer A32): infer R32;
  (...args: infer A33): infer R33;
  (...args: infer A34): infer R34;
  (...args: infer A35): infer R35;
  (...args: infer A36): infer R36;
  (...args: infer A37): infer R37;
  (...args: infer A38): infer R38;
  (...args: infer A39): infer R39;
  (...args: infer A40): infer R40;
}
  ? [
      [A1, R1],
      [A2, R2],
      [A3, R3],
      [A4, R4],
      [A5, R5],
      [A6, R6],
      [A7, R7],
      [A8, R8],
      [A9, R9],
      [A10, R10],
      [A11, R11],
      [A12, R12],
      [A13, R13],
      [A14, R14],
      [A15, R15],
      [A16, R16],
      [A17, R17],
      [A18, R18],
      [A19, R19],
      [A20, R20],
      [A21, R21],
      [A22, R22],
      [A23, R23],
      [A24, R24],
      [A25, R25],
      [A26, R26],
      [A27, R27],
      [A28, R28],
      [A29, R29],
      [A30, R30],
      [A31, R31],
      [A32, R32],
      [A33, R33],
      [A34, R34],
      [A35, R35],
      [A36, R36],
      [A37, R37],
      [A38, R38],
      [A39, R39],
      [A40, R40],
    ]
  : [];

/**
 * The result of the first overload whose parameters accept `Args`, as a
 * one-element tuple, or `[]` when none does. A signature that takes any
 * argument list (`(...args: unknown[])`) says nothing about the result and is
 * skipped, so such a method keeps the open {@link Chain}.
 */
type FirstOverloadResult<List, Args extends readonly unknown[]> = List extends [
  infer Pair,
  ...infer Tail,
]
  ? Pair extends [infer Params extends readonly unknown[], infer Result]
    ? unknown[] extends Params
      ? FirstOverloadResult<Tail, Args>
      : Args extends Params
        ? [Result]
        : FirstOverloadResult<Tail, Args>
    : FirstOverloadResult<Tail, Args>
  : [];

/** The chain a method returns: the typed chain of the matching overload's result, else the open chain. */
type ChainResult<Fn, Held, Rest extends readonly unknown[]> =
  FirstOverloadResult<ChainOverloads<Fn>, [Held, ...Rest]> extends [infer Result]
    ? [Result] extends [Fraction]
      ? MathJsChain<Result>
      : ValueChain<Result> & OpenChainBody
    : Chain;

/** Methods whose result on number arguments is a number (mathjs 15.3.0 declarations). */
type NumberPreservingMethod =
  | 'abs'
  | 'cbrt'
  | 'ceil'
  | 'cube'
  | 'exp'
  | 'expm1'
  | 'fix'
  | 'floor'
  | 'round'
  | 'sqrt'
  | 'square'
  | 'unaryMinus';

/** Binary methods: the chain supplies the first operand, so one more is required (`chain(2).add()` is rejected). */
type NumberBinaryMethod = 'add' | 'divide' | 'mod' | 'multiply' | 'subtract';

/** Both runtimes throw when these chain methods get an argument (mathjs declares none). */
type ArgumentlessMethod = 'index';

/**
 * `pickRandom` on a held array: one element with no count, an array of elements
 * with a count (both runtimes; `chain([1, 2, 3]).pickRandom(2)` holds `[x, y]`).
 * A nested array is flattened first.
 */
type PickRandomChainMethod = {
  <Element>(this: { done(): readonly Element[] }): MathJsChain<FlatElement<Element>>;
  <Element>(
    this: { done(): readonly Element[] },
    count: number,
    weights?: readonly number[]
  ): MathJsChain<FlatElement<Element>[]>;
};

/** Both runtimes flatten a nested array before picking (`chain([[1, 2]]).pickRandom()` holds a number). */
type FlatElement<Element> = Element extends readonly (infer Inner)[] ? FlatElement<Inner> : Element;

/** `string` keeps an array's shape and a matrix's type; a scalar becomes a string (both runtimes). */
type StringChainResult<Held> = Held extends readonly unknown[]
  ? StringResult<Held>
  : Held extends { toArray(): unknown }
    ? BridgeMatrix
    : string;

/** `numeric(value, outputType)` result per output type (both runtimes). */
type NumericOutput = { number: number; bigint: bigint; BigNumber: BigNumber; Fraction: Fraction };

/**
 * The mathjs 15.3.0 declaration that a method states ahead of the instance
 * overloads: `format` always holds a string, and the number methods keep a
 * number chain numeric (where compat's `sqrt` of a number says `number | Complex`).
 */
type DeclaredChainMethod<K> = K extends 'format'
  ? (...args: unknown[]) => MathJsChain<string>
  : K extends 'index'
    ? () => MathJsChain<CompatIndexToken>
    : K extends 'numeric'
      ? <Output extends keyof NumericOutput>(
          this: { done(): string | number | BigNumber | Fraction },
          outputType: Output
        ) => MathJsChain<NumericOutput[Output]>
      : K extends 'clone'
        ? <Held>(this: { done(): Held }) => MathJsChain<Held>
        : K extends 'pickRandom'
          ? PickRandomChainMethod
          : K extends 'string'
            ? <Held>(this: { done(): Held }) => MathJsChain<StringChainResult<Held>>
            : K extends NumberPreservingMethod
              ? (this: { done(): number }, ...args: number[]) => MathJsChain<number>
              : K extends NumberBinaryMethod
                ? (
                    this: { done(): number },
                    first: number,
                    ...rest: number[]
                  ) => MathJsChain<number>
                : unknown;

/**
 * Every instance function as a chain method, as mathjs declares `MathJsChain`:
 * the chain supplies the first argument. The held type is read from the
 * receiver's `done()`, so the members do not depend on it and a held type only
 * changes `done()`. An instance augmentation (`declare module` on
 * `MathJsInstance`) adds its functions here too.
 */
type ValueChainMembers = {
  [K in keyof MathJsInstance]-?: K extends ArgumentlessMethod
    ? DeclaredChainMethod<K>
    : DeclaredChainMethod<K> &
        (<Held, Rest extends (K extends NumberBinaryMethod ? [unknown, ...unknown[]] : unknown[])>(
          this: { done(): Held },
          ...rest: Rest
        ) => ChainResult<MathJsInstance[K], Held, Rest>);
};

/** A chain that holds a `T`: the typed instance methods plus `done(): T`. */
interface ValueChain<T> extends ValueChainMembers {
  done(): T;
}

/** The open {@link Chain} without its `done()`, so a typed `done()` decides the held type. */
type OpenChainBody = ChainMethods & Omit<ChainUnwrap, 'done'>;

/** A parsed or resolved expression retains its scalar or list shape when unwrapped. */
type NodeChain<T extends MathNode | MathNode[]> = {
  resolve(scope?: MathScope): NodeChain<T>;
} & ValueChain<T> &
  OpenChainBody;

type FractionPartInput = number | bigint | BigNumber | Fraction | MathCollection<MathScalarType>;
type FractionPartValue<T> =
  T extends CollectionMatrix<MathScalarType>
    ? CollectionMatrix<bigint>
    : T extends MathArray<MathScalarType>
      ? MathArray<bigint>
      : bigint;

/** These scalar functions reject a chain holding an array or matrix. */
type ScalarOnlyMethod = 'cbrt' | 'cube' | 'exp' | 'expm1';
type CollectionRejects = Record<ScalarOnlyMethod, (this: never, ...args: unknown[]) => Chain>;
/** `cbrt` has no Fraction signature: both runtimes throw converting a Fraction to BigNumber. */
type FractionRejects = Record<'cbrt', (this: never, ...args: unknown[]) => Chain>;
/** A chain holding a matrix: typed members except the scalar-only ones, which reject it. */
type MatrixChain = CollectionRejects &
  Omit<ValueChain<BridgeMatrix>, ScalarOnlyMethod> &
  OpenChainBody;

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
  ScalarSizeBuilders<T> &
  (T extends MathCollection<MathScalarType>
    ? CollectionRejects & Omit<ValueChainMembers, ScalarOnlyMethod>
    : T extends number | BigNumber
      ? Omit<ValueChainMembers, 'ones' | 'zeros'>
      : T extends Fraction
        ? FractionRejects & Omit<ValueChainMembers, 'cbrt'>
        : ValueChainMembers) &
  OpenChainBody;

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
  } & MathJsChain<T>;
  <T extends MathNode | MathNode[]>(
    value: T
  ): NodeChain<T extends MathNode ? MathNode : MathNode[]>;
  <V extends MathNumericType[]>(value: V): FilteredVectorChain<V>;
  <T extends FractionPartInput>(value: T): FractionPartChain<T>;
  (value: BridgeMatrix): MatrixChain;
  <T>(value: T): MathJsChain<T>;
  (): Chain;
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
