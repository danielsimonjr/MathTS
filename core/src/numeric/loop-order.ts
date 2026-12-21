/** Maximum order or iteration count that a recurrence or sum loop accepts. */
export const MAX_LOOP_ORDER = 10_000_000;

/**
 * Throw a RangeError when `value` exceeds `max`.
 *
 * @throws RangeError if value is greater than max
 */
export function assertLoopOrder(
  fn: string,
  arg: string,
  value: number,
  max: number = MAX_LOOP_ORDER
): void {
  if (value > max) {
    throw new RangeError(`${fn}: ${arg} = ${value} exceeds the supported maximum of ${max}`);
  }
}
