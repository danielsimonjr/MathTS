/**
 * Columns of the geometry description matrix for `decsg`: {@link pdecirc},
 * {@link pdeellip}, {@link pdepoly}, {@link pderect}, and {@link pdearcl} for
 * boundary files (MATLAB names).
 *
 * @packageDocumentation
 */

import {
  assertFiniteNumber,
  assertFiniteNumberArray,
  assertPositiveNumber,
} from '../pde-core/validation.js';

/** One shape for `decsg(gd, sf, [label])`. */
export interface PDEShape {
  /** Column of the geometry description matrix. */
  readonly gd: number[];
  /** Name of the shape in a set formula. */
  readonly label: string;
}

function shapeLabel(fn: string, label: unknown): string {
  if (typeof label !== 'string' || !/^[A-Za-z]\w*$/.test(label)) {
    throw new TypeError(`${fn}: label must be a name of letters, digits and underscores`);
  }
  return label;
}

/**
 * Circle (MATLAB `pdecirc(xc, yc, radius, label)`), with the column `[1, xc, yc, radius]`.
 */
export function pdecirc(xc: number, yc: number, radius: number, label = 'C1'): PDEShape {
  const fn = 'pdecirc';
  const gd = [
    1,
    assertFiniteNumber(fn, 'xc', xc),
    assertFiniteNumber(fn, 'yc', yc),
    assertPositiveNumber(fn, 'radius', radius),
  ];
  return { gd, label: shapeLabel(fn, label) };
}

/**
 * Ellipse (MATLAB `pdeellip(xc, yc, a, b, phi, label)`), with the column
 * `[4, xc, yc, a, b, phi]`.
 *
 * @param a - Semi-axis along the direction `phi`
 * @param b - Other semi-axis
 * @param phi - Rotation in radians
 */
export function pdeellip(
  xc: number,
  yc: number,
  a: number,
  b: number,
  phi = 0,
  label = 'E1'
): PDEShape {
  const fn = 'pdeellip';
  const gd = [
    4,
    assertFiniteNumber(fn, 'xc', xc),
    assertFiniteNumber(fn, 'yc', yc),
    assertPositiveNumber(fn, 'a', a),
    assertPositiveNumber(fn, 'b', b),
    assertFiniteNumber(fn, 'phi', phi),
  ];
  return { gd, label: shapeLabel(fn, label) };
}

/**
 * Polygon (MATLAB `pdepoly(x, y, label)`), with the column `[2, n, x..., y...]`.
 *
 * @throws RangeError When there are fewer than 3 vertices or the lengths differ
 */
export function pdepoly(x: readonly number[], y: readonly number[], label = 'P1'): PDEShape {
  const fn = 'pdepoly';
  const xs = assertFiniteNumberArray(fn, 'x', x, 3);
  const ys = assertFiniteNumberArray(fn, 'y', y, 3);
  if (xs.length !== ys.length) throw new RangeError(`${fn}: x and y must have one length`);
  return { gd: [2, xs.length, ...xs, ...ys], label: shapeLabel(fn, label) };
}

/**
 * Rectangle from two opposite corners (MATLAB `pderect([xmin xmax ymin ymax], label)`),
 * with the column `[3, 4, x1, x2, x2, x1, y1, y1, y2, y2]`.
 *
 * @throws RangeError When the rectangle has no area
 */
export function pderect(xy: readonly number[], label = 'R1'): PDEShape {
  const fn = 'pderect';
  const [xa, xb, ya, yb, ...rest] = assertFiniteNumberArray(fn, 'xy', xy, 4);
  if (rest.length > 0) throw new RangeError(`${fn}: xy must be [xmin, xmax, ymin, ymax]`);
  if (xa === xb || ya === yb) throw new RangeError(`${fn}: the rectangle has no area`);
  const [x1, x2] = [Math.min(xa, xb), Math.max(xa, xb)];
  const [y1, y2] = [Math.min(ya, yb), Math.max(ya, yb)];
  return { gd: [3, 4, x1, x2, x2, x1, y1, y1, y2, y2], label: shapeLabel(fn, label) };
}

/**
 * Parameter values of points on a curve by arc length (MATLAB `pdearcl(p, xy, s, s0, s1)`).
 * The curve is the polyline through `xy`.
 *
 * @param p - Increasing parameter values of the points in `xy`
 * @param xy - Coordinates of the curve: a row of `x` and a row of `y`
 * @param s - Arc length values, on the scale where `s0` is the start and `s1` the end
 * @returns The parameter value for each `s`
 * @throws RangeError When a value of `s` lies outside `[s0, s1]`
 */
export function pdearcl(
  p: readonly number[],
  xy: ReadonlyArray<readonly number[]>,
  s: readonly number[],
  s0: number,
  s1: number
): number[] {
  const fn = 'pdearcl';
  const parameter = assertFiniteNumberArray(fn, 'p', p, 2);
  if (!Array.isArray(xy) || xy.length !== 2) {
    throw new TypeError(`${fn}: xy must have two rows, x and y`);
  }
  const [x, y] = xy.map((row, i) => assertFiniteNumberArray(fn, `xy[${i}]`, row, 2));
  if (x.length !== parameter.length || y.length !== parameter.length) {
    throw new RangeError(`${fn}: xy must have one column for each element of p`);
  }
  if (parameter.some((v, i) => i > 0 && v <= parameter[i - 1])) {
    throw new RangeError(`${fn}: p must increase`);
  }
  const wanted = assertFiniteNumberArray(fn, 's', s, 0);
  const start = assertFiniteNumber(fn, 's0', s0);
  const end = assertFiniteNumber(fn, 's1', s1);
  if (start === end) throw new RangeError(`${fn}: s0 and s1 must differ`);
  const length = [0];
  for (let i = 1; i < x.length; i++) {
    length.push(length[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]));
  }
  const total = length[length.length - 1];
  if (total === 0) throw new RangeError(`${fn}: the curve has no length`);
  return wanted.map((value) => {
    const fraction = (value - start) / (end - start);
    if (fraction < -1e-12 || fraction > 1 + 1e-12) {
      throw new RangeError(`${fn}: s must lie between s0 and s1 (got ${value})`);
    }
    const target = Math.min(1, Math.max(0, fraction)) * total;
    let i = 1;
    while (i < length.length - 1 && length[i] < target) i++;
    const span = length[i] - length[i - 1];
    const t = span > 0 ? (target - length[i - 1]) / span : 0;
    return parameter[i - 1] + t * (parameter[i] - parameter[i - 1]);
  });
}
