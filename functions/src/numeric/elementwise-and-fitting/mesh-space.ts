/**
 * Mathcad-compatible 3-D mesh and parametric space-curve generators
 * ({@link createMesh} / {@link createSpace}).
 *
 * Grid indexing convention:
 * - {@link createMesh} produces `{ X, Y, Z }` matrices of shape `sGrid × tGrid`
 *   where row `i ∈ [0, sGrid - 1]` spans the first parameter `s ∈ [s0, s1]`
 *   and column `j ∈ [0, tGrid - 1]` spans the second parameter `t ∈ [t0, t1]`
 *   (matching PTC Mathcad `CreateMesh` and `numpy.meshgrid(s, t, indexing='ij')`).
 * - {@link createSpace} produces `{ X, Y, Z }` vectors of length `tGrid` along
 *   `t ∈ [t0, t1]` for 1-parameter 3-D curves (suitable for `curve3d`), or
 *   delegates to {@link createMesh} when two parameter intervals are supplied.
 *
 * Both helpers accept plain numbers or MathTS {@link Unit} bounds/outputs.
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  isUnitValue,
  normalizeLimits,
  unitToNumber,
  valuelessUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';

/** A 3-component coordinate output returned by a parametric callback. */
export type ParametricTriple = readonly [NumericOrUnit, NumericOrUnit, NumericOrUnit];

/** Return value of a mesh callback: scalar `z` (explicit surface) or `[x, y, z]` (parametric surface). */
export type MeshCallbackReturn = NumericOrUnit | ParametricTriple;

/**
 * Callback accepted by {@link createMesh}: either an explicit surface `z = f(x, y)`
 * or a parametric surface `(u, v) => [x, y, z]`.
 */
export type MeshFunction =
  | ((s: number, t: number) => MeshCallbackReturn)
  | ((s: UnitInstance, t: UnitInstance) => MeshCallbackReturn)
  | ((s: number, t: UnitInstance) => MeshCallbackReturn)
  | ((s: UnitInstance, t: number) => MeshCallbackReturn)
  | ((s: NumericOrUnit, t: NumericOrUnit) => MeshCallbackReturn);

/** Three scalar callbacks `[fx, fy, fz]` defining a parametric 3-D surface `(u, v) => [fx, fy, fz]`. */
export type MeshFunctionTuple = readonly [
  (
    | ((s: number, t: number) => NumericOrUnit)
    | ((s: UnitInstance, t: UnitInstance) => NumericOrUnit)
    | ((s: NumericOrUnit, t: NumericOrUnit) => NumericOrUnit)
  ),
  (
    | ((s: number, t: number) => NumericOrUnit)
    | ((s: UnitInstance, t: UnitInstance) => NumericOrUnit)
    | ((s: NumericOrUnit, t: NumericOrUnit) => NumericOrUnit)
  ),
  (
    | ((s: number, t: number) => NumericOrUnit)
    | ((s: UnitInstance, t: UnitInstance) => NumericOrUnit)
    | ((s: NumericOrUnit, t: NumericOrUnit) => NumericOrUnit)
  ),
];

/** Callback accepted by {@link createSpace} for a 1-parameter 3-D curve `t => [x, y, z]`. */
export type SpaceCurveFunction =
  | ((t: number) => ParametricTriple)
  | ((t: UnitInstance) => ParametricTriple)
  | ((t: NumericOrUnit) => ParametricTriple);

/** Three scalar callbacks `[fx, fy, fz]` defining a parametric 3-D space curve `t => [fx(t), fy(t), fz(t)]`. */
export type SpaceCurveFunctionTuple = readonly [
  (
    | ((t: number) => NumericOrUnit)
    | ((t: UnitInstance) => NumericOrUnit)
    | ((t: NumericOrUnit) => NumericOrUnit)
  ),
  (
    | ((t: number) => NumericOrUnit)
    | ((t: UnitInstance) => NumericOrUnit)
    | ((t: NumericOrUnit) => NumericOrUnit)
  ),
  (
    | ((t: number) => NumericOrUnit)
    | ((t: UnitInstance) => NumericOrUnit)
    | ((t: NumericOrUnit) => NumericOrUnit)
  ),
];

/** Coordinate mapping callback applied to each `(x, y, z)` triple (e.g. `cyl2xyz` or `sph2xyz`). */
export type CoordinateMap3D = (
  x: number,
  y: number,
  z: number
) => readonly [number, number, number];

/** Options for {@link createMesh}. */
export interface CreateMeshOptions {
  /** Lower bound of the first parameter (default `-5`). */
  s0?: NumericOrUnit;
  /** Upper bound of the first parameter (default `5`). */
  s1?: NumericOrUnit;
  /** Lower bound of the second parameter (default `-5`). */
  t0?: NumericOrUnit;
  /** Upper bound of the second parameter (default `5`). */
  t1?: NumericOrUnit;
  /** Number of sample points along the first parameter (`>= 2`, integer; default `20`). */
  sGrid?: number;
  /** Number of sample points along the second parameter (`>= 2`, integer; default `20`). */
  tGrid?: number;
  /** Optional 3-D coordinate map applied to every `(x, y, z)` vertex (e.g. `sph2xyz`, `cyl2xyz`). */
  map?: CoordinateMap3D;
}

/** Options for 1-parameter {@link createSpace}. */
export interface CreateSpaceOptions {
  /** Lower bound of the curve parameter (default `-5`). */
  t0?: NumericOrUnit;
  /** Upper bound of the curve parameter (default `5`). */
  t1?: NumericOrUnit;
  /** Number of sample points along the curve (`>= 2`, integer; default `20`). */
  tGrid?: number;
  /** Optional 3-D coordinate map applied to every `(x, y, z)` sample (e.g. `sph2xyz`, `cyl2xyz`). */
  map?: CoordinateMap3D;
}

/** 2-D coordinate matrices returned by {@link createMesh} (directly accepted by `surface`). */
export interface MeshResult {
  /** X-coordinate matrix (`sGrid × tGrid`). */
  X: number[][];
  /** Y-coordinate matrix (`sGrid × tGrid`). */
  Y: number[][];
  /** Z-coordinate matrix (`sGrid × tGrid`). */
  Z: number[][];
  /** Unit label of `X` when derived from MathTS `Unit` values. */
  xUnit?: string;
  /** Unit label of `Y` when derived from MathTS `Unit` values. */
  yUnit?: string;
  /** Unit label of `Z` when derived from MathTS `Unit` values. */
  zUnit?: string;
}

/** 1-D coordinate arrays returned by {@link createSpace} (directly accepted by `curve3d`). */
export interface SpaceResult {
  /** X-coordinates along the curve (`length === tGrid`). */
  X: number[];
  /** Y-coordinates along the curve (`length === tGrid`). */
  Y: number[];
  /** Z-coordinates along the curve (`length === tGrid`). */
  Z: number[];
  /** Unit label of `X` when derived from MathTS `Unit` values. */
  xUnit?: string;
  /** Unit label of `Y` when derived from MathTS `Unit` values. */
  yUnit?: string;
  /** Unit label of `Z` when derived from MathTS `Unit` values. */
  zUnit?: string;
}

const DEFAULT_MIN = -5;
const DEFAULT_MAX = 5;
const DEFAULT_GRID = 20;

interface OutputChannel {
  read(raw: unknown): number;
  label(): string | undefined;
}

function makeOutputChannel(fn: string, role: string): OutputChannel {
  let unit: UnitInstance | null | undefined = undefined;
  return {
    read(raw: unknown): number {
      if (unit === undefined) {
        if (isUnitValue(raw)) {
          if (raw.value == null) {
            throw new TypeError(`${fn}: ${role} returned a valueless unit`);
          }
          unit = valuelessUnit(raw);
          return unitToNumber(fn, raw, unit, role);
        }
        if (typeof raw === 'number') {
          unit = null;
          return raw;
        }
        throw new TypeError(`${fn}: ${role} must be a number or Unit`);
      }
      if (unit !== null) {
        if (!isUnitValue(raw)) {
          throw new TypeError(`${fn}: ${role} returned a non-Unit where a Unit was expected`);
        }
        return unitToNumber(fn, raw, unit, role);
      }
      if (typeof raw !== 'number') {
        throw new TypeError(`${fn}: ${role} must be a number`);
      }
      return raw;
    },
    label(): string | undefined {
      return unit ? unit.formatUnits() : undefined;
    },
  };
}

function isPlainOptionsObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !isUnitValue(value) &&
    !(value instanceof Float64Array)
  );
}

function resolveBoundPair(
  fn: string,
  loInput: unknown,
  hiInput: unknown,
  axisName: string
): { lo: number; hi: number; unit: UnitInstance | null } {
  const loVal = loInput === undefined ? DEFAULT_MIN : loInput;
  const hiVal = hiInput === undefined ? DEFAULT_MAX : hiInput;
  const loIsUnit = isUnitValue(loVal);
  const hiIsUnit = isUnitValue(hiVal);
  if (!loIsUnit && typeof loVal !== 'number') {
    throw new TypeError(`${fn}: ${axisName} lower bound must be a number or Unit`);
  }
  if (!hiIsUnit && typeof hiVal !== 'number') {
    throw new TypeError(`${fn}: ${axisName} upper bound must be a number or Unit`);
  }
  const { aNum, bNum, xUnit } = normalizeLimits(fn, loVal, hiVal);
  if (!Number.isFinite(aNum) || !Number.isFinite(bNum)) {
    throw new RangeError(`${fn}: ${axisName} bounds must be finite`);
  }
  if (!(bNum > aNum)) {
    throw new RangeError(`${fn}: ${axisName} upper bound must be greater than lower bound`);
  }
  return { lo: aNum, hi: bNum, unit: xUnit };
}

function resolveGridCount(fn: string, input: unknown, fallback: number, name: string): number {
  if (input === undefined) return fallback;
  if (typeof input !== 'number') {
    throw new TypeError(`${fn}: ${name} must be an integer >= 2`);
  }
  if (!Number.isInteger(input) || input < 2) {
    throw new RangeError(`${fn}: ${name} must be an integer >= 2`);
  }
  return input;
}

type Invoker = (args: readonly unknown[]) => unknown;

function toInvoker(fn: unknown): Invoker | null {
  if (typeof fn !== 'function') return null;
  return (args: readonly unknown[]): unknown => Reflect.apply(fn, undefined, args);
}

function resolveMap(fn: string, mapInput: unknown): Invoker | undefined {
  if (mapInput === undefined) return undefined;
  const inv = toInvoker(mapInput);
  if (inv === null) {
    throw new TypeError(`${fn}: map must be a function`);
  }
  return inv;
}

function applyMap3D(
  fn: string,
  map: Invoker,
  x: number,
  y: number,
  z: number
): [number, number, number] {
  const mapped = map([x, y, z]);
  if (mapped instanceof Float64Array) {
    if (mapped.length !== 3) {
      throw new RangeError(`${fn}: map must return a 3-element coordinate tuple`);
    }
    return [mapped[0], mapped[1], mapped[2]];
  }
  if (!Array.isArray(mapped)) {
    throw new TypeError(`${fn}: map must return a 3-element coordinate tuple`);
  }
  if (mapped.length !== 3) {
    throw new RangeError(`${fn}: map must return a 3-element coordinate tuple`);
  }
  const mx: unknown = mapped[0];
  const my: unknown = mapped[1];
  const mz: unknown = mapped[2];
  if (typeof mx !== 'number' || typeof my !== 'number' || typeof mz !== 'number') {
    throw new TypeError(`${fn}: map return coordinates must be numbers`);
  }
  return [mx, my, mz];
}

function linspace(lo: number, hi: number, count: number): number[] {
  const out = new Array<number>(count);
  const span = hi - lo;
  const denom = count - 1;
  for (let i = 0; i < count; i++) {
    out[i] = i === denom ? hi : lo + (span * i) / denom;
  }
  return out;
}

function wrapInput(v: number, unit: UnitInstance | null): NumericOrUnit {
  return unit !== null ? new Unit(v, unit) : v;
}

function validateFunctionOrTuple(
  fnName: string,
  f: unknown
):
  | { kind: 'single'; invoke: Invoker }
  | { kind: 'tuple'; invokes: readonly [Invoker, Invoker, Invoker] } {
  const single = toInvoker(f);
  if (single !== null) {
    return { kind: 'single', invoke: single };
  }
  if (Array.isArray(f)) {
    if (f.length !== 3) {
      throw new RangeError(
        `${fnName}: function tuple must contain exactly 3 functions [fx, fy, fz]`
      );
    }
    const i0 = toInvoker(f[0]);
    const i1 = toInvoker(f[1]);
    const i2 = toInvoker(f[2]);
    if (i0 === null || i1 === null || i2 === null) {
      throw new TypeError(`${fnName}: every element of [fx, fy, fz] must be a function`);
    }
    return { kind: 'tuple', invokes: [i0, i1, i2] };
  }
  throw new TypeError(`${fnName}: first argument must be a function or a 3-tuple of functions`);
}

function readTripleRaw(fnName: string, raw: unknown): [unknown, unknown, unknown] {
  if (raw instanceof Float64Array) {
    if (raw.length !== 3) {
      throw new RangeError(
        `${fnName}: parametric function must return a 3-element [x, y, z] tuple`
      );
    }
    return [raw[0], raw[1], raw[2]];
  }
  if (!Array.isArray(raw)) {
    throw new TypeError(`${fnName}: parametric function must return a 3-element [x, y, z] tuple`);
  }
  if (raw.length !== 3) {
    throw new RangeError(`${fnName}: parametric function must return a 3-element [x, y, z] tuple`);
  }
  return [raw[0], raw[1], raw[2]];
}

function buildMesh(
  fnName: string,
  f: unknown,
  s0In: unknown,
  s1In: unknown,
  t0In: unknown,
  t1In: unknown,
  sGridIn: unknown,
  tGridIn: unknown,
  mapIn: unknown
): MeshResult {
  const target = validateFunctionOrTuple(fnName, f);
  const sBounds = resolveBoundPair(fnName, s0In, s1In, 's');
  const tBounds = resolveBoundPair(fnName, t0In, t1In, 't');
  const sGrid = resolveGridCount(fnName, sGridIn, DEFAULT_GRID, 'sGrid');
  const tGrid = resolveGridCount(fnName, tGridIn, DEFAULT_GRID, 'tGrid');
  const map = resolveMap(fnName, mapIn);

  const sVals = linspace(sBounds.lo, sBounds.hi, sGrid);
  const tVals = linspace(tBounds.lo, tBounds.hi, tGrid);

  const X: number[][] = new Array(sGrid);
  const Y: number[][] = new Array(sGrid);
  const Z: number[][] = new Array(sGrid);

  const xCh = makeOutputChannel(fnName, 'x-coordinate');
  const yCh = makeOutputChannel(fnName, 'y-coordinate');
  const zCh = makeOutputChannel(fnName, 'z-coordinate');

  let mode: 'explicit' | 'parametric' | undefined =
    target.kind === 'tuple' ? 'parametric' : undefined;

  for (let i = 0; i < sGrid; i++) {
    const xRow = new Array<number>(tGrid);
    const yRow = new Array<number>(tGrid);
    const zRow = new Array<number>(tGrid);
    const sv = sVals[i];
    const sArg = wrapInput(sv, sBounds.unit);

    for (let j = 0; j < tGrid; j++) {
      const tv = tVals[j];
      const tArg = wrapInput(tv, tBounds.unit);

      let xv: number;
      let yv: number;
      let zv: number;

      if (target.kind === 'tuple') {
        const [fx, fy, fz] = target.invokes;
        xv = xCh.read(fx([sArg, tArg]));
        yv = yCh.read(fy([sArg, tArg]));
        zv = zCh.read(fz([sArg, tArg]));
      } else {
        const raw = target.invoke([sArg, tArg]);
        if (mode === undefined) {
          mode = Array.isArray(raw) || raw instanceof Float64Array ? 'parametric' : 'explicit';
        }
        if (mode === 'parametric') {
          const [rx, ry, rz] = readTripleRaw(fnName, raw);
          xv = xCh.read(rx);
          yv = yCh.read(ry);
          zv = zCh.read(rz);
        } else {
          if (Array.isArray(raw) || raw instanceof Float64Array) {
            throw new TypeError(`${fnName}: callback mixed scalar and tuple return values`);
          }
          xv = sv;
          yv = tv;
          zv = zCh.read(raw);
        }
      }

      if (map !== undefined) {
        [xv, yv, zv] = applyMap3D(fnName, map, xv, yv, zv);
      }

      xRow[j] = xv;
      yRow[j] = yv;
      zRow[j] = zv;
    }

    X[i] = xRow;
    Y[i] = yRow;
    Z[i] = zRow;
  }

  const result: MeshResult = { X, Y, Z };
  if (map === undefined) {
    const xLabel = mode === 'explicit' ? sBounds.unit?.formatUnits() : xCh.label();
    const yLabel = mode === 'explicit' ? tBounds.unit?.formatUnits() : yCh.label();
    const zLabel = zCh.label();
    if (xLabel !== undefined) result.xUnit = xLabel;
    if (yLabel !== undefined) result.yUnit = yLabel;
    if (zLabel !== undefined) result.zUnit = zLabel;
  }
  return result;
}

/**
 * Generate `{ X, Y, Z }` coordinate matrices for a 3-D surface (Mathcad `CreateMesh`).
 *
 * Supports both explicit scalar surfaces `z = f(x, y)` and parametric surfaces
 * `(u, v) => [x, y, z]` (or a 3-function tuple `[fx, fy, fz]`).
 * Returns `sGrid × tGrid` matrices indexed as `M[i][j]` with `i ∈ [0, sGrid - 1]`
 * along `s ∈ [s0, s1]` and `j ∈ [0, tGrid - 1]` along `t ∈ [t0, t1]`.
 * Bounds default to `s ∈ [-5, 5]`, `t ∈ [-5, 5]`, `sGrid = 20`, `tGrid = 20`.
 *
 * @param f - Explicit surface `(x, y) => z`, parametric `(u, v) => [x, y, z]`, or `[fx, fy, fz]`
 * @param optionsOrS0 - Options object or lower bound `s0`
 * @param s1Arg - Upper bound of the first parameter (positional form)
 * @param t0Arg - Lower bound of the second parameter (positional form)
 * @param t1Arg - Upper bound of the second parameter (positional form)
 * @param sGridArg - Number of grid points along `s` (`>= 2`, integer; positional form)
 * @param tGridArg - Number of grid points along `t` (`>= 2`, integer; positional form)
 * @returns `{ X, Y, Z }` matrices (plus optional `xUnit` / `yUnit` / `zUnit` labels)
 * @throws {TypeError} When arguments or callback outputs have invalid types or mismatched Units
 * @throws {RangeError} When bounds are non-finite, inverted/degenerate, or grid sizes are `< 2`
 */
export function createMesh(
  f: MeshFunction | MeshFunctionTuple,
  options?: CreateMeshOptions
): MeshResult;
export function createMesh(
  f: MeshFunction | MeshFunctionTuple,
  s0: NumericOrUnit,
  s1: NumericOrUnit,
  t0?: NumericOrUnit,
  t1?: NumericOrUnit,
  sGrid?: number,
  tGrid?: number
): MeshResult;
export function createMesh(
  f: MeshFunction | MeshFunctionTuple,
  optionsOrS0?: CreateMeshOptions | NumericOrUnit,
  s1Arg?: NumericOrUnit,
  t0Arg?: NumericOrUnit,
  t1Arg?: NumericOrUnit,
  sGridArg?: number,
  tGridArg?: number
): MeshResult {
  const fnName = 'createMesh';
  if (isPlainOptionsObject(optionsOrS0)) {
    return buildMesh(
      fnName,
      f,
      optionsOrS0.s0,
      optionsOrS0.s1,
      optionsOrS0.t0,
      optionsOrS0.t1,
      optionsOrS0.sGrid,
      optionsOrS0.tGrid,
      optionsOrS0.map
    );
  }
  if (optionsOrS0 !== undefined && s1Arg === undefined) {
    throw new TypeError(`${fnName}: s1 is required when s0 is provided`);
  }
  if (t0Arg !== undefined && t1Arg === undefined) {
    throw new TypeError(`${fnName}: t1 is required when t0 is provided`);
  }
  return buildMesh(
    fnName,
    f,
    optionsOrS0,
    s1Arg,
    t0Arg,
    t1Arg,
    sGridArg,
    tGridArg === undefined && sGridArg !== undefined ? sGridArg : tGridArg,
    undefined
  );
}

/**
 * Generate `{ X, Y, Z }` coordinates for a parametric 3-D space curve (Mathcad `CreateSpace`)
 * or a 2-parameter parametric surface when two parameter ranges are provided.
 *
 * For a 1-parameter curve `F(t) = [x(t), y(t), z(t)]` (or `[fx, fy, fz]`),
 * returns `{ X, Y, Z }` arrays of length `tGrid` over `t ∈ [t0, t1]`
 * (defaults: `t0 = -5`, `t1 = 5`, `tGrid = 20`), suitable for `curve3d`.
 * When two parameter bounds `(s0, s1, t0, t1, sGrid?, tGrid?)` or options with `s0`/`s1`
 * are passed, delegates to {@link createMesh} and returns a {@link MeshResult}.
 *
 * @param f - Parametric curve callback `t => [x, y, z]`, `[fx, fy, fz]`, or 2-parameter surface callback
 * @param optionsOrT0 - Options object, or lower bound `t0` (or `s0` in 2-parameter mode)
 * @param t1OrS1 - Upper bound `t1` (or `s1` in 2-parameter mode)
 * @param tGridOrT0 - Sample count `tGrid` (1-parameter) or `t0` (2-parameter)
 * @param t1Arg - Upper bound `t1` (2-parameter mode)
 * @param sGridArg - Grid count `sGrid` (2-parameter mode)
 * @param tGridArg - Grid count `tGrid` (2-parameter mode)
 * @returns `{ X, Y, Z }` vectors for a 3-D curve, or `{ X, Y, Z }` matrices for a 2-parameter surface
 * @throws {TypeError} When arguments or callback outputs have invalid types or mismatched Units
 * @throws {RangeError} When bounds are non-finite, inverted/degenerate, or grid sizes are `< 2`
 */
export function createSpace(
  f: SpaceCurveFunction | SpaceCurveFunctionTuple,
  options?: CreateSpaceOptions
): SpaceResult;
export function createSpace(
  f: SpaceCurveFunction | SpaceCurveFunctionTuple,
  t0: NumericOrUnit,
  t1: NumericOrUnit,
  tGrid?: number
): SpaceResult;
export function createSpace(
  f: MeshFunction | MeshFunctionTuple,
  options: CreateMeshOptions & { s0: NumericOrUnit; s1: NumericOrUnit }
): MeshResult;
export function createSpace(
  f: MeshFunction | MeshFunctionTuple,
  s0: NumericOrUnit,
  s1: NumericOrUnit,
  t0: NumericOrUnit,
  t1: NumericOrUnit,
  sGrid?: number,
  tGrid?: number
): MeshResult;
export function createSpace(
  f: SpaceCurveFunction | SpaceCurveFunctionTuple | MeshFunction | MeshFunctionTuple,
  optionsOrT0?: CreateSpaceOptions | CreateMeshOptions | NumericOrUnit,
  t1OrS1?: NumericOrUnit,
  tGridOrT0?: number | NumericOrUnit,
  t1Arg?: NumericOrUnit,
  sGridArg?: number,
  tGridArg?: number
): SpaceResult | MeshResult {
  const fnName = 'createSpace';

  if (isPlainOptionsObject(optionsOrT0)) {
    if (optionsOrT0.s0 !== undefined || optionsOrT0.s1 !== undefined) {
      return buildMesh(
        fnName,
        f,
        optionsOrT0.s0,
        optionsOrT0.s1,
        optionsOrT0.t0,
        optionsOrT0.t1,
        optionsOrT0.sGrid,
        optionsOrT0.tGrid,
        optionsOrT0.map
      );
    }
  } else if (arguments.length >= 5) {
    return buildMesh(
      fnName,
      f,
      optionsOrT0,
      t1OrS1,
      tGridOrT0,
      t1Arg,
      sGridArg,
      tGridArg === undefined && sGridArg !== undefined ? sGridArg : tGridArg,
      undefined
    );
  }

  const target = validateFunctionOrTuple(fnName, f);

  let t0In: unknown;
  let t1In: unknown;
  let tGridIn: unknown;
  let mapIn: unknown;

  if (isPlainOptionsObject(optionsOrT0)) {
    t0In = optionsOrT0.t0;
    t1In = optionsOrT0.t1;
    tGridIn = optionsOrT0.tGrid;
    mapIn = optionsOrT0.map;
  } else {
    if (optionsOrT0 !== undefined && t1OrS1 === undefined) {
      throw new TypeError(`${fnName}: t1 is required when t0 is provided`);
    }
    t0In = optionsOrT0;
    t1In = t1OrS1;
    tGridIn = tGridOrT0;
  }

  const tBounds = resolveBoundPair(fnName, t0In, t1In, 't');
  const tGrid = resolveGridCount(fnName, tGridIn, DEFAULT_GRID, 'tGrid');
  const map = resolveMap(fnName, mapIn);

  const tVals = linspace(tBounds.lo, tBounds.hi, tGrid);
  const X = new Array<number>(tGrid);
  const Y = new Array<number>(tGrid);
  const Z = new Array<number>(tGrid);

  const xCh = makeOutputChannel(fnName, 'x-coordinate');
  const yCh = makeOutputChannel(fnName, 'y-coordinate');
  const zCh = makeOutputChannel(fnName, 'z-coordinate');

  for (let i = 0; i < tGrid; i++) {
    const tArg = wrapInput(tVals[i], tBounds.unit);
    let xv: number;
    let yv: number;
    let zv: number;

    if (target.kind === 'tuple') {
      const [fx, fy, fz] = target.invokes;
      xv = xCh.read(fx([tArg]));
      yv = yCh.read(fy([tArg]));
      zv = zCh.read(fz([tArg]));
    } else {
      const raw = target.invoke([tArg]);
      const [rx, ry, rz] = readTripleRaw(fnName, raw);
      xv = xCh.read(rx);
      yv = yCh.read(ry);
      zv = zCh.read(rz);
    }

    if (map !== undefined) {
      [xv, yv, zv] = applyMap3D(fnName, map, xv, yv, zv);
    }

    X[i] = xv;
    Y[i] = yv;
    Z[i] = zv;
  }

  const result: SpaceResult = { X, Y, Z };
  if (map === undefined) {
    const xLabel = xCh.label();
    const yLabel = yCh.label();
    const zLabel = zCh.label();
    if (xLabel !== undefined) result.xUnit = xLabel;
    if (yLabel !== undefined) result.yUnit = yLabel;
    if (zLabel !== undefined) result.zUnit = zLabel;
  }
  return result;
}
