/** Helper: compute shape-preserving endpoint slope */
export function pchipEndSlope(
  x0: number,
  x1: number,
  _x2: number,
  _y0: number,
  _y1: number,
  _y2: number,
  d0: number,
  d1: number
): number {
  const h0 = x1 - x0;
  const h1 = _x2 - x1;
  let slope = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);

  if (Math.sign(slope) !== Math.sign(d0)) {
    slope = 0;
  } else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(slope) > 3 * Math.abs(d0)) {
    slope = 3 * d0;
  }

  return slope;
}
