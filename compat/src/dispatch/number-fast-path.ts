/**
 * Number fast paths of the scalar shims: unary (#889) and binary (#2757).
 *
 * The file is `number-fast-path.ts` because it holds both tables; it was
 * `unary-fast-path.ts` while it held only the unary one.
 *
 * Internal: not re-exported from the package entry, so the public export surface is unchanged.
 * `shims.ts` builds each unary shim from the unary table, and `index.ts` reads it to skip the
 * config wrapper for a lone number argument. The binary table holds the result of two numbers
 * for the dispatch functions that mathjs 15.3.0 computes as plain number arithmetic
 * (`addNumber`, `subtractNumber`) under every config.
 */

/** The number fast path of one unary shim: the Math function and its real domain. */
export interface UnaryNumberFastPath {
  readonly fastNumber: (x: number) => number;
  readonly inReal: (x: number) => boolean;
}

const ALL_REAL: (x: number) => boolean = () => true;

/** Number fast path per unary scalar shim. */
export const UNARY_NUMBER_FAST_PATH = {
  sin: { fastNumber: Math.sin, inReal: ALL_REAL },
  cos: { fastNumber: Math.cos, inReal: ALL_REAL },
  tan: { fastNumber: Math.tan, inReal: ALL_REAL },
  // mathjs 15.3.0 takes `Math.asin` only inside [-1, 1]. Every other number,
  // ±Infinity and NaN included, is complex.js `asin` of `Complex(x, 0)` (#1789).
  asin: { fastNumber: Math.asin, inReal: (x: number) => x >= -1 && x <= 1 },
  acos: { fastNumber: Math.acos, inReal: (x: number) => x >= -1 && x <= 1 },
  atan: { fastNumber: Math.atan, inReal: ALL_REAL },
  sqrt: { fastNumber: Math.sqrt, inReal: (x: number) => x >= 0 },
  abs: { fastNumber: Math.abs, inReal: ALL_REAL },
  exp: { fastNumber: Math.exp, inReal: ALL_REAL },
  log: { fastNumber: Math.log, inReal: (x: number) => x >= 0 },
} as const satisfies Record<string, UnaryNumberFastPath>;

/** The number fast path of one binary function: its result for exactly two numbers. */
export type BinaryNumberFastPath = (a: number, b: number) => number;

/** Number fast path per binary dispatch function: mathjs `addNumber` and `subtractNumber`. */
export const BINARY_NUMBER_FAST_PATH = {
  add: (a: number, b: number) => a + b,
  subtract: (a: number, b: number) => a - b,
} as const satisfies Record<string, BinaryNumberFastPath>;

const binaryFastPaths = new WeakMap<object, BinaryNumberFastPath>();

/**
 * Record that `fn` returns `op(a, b)` for a call with exactly two number arguments.
 *
 * A wrapper of `fn` (the expression-scope wrapper of `mathjs-factory-expression.ts`) reads
 * it with {@link binaryNumberFastPathOf} and computes two numbers itself. A wrapper that
 * forwards such a call reads `arguments`; V8 then keeps the arguments object of every call
 * alive for the deoptimization of the untaken branch, which costs more than the add.
 *
 * @param fn - The function whose two-number result `op` computes.
 * @param op - The two-number result, an entry of {@link BINARY_NUMBER_FAST_PATH}.
 */
export function registerBinaryNumberFastPath(fn: object, op: BinaryNumberFastPath): void {
  binaryFastPaths.set(fn, op);
}

/**
 * The two-number result of `fn` that {@link registerBinaryNumberFastPath} recorded, if any.
 *
 * @param fn - A function.
 * @returns The fast path, or `undefined` when `fn` has none.
 */
export function binaryNumberFastPathOf(fn: object): BinaryNumberFastPath | undefined {
  return binaryFastPaths.get(fn);
}
