/**
 * Call signatures of the compat numeric predicates and `count`, declared as
 * mathjs 15.3.0 declares them and as both runtimes behave (Refs #2484).
 *
 * @packageDocumentation
 */
import type { TypedFunction } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix } from '@danielsimonjr/mathts-functions';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathScalarType,
  MathType,
} from './collection-types.js';

/** Typed-function metadata (`signatures`, `referTo`, ...) every compat function carries. */
type TypedMetadata = Pick<TypedFunction, keyof TypedFunction>;

/**
 * `isBounded(x)`: one boolean for a scalar or a whole collection
 * (`isBounded([1, Infinity])` is `false`). A numeric string and `null` are
 * accepted at run time by both runtimes.
 */
export type CompatIsBounded = ((x: MathType | string | null) => boolean) & TypedMetadata;

/**
 * `isFinite(x)`: a boolean for a scalar; a collection maps element-wise and
 * keeps its storage, holding booleans (mathjs 15.3.0 declares `MathCollection`,
 * whose elements are numeric; both runtimes return booleans).
 */
export type CompatIsFinite = {
  (x: MathScalarType | string | null): boolean;
  <E>(x: MathArray<E>): MathArray<boolean>;
  <E>(x: CollectionMatrix<E>): CollectionMatrix<boolean>;
  // An untyped collection (`MathCollection`, a `sparse(...)` result) keeps
  // mathjs's declared `MathCollection` result; the elements are booleans.
  (x: MathCollection | BridgeMatrix): MathCollection;
} & TypedMetadata;

/** `count(x)`: the number of elements of a collection, or the length of a string. */
export type CompatCount = ((x: MathCollection<unknown> | string | boolean) => number) &
  TypedMetadata;
