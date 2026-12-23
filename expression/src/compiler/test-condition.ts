/**
 * The truth test of the expression language: the condition of `a ? b : c`, `if` and `while`.
 *
 * @packageDocumentation
 */

/**
 * Test whether a condition is truthy.
 * Handles numbers, booleans, strings, BigNumbers, Complex numbers.
 */
export function testCondition(condition: unknown): boolean {
  if (
    typeof condition === 'number' ||
    typeof condition === 'boolean' ||
    typeof condition === 'string'
  ) {
    return !!condition;
  }

  if (condition) {
    const c = condition as { isZero?: () => boolean; re?: unknown; im?: unknown };
    // BigNumber
    if (typeof c.isZero === 'function') {
      return !c.isZero();
    }
    // Complex
    if (c.re !== undefined || c.im !== undefined) {
      return !!(c.re || c.im);
    }
  }

  if (condition === null || condition === undefined) {
    return false;
  }

  throw new TypeError(`Unsupported type of condition "${typeof condition}"`);
}
