/** Reject complex operands consistently across the ordered comparison factories. */
export function unorderedComplex(): never {
  throw new TypeError('No ordering relation is defined for complex numbers');
}
