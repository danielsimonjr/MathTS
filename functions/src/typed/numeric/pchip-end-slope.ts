import { pchipOneSidedEndSlope } from '../../numeric/splines-and-interpolation/helpers.js';

/** Helper: compute shape-preserving Fritsch-Carlson 3-point endpoint slope. */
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
  return pchipOneSidedEndSlope(h0, h1, d0, d1);
}
