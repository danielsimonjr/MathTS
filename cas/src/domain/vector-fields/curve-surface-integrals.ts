/**
 * Line and surface integrals, areas and volumes (#1619).
 *
 * A curve is a parametric curve, a polygonal line or a circle; a surface is a parametric
 * surface, a triangle, a triangle mesh or a sphere.
 *
 * @packageDocumentation
 */
import { area as shapeArea, type Shape } from '@danielsimonjr/mathts-geometry';
import { Region, volume as regionVolume, type RegionObject } from '@danielsimonjr/mathts-geometry';
import { exDiff, exSubst } from '../calculus-kernel/ex-calculus.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exAssumingPositive,
  exFn,
  exMul,
  exRat,
  exSub,
  exSym,
  exSymbols,
  type Ex,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import {
  describeInput,
  expressionList,
  hasFreeSymbols,
  iteratedIntegral,
  numericIterated,
  readRange,
  rootOfSquares,
  shortest,
  simpleText,
  variableNames,
  type ParameterRange,
  type Range,
} from './field-input.js';

/** A curve `r(t)` with the range of its parameter, `t: [name, from, to]`. */
export interface ParametricCurve {
  /** The coordinates as expressions of the parameter. */
  readonly r: readonly SymInput[];
  /** The parameter with its range. */
  readonly t: ParameterRange;
}

/** A circle in the plane, counterclockwise. */
export interface CircleCurve {
  readonly type: 'circle';
  readonly center?: readonly SymInput[];
  readonly radius: SymInput;
}

/** A curve of the line integrals: parametric, a circle, or the vertices of a polygonal line. */
export type CurveInput = ParametricCurve | CircleCurve | readonly (readonly SymInput[])[];

/** A surface `r(u, v)`; the range of `v` can depend on `u`. */
export interface ParametricSurface {
  /** The coordinates as expressions of the parameters. */
  readonly r: readonly SymInput[];
  /** The first (outer) parameter with its range. */
  readonly u: ParameterRange;
  /** The second (inner) parameter with its range. */
  readonly v: ParameterRange;
}

/** A sphere with the outer normal. */
export interface SphereSurface {
  readonly type: 'sphere';
  readonly center?: readonly SymInput[];
  readonly radius: SymInput;
}

/** A mesh of triangles, each with its vertices in counterclockwise order from outside. */
export interface TriangleSurface {
  readonly type: 'triangles';
  readonly triangles: readonly (readonly (readonly SymInput[])[])[];
}

/** A surface of the surface integrals. */
export type SurfaceInput = ParametricSurface | SphereSurface | TriangleSurface;

/** One smooth piece: coordinates with parameter ranges, outermost first. */
interface Piece {
  readonly r: readonly Ex[];
  readonly ranges: readonly Range[];
}

const UNIT = (name: string, to: Ex = EX_ONE): Range => ({ name, from: EX_ZERO, to });

function curvePieces(curve: CurveInput, n: number, caller: string): Piece[] {
  if (Array.isArray(curve)) {
    if (curve.length < 2) throw new RangeError(`${caller}: a polygonal line needs 2 points`);
    const points = curve.map((p) => expressionList(p, caller, n));
    const s = exSym('~t');
    return points.slice(1).map((q, i) => ({
      r: q.map((c, j) => exAdd(points[i][j], exMul(s, exSub(c, points[i][j])))),
      ranges: [UNIT('~t')],
    }));
  }
  if (typeof curve !== 'object' || curve === null) {
    throw new TypeError(`${caller}: expected a curve, got ${describeInput(curve)}`);
  }
  if ('type' in curve && curve.type === 'circle') {
    if (n !== 2) throw new RangeError(`${caller}: a circle needs 2 variables`);
    const [cx, cy] = expressionList(curve.center ?? [0, 0], caller, 2);
    const R = exParse(curve.radius, caller);
    const t = exSym('~t');
    return [
      {
        r: [exAdd(cx, exMul(R, exFn('cos', t))), exAdd(cy, exMul(R, exFn('sin', t)))],
        ranges: [UNIT('~t', exMul(EX_TWO, EX_PI))],
      },
    ];
  }
  if (!('r' in curve) || !('t' in curve)) {
    throw new TypeError(`${caller}: a parametric curve is { r: [...], t: [name, from, to] }`);
  }
  return [{ r: expressionList(curve.r, caller, n), ranges: [readRange(curve.t, caller)] }];
}

function surfacePieces(surface: SurfaceInput, caller: string): Piece[] {
  if (typeof surface !== 'object' || surface === null) {
    throw new TypeError(`${caller}: expected a surface, got ${describeInput(surface)}`);
  }
  if ('type' in surface && surface.type === 'sphere') {
    const c = expressionList(surface.center ?? [0, 0, 0], caller, 3);
    const R = exParse(surface.radius, caller);
    const [u, v] = [exSym('~u'), exSym('~v')];
    const s = exFn('sin', u);
    return [
      {
        r: [
          exAdd(c[0], exMul(R, s, exFn('cos', v))),
          exAdd(c[1], exMul(R, s, exFn('sin', v))),
          exAdd(c[2], exMul(R, exFn('cos', u))),
        ],
        ranges: [UNIT('~u', EX_PI), UNIT('~v', exMul(EX_TWO, EX_PI))],
      },
    ];
  }
  if ('type' in surface && surface.type === 'triangles') {
    if (!Array.isArray(surface.triangles) || surface.triangles.length === 0) {
      throw new TypeError(`${caller}: expected a non-empty array of triangles`);
    }
    const [u, v] = [exSym('~u'), exSym('~v')];
    return surface.triangles.map((tri) => {
      if (!Array.isArray(tri) || tri.length !== 3) {
        throw new RangeError(`${caller}: a triangle has 3 vertices`);
      }
      const [a, b, c] = tri.map((p) => expressionList(p, caller, 3));
      return {
        r: a.map((p, i) => exAdd(p, exMul(u, exSub(b[i], p)), exMul(v, exSub(c[i], p)))),
        ranges: [UNIT('~u'), UNIT('~v', exSub(EX_ONE, u))],
      };
    });
  }
  if (!('r' in surface) || !('u' in surface) || !('v' in surface)) {
    throw new TypeError(
      `${caller}: a parametric surface is { r: [...], u: [name, from, to], v: [name, from, to] }`
    );
  }
  return [
    {
      r: expressionList(surface.r, caller),
      ranges: [readRange(surface.u, caller), readRange(surface.v, caller)],
    },
  ];
}

/** Read `f`: one expression for a scalar field, a list for a vector field. */
function readField(f: SymInput | readonly SymInput[], n: number, caller: string): Ex[] | Ex {
  return Array.isArray(f) ? expressionList(f, caller, n) : exParse(f as SymInput, caller);
}

/** Put the point of a piece into a field. The parameters must not appear in the field. */
function along(f: Ex, vars: readonly string[], piece: Piece): Ex {
  return exSubst(f, Object.fromEntries(vars.map((v, i) => [v, piece.r[i]])));
}

function lineIntegrand(f: Ex | Ex[], vars: readonly string[], piece: Piece): Ex {
  const d = piece.r.map((c) => exDiff(c, piece.ranges[0].name));
  if (Array.isArray(f)) {
    return exAdd(...f.map((c, i) => exMul(along(c, vars, piece), d[i])));
  }
  return exMul(along(f, vars, piece), rootOfSquares(d));
}

function surfaceIntegrand(f: Ex | Ex[], vars: readonly string[], piece: Piece): Ex {
  const [a, b] = piece.ranges.map(({ name }) => piece.r.map((c) => shortest(exDiff(c, name))));
  const minor = (i: number, j: number): Ex => exSub(exMul(a[i], b[j]), exMul(a[j], b[i]));
  if (Array.isArray(f)) {
    const normal = [minor(1, 2), minor(2, 0), minor(0, 1)];
    return exAdd(...f.map((c, i) => exMul(along(c, vars, piece), normal[i])));
  }
  const minors: Ex[] = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) minors.push(shortest(minor(i, j)));
  }
  return exMul(along(f, vars, piece), rootOfSquares(minors));
}

/** The sum of the integrals of the pieces as one text. */
function exactSum(parts: readonly { f: Ex; ranges: readonly Range[] }[], caller: string): string {
  const texts = parts.map((p) => iteratedIntegral(p.f, p.ranges, caller));
  if (texts.length === 1) return texts[0];
  if (texts.some((t) => t.startsWith('integral('))) return texts.join(' + ');
  return simpleText(exAdd(...texts.map((t) => exParse(t, caller))));
}

/** The symbols of the bounds that are not themselves parameters. */
function sizeSymbols(ranges: readonly Range[]): string[] {
  const names = new Set(ranges.map((r) => r.name));
  return ranges
    .flatMap((r) => [...exSymbols(r.from), ...exSymbols(r.to)])
    .filter((s) => !names.has(s));
}

function numericSum(parts: readonly { f: Ex; ranges: readonly Range[] }[], caller: string): number {
  const names = parts[0].ranges.map((r) => r.name);
  for (const p of parts) {
    for (const e of [p.f, ...p.ranges.flatMap((r) => [r.from, r.to])]) {
      if (hasFreeSymbols(e, names)) {
        throw new TypeError(`${caller}: every symbol other than the variables needs a value`);
      }
    }
  }
  return parts.reduce((s, p) => s + numericIterated(p.f, p.ranges, caller), 0);
}

function lineParts(
  field: SymInput | readonly SymInput[],
  vars: readonly string[],
  curve: CurveInput,
  caller: string
): { f: Ex; ranges: readonly Range[] }[] {
  const names = variableNames(vars, caller);
  const f = readField(field, names.length, caller);
  return curvePieces(curve, names.length, caller).map((p) => ({
    f: lineIntegrand(f, names, p),
    ranges: p.ranges,
  }));
}

function surfaceParts(
  field: SymInput | readonly SymInput[],
  vars: readonly string[],
  surface: SurfaceInput,
  caller: string
): { f: Ex; ranges: readonly Range[] }[] {
  const names = variableNames(vars, caller);
  const f = readField(field, names.length, caller);
  return surfacePieces(surface, caller).map((p) => {
    if (p.r.length !== names.length) {
      throw new RangeError(
        `${caller}: the surface has ${p.r.length} coordinates, not ${names.length}`
      );
    }
    if (Array.isArray(f) && names.length !== 3) {
      throw new RangeError(`${caller}: the flux of a vector field needs 3 coordinates`);
    }
    return { f: surfaceIntegrand(f, names, p), ranges: p.ranges };
  });
}

/**
 * The integral of a field along a curve (Wolfram `LineIntegrate`): `∫ f ds` for a scalar field,
 * `∫ F·dr` for a vector field.
 *
 * @param field - One expression, or one component for each variable
 * @param vars - The names of the coordinates
 * @param curve - `{ r, t: [name, from, to] }`, `{ type: 'circle', radius, center? }`, or the
 *   vertices of a polygonal line
 * @returns A closed form; the text of a number when there is none; an `integral(...)` marker when
 *   parameters are left without a closed form
 * @throws RangeError when the numbers of coordinates differ or the integral does not converge
 *
 * @example
 * LineIntegrate(['-y', 'x'], ['x', 'y'], { type: 'circle', radius: 'R' }) // '2 * pi * R^2'
 * LineIntegrate('x*y', ['x', 'y'], [[0, 0], [1, 1]]) // 'sqrt(2) / 3'
 */
export function LineIntegrate(
  field: SymInput | readonly SymInput[],
  vars: readonly string[],
  curve: CurveInput
): string {
  return exactSum(lineParts(field, vars, curve, 'LineIntegrate'), 'LineIntegrate');
}

/**
 * The integral of a field along a curve by adaptive quadrature (Wolfram `NLineIntegrate`).
 *
 * @param field - One expression, or one component for each variable
 * @param vars - The names of the coordinates
 * @param curve - A curve as for {@link LineIntegrate}, without free parameters
 * @returns The value of the integral
 * @throws TypeError when a symbol has no value
 *
 * @example
 * NLineIntegrate(['x*y', 'y'], ['x', 'y'], { r: ['cos(t)', 't^2'], t: ['t', 0, 1] })
 */
export function NLineIntegrate(
  field: SymInput | readonly SymInput[],
  vars: readonly string[],
  curve: CurveInput
): number {
  return numericSum(lineParts(field, vars, curve, 'NLineIntegrate'), 'NLineIntegrate');
}

/**
 * The integral of a field over a surface (Wolfram `SurfaceIntegrate`): `∬ f dS` for a scalar
 * field, the flux `∬ F·n dS` for a vector field with three components. The normal of a parametric
 * surface is `r_u × r_v`; a sphere and a mesh use the outer normal.
 *
 * @param field - One expression, or three components
 * @param vars - The names of the coordinates
 * @param surface - `{ r, u, v }`, `{ type: 'sphere', radius, center? }`, or
 *   `{ type: 'triangles', triangles }`
 * @returns A closed form; the text of a number when there is none; an `integral(...)` marker when
 *   parameters are left without a closed form
 * @throws RangeError when the numbers of coordinates differ or the integral does not converge
 *
 * @example
 * SurfaceIntegrate('z^2', ['x', 'y', 'z'], { type: 'sphere', radius: 'R' }) // '4 * pi * R^4 / 3'
 * SurfaceIntegrate(['x', 'y', 'z'], ['x', 'y', 'z'], { type: 'sphere', radius: 1 }) // '4 * pi'
 */
export function SurfaceIntegrate(
  field: SymInput | readonly SymInput[],
  vars: readonly string[],
  surface: SurfaceInput
): string {
  return exactSum(surfaceParts(field, vars, surface, 'SurfaceIntegrate'), 'SurfaceIntegrate');
}

/**
 * The integral of a field over a surface by nested adaptive quadrature (Wolfram
 * `NSurfaceIntegrate`).
 *
 * @param field - One expression, or three components
 * @param vars - The names of the coordinates
 * @param surface - A surface as for {@link SurfaceIntegrate}, without free parameters
 * @returns The value of the integral
 * @throws TypeError when a symbol has no value
 *
 * @example
 * NSurfaceIntegrate('x^2', ['x', 'y', 'z'], { type: 'sphere', radius: 1 }) // 4.18879...
 */
export function NSurfaceIntegrate(
  field: SymInput | readonly SymInput[],
  vars: readonly string[],
  surface: SurfaceInput
): number {
  return numericSum(surfaceParts(field, vars, surface, 'NSurfaceIntegrate'), 'NSurfaceIntegrate');
}

/** A solid `r(u, v, w)`; an inner range can depend on the outer parameters. */
export interface ParametricSolid {
  readonly r: readonly SymInput[];
  readonly u: ParameterRange;
  readonly v: ParameterRange;
  readonly w: ParameterRange;
}

function isParametric(v: unknown): v is { r: unknown } {
  return typeof v === 'object' && v !== null && 'r' in v && 'u' in v;
}

/**
 * The area of a region or of a parametric surface (Wolfram `Area`). A symbol in a range, such as
 * a radius, counts as positive.
 *
 * @param region - A region with dimension 2 (`Disk`, `Polygon`, ...), a shape record of `area`, or
 *   a parametric surface `{ r, u, v }` with 2 or more coordinates
 * @returns A number for a region or a shape record, a closed form for a parametric surface
 * @throws RangeError when the region does not have dimension 2
 *
 * @example
 * Area(Disk([0, 0], 2)) // 12.566...
 * Area({ r: ['r*cos(t)', 'r*sin(t)'], u: ['r', 0, 'R'], v: ['t', 0, '2*pi'] }) // 'pi * R^2'
 */
export function Area(region: ParametricSurface): string;
export function Area(region: RegionObject | Shape): number;
export function Area(region: ParametricSurface | RegionObject | Shape): string | number {
  if (isParametric(region)) {
    const parts = surfacePieces(region as ParametricSurface, 'Area').map((p) => {
      if (p.r.length < 2) throw new RangeError('Area: a surface needs at least 2 coordinates');
      return { f: surfaceIntegrand(EX_ONE, [], p), ranges: p.ranges };
    });
    const sizes = parts.flatMap((p) => sizeSymbols(p.ranges));
    return exAssumingPositive(sizes, () => exactSum(parts, 'Area'));
  }
  if (typeof region === 'object' && region !== null && 'type' in region) return shapeArea(region);
  const r = Region(region as RegionObject);
  if (r.dimension !== 2) {
    throw new RangeError(`Area: ${r.kind} has dimension ${r.dimension}, not 2`);
  }
  return r.measure();
}

/**
 * The volume of a region or of a parametric solid (Wolfram `Volume`). A symbol in a range, such
 * as a radius, counts as positive.
 *
 * @param region - A region with dimension 3 (`Ball`, `Cuboid`, ...), a solid shape record of
 *   `volume`, or a parametric solid `{ r, u, v, w }` with 3 coordinates
 * @returns A number for a region or a shape record, a closed form for a parametric solid
 * @throws RangeError when the region does not have dimension 3
 *
 * @example
 * Volume(Ball([0, 0, 0], 1)) // 4.18879...
 */
export function Volume(region: ParametricSolid): string;
export function Volume(region: Parameters<typeof regionVolume>[0]): number;
export function Volume(
  region: ParametricSolid | Parameters<typeof regionVolume>[0]
): string | number {
  if (!isParametric(region)) return regionVolume(region as Parameters<typeof regionVolume>[0]);
  const { r, u, v, w } = region as ParametricSolid;
  const p = expressionList(r, 'Volume', 3);
  const ranges = [u, v, w].map((t) => readRange(t, 'Volume'));
  const [a, b, c] = ranges.map(({ name }) => p.map((e) => exDiff(e, name)));
  const det = exAdd(
    exMul(a[0], exSub(exMul(b[1], c[2]), exMul(b[2], c[1]))),
    exMul(exRat(-1), a[1], exSub(exMul(b[0], c[2]), exMul(b[2], c[0]))),
    exMul(a[2], exSub(exMul(b[0], c[1]), exMul(b[1], c[0])))
  );
  const f = rootOfSquares([shortest(det)]);
  return exAssumingPositive(sizeSymbols(ranges), () => iteratedIntegral(f, ranges, 'Volume'));
}
