/** Return true if `x` is 0 or NaN. */
export function notNumber(x: number): boolean {
  return !x;
}

/** Return true if `x` or `y` is truthy (not 0 and not NaN). */
export function orNumber(x: number, y: number): boolean {
  return !!(x || y);
}

/** Return true if exactly one of `x` and `y` is truthy (not 0 and not NaN). */
export function xorNumber(x: number, y: number): boolean {
  return !!x !== !!y;
}

/** Return true if `x` and `y` are both truthy (not 0 and not NaN). */
export function andNumber(x: number, y: number): boolean {
  return !!(x && y);
}
