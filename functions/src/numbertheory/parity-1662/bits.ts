/**
 * Arbitrary-precision bit manipulation operations (`BitSet`, `BitClear`, `BitFlip`,
 * `BitGet`, `BitLength`) following Wolfram Language two's-complement integer conventions.
 *
 * Uses exact `BigInt` bitwise arithmetic internally so operations on JavaScript `number`
 * values are not truncated to 32-bit signed integers and extend smoothly to `bigint`.
 *
 * @packageDocumentation
 */

const MAX_SAFE_BIG = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIG = BigInt(Number.MIN_SAFE_INTEGER);
/** Upper bound on bit index to prevent excessive BigInt allocation. */
const MAX_BIT_INDEX = 1_000_000n;

function toExactInt(value: unknown, fnName: string, paramName: string): bigint {
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${fnName}: ${paramName} must be a safe integer`);
    }
    return BigInt(value);
  }
  throw new TypeError(`${fnName}: ${paramName} must be an integer number or bigint`);
}

function toBitIndex(k: unknown, fnName: string): bigint {
  const idx = toExactInt(k, fnName, 'k');
  if (idx < 0n) {
    throw new RangeError(`${fnName}: bit index k must be a non-negative integer`);
  }
  if (idx > MAX_BIT_INDEX) {
    throw new RangeError(`${fnName}: bit index k (${idx}) exceeds maximum ${MAX_BIT_INDEX}`);
  }
  return idx;
}

function toSafeNumber(result: bigint, fnName: string): number {
  if (result < MIN_SAFE_BIG || result > MAX_SAFE_BIG) {
    throw new RangeError(
      `${fnName}: result exceeds Number.MAX_SAFE_INTEGER; pass a bigint for arbitrary precision`
    );
  }
  return Number(result);
}

/**
 * Set bit `k` (0-indexed from the least significant bit) of integer `n` to `1`.
 *
 * Follows Wolfram Language `BitSet[n, k]` two's-complement semantics: negative integers
 * have infinitely many leading `1` bits, so setting any bit above the sign boundary leaves
 * a negative integer unchanged where that bit is already `1`.
 *
 * @param n - Integer value (`number` safe integer or `bigint`)
 * @param k - Non-negative bit index (0 = least significant bit)
 * @returns Integer with bit `k` set to `1` (same numeric type as `n`)
 * @throws TypeError if `n` or `k` is not a `number` or `bigint`
 * @throws RangeError if `n` is not a safe integer, `k < 0`, or a `number` result overflows safe integers
 *
 * @example
 * ```ts
 * bitSet(0, 3);    // 8
 * bitSet(5, 1);    // 7
 * bitSet(-2, 0);   // -1
 * bitSet(0n, 64);  // 18446744073709551616n
 * ```
 */
export function bitSet(n: number, k: number): number;
export function bitSet(n: bigint, k: number | bigint): bigint;
export function bitSet(n: number | bigint, k: number | bigint): number | bigint {
  const big = toExactInt(n, 'bitSet', 'n');
  const idx = toBitIndex(k, 'bitSet');
  const res = big | (1n << idx);
  return typeof n === 'bigint' ? res : toSafeNumber(res, 'bitSet');
}

/**
 * Clear bit `k` (0-indexed from the least significant bit) of integer `n` to `0`.
 *
 * Follows Wolfram Language `BitClear[n, k]` two's-complement semantics.
 *
 * @param n - Integer value (`number` safe integer or `bigint`)
 * @param k - Non-negative bit index (0 = least significant bit)
 * @returns Integer with bit `k` cleared to `0` (same numeric type as `n`)
 * @throws TypeError if `n` or `k` is not a `number` or `bigint`
 * @throws RangeError if `n` is not a safe integer, `k < 0`, or a `number` result overflows safe integers
 *
 * @example
 * ```ts
 * bitClear(7, 1);  // 5
 * bitClear(-1, 0); // -2
 * ```
 */
export function bitClear(n: number, k: number): number;
export function bitClear(n: bigint, k: number | bigint): bigint;
export function bitClear(n: number | bigint, k: number | bigint): number | bigint {
  const big = toExactInt(n, 'bitClear', 'n');
  const idx = toBitIndex(k, 'bitClear');
  const res = big & ~(1n << idx);
  return typeof n === 'bigint' ? res : toSafeNumber(res, 'bitClear');
}

/**
 * Flip (toggle) bit `k` (0-indexed from the least significant bit) of integer `n`.
 *
 * Equivalent to `n ^ (1 << k)` in exact two's-complement arithmetic.
 *
 * @param n - Integer value (`number` safe integer or `bigint`)
 * @param k - Non-negative bit index (0 = least significant bit)
 * @returns Integer with bit `k` inverted (same numeric type as `n`)
 * @throws TypeError if `n` or `k` is not a `number` or `bigint`
 * @throws RangeError if `n` is not a safe integer, `k < 0`, or a `number` result overflows safe integers
 *
 * @example
 * ```ts
 * bitFlip(5, 1); // 7
 * bitFlip(7, 1); // 5
 * ```
 */
export function bitFlip(n: number, k: number): number;
export function bitFlip(n: bigint, k: number | bigint): bigint;
export function bitFlip(n: number | bigint, k: number | bigint): number | bigint {
  const big = toExactInt(n, 'bitFlip', 'n');
  const idx = toBitIndex(k, 'bitFlip');
  const res = big ^ (1n << idx);
  return typeof n === 'bigint' ? res : toSafeNumber(res, 'bitFlip');
}

/**
 * Extract bit `k` (0-indexed from the least significant bit) of integer `n`.
 *
 * Follows Wolfram Language `BitGet[n, k]` two's-complement semantics: for negative `n`,
 * all bits above the magnitude are `1` (`bitGet(-1, k) === 1` for all `k >= 0`).
 *
 * @param n - Integer value (`number` safe integer or `bigint`)
 * @param k - Non-negative bit index (0 = least significant bit)
 * @returns `0` or `1`
 * @throws TypeError if `n` or `k` is not a `number` or `bigint`
 * @throws RangeError if `n` is not a safe integer or `k < 0`
 *
 * @example
 * ```ts
 * bitGet(10, 1); // 1
 * bitGet(10, 2); // 0
 * bitGet(-1, 5); // 1
 * ```
 */
export function bitGet(n: number | bigint, k: number | bigint): 0 | 1 {
  const big = toExactInt(n, 'bitGet', 'n');
  const idx = toExactInt(k, 'bitGet', 'k');
  if (idx < 0n) {
    throw new RangeError('bitGet: bit index k must be a non-negative integer');
  }
  // Avoid huge shift allocations when k exceeds the magnitude of n.
  const mag = big < 0n ? ~big : big;
  const magBits = mag === 0n ? 0n : BigInt(mag.toString(2).length);
  if (idx >= magBits) {
    return big < 0n ? 1 : 0;
  }
  return ((big >> idx) & 1n) === 1n ? 1 : 0;
}

/**
 * Number of binary digits required to represent integer `n`.
 *
 * Follows Wolfram Language `BitLength[n]`:
 * - For `n >= 0`: `0` when `n === 0`, otherwise `floor(log2(n)) + 1`.
 * - For `n < 0`: `bitLength(~n) = bitLength(-n - 1)`, so `bitLength(-1) === 0`,
 *   `bitLength(-2) === 1`, `bitLength(-4) === 2`, `bitLength(-5) === 3`.
 *
 * @param n - Integer value (`number` safe integer or `bigint`)
 * @returns Non-negative integer bit length
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n` is a non-integer or unsafe `number`
 *
 * @example
 * ```ts
 * bitLength(0);  // 0
 * bitLength(8);  // 4
 * bitLength(-1); // 0
 * bitLength(-5); // 3
 * ```
 */
export function bitLength(n: number | bigint): number {
  const big = toExactInt(n, 'bitLength', 'n');
  const target = big < 0n ? ~big : big;
  return target === 0n ? 0 : target.toString(2).length;
}
