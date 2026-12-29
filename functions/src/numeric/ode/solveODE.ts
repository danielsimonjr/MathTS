import { odeRmsNorm } from './rms-norm.js';
import {
  odeAcceptedBudget,
  odeFastestDecayRate,
  odeMaxAttempts,
  odeMaxStepsError,
} from './step-limit.js';
import { BigNumber as BigNumberClass } from '@danielsimonjr/mathts-core';
import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsUnit as isUnit,
  factoryIsBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { isNumOrBig } from '../../shared/is.js';
import type { MathNumericType, MathArray, Matrix, Unit, BigNumber } from '../../shared/types.js';
import { _fArr, _notFiniteError, _underflowError, rosenbrockSolve, rodasSolve } from './stiff.js';
import { _applyEvents, _normalizeEvents } from './events.js';
import { bdfSolve } from './bdf.js';
import { radauSolve } from './radau.js';
import { stiffbSolve } from './stiffb.js';
import { _resolveStepMonitor, _resolveWorkingPrecision } from './ode-options.js';
import { solveIvp, solveUnitAwareIvp } from '../ode-1634/solve-ivp.js';
import type { OdeMethod, SolveIvpOptions } from '../ode-1634/types.js';

export { _factorSolver } from './stiff.js';
import type {
  DenseSolutionEvaluator,
  ForcingFunction,
  ODEOptions,
  SolveODESolution,
} from './types.js';
export { rosenbrockSolve, rodasSolve, bdfSolve, radauSolve, stiffbSolve };
export type {
  DenseSolutionEvaluator,
  ForcingFunction,
  ODEOptions,
  SolveODESolution,
  StepMonitorCallback,
  StepMonitorEntry,
  StepMonitorRecorder,
  StepMonitorSpec,
  WorkingPrecisionSpec,
  WorkingPrecisionValue,
} from './types.js';

type OdeBigNumber = import('@danielsimonjr/mathts-core').BigNumber & {
  constructor: { precision: number };
};

function isBigNumber(value: unknown): value is OdeBigNumber {
  return factoryIsBigNumber(value);
}

interface SolveODEDependencies {
  typed: TypedFunction;
  add: TypedFunction;
  subtract: TypedFunction;
  multiply: TypedFunction;
  divide: TypedFunction;
  max: TypedFunction;
  abs: TypedFunction;
  isPositive: TypedFunction;
  isNegative: TypedFunction;
  larger: TypedFunction;
  smaller: TypedFunction;
  unaryMinus: TypedFunction;
  matrix: (data: unknown) => Matrix;
  bignumber: (value: unknown) => BigNumber;
}

const name = 'solveODE';
const dependencies = [
  'typed',
  'add',
  'subtract',
  'multiply',
  'divide',
  'max',
  'abs',
  'isPositive',
  'isNegative',
  'larger',
  'smaller',
  'matrix',
  'bignumber',
  'unaryMinus',
] as const;

/**
 * Butcher Tableau structure for Runge-Kutta methods
 */
type RungeKuttaCoefficient = number | BigNumber;
type RungeKuttaRatio = (numerator: number, denominator?: number) => RungeKuttaCoefficient;
type RungeKuttaMethod = 'RK23' | 'RK45';

/** Build the Bogacki–Shampine or Dormand–Prince tableau using the receiver's scalar ratios. */
export function rungeKuttaTableau<T>(
  method: RungeKuttaMethod,
  q: (numerator: number, denominator?: number) => T
) {
  if (method === 'RK23') {
    return {
      a: [[], [q(1, 2)], [q(0), q(3, 4)], [q(2, 9), q(1, 3), q(4, 9)]],
      c: [null, q(1, 2), q(3, 4), q(1)],
      b: [q(2, 9), q(1, 3), q(4, 9), q(0)],
      bp: [q(7, 24), q(1, 4), q(1, 3), q(1, 8)],
    };
  }

  return {
    a: [
      [],
      [q(1, 5)],
      [q(3, 40), q(9, 40)],
      [q(44, 45), q(-56, 15), q(32, 9)],
      [q(19372, 6561), q(-25360, 2187), q(64448, 6561), q(-212, 729)],
      [q(9017, 3168), q(-355, 33), q(46732, 5247), q(49, 176), q(-5103, 18656)],
      [q(35, 384), q(0), q(500, 1113), q(125, 192), q(-2187, 6784), q(11, 84)],
    ],
    c: [null, q(1, 5), q(3, 10), q(4, 5), q(8, 9), q(1), q(1)],
    b: [q(35, 384), q(0), q(500, 1113), q(125, 192), q(-2187, 6784), q(11, 84), q(0)],
    bp: [
      q(5179, 57600),
      q(0),
      q(7571, 16695),
      q(393, 640),
      q(-92097, 339200),
      q(187, 2100),
      q(1, 40),
    ],
  };
}

/**
 * A BigNumber (or each BigNumber of an array) rounded to the precision of its own class. BigNumber
 * `add` and `multiply` round to that precision (#1118), so an add result is already rounded and this
 * step leaves it unchanged. The step stays as a guard: it costs one comparison per value.
 */
function _roundBig<T>(v: T): T {
  if (Array.isArray(v)) return v.map(_roundBig) as T;
  if (!isBigNumber(v)) return v;
  return v.roundToPrecision(v.constructor.precision) as T;
}

/** A plain number from a number or a BigNumber; NaN for any other type. */
function _plainNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  return isBigNumber(v) ? v.toNumber() : NaN;
}

/**
 * The magnitude of the first step of the adaptive Runge-Kutta methods (Hairer's heuristic,
 * h₀ ≈ 0.01·‖y0‖/‖f(t0,y0)‖, capped at the span), or undefined when the state, the time span or
 * the derivative holds a Unit or another non-numeric type, or does not convert to a finite number.
 * One implementation serves the number and the BigNumber path of RK23 and RK45.
 */
function _firstStepGuess(
  f: ForcingFunction,
  t0: unknown,
  tf: unknown,
  y0: unknown[],
  tspan: unknown[]
): number | undefined {
  if (tspan.some(isUnit)) return undefined;
  const y0n = y0.map(_plainNumber);
  const span = Math.abs(_plainNumber(tf) - _plainNumber(t0));
  if (!y0n.every(Number.isFinite) || !Number.isFinite(span)) return undefined;
  const f0 = f(t0 as MathNumericType, y0 as MathNumericType | MathArray);
  const f0n = (Array.isArray(f0) ? f0 : [f0]).map(_plainNumber);
  if (!f0n.every(Number.isFinite)) return undefined;
  const d0 = odeRmsNorm(y0n);
  const d1 = odeRmsNorm(f0n);
  const h0 = d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * (d0 / d1);
  return Number.isFinite(h0) ? Math.min(h0, span) : undefined;
}

/**
 * True for a number that is not finite, and for a BigNumber that is not finite. Any other value
 * (a Unit, an Array) is not tested here. A BigNumber `NaN` or `Infinity` is not a JS number, so a
 * plain `Number.isFinite` test lets it pass.
 */
function _isNonFinite(v: unknown): boolean {
  if (typeof v === 'number') return !Number.isFinite(v);
  return isBigNumber(v) && !v.isFinite();
}

/**
 * The decay rate for the budget error of an explicit Runge-Kutta run: the fastest decay rate of
 * the problem at the last accepted point (`odeFastestDecayRate`). It runs on plain numbers only. A
 * time or a state of another type (a BigNumber, a Unit) gives 0, so the message has no hint.
 */
function _rkDecayRate(f: ForcingFunction, t: unknown, y: unknown, tf: unknown): number {
  if (
    typeof t !== 'number' ||
    typeof tf !== 'number' ||
    !Array.isArray(y) ||
    !y.every((v) => typeof v === 'number')
  ) {
    return 0;
  }
  return odeFastestDecayRate((yj) => _fArr(f, t, yj), y as number[], tf - t);
}

/** Solution when the time span is a `Matrix`: both outputs are matrices. */
export interface ODEMatrixSolution {
  t: Matrix;
  y: Matrix;
  sol?: DenseSolutionEvaluator;
  tEvents?: number[][];
  yEvents?: unknown[][];
}

/** Call signatures of `solveODE`: array in, array solution; `Matrix` in, matrix solution. */
interface SolveODEOverloads {
  (
    f: ForcingFunction,
    tspan: unknown[],
    y0: unknown[] | number | BigNumber | Unit,
    options?: ODEOptions
  ): SolveODESolution;
  (
    f: ForcingFunction,
    tspan: Matrix,
    y0: unknown[] | Matrix | number | BigNumber | Unit,
    options?: ODEOptions
  ): ODEMatrixSolution;
  (
    f: ForcingFunction,
    tspan: unknown[] | Matrix,
    y0: Matrix,
    options?: ODEOptions
  ): ODEMatrixSolution;
}

/** `solveODE` with its precise call signatures; still a `TypedFunction`. */
export type SolveODEFunction = SolveODEOverloads & TypedFunction;

export const createSolveODE = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    add,
    subtract,
    multiply,
    divide,
    max,
    abs,
    isPositive,
    isNegative,
    larger,
    smaller,
    matrix,
    bignumber,
    unaryMinus,
  }: SolveODEDependencies): SolveODEFunction => {
    /**
     * Numerical Integration of Ordinary Differential Equations
     *
     * Six adaptive-step methods are provided:
     * - "RK23": Bogacki–Shampine method (explicit)
     * - "RK45": Dormand-Prince method RK5(4)7M (explicit, default)
     * - "Rosenbrock": linearly-implicit ode23s (Shampine & Reichelt), 2nd order, L-stable — use for
     *   STIFF systems (chemical kinetics, circuits, control) where the explicit methods stall or
     *   blow up. Plain-number state only.
     * - "RODAS": Hairer & Wanner's 4th-order, 6-stage, L-stable Rosenbrock method — for STIFF
     *   systems at tight tolerances (rtol < 1e-6) where the 2nd-order ode23s takes too many steps.
     *   Plain-number state only.
     * - "BDF": variable-order (1–5) variable-step backward differentiation (scipy's default stiff
     *   method; NDF-enhanced) — the general-purpose workhorse for stiff systems, robust across a
     *   wide tolerance range. Plain-number state only.
     * - "Radau": 3-stage, 5th-order, L-stable Radau IIA implicit Runge-Kutta (scipy's `Radau`) —
     *   high-order accuracy on very stiff systems; simplified-Newton on the collocation system.
     *   Plain-number state only.
     *
     * All four stiff methods (Rosenbrock, RODAS, BDF, Radau) form a finite-difference Jacobian each
     * step unless an analytic Jacobian is supplied via the `jac` option, which they then use
     * instead (faster and more accurate).
     *
     * The arguments are expected as follows.
     *
     * - `func` should be the forcing function `f(t, y)`
     * - `tspan` should be a vector of two numbers or units `[tStart, tEnd]`
     * - `y0` the initial state values, should be a scalar or a flat array
     * - `options` should be an object with the following information:
     *   - `method` ('RK45'): ['RK23', 'RK45', 'Rosenbrock', 'RODAS', 'BDF', 'Radau']
     *   - `jac`: analytic Jacobian `(t, y) => number[][]` for the stiff methods ('Rosenbrock',
     *     'RODAS', 'BDF', 'Radau'); when omitted they finite-difference it (backward compatible)
     *   - `tol` (1e-4): Finite, strictly positive error tolerance. RK23 and RK45 use it
     *     as a relative tolerance, with absolute tolerance `tol * 0.001`. Unit-valued RK
     *     problems retain the absolute derivative tolerance.
     *   - `firstStep`: Initial step size
     *   - `minStep`: minimum step size of the method
     *   - `maxStep`: maximum step size of the method
     *   - `minDelta` (0.2): minimum ratio of change for the step (RK23/RK45 only)
     *   - `maxDelta` (5): maximum ratio of change for the step (RK23/RK45 only)
     *   - `maxIter`: maximum **accepted** time steps (default 1e5 for all methods). Rejected
     *     error-control attempts do not count toward this limit.
     *   - `events`: event detection (scipy `solve_ivp`-style). One event function `g(t, y)` or an
     *     array of them; the solver locates each zero crossing between accepted steps (cubic-Hermite
     *     interpolation + bisection) and reports it in `tEvents`/`yEvents`. An event may carry (as
     *     properties, or via the `{ event, terminal, direction }` object form): `terminal` — `true`
     *     to stop at the first crossing, a positive integer to stop after that many, else record all;
     *     `direction` — `+1` to trigger only on `−`→`+` crossings, `−1` only `+`→`−`, `0` either.
     *     Requires plain-number state.
     *
     * The returned value is an object with `{t, y}` please note that even though `t` means time, it can represent any other independant variable like `x`:
     * - `t` an array of size `[n]`
     * - `y` the states array can be in two ways
     *   - **if `y0` is a scalar:** returns an array-like of size `[n]`
     *   - **if `y0` is a flat array-like of size [m]:** returns an array like of size `[n, m]`
     * - when the `events` option is given, also `tEvents` and `yEvents`: arrays with one entry per
     *   event function, holding the crossing times and states (states unwrapped to scalars when `y0`
     *   is scalar). A `terminal` event truncates `t`/`y` at its crossing.
     *
     * Syntax:
     *
     *     math.solveODE(func, tspan, y0)
     *     math.solveODE(func, tspan, y0, options)
     *
     * Examples:
     *
     *     function func(t, y) {return y}
     *     const tspan = [0, 4]
     *     const y0 = 1
     *     math.solveODE(func, tspan, y0)
     *     math.solveODE(func, tspan, [1, 2])
     *     math.solveODE(func, tspan, y0, { method:"RK23", maxStep:0.1 })
     *     // event detection: stop when the projectile height y[0] returns to 0
     *     math.solveODE(f, [0, 10], [0, 20], { events: { event: (t, y) => y[0], terminal: true, direction: -1 } })
     *
     * See also:
     *
     *     derivative, simplifyCore
     *
     * @param {function} func The forcing function f(t,y)
     * @param {Array | Matrix} tspan The time span
     * @param {number | BigNumber | Unit | Array | Matrix} y0 The initial value
     * @param {Object} [options] Optional configuration options
     * @return {Object} Return an object with t and y values as arrays
     */

    // The Rosenbrock engine in stiff.ts also serves stiffODESolver in typed/numeric/ode.ts.

    function _rk(rkMethod: RungeKuttaMethod) {
      // generates an adaptive runge kutta method from it's butcher tableau

      return function (
        f: ForcingFunction,
        tspan: unknown[],
        y0: unknown[],
        options: ODEOptions
      ): SolveODESolution {
        // adaptive runge kutta methods (tspan is checked once, by _solveODE)
        const t0 = tspan[0]; // initial time
        const tf = tspan[1]; // final time
        const isForwards = larger(tf, t0);
        const firstStep = options.firstStep;
        if (firstStep !== undefined && !isPositive(firstStep)) {
          throw new Error('"firstStep" must be positive');
        }
        const maxStep = options.maxStep;
        if (maxStep !== undefined && !isPositive(maxStep)) {
          throw new Error('"maxStep" must be positive');
        }
        const minStep = options.minStep;
        if (minStep && isNegative(minStep)) {
          throw new Error('"minStep" must be positive or zero');
        }
        const timeVars = [t0, tf, firstStep, minStep, maxStep].filter((x) => x !== undefined);
        if (!(timeVars.every(isNumOrBig) || timeVars.every(isUnit))) {
          throw new Error('Inconsistent type of "t" dependant variables');
        }

        const hasBigNumbers = [...timeVars, ...y0].some(isBigNumber);
        const tol = options.tol ?? 1e-4;
        const unitState = timeVars.some(isUnit) || y0.some(isUnit);
        const bigTol = hasBigNumbers ? (bignumber(tol) as BigNumber) : undefined;
        const bigAtol = bigTol?.times(bignumber('0.001'));
        const atol = tol * 1e-3;
        const thirdOrder = !unitState && rkMethod === 'RK23';
        const safety = thirdOrder ? 0.45 : 0.84;
        const errorExponent = thirdOrder ? 1 / 3 : 1 / 5;
        const minDelta = options.minDelta ? options.minDelta : 0.2;
        const maxDelta = options.maxDelta ? options.maxDelta : 5;
        const maxIter = odeAcceptedBudget(options.maxIter as number | undefined);
        const attemptCap = odeMaxAttempts(maxIter);
        const ratio: RungeKuttaRatio = hasBigNumbers
          ? (numerator, denominator = 1) =>
              (denominator === 1
                ? bignumber(numerator)
                : divide(bignumber(numerator), bignumber(denominator))) as BigNumber
          : (numerator, denominator = 1) => numerator / denominator;
        const { a, c, b, bp } = rungeKuttaTableau(rkMethod, ratio);

        let h;
        const firstStepGuess = firstStep ? undefined : _firstStepGuess(f, t0, tf, y0, tspan);
        if (firstStep) {
          h = isForwards ? firstStep : unaryMinus(firstStep);
        } else if (firstStepGuess !== undefined) {
          // Choose a sensible first step (Hairer's heuristic h₀ ≈ 0.01·‖y0‖/‖f(t0,y0)‖) rather than
          // spanning the whole interval. A whole-interval first step can slip past an embedded error
          // test — e.g. BS23/RK23 on y'=-y, whose 3rd-2nd-order estimate vanishes exactly at h=span —
          // and silently accept a crude low-order result (y(1)=1/3 instead of e⁻¹). The norms run on
          // plain numbers, for a number and for a BigNumber state alike (#1120): the guess only
          // sizes the first step, and the error control that follows runs in the state's own type.
          h = hasBigNumbers ? bignumber(firstStepGuess) : firstStepGuess;
          if (!isForwards) h = unaryMinus(h);
        } else {
          // A BigNumber state can be outside the double range used by the initial estimate.
          // Start with a fraction of the span to avoid an accidental zero embedded difference.
          const span = subtract(tf, t0);
          h = unitState ? span : divide(span, 100);
        }
        const onStep = _resolveStepMonitor(options);

        // Fast plain-number RK23/RK45 path: avoids per-stage typed-function dispatch and
        // intermediate array allocations while keeping exact tableau, error norm, step-size
        // adaptation, underflow, budget, and step-monitor semantics.
        if (
          !hasBigNumbers &&
          !unitState &&
          typeof t0 === 'number' &&
          typeof tf === 'number' &&
          typeof h === 'number' &&
          (minStep === undefined || typeof minStep === 'number') &&
          (maxStep === undefined || typeof maxStep === 'number') &&
          y0.every((v): v is number => typeof v === 'number')
        ) {
          const t0Num = t0;
          const tfNumFast = tf;
          const isFwd = tfNumFast > t0Num;
          const minStepNum = minStep as number | undefined;
          const maxStepNum = maxStep as number | undefined;
          const dim = y0.length;
          const numStages = c.length;
          const aNum = a as number[][];
          const cNum = c as (number | null)[];
          const bNum = b as number[];
          const bpNum = bp as number[];
          const deltaBNum = new Float64Array(numStages);
          for (let j = 0; j < numStages; j++) deltaBNum[j] = bNum[j] - bpNum[j];

          const kBuf: Float64Array[] = new Array<Float64Array>(numStages);
          for (let s = 0; s < numStages; s++) kBuf[s] = new Float64Array(dim);

          const readDeriv = (dst: Float64Array, val: unknown): boolean => {
            if (Array.isArray(val)) {
              if (val.length !== dim) return false;
              for (let d = 0; d < dim; d++) {
                const v = val[d];
                if (typeof v !== 'number') return false;
                dst[d] = v;
              }
              return true;
            }
            if (typeof val === 'number' && dim === 1) {
              dst[0] = val;
              return true;
            }
            return false;
          };

          let hNum = h;
          let tCurr = t0Num;
          let yCurr: number[] = y0;
          const tFast: number[] = [t0Num];
          const yFast: number[][] = [y0];
          let nFast = 0;
          let attemptsFast = 0;
          let lastRejectedFast: number | undefined;
          let lastStepMagFast = 0;
          let fellBack = false;

          while (isFwd ? tCurr < tfNumFast : tCurr > tfNumFast) {
            if (nFast >= maxIter) {
              throw odeMaxStepsError({
                method: rkMethod,
                maxIter,
                acceptedSteps: nFast,
                attempts: attemptsFast,
                tStart: t0Num,
                tCurrent: tCurr,
                tFinal: tfNumFast,
                lastStepMag: lastStepMagFast,
                fastestDecayRate: _rkDecayRate(f, tCurr, yCurr, tfNumFast),
              });
            }

            const f0Val = f(tCurr, yCurr);
            if (!readDeriv(kBuf[0], f0Val)) {
              if (nFast === 0 && attemptsFast === 0) {
                fellBack = true;
                break;
              }
              throw new TypeError(
                `${rkMethod}: forcing function returned a non-numeric derivative`
              );
            }
            for (let d = 0; d < dim; d++) {
              if (!Number.isFinite(kBuf[0][d])) {
                throw _notFiniteError(rkMethod, tCurr);
              }
            }

            // Trim step so it does not overshoot tf
            const nextT = tCurr + hNum;
            if (isFwd ? nextT > tfNumFast : nextT < tfNumFast) {
              hNum = tfNumFast - tCurr;
            }
            if (hNum === 0 || !Number.isFinite(hNum) || tCurr + hNum === tCurr) {
              throw _underflowError(rkMethod, tCurr, hNum, lastRejectedFast);
            }

            // Remaining RK stages
            let stageNonNumeric = false;
            for (let s = 1; s < numStages; s++) {
              const aRow = aNum[s];
              const yStage = new Array<number>(dim);
              for (let d = 0; d < dim; d++) {
                let acc = 0;
                for (let j = 0; j < s; j++) {
                  const aij = aRow[j];
                  if (aij !== 0) acc += aij * kBuf[j][d];
                }
                yStage[d] = yCurr[d] + hNum * acc;
              }
              const fsVal = f(tCurr + cNum[s]! * hNum, yStage);
              if (!readDeriv(kBuf[s], fsVal)) {
                stageNonNumeric = true;
                break;
              }
            }
            if (stageNonNumeric) {
              if (nFast === 0 && attemptsFast === 0) {
                fellBack = true;
                break;
              }
              throw new TypeError(
                `${rkMethod}: forcing function returned a non-numeric derivative`
              );
            }

            // Candidate next state and normalized embedded error in one pass
            const absH = Math.abs(hNum);
            const yCand = new Array<number>(dim);
            let error = 0;
            for (let d = 0; d < dim; d++) {
              let bSum = 0;
              let eSum = 0;
              for (let j = 0; j < numStages; j++) {
                const kjd = kBuf[j][d];
                const bj = bNum[j];
                if (bj !== 0) bSum += bj * kjd;
                const dbj = deltaBNum[j];
                if (dbj !== 0) eSum += dbj * kjd;
              }
              const yd = yCurr[d] + hNum * bSum;
              yCand[d] = yd;
              const e = Math.abs(eSum);
              const bAbs = Math.abs(yd);
              if (!Number.isFinite(e) || !Number.isFinite(bAbs)) {
                error = Infinity;
              } else if (e !== 0 && error !== Infinity) {
                const aAbs = Math.abs(yCurr[d]);
                const magnitude = aAbs > bAbs ? aAbs : bAbs;
                const scale = atol + tol * magnitude;
                const localError = e * absH;
                const ratio =
                  Number.isFinite(localError) &&
                  localError !== 0 &&
                  scale > 0 &&
                  Number.isFinite(scale)
                    ? localError / scale
                    : Math.exp(
                        Math.log(e) + Math.log(absH) - Math.log(tol) - Math.log(1e-3 + magnitude)
                      );
                if (ratio > error) error = ratio;
              }
            }
            if (!Number.isFinite(error)) error = Infinity;
            if (
              error >= 1 &&
              minStepNum !== undefined &&
              minStepNum !== 0 &&
              !(absH > minStepNum)
            ) {
              throw _underflowError(rkMethod, tCurr, hNum, error);
            }

            if (error < 1) {
              tCurr = tCurr + hNum;
              yCurr = yCand;
              tFast.push(tCurr);
              yFast.push(yCurr);
              nFast++;
              onStep?.(tCurr, yCurr.slice(), nFast);
              lastRejectedFast = undefined;
            } else {
              lastRejectedFast = error;
            }

            let deltaNum = safety * (1 / error) ** errorExponent;
            if (deltaNum < minDelta) deltaNum = minDelta;
            else if (deltaNum > maxDelta) deltaNum = maxDelta;

            hNum = hNum * deltaNum;
            const newAbsH = Math.abs(hNum);
            if (maxStepNum !== undefined && maxStepNum !== 0 && newAbsH > maxStepNum) {
              hNum = isFwd ? maxStepNum : -maxStepNum;
            } else if (minStepNum !== undefined && minStepNum !== 0 && newAbsH < minStepNum) {
              hNum = isFwd ? minStepNum : -minStepNum;
            }
            lastStepMagFast = Math.abs(hNum);

            attemptsFast++;
            if (attemptsFast >= attemptCap && (isFwd ? tCurr < tfNumFast : tCurr > tfNumFast)) {
              throw odeMaxStepsError({
                method: rkMethod,
                maxIter,
                acceptedSteps: nFast,
                attempts: attemptsFast,
                tStart: t0Num,
                tCurrent: tCurr,
                tFinal: tfNumFast,
                lastStepMag: lastStepMagFast,
                fastestDecayRate: _rkDecayRate(f, tCurr, yCurr, tfNumFast),
              });
            }
          }

          if (!fellBack) {
            return { t: tFast, y: yFast };
          }
        }

        const t: unknown[] = [t0]; // start the time array
        const y: unknown[] = [y0]; // start the solution array

        const deltaB = subtract(b, bp) as RungeKuttaCoefficient[]; // b - bp

        // Weighted sum of Runge-Kutta stages: Σⱼ coeffs[j]·k[j]. Each k[j] is the state's shape —
        // a scalar (number/BigNumber/Unit) for a scalar ODE, or a vector for a system. Done term by
        // term through the injected scalar-broadcasting `multiply`/`add` (multiply(scalar, vector)
        // scales; add is element-wise). The old mathjs form `multiply(h, a[i], k)` relied on
        // vector·matrix / vector·vector multiply semantics, which MathTS's typed `multiply` rejects
        // for 1-D operands (it routes those to `dot`) — so solveODE threw on EVERY call.
        function stageCombo(coeffs: unknown[], stages: unknown[]): unknown {
          const m = Math.min(coeffs.length, stages.length);
          let acc = multiply(coeffs[0], stages[0]);
          for (let j = 1; j < m; j++) {
            acc = add(acc, multiply(coeffs[j], stages[j]));
          }
          return acc;
        }

        function normalizedError(
          error: unknown[],
          before: unknown,
          after: unknown,
          step: unknown
        ): number {
          const current = Array.isArray(before) ? before : [before];
          const candidate = Array.isArray(after) ? after : [after];
          let worst = 0;
          for (let i = 0; i < error.length; i++) {
            if (bigTol && bigAtol) {
              const e = bignumber(error[i]) as BigNumber;
              const a = (bignumber(current[i]) as BigNumber).abs();
              const b = (bignumber(candidate[i]) as BigNumber).abs();
              if (!e.isFinite() || !b.isFinite()) return Infinity;
              const magnitude = a.gt(b) ? a : b;
              const scale = bigAtol.plus(bigTol.times(magnitude));
              const ratio = e
                .abs()
                .times((bignumber(step) as BigNumber).abs())
                .div(scale);
              worst = Math.max(worst, ratio.toNumber());
            } else {
              const e = Math.abs(Number(error[i]));
              const a = Math.abs(Number(current[i]));
              const b = Math.abs(Number(candidate[i]));
              if (!Number.isFinite(e) || !Number.isFinite(b)) return Infinity;
              if (e === 0) continue;
              const h = Math.abs(Number(step));
              const magnitude = Math.max(a, b);
              const scale = atol + tol * magnitude;
              const localError = e * h;
              const ratio =
                Number.isFinite(localError) &&
                localError !== 0 &&
                scale > 0 &&
                Number.isFinite(scale)
                  ? localError / scale
                  : Math.exp(
                      Math.log(e) + Math.log(h) - Math.log(tol) - Math.log(1e-3 + magnitude)
                    );
              worst = Math.max(worst, ratio);
            }
          }
          return worst;
        }

        let n = 0;
        let attempts = 0;
        // The error estimate of the last rejected trial; undefined after an accepted step.
        let lastRejectedRatio: number | undefined;
        const ongoing = _createOngoing(isForwards);
        const trimStep = _createTrimStep(isForwards);
        const tfNum = tf as number;
        // The time of a budget error as a plain number: a BigNumber time is converted, not
        // replaced by the final time (the message said `last t = target` for a BigNumber run).
        const tPlain = (v: unknown): number => {
          const x = _plainNumber(v);
          return Number.isFinite(x) ? x : tfNum;
        };
        let lastStepMag = 0;
        // iterate until the final time or the accepted-step cap
        while (ongoing(t[n], tf)) {
          if (n >= maxIter) {
            throw odeMaxStepsError({
              method: rkMethod,
              maxIter,
              acceptedSteps: n,
              attempts,
              tStart: tPlain(t0),
              tCurrent: tPlain(t[n]),
              tFinal: tPlain(tf),
              lastStepMag,
              fastestDecayRate: _rkDecayRate(f, t[n], y[n], tf),
            });
          }
          const k: unknown[] = [];

          // calculate the first value of k; a non-finite derivative at an accepted point fails
          k.push(f(t[n] as MathNumericType, y[n] as MathNumericType | MathArray));
          if ((Array.isArray(k[0]) ? k[0] : [k[0]]).some(_isNonFinite)) {
            throw _notFiniteError(rkMethod, t[n]);
          }

          // trim the time step so that it doesn't overshoot
          h = trimStep(t[n], tf, h);
          if (typeof h === 'number' && typeof t[n] === 'number') {
            const tNow = t[n] as number;
            // A rejected step that shrinks h to 0 (or below one ulp of t) would
            // otherwise spin until the attempt cap. Underflow is still an error.
            if (h === 0 || !Number.isFinite(h) || tNow + h === tNow) {
              throw _underflowError(rkMethod, tNow, h, lastRejectedRatio);
            }
          } else if (isBigNumber(h) && isNumOrBig(t[n]) && _bigStepUnderflows(h, t[n], t0, tf)) {
            throw _underflowError(rkMethod, t[n], h, lastRejectedRatio);
          }

          // calculate the rest of the values of k
          for (let i = 1; i < (c as unknown[]).length; ++i) {
            k.push(
              f(
                add(t[n], multiply(c[i], h)) as MathNumericType,
                add(y[n], multiply(h, stageCombo(a[i], k))) as MathNumericType | MathArray
              )
            );
          }

          // estimate the error by comparing solutions of different orders
          const errComb = stageCombo(deltaB, k);
          const errArr = Array.isArray(errComb) ? errComb : [errComb];
          const yNext = add(y[n], multiply(h, stageCombo(b, k)));
          let error: number;
          if (unitState) {
            // Unit-valued problems keep the existing absolute derivative tolerance.
            const magnitudes = errArr.map((x) => (isUnit(x) ? (x as Unit).value : x));
            error = Number(max(abs(magnitudes))) / tol;
          } else {
            // The embedded derivative difference times h estimates the local error in y.
            error = normalizedError(errArr, y[n], yNext, h);
          }
          if (!Number.isFinite(error)) error = Infinity;
          if (error >= 1 && minStep && !larger(abs(h), minStep)) {
            throw _underflowError(rkMethod, t[n], h, error);
          }

          if (error < 1) {
            const tAcc = hasBigNumbers ? _roundBig(add(t[n], h)) : add(t[n], h);
            const yAcc = hasBigNumbers ? _roundBig(yNext) : yNext;
            t.push(tAcc);
            y.push(yAcc);
            n++;
            onStep?.(tAcc, Array.isArray(yAcc) ? yAcc.slice() : yAcc, n);
            lastRejectedRatio = undefined;
          } else {
            lastRejectedRatio = error;
          }

          let delta: number | BigNumber = safety * (1 / error) ** errorExponent;

          if (smaller(delta, minDelta)) {
            delta = minDelta;
          } else if (larger(delta, maxDelta)) {
            delta = maxDelta;
          }

          delta = hasBigNumbers ? bignumber(delta) : delta;
          h = hasBigNumbers ? _roundBig(multiply(h, delta)) : multiply(h, delta);

          if (maxStep && larger(abs(h), maxStep)) {
            h = isForwards ? maxStep : unaryMinus(maxStep);
          } else if (minStep && smaller(abs(h), minStep)) {
            h = isForwards ? minStep : unaryMinus(minStep);
          }
          if (!hasBigNumbers && !tspan.some(isUnit)) {
            lastStepMag = Math.abs(h as number);
          }
          attempts++;
          if (attempts >= attemptCap && ongoing(t[n], tf)) {
            throw odeMaxStepsError({
              method: rkMethod,
              maxIter,
              acceptedSteps: n,
              attempts,
              tStart: tPlain(t0),
              tCurrent: tPlain(t[n]),
              tFinal: tPlain(tf),
              lastStepMag,
              fastestDecayRate: _rkDecayRate(f, t[n], y[n], tf),
            });
          }
        }
        return { t, y };
      };
    }

    const _rk23 = _rk('RK23');
    const _rk45 = _rk('RK45');

    /**
     * The tspan check that every method passes through (#991). The RK path always checked the
     * shape; the stiff engines read only `tspan[0]` and `tspan[1]`, so a length-3 tspan or a NaN
     * entry reached them. A non-finite entry is a control argument and throws (the repo guard
     * rule). Plain numbers and BigNumbers are checked; unit entries keep their own rules.
     */
    function _checkTspan(tspan: unknown[]): void {
      const wrongShape = !(tspan.length === 2 && (tspan.every(isNumOrBig) || tspan.every(isUnit)));
      if (wrongShape) {
        throw new TypeError(
          '"tspan" must be an Array of two numeric values or two units [tStart, tEnd]'
        );
      }
      const nonFinite = tspan.some(_isNonFinite);
      if (nonFinite) {
        throw new RangeError(
          '"tspan" must contain finite numbers (NaN and Infinity are not allowed)'
        );
      }
    }

    const _ALLOWED_ODE_OPTIONS = new Set<string>([
      'method',
      'tol',
      'rtol',
      'atol',
      'firstStep',
      'minStep',
      'maxStep',
      'minDelta',
      'maxDelta',
      'maxIter',
      'jac',
      'jacSparsity',
      'jacPattern',
      'events',
      'tEval',
      'denseOutput',
      'vectorized',
      'massMatrix',
      'evaluationMonitor',
      'stepMonitor',
      'StepMonitor',
      'workingPrecision',
      'WorkingPrecision',
    ]);

    const _EXTENDED_METHODS = new Set<string>([
      'DOP853',
      'LSODA',
      'ADAMS',
      'ADAMSBDF',
      'TR',
      'TRBDF2',
      'ODE23T',
      'ODE23TB',
      'RK78',
      'ODE78',
      'RK89',
      'ODE89',
      'BULSTOER',
    ]);

    function _solveODE(
      f: ForcingFunction,
      tspan: unknown[],
      y0: unknown[],
      opt: ODEOptions,
      isScalarState = false
    ): SolveODESolution {
      for (const key of Object.keys(opt)) {
        if (!_ALLOWED_ODE_OPTIONS.has(key)) {
          throw new TypeError(`solveODE: unknown option "${key}"`);
        }
      }
      const method = opt.method ? opt.method : 'RK45';
      const methodKey = method.toUpperCase();
      const methods: Record<
        string,
        | typeof _rk23
        | typeof _rk45
        | typeof rosenbrockSolve
        | typeof rodasSolve
        | typeof bdfSolve
        | typeof radauSolve
        | typeof stiffbSolve
      > = {
        RK23: _rk23,
        RK45: _rk45,
        ROSENBROCK: rosenbrockSolve,
        RODAS: rodasSolve,
        BDF: bdfSolve,
        RADAU: radauSolve,
        STIFFB: stiffbSolve,
        STIFFR: rosenbrockSolve,
      };
      const isLegacyMethod = methodKey in methods;
      const isExtendedMethod = _EXTENDED_METHODS.has(methodKey);

      if (isLegacyMethod || isExtendedMethod) {
        _checkTspan(tspan);
        if (opt.tol !== undefined) {
          if (typeof opt.tol !== 'number') throw new TypeError('"tol" must be a number');
          if (!Number.isFinite(opt.tol) || opt.tol <= 0) {
            throw new RangeError('"tol" must be finite and positive');
          }
        }
        if (opt.events !== undefined) _normalizeEvents(opt.events);
        _resolveStepMonitor(opt);
        const wp = _resolveWorkingPrecision(opt);
        const y0NonFinite = y0.some(_isNonFinite);
        if (y0NonFinite) {
          throw new RangeError(
            '"y0" must contain finite numbers (NaN and Infinity are not allowed)'
          );
        }

        const hasUnits = tspan.some(isUnit) || y0.some(isUnit);
        const usesExtendedFeature =
          isExtendedMethod ||
          opt.tEval !== undefined ||
          opt.denseOutput === true ||
          opt.vectorized === true ||
          opt.rtol !== undefined ||
          opt.atol !== undefined ||
          opt.jacSparsity !== undefined ||
          opt.jacPattern !== undefined ||
          opt.massMatrix !== undefined ||
          opt.evaluationMonitor !== undefined;
        const unitStiffOrExtended =
          hasUnits && (isExtendedMethod || (methodKey !== 'RK23' && methodKey !== 'RK45'));

        let sol: SolveODESolution;
        if (typeof wp === 'number') {
          if (methodKey !== 'RK23' && methodKey !== 'RK45') {
            throw new RangeError(
              `solveODE: numeric WorkingPrecision (${wp}) requires an arbitrary-precision method ("RK23" or "RK45"); got "${method}"`
            );
          }
          const methodOptions: ODEOptions = { ...opt };
          delete methodOptions.method;
          const prevPrecision = BigNumberClass.precision;
          BigNumberClass.config({ precision: wp });
          try {
            const toBig = (v: unknown): unknown => {
              if (typeof v === 'number') return bignumber(v);
              if (isBigNumber(v)) return bignumber(v.toString());
              return v;
            };
            const bigTspan = tspan.map(toBig);
            const bigY0 = y0.map(toBig);
            if (typeof opt.firstStep === 'number' || isBigNumber(opt.firstStep)) {
              methodOptions.firstStep = bignumber(
                isBigNumber(opt.firstStep) ? opt.firstStep.toString() : opt.firstStep
              );
            }
            if (typeof opt.minStep === 'number' || isBigNumber(opt.minStep)) {
              methodOptions.minStep = bignumber(
                isBigNumber(opt.minStep) ? opt.minStep.toString() : opt.minStep
              );
            }
            if (typeof opt.maxStep === 'number' || isBigNumber(opt.maxStep)) {
              methodOptions.maxStep = bignumber(
                isBigNumber(opt.maxStep) ? opt.maxStep.toString() : opt.maxStep
              );
            }
            sol = methods[methodKey](f, bigTspan, bigY0, methodOptions);
          } finally {
            BigNumberClass.config({ precision: prevPrecision });
          }
        } else if (usesExtendedFeature || unitStiffOrExtended) {
          const ivpOpts: SolveIvpOptions = {
            method: method as OdeMethod,
            tol: opt.tol ?? (opt.rtol === undefined ? 1e-4 : undefined),
            rtol: opt.rtol,
            atol: opt.atol,
            firstStep:
              typeof opt.firstStep === 'number'
                ? opt.firstStep
                : isUnit(opt.firstStep)
                  ? ((opt.firstStep as Unit).value as number)
                  : undefined,
            maxStep:
              typeof opt.maxStep === 'number'
                ? opt.maxStep
                : isUnit(opt.maxStep)
                  ? ((opt.maxStep as Unit).value as number)
                  : undefined,
            minStep:
              typeof opt.minStep === 'number'
                ? opt.minStep
                : isUnit(opt.minStep)
                  ? ((opt.minStep as Unit).value as number)
                  : undefined,
            maxIter: opt.maxIter,
            tEval: opt.tEval,
            denseOutput: opt.denseOutput,
            vectorized: opt.vectorized,
            jac: opt.jac,
            jacSparsity: opt.jacSparsity,
            jacPattern: opt.jacPattern,
            massMatrix: opt.massMatrix,
            evaluationMonitor: opt.evaluationMonitor,
            events: opt.events,
          };

          if (hasUnits) {
            const uRes = solveUnitAwareIvp(
              (tArg: unknown, yArg: unknown) =>
                f(tArg as MathNumericType, yArg as MathNumericType | MathArray),
              tspan,
              y0,
              { ...ivpOpts, unwrapScalarState: isScalarState }
            );
            const out: SolveODESolution = { t: uRes.t, y: uRes.y };
            if (opt.denseOutput) out.sol = uRes.sol;
            if (uRes.raw.tEvents) {
              out.tEvents = uRes.raw.tEvents;
              out.yEvents = uRes.raw.yEvents;
            }
            return out;
          }

          if (
            !tspan.every((v) => typeof v === 'number') ||
            !y0.every((v) => typeof v === 'number')
          ) {
            throw new Error(
              `solveODE: extended options and "${method}" require plain-number or Unit state`
            );
          }
          const ivpFun = opt.vectorized
            ? (tArg: number, yArg: number[][]): number[][] => {
                const raw = f(tArg, yArg);
                if (!Array.isArray(raw)) {
                  throw new TypeError('solveODE: vectorized RHS must return a 2D number[][] array');
                }
                return raw.map((row) => {
                  if (!Array.isArray(row)) {
                    throw new TypeError(
                      'solveODE: vectorized RHS must return a 2D number[][] array'
                    );
                  }
                  return row.map((v) => {
                    if (typeof v !== 'number') {
                      throw new TypeError('solveODE: vectorized RHS entries must be numbers');
                    }
                    return v;
                  });
                });
              }
            : (tArg: number, yArg: number[]) => _fArr(f, tArg, yArg);
          const res = solveIvp(ivpFun, tspan as number[], y0 as number[], ivpOpts);
          const out: SolveODESolution = { t: res.t, y: res.y };
          if (opt.denseOutput && res.sol) out.sol = res.sol;
          if (res.tEvents) {
            out.tEvents = res.tEvents;
            out.yEvents = res.yEvents;
          }
          return out;
        } else {
          const methodOptions = { ...opt }; // clone the options object
          delete methodOptions.method; // delete the method as it won't be needed
          sol = methods[methodKey as keyof typeof methods](f, tspan, y0, methodOptions);
        }
        // Event detection runs as a post-pass over the accepted-step trajectory, so it is
        // method-agnostic (explicit RK and stiff paths alike). Only engaged when requested.
        if (opt.events !== undefined) {
          const dir = (tspan[1] as number) >= (tspan[0] as number) ? 1 : -1;
          return _applyEvents(f, sol as { t: unknown[]; y: unknown[] }, opt.events, dir);
        }
        return sol;
      } else {
        // throw an error indicating there is no such method
        const allMethodNames = [...Object.keys(methods), ..._EXTENDED_METHODS];
        const methodsWithQuotes = allMethodNames.map((x) => `"${x}"`);
        const availableMethodsString = `${methodsWithQuotes.slice(0, -1).join(', ')} and ${methodsWithQuotes.slice(-1)}`;
        throw new Error(
          `Unavailable method "${method}". Available methods are ${availableMethodsString}`
        );
      }
    }

    function _createOngoing(isForwards: unknown): typeof smaller | typeof larger {
      // returns the correct function to test if it's still iterating
      return isForwards ? smaller : larger;
    }

    function _createTrimStep(isForwards: unknown) {
      const outOfBounds = isForwards ? larger : smaller;
      return function (t: unknown, tf: unknown, h: unknown): unknown {
        const next = add(t, h);
        return outOfBounds(next, tf) ? subtract(tf, t) : h;
      };
    }

    /**
     * True when a BigNumber step `h` cannot advance a BigNumber run: it is not finite, or it is not
     * above u * max(|t|, |tf - t0|). Here u = 10^(1 - p), and p is the precision of the class of `h`
     * (64 by default, so u = 1e-63). A decimal has no minimum exponent for this size, so the exact
     * test `t + h === t` of the number path never fires for it, and a rejected step would shrink
     * until the attempt cap. A valid run cannot need a step below u times the span, because it would
     * need more than 1/u steps to cross the span. The comparison is exact (`gt`): the typed
     * `larger` applies relTol.
     */
    function _bigStepUnderflows(h: OdeBigNumber, tNow: unknown, t0: unknown, tf: unknown): boolean {
      if (!h.isFinite()) return true;
      const precision = h.constructor.precision;
      const u = bignumber(`1e${1 - precision}`);
      const span = abs(subtract(bignumber(tf as never), bignumber(t0 as never))) as BigNumber;
      const here = abs(bignumber(tNow as never)) as BigNumber;
      const scale = here.gt(span) ? here : span;
      return !h.abs().gt(multiply(u, scale) as never);
    }

    function _matrixSolveODE(
      f: ForcingFunction,
      T: unknown[] | Matrix,
      y0: unknown[] | Matrix,
      options: ODEOptions = {}
    ): ODEMatrixSolution {
      // A matrix in either position selects matrix outputs. Event lists remain arrays.
      const tspan = Array.isArray(T) ? T : T.toArray();
      const state = Array.isArray(y0) ? y0 : y0.toArray();
      const sol = _solveODE(f, tspan, state, options);
      const out: ODEMatrixSolution = {
        t: matrix(sol.t),
        y: matrix(sol.y),
      };
      if (sol.sol) out.sol = sol.sol;
      if (sol.tEvents) {
        out.tEvents = sol.tEvents;
        out.yEvents = sol.yEvents;
      }
      return out;
    }

    /** Unwrap a scalar-ODE solution (internal state `[v]` → `v`) for both `y` and `yEvents`. */
    function _unwrapScalarSol(sol: SolveODESolution): SolveODESolution {
      const out: SolveODESolution = { t: sol.t, y: sol.y.map((Y: unknown) => (Y as unknown[])[0]) };
      if (sol.sol) out.sol = sol.sol;
      if (sol.tEvents) {
        out.tEvents = sol.tEvents;
        out.yEvents = sol.yEvents?.map((list) => list.map((Y: unknown) => (Y as unknown[])[0]));
      }
      return out;
    }

    const solveODE = typed('solveODE', {
      'function, Array, Array, Object': _solveODE,
      'function, Matrix, Array | Matrix, Object': _matrixSolveODE,
      // A Matrix y0 with an Array tspan gives array outputs, as in mathjs 15.3.0
      // (the tspan decides the container, #3734 via the 15.3.0 collection changes).
      'function, Array, Matrix, Object': (
        f: ForcingFunction,
        T: unknown[],
        y0: Matrix,
        options: ODEOptions
      ): SolveODESolution => _solveODE(f, T, y0.toArray() as unknown[], options),
      'function, Array, Array': (f: ForcingFunction, T: unknown[], y0: unknown[]) =>
        _solveODE(f, T, y0, {}),
      'function, Matrix, Array | Matrix': _matrixSolveODE,
      'function, Array, Matrix': (f: ForcingFunction, T: unknown[], y0: Matrix) =>
        _solveODE(f, T, y0.toArray() as unknown[], {}),
      'function, Array, number | BigNumber | Unit': (
        f: ForcingFunction,
        T: unknown[],
        y0: number | BigNumber | Unit
      ) => _unwrapScalarSol(_solveODE(f, T, [y0], {}, true)),
      'function, Matrix, number | BigNumber | Unit': (
        f: ForcingFunction,
        T: Matrix,
        y0: number | BigNumber | Unit
      ) => {
        const sol = _solveODE(f, T.toArray(), [y0], {}, true);
        return { t: matrix(sol.t), y: matrix(sol.y.map((Y: unknown) => (Y as unknown[])[0])) };
      },
      'function, Array, number | BigNumber | Unit, Object': (
        f: ForcingFunction,
        T: unknown[],
        y0: number | BigNumber | Unit,
        options: ODEOptions
      ) => _unwrapScalarSol(_solveODE(f, T, [y0], options, true)),
      'function, Matrix, number | BigNumber | Unit, Object': (
        f: ForcingFunction,
        T: Matrix,
        y0: number | BigNumber | Unit,
        options: ODEOptions
      ) => {
        const sol = _solveODE(f, T.toArray(), [y0], options, true);
        const out: ODEMatrixSolution = {
          t: matrix(sol.t),
          y: matrix(sol.y.map((Y: unknown) => (Y as unknown[])[0])),
        };
        if (sol.sol) out.sol = sol.sol;
        if (sol.tEvents) {
          out.tEvents = sol.tEvents;
          out.yEvents = sol.yEvents?.map((list) => list.map((Y: unknown) => (Y as unknown[])[0]));
        }
        return out;
      },
    }) as SolveODEFunction;
    return solveODE;
  }
);
