/** Splitter of Dekker's exact product, 2^27 + 1. */
export const SPLITTER = 134217729;

/** Below this, the square of a number loses the low half of its Dekker product to underflow. */
export const SPLIT_MIN = 2 ** -484;

/** Above this, Dekker's split `SPLITTER·x` could overflow. */
export const SPLIT_LIMIT = 2 ** 990;

/**
 * `productError` for a first factor that may be too large for Dekker's split (|p| up to 2^1024,
 * |q| ≤ 1): the product is formed at 2^-40 scale, where it is exact to the same bits, and the
 * error scaled back.
 */
export function largeProductError(p: number, q: number, h: number): number {
  if (Math.abs(p) < SPLIT_LIMIT) return productError(p, q, h);
  return productError(p * 2 ** -40, q, h * 2 ** -40) * 2 ** 40;
}

/** The exact error `p·q − h` of the rounded product `h = fl(p·q)` (Dekker 1971). */
export function productError(p: number, q: number, h: number): number {
  let t = SPLITTER * p;
  const ph = t - (t - p);
  const pl = p - ph;
  t = SPLITTER * q;
  const qh = t - (t - q);
  const ql = q - qh;
  return ph * qh - h + ph * ql + pl * qh + pl * ql;
}
