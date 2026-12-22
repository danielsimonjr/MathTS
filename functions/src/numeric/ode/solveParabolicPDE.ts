/**
 * General 1-D parabolic PDE solver via the method of lines (MOL).
 *
 * Solves
 *
 *     u_t = D(x)·u_xx + c(x)·u_x + f(x, t, u)
 *
 * on `x ∈ [x0, x1]`, `t ∈ [0, T]`, with initial condition `u(x,0) = u0(x)` and
 * Dirichlet or Neumann boundary conditions at each end.
 *
 * The spatial domain is discretised on a uniform grid of `nx` points (spacing
 * `h`). The second derivative uses the standard central second difference
 * `u_xx ≈ (u_{i-1} − 2u_i + u_{i+1})/h²` and the first derivative the central
 * difference `u_x ≈ (u_{i+1} − u_{i-1})/(2h)` — both second-order accurate, so
 * the scheme converges as `O(h²)` in space. This semi-discretisation turns the
 * PDE into a **stiff** ODE system `U'(t) = RHS(t, U)` in the nodal values (the
 * diffusion term gives the Jacobian eigenvalues ≈ −D/h², very stiff for fine
 * grids), which is integrated with the variable-order BDF stiff solver
 * ({@link bdfSolve}) — implicit, so there is no explicit-Euler CFL step cap.
 *
 * This is a NEW public entry point; the legacy explicit-Euler heat-only
 * {@link solvePDE} is intentionally left unchanged.
 *
 * @packageDocumentation
 */

import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  convertToUnitScale,
  derivedUnitScale,
  isUnitValue,
  normalizeLimits,
  normalizeScalarUnit,
  unitToNumber,
  valuelessUnit,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import { bdfSolve } from './solveODE.js';

/** A spatially-varying coefficient `D(x)` / `c(x)`; a plain number or Unit means constant. */
export type SpaceCoefficient =
  | NumericOrUnit
  | ((x: number) => NumericOrUnit)
  | ((x: UnitInstance) => NumericOrUnit)
  | ((x: NumericOrUnit) => NumericOrUnit);

/** A time-varying boundary datum `g(t)`; a plain number or Unit means constant in time. */
export type BoundaryDatum =
  | NumericOrUnit
  | ((t: number) => NumericOrUnit)
  | ((t: UnitInstance) => NumericOrUnit)
  | ((t: NumericOrUnit) => NumericOrUnit);

/**
 * Boundary condition at one end of the domain.
 * - `dirichlet`: prescribes the value `u = g(t)`.
 * - `neumann`: prescribes the spatial derivative `u_x = g(t)` (a second-order
 *   ghost-node closure is used so overall `O(h²)` accuracy is preserved).
 */
export interface ParabolicBC {
  type: 'dirichlet' | 'neumann';
  value: BoundaryDatum;
}

/** Reaction / source term `f(x, t, u)`. */
export type ParabolicSource =
  | ((x: number, t: number, u: number) => NumericOrUnit)
  | ((x: UnitInstance, t: UnitInstance, u: UnitInstance) => NumericOrUnit)
  | ((x: NumericOrUnit, t: NumericOrUnit, u: NumericOrUnit) => NumericOrUnit);

/** Initial condition `u0(x)`. */
export type ParabolicInitial =
  | ((x: number) => NumericOrUnit)
  | ((x: UnitInstance) => NumericOrUnit)
  | ((x: NumericOrUnit) => NumericOrUnit);

/** Options for {@link solveParabolicPDE} with plain numeric quantities. */
export interface NumericSolveParabolicPDEOptions {
  /** Diffusion coefficient `D(x)` (constant if a number). Must be > 0 for a well-posed problem. */
  diffusion: number | ((x: number) => number);
  /** Advection coefficient `c(x)` in `c(x)·u_x` (default 0 — pure diffusion/reaction). */
  advection?: number | ((x: number) => number);
  /** Reaction/source `f(x, t, u)` (default 0). */
  source?: (x: number, t: number, u: number) => number;
  /** Left domain endpoint. */
  x0: number;
  /** Right domain endpoint (`x1 > x0`). */
  x1: number;
  /** Final integration time (`T > 0`). */
  T: number;
  /** Number of grid points including both boundaries (`nx ≥ 3`). Spacing `h = (x1−x0)/(nx−1)`. */
  nx: number;
  /** Initial condition `u0(x)`. */
  u0: (x: number) => number;
  /** Left (`x = x0`) boundary condition — must be `{ type, value }`, not a bare number. */
  bcLeft: { type: 'dirichlet' | 'neumann'; value: number | ((t: number) => number) };
  /** Right (`x = x1`) boundary condition — must be `{ type, value }`, not a bare number. */
  bcRight: { type: 'dirichlet' | 'neumann'; value: number | ((t: number) => number) };
  /** Relative tolerance for the BDF integrator (default 1e-6). */
  tol?: number;
  /** Maximum BDF step size (default: no cap). */
  maxStep?: number;
  /** Explicit output times at which to report the solution (each in `[0, T]`). */
  times?: number[];
}

/** Options for {@link solveParabolicPDE} (accepts plain numbers or physical Units). */
export interface SolveParabolicPDEOptions {
  /** Diffusion coefficient `D(x)` (constant if a number or Unit). Must have dimension `x² / t`. */
  diffusion: SpaceCoefficient;
  /** Advection coefficient `c(x)` in `c(x)·u_x` (default 0). Must have dimension `x / t`. */
  advection?: SpaceCoefficient;
  /** Reaction/source `f(x, t, u)` (default 0). Must have dimension `u / t`. */
  source?: ParabolicSource;
  /** Left domain endpoint. */
  x0: NumericOrUnit;
  /** Right domain endpoint (`x1 > x0`). */
  x1: NumericOrUnit;
  /** Final integration time (`T > 0`). */
  T: NumericOrUnit;
  /** Number of grid points including both boundaries (`nx ≥ 3`). Spacing `h = (x1−x0)/(nx−1)`. */
  nx: number;
  /** Initial condition `u0(x)`. */
  u0: ParabolicInitial;
  /** Left (`x = x0`) boundary condition — must be `{ type, value }`, not a bare number. */
  bcLeft: ParabolicBC;
  /** Right (`x = x1`) boundary condition — must be `{ type, value }`, not a bare number. */
  bcRight: ParabolicBC;
  /** Relative tolerance for the BDF integrator (default 1e-6). */
  tol?: number;
  /** Maximum BDF step size (default: no cap). Must match `T`'s dimension when `T` is a Unit. */
  maxStep?: NumericOrUnit;
  /**
   * Explicit output times at which to report the solution (each in `[0, T]`).
   * When omitted the solver's own accepted time steps are returned (the last is
   * exactly `T`). When given, the free-node states are linearly interpolated
   * between accepted steps and the boundary nodes evaluated exactly at each time.
   */
  times?: readonly NumericOrUnit[];
}

/** Solution returned by {@link solveParabolicPDE} for plain numeric problems. */
export interface ParabolicPDESolution {
  /** The `nx` spatial grid points. */
  x: number[];
  /** The output times (length `nt`). */
  t: number[];
  /** Solution values `u[timeIndex][spaceIndex]`, full grid including boundary nodes. */
  u: number[][];
}

/** Solution returned by {@link solveParabolicPDE} when any input carries physical Units. */
export interface UnitParabolicPDESolution {
  /** The `nx` spatial grid points, carrying `x0`'s Unit when supplied. */
  x: NumericOrUnit[];
  /** The output times (length `nt`), carrying `T`'s Unit when supplied. */
  t: NumericOrUnit[];
  /** Solution values `u[timeIndex][spaceIndex]`, carrying `u0`'s Unit when supplied. */
  u: NumericOrUnit[][];
}

function finiteSample(label: string, v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new TypeError(`solveParabolicPDE: ${label} must be a finite number (got ${String(v)})`);
  }
  return v;
}

function scaledSample(label: string, raw: unknown, scale: NumericOrUnit): number {
  if (!isUnitValue(scale) && scale === 1) {
    return finiteSample(label, raw);
  }
  const v = convertToUnitScale('solveParabolicPDE', raw, scale, label, false);
  if (!Number.isFinite(v)) {
    throw new TypeError(`solveParabolicPDE: ${label} must be a finite number (got ${String(raw)})`);
  }
  return v;
}

/** Normalise a coefficient into a numeric function of `x` in the stripped unit system. */
function asSpaceFn(
  name: string,
  c: SpaceCoefficient | undefined,
  dflt: number | undefined,
  xUnit: UnitInstance | null,
  scale: NumericOrUnit
): (x: number) => number {
  if (c === undefined) {
    if (dflt === undefined) {
      throw new TypeError(`solveParabolicPDE: ${name} is required`);
    }
    return () => dflt;
  }
  if (typeof c === 'function') {
    const fn = c as (x: never) => unknown;
    return (xi: number): number =>
      scaledSample(name, fn((xUnit !== null ? new Unit(xi, xUnit) : xi) as never), scale);
  }
  if ((typeof c === 'number' && Number.isFinite(c)) || isUnitValue(c)) {
    const val = scaledSample(name, c, scale);
    return () => val;
  }
  throw new TypeError(
    `solveParabolicPDE: ${name} must be a finite number, Unit, or (x) => number | Unit`
  );
}

/** Normalise a boundary datum into a numeric function of `t` in the stripped unit system. */
function asTimeFn(
  label: string,
  g: BoundaryDatum,
  tUnit: UnitInstance | null,
  scale: NumericOrUnit
): (t: number) => number {
  if (typeof g === 'function') {
    const fn = g as (t: never) => unknown;
    return (ti: number): number =>
      scaledSample(label, fn((tUnit !== null ? new Unit(ti, tUnit) : ti) as never), scale);
  }
  const val = scaledSample(label, g, scale);
  return () => val;
}

const BC_SHAPE = "{ type: 'dirichlet' | 'neumann', value: number | Unit | (t) => number | Unit }";

/**
 * Reject shorthand numbers (e.g. `bcLeft: 0`), Robin objects, and non-datum
 * `value`s before the BDF integrator runs. Robin is not implemented; a number
 * or Unit `value` is a constant Dirichlet/Neumann datum and a function is `g(t)`.
 */
function assertParabolicBC(name: 'bcLeft' | 'bcRight', bc: unknown): asserts bc is ParabolicBC {
  if (typeof bc !== 'object' || bc === null || !('type' in bc) || !('value' in bc)) {
    throw new TypeError(`solveParabolicPDE: ${name} must be ${BC_SHAPE}`);
  }
  const { type, value } = bc as { type: unknown; value: unknown };
  if (type !== 'dirichlet' && type !== 'neumann') {
    throw new TypeError(
      `solveParabolicPDE: ${name}.type must be 'dirichlet' or 'neumann' (robin is not supported); got ${String(type)}`
    );
  }
  let valueOk =
    (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'function';
  if (!valueOk && isUnitValue(value)) {
    if (value.value != null) {
      const n = unitToNumber('solveParabolicPDE', value, valuelessUnit(value), `${name}.value`);
      valueOk = Number.isFinite(n);
    }
  }
  if (!valueOk) {
    throw new TypeError(
      `solveParabolicPDE: ${name}.value must be a finite number, Unit, or (t) => number | Unit`
    );
  }
}

/**
 * Solve the general 1-D parabolic PDE `u_t = D(x)·u_xx + c(x)·u_x + f(x, t, u)`
 * by the method of lines onto the BDF stiff ODE solver.
 *
 * Accepts plain numbers or physically consistent Units: when `x0`/`x1` carry
 * length unit `L`, `T` carries time unit `τ`, and `u0` returns field unit `U`,
 * `diffusion` is checked/converted to `L²/τ`, `advection` to `L/τ`, `source`
 * to `U/τ`, Dirichlet BCs to `U`, and Neumann BCs to `U/L`.
 *
 * @example
 * // Heat equation u_t = u_xx, u(x,0)=sin(πx), Dirichlet 0 → u = e^{−π²t} sin(πx)
 * const sol = solveParabolicPDE({
 *   diffusion: 1, x0: 0, x1: 1, T: 0.1, nx: 81,
 *   u0: (x) => Math.sin(Math.PI * x),
 *   bcLeft: { type: 'dirichlet', value: 0 },
 *   bcRight: { type: 'dirichlet', value: 0 },
 * });
 * // sol.u[sol.t.length - 1] ≈ e^{−π²·0.1} sin(πx)
 */
export function solveParabolicPDE(options: NumericSolveParabolicPDEOptions): ParabolicPDESolution;
export function solveParabolicPDE(
  options: SolveParabolicPDEOptions
): ParabolicPDESolution | UnitParabolicPDESolution;
export function solveParabolicPDE(
  options: SolveParabolicPDEOptions
): ParabolicPDESolution | UnitParabolicPDESolution {
  assertParabolicBC('bcLeft', options.bcLeft);
  assertParabolicBC('bcRight', options.bcRight);
  const { nx, u0, bcLeft, bcRight } = options;

  const {
    aNum: x0,
    bNum: x1,
    xUnit,
  } = normalizeLimits('solveParabolicPDE', options.x0, options.x1);
  const { value: T, unit: tUnit } = normalizeScalarUnit('solveParabolicPDE', options.T, 'T');

  if (!(nx >= 3) || !Number.isInteger(nx)) {
    throw new Error('solveParabolicPDE: nx must be an integer ≥ 3');
  }
  if (!(x1 > x0)) {
    throw new Error('solveParabolicPDE: require x1 > x0');
  }
  if (!(T > 0 && Number.isFinite(T))) {
    throw new Error('solveParabolicPDE: require a finite T > 0');
  }

  if (typeof u0 !== 'function') {
    throw new TypeError('solveParabolicPDE: u0 must be (x: number) => number');
  }
  if (options.source !== undefined && typeof options.source !== 'function') {
    throw new TypeError('solveParabolicPDE: source must be (x, t, u) => number');
  }

  const h = (x1 - x0) / (nx - 1);
  const x: number[] = new Array<number>(nx);
  for (let i = 0; i < nx; i++) x[i] = x0 + i * h;

  const leftDirichlet = bcLeft.type === 'dirichlet';
  const rightDirichlet = bcRight.type === 'dirichlet';

  // Free nodes are the ODE unknowns: all interior nodes, plus a boundary node
  // whenever its BC is Neumann (a Dirichlet boundary node is algebraic, set to g(t)).
  const freeIdx: number[] = [];
  if (!leftDirichlet) freeIdx.push(0);
  for (let i = 1; i < nx - 1; i++) freeIdx.push(i);
  if (!rightDirichlet) freeIdx.push(nx - 1);
  const m = freeIdx.length;

  // Evaluate u0 on free nodes first so we discover uUnit before checking BCs/source.
  const u0Fn = u0 as (xi: never) => unknown;
  let uUnit: UnitInstance | null = null;
  const y0 = new Array<number>(m);
  for (let s = 0; s < m; s++) {
    const xi = x[freeIdx[s]];
    const raw = u0Fn((xUnit !== null ? new Unit(xi, xUnit) : xi) as never);
    if (s === 0) {
      if (isUnitValue(raw)) {
        if (raw.value == null) {
          throw new TypeError('solveParabolicPDE: u0 cannot return a valueless unit');
        }
        uUnit = valuelessUnit(raw);
        const val = unitToNumber('solveParabolicPDE', raw, uUnit, `u0(${xi})`);
        if (!Number.isFinite(val)) {
          throw new TypeError(
            `solveParabolicPDE: u0(${xi}) must be a finite number (got ${String(raw)})`
          );
        }
        y0[s] = val;
      } else if (typeof raw === 'number' && Number.isFinite(raw)) {
        uUnit = null;
        y0[s] = raw;
      } else {
        throw new TypeError(
          `solveParabolicPDE: u0(${xi}) must be a finite number (got ${String(raw)})`
        );
      }
    } else if (uUnit !== null) {
      if (!isUnitValue(raw)) {
        throw new TypeError('solveParabolicPDE: u0 returned a non-Unit where a Unit was expected');
      }
      const val = unitToNumber('solveParabolicPDE', raw, uUnit, `u0(${xi})`);
      if (!Number.isFinite(val)) {
        throw new TypeError(
          `solveParabolicPDE: u0(${xi}) must be a finite number (got ${String(raw)})`
        );
      }
      y0[s] = val;
    } else {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        throw new TypeError(
          `solveParabolicPDE: u0(${xi}) must be a finite number (got ${String(raw)})`
        );
      }
      y0[s] = raw;
    }
  }

  const diffusionScale = derivedUnitScale(xUnit, tUnit, 1, 2);
  const advectionScale = derivedUnitScale(xUnit, tUnit, 1, 1);
  const sourceScale = derivedUnitScale(uUnit, tUnit, 1, 1);
  const dirichletScale = derivedUnitScale(uUnit, null, 1, 1);
  const neumannScale = derivedUnitScale(uUnit, xUnit, 1, 1);

  const D = asSpaceFn('diffusion', options.diffusion, undefined, xUnit, diffusionScale);
  const c = asSpaceFn('advection', options.advection, 0, xUnit, advectionScale);
  const xArgs: NumericOrUnit[] = x.map((xi) => (xUnit !== null ? new Unit(xi, xUnit) : xi));
  const rawSource = options.source as ((xi: never, ti: never, ui: never) => unknown) | undefined;
  const f = rawSource
    ? (idx: number, tArg: NumericOrUnit, ui: number): number => {
        const uArg = uUnit !== null ? new Unit(ui, uUnit) : ui;
        return scaledSample(
          'source',
          rawSource(xArgs[idx] as never, tArg as never, uArg as never),
          sourceScale
        );
      }
    : undefined;

  const gL = asTimeFn(
    'bcLeft value',
    bcLeft.value,
    tUnit,
    leftDirichlet ? dirichletScale : neumannScale
  );
  const gR = asTimeFn(
    'bcRight value',
    bcRight.value,
    tUnit,
    rightDirichlet ? dirichletScale : neumannScale
  );

  const DGrid = freeIdx.map((i) => finiteSample('diffusion', D(x[i])));
  const cGrid = freeIdx.map((i) => finiteSample('advection', c(x[i])));

  // Reconstruct the full nodal vector at time `t` from the free-node state `U`.
  const reconstruct = (t: number, U: number[]): number[] => {
    const full = new Array<number>(nx);
    if (leftDirichlet) full[0] = gL(t);
    if (rightDirichlet) full[nx - 1] = gR(t);
    for (let s = 0; s < m; s++) full[freeIdx[s]] = U[s];
    return full;
  };

  // Semi-discrete RHS: U'(t) for the free nodes.
  const rhs = (t: number, U: number[]): number[] => {
    const full = reconstruct(t, U);
    if (leftDirichlet) finiteSample('bcLeft value', full[0]);
    if (rightDirichlet) finiteSample('bcRight value', full[nx - 1]);
    const tArg: NumericOrUnit = f !== undefined && tUnit !== null ? new Unit(t, tUnit) : t;
    const out = new Array<number>(m);
    for (let s = 0; s < m; s++) {
      const i = freeIdx[s];
      let uxx: number;
      let ux: number;
      if (i === 0) {
        // Neumann-left: ghost u_{-1} = u_1 − 2h·gL so u_x(x0) = gL.
        const g = finiteSample('bcLeft value', gL(t));
        uxx = (2 * full[1] - 2 * full[0] - 2 * h * g) / (h * h);
        ux = g;
      } else if (i === nx - 1) {
        // Neumann-right: ghost u_{nx} = u_{nx-2} + 2h·gR so u_x(x1) = gR.
        const g = finiteSample('bcRight value', gR(t));
        uxx = (2 * full[nx - 2] - 2 * full[nx - 1] + 2 * h * g) / (h * h);
        ux = g;
      } else {
        uxx = (full[i - 1] - 2 * full[i] + full[i + 1]) / (h * h);
        ux = (full[i + 1] - full[i - 1]) / (2 * h);
      }
      const fi = f !== undefined ? finiteSample('source', f(i, tArg, full[i])) : 0;
      out[s] = DGrid[s] * uxx + cGrid[s] * ux + fi;
    }
    return out;
  };

  const bdfOptions: { tol?: number; maxStep?: number } = {};
  if (options.tol !== undefined) bdfOptions.tol = options.tol;
  else bdfOptions.tol = 1e-6;
  if (options.maxStep !== undefined) {
    if (tUnit !== null) {
      bdfOptions.maxStep = convertToUnitScale(
        'solveParabolicPDE',
        options.maxStep,
        tUnit,
        'maxStep'
      );
    } else if (isUnitValue(options.maxStep)) {
      throw new TypeError('solveParabolicPDE: maxStep is a Unit but T is a plain number');
    } else {
      bdfOptions.maxStep = options.maxStep;
    }
  }

  let requestedNums: number[] | undefined;
  if (options.times !== undefined) {
    requestedNums = options.times.map((tq, idx) => {
      if (tUnit !== null) {
        return convertToUnitScale('solveParabolicPDE', tq, tUnit, `times[${idx}]`);
      }
      if (isUnitValue(tq)) {
        throw new TypeError(`solveParabolicPDE: times[${idx}] is a Unit but T is a plain number`);
      }
      return finiteSample(`times[${idx}]`, tq);
    });
  }

  const sol = bdfSolve(rhs as Parameters<typeof bdfSolve>[0], [0, T], y0, bdfOptions);
  const stepT = sol.t;
  const stepY = sol.y;

  let outT: number[];
  let outU: number[][];
  if (requestedNums === undefined) {
    outT = stepT.slice();
    outU = stepT.map((tk, k) => reconstruct(tk, stepY[k]));
  } else {
    outT = requestedNums.slice();
    outU = requestedNums.map((tq) => {
      const U = interpState(stepT, stepY, tq);
      return reconstruct(tq, U);
    });
  }

  if (xUnit === null && tUnit === null && uUnit === null) {
    return { x, t: outT, u: outU };
  }
  return {
    x: xUnit !== null ? x.map((v) => wrapUnit(v, xUnit)) : x,
    t: tUnit !== null ? outT.map((v) => wrapUnit(v, tUnit)) : outT,
    u: uUnit !== null ? outU.map((row) => row.map((v) => wrapUnit(v, uUnit))) : outU,
  };
}

/** Linear interpolation of the free-node state vector at time `tq` between BDF steps. */
function interpState(stepT: number[], stepY: number[][], tq: number): number[] {
  const n = stepT.length;
  if (tq <= stepT[0]) return stepY[0].slice();
  if (tq >= stepT[n - 1]) return stepY[n - 1].slice();
  // Binary search for the bracketing interval [stepT[lo], stepT[lo+1]].
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (stepT[mid] <= tq) lo = mid;
    else hi = mid;
  }
  const t0 = stepT[lo];
  const t1 = stepT[lo + 1];
  const w = t1 === t0 ? 0 : (tq - t0) / (t1 - t0);
  const y0 = stepY[lo];
  const y1 = stepY[lo + 1];
  return y0.map((v, i) => v + w * (y1[i] - v));
}
