/**
 * `TransformedField` (#1619): a scalar or vector field in other coordinates.
 *
 * @packageDocumentation
 */
import { exIsZero, exSubst, exTransform } from '../calculus-kernel/ex-calculus.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exAssumingPositive,
  exDiv,
  exFn,
  exInt,
  exMul,
  exNeg,
  exPow,
  exSqrt,
  exSym,
  type Ex,
} from '../calculus-kernel/ex.js';
import { multipleAngle } from '../antiderivative-rules/antiderivative-search.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { expressionList, simpleText, variableNames } from './field-input.js';

/** Coordinate systems of {@link TransformedField}. */
export type FieldChart = 'Cartesian' | 'Polar' | 'Cylindrical' | 'Spherical';

interface Chart {
  readonly dimensions: readonly number[];
  /** Cartesian coordinates of a point. */
  toCartesian(p: readonly Ex[]): Ex[];
  /** Coordinates of a Cartesian point. */
  fromCartesian(p: readonly Ex[]): Ex[];
  /** The unit vectors of the coordinate lines at `p`, in Cartesian components. */
  frame(p: readonly Ex[]): Ex[][];
  /** The coordinates that are lengths, so not negative. */
  readonly lengths: readonly number[];
}

const sin = (u: Ex): Ex => exFn('sin', u);
const cos = (u: Ex): Ex => exFn('cos', u);
const norm = (...p: Ex[]): Ex => exSqrt(exAdd(...p.map((c) => exPow(c, EX_TWO))));

const CHARTS: Record<FieldChart, Chart> = {
  Cartesian: {
    dimensions: [2, 3],
    toCartesian: (p) => [...p],
    fromCartesian: (p) => [...p],
    frame: (p) => p.map((_, i) => p.map((__, j) => (i === j ? EX_ONE : EX_ZERO))),
    lengths: [],
  },
  Polar: {
    dimensions: [2],
    toCartesian: ([r, t]) => [exMul(r, cos(t)), exMul(r, sin(t))],
    fromCartesian: ([x, y]) => [norm(x, y), exFn('atan2', y, x)],
    frame: ([, t]) => [
      [cos(t), sin(t)],
      [exNeg(sin(t)), cos(t)],
    ],
    lengths: [0],
  },
  Cylindrical: {
    dimensions: [3],
    toCartesian: ([r, t, z]) => [exMul(r, cos(t)), exMul(r, sin(t)), z],
    fromCartesian: ([x, y, z]) => [norm(x, y), exFn('atan2', y, x), z],
    frame: ([, t]) => [
      [cos(t), sin(t), EX_ZERO],
      [exNeg(sin(t)), cos(t), EX_ZERO],
      [EX_ZERO, EX_ZERO, EX_ONE],
    ],
    lengths: [0],
  },
  Spherical: {
    dimensions: [3],
    toCartesian: ([r, t, p]) => [
      exMul(r, sin(t), cos(p)),
      exMul(r, sin(t), sin(p)),
      exMul(r, cos(t)),
    ],
    fromCartesian: ([x, y, z]) => [
      norm(x, y, z),
      exFn('atan2', norm(x, y), z),
      exFn('atan2', y, x),
    ],
    frame: ([, t, p]) => [
      [exMul(sin(t), cos(p)), exMul(sin(t), sin(p)), cos(t)],
      [exMul(cos(t), cos(p)), exMul(cos(t), sin(p)), exNeg(sin(t))],
      [exNeg(sin(p)), cos(p), EX_ZERO],
    ],
    lengths: [0],
  },
};

/** `sin` and `cos` of integer multiples of an `atan2` as algebraic functions. */
function resolveAngles(e: Ex): Ex {
  return exTransform(e, (n) => {
    if (n.k !== 'fn' || !['sin', 'cos', 'tan'].includes(n.name)) return n;
    const u = n.args[0];
    const [k, angle] =
      u.k === 'mul' && u.args.length === 2 && u.args[0].k === 'num'
        ? [exInt(u.args[0]), u.args[1]]
        : [1, u];
    if (angle.k !== 'fn' || angle.name !== 'atan2' || k === null || Math.abs(k) > 12) return n;
    if (n.name === 'tan') return k === 1 ? exDiv(angle.args[0], angle.args[1]) : n;
    const [y, x] = angle.args;
    const r = exSqrt(exAdd(exPow(x, EX_TWO), exPow(y, EX_TWO)));
    const v = exSym('~v');
    const p = multipleAngle(n.name as 'sin' | 'cos', Math.abs(k), v);
    const value = exTransform(p, (m) =>
      m.k === 'fn' && m.args[0].key === v.key ? exDiv(m.name === 'sin' ? y : x, r) : m
    );
    return k < 0 && n.name === 'sin' ? exNeg(value) : value;
  });
}

/**
 * A field written in other coordinates (Wolfram `TransformedField`). A scalar field changes its
 * variables only. A vector field has components along the orthonormal basis of its coordinate
 * system, so its components are also rotated.
 *
 * Spherical coordinates are radius, polar angle (from the `z` axis) and azimuth; cylindrical
 * coordinates are radius, azimuth and height. Radii count as not negative.
 *
 * @param from - Coordinate system of the given field
 * @param to - Coordinate system of the result
 * @param field - One expression for a scalar field, or one component for each coordinate
 * @param fromVars - Names of the coordinates of the given field
 * @param toVars - Names of the coordinates of the result
 * @returns The field in the new coordinates
 * @throws RangeError for an unknown coordinate system or a wrong number of names or components
 *
 * @example
 * TransformedField('Polar', 'Cartesian', 'r^2*cos(t)', ['r', 't'], ['x', 'y'])
 * // 'x * sqrt(x^2 + y^2)'
 * TransformedField('Cartesian', 'Polar', ['-y', 'x'], ['x', 'y'], ['r', 't']) // ['0', 'r']
 */
export function TransformedField(
  from: FieldChart,
  to: FieldChart,
  field: readonly SymInput[],
  fromVars: readonly string[],
  toVars: readonly string[]
): string[];
export function TransformedField(
  from: FieldChart,
  to: FieldChart,
  field: string,
  fromVars: readonly string[],
  toVars: readonly string[]
): string;
export function TransformedField(
  from: FieldChart,
  to: FieldChart,
  field: SymInput | readonly SymInput[],
  fromVars: readonly string[],
  toVars: readonly string[]
): string | string[] {
  const [a, b] = [from, to].map((name) => {
    if (typeof name !== 'string' || !Object.hasOwn(CHARTS, name)) {
      throw new RangeError(`TransformedField: unknown coordinate system '${String(name)}'`);
    }
    return CHARTS[name];
  });
  const old = variableNames(fromVars, 'TransformedField');
  const fresh = variableNames(toVars, 'TransformedField');
  const n = old.length;
  if (fresh.length !== n || !a.dimensions.includes(n) || !b.dimensions.includes(n)) {
    throw new RangeError(
      `TransformedField: ${from} to ${to} needs the same number of coordinates on both sides (${[...a.dimensions].join(' or ')} for ${from}, ${[...b.dimensions].join(' or ')} for ${to})`
    );
  }
  const vector = Array.isArray(field);
  // The old names can come back as new names: rename them first.
  const hidden = old.map((_, i) => `~q${i}`);
  const rename = Object.fromEntries(old.map((v, i) => [v, exSym(hidden[i])]));
  const F = (
    vector
      ? expressionList(field, 'TransformedField', n)
      : [exParse(field as SymInput, 'TransformedField')]
  ).map((e) => exSubst(e, rename));
  const positive = [...b.lengths.map((i) => fresh[i]), ...a.lengths.map((i) => hidden[i])];
  return exAssumingPositive(positive, () => {
    const q = fresh.map((v) => exSym(v));
    const cartesian = b.toCartesian(q);
    const at =
      from === to ? q : a.fromCartesian(cartesian).map((c) => resolveAngles(polarBack(c, to, q)));
    const move = (e: Ex): Ex =>
      resolveAngles(exSubst(e, Object.fromEntries(hidden.map((v, i) => [v, at[i]]))));
    if (!vector) return simpleText(move(F[0]));
    const source = a.frame(hidden.map((v) => exSym(v)));
    const target = b.frame(q);
    const inCartesian = q.map((_, j) => move(exAdd(...F.map((f, i) => exMul(f, source[i][j])))));
    return target.map((axis) => {
      const c = exAdd(...axis.map((u, j) => exMul(u, inCartesian[j])));
      return exIsZero(c) ? '0' : simpleText(c);
    });
  });
}

/** `atan2` and norms of the Cartesian coordinates of the chart `to`, written with its own coordinates. */
function polarBack(e: Ex, to: FieldChart, q: readonly Ex[]): Ex {
  if (to === 'Cartesian') return e;
  const [r, t] = q;
  const point = CHARTS[to].toCartesian(q);
  const flat = to === 'Spherical' ? exMul(r, sin(t)) : r;
  const azimuth = to === 'Spherical' ? q[2] : t;
  const [x, y] = point;
  const flatNorm = norm(x, y);
  const table = new Map<string, Ex>([
    [flatNorm.key, flat],
    [exFn('atan2', y, x).key, azimuth],
  ]);
  if (point.length === 3) {
    const full = norm(...point);
    table.set(full.key, to === 'Spherical' ? r : norm(flat, point[2]));
    // the polar angle
    table.set(
      exFn('atan2', flatNorm, point[2]).key,
      to === 'Spherical' ? t : exFn('atan2', flat, point[2])
    );
  }
  return table.get(e.key) ?? e;
}
