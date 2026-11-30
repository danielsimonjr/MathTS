/**
 * Compat-only mathjs 15.3.0 `solveODE` (#1553, #1584, G05), and the names under which the
 * G05 work exported `schur`, `sylvester` and `lyap`.
 *
 * `solveODE` runs a port of the mathjs adaptive Runge-Kutta factory, whose initial step is
 * `(tEnd - tStart) / 1`; the scipy-style step control stays in
 * `functions/src/numeric/solveODE.ts`.
 *
 * `schur`, `sylvester` and `lyap` are the functions of the mathjs linear-algebra scope
 * (`mathjs-linalg/schur-sylvester.ts`, #1791): the mathjs 15.3.0 factories on the mathjs
 * scalar functions. The Francis double-shift `matrixSchur` stays in
 * `@danielsimonjr/mathts-matrix`.
 */

import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { compatLinalg } from './mathjs-linalg/index.js';

const factory = factory_compatBridge.factory;

type G05Fn = (...args: unknown[]) => unknown;
type CreateG05 = (scope: Record<string, unknown>) => G05Fn;

/** A mathjs-typed dispatch constructor, as the eigs port uses it. */
interface CompatTyped {
  (name: string, signatures: Record<string, (...args: never[]) => unknown>): G05Fn;
}

const compatTyped =
  mathFunctions.factory_compatBridge.createCompatTyped() as unknown as CompatTyped;

/** Numeric/comparison dependency surface, loosely typed over `unknown`. */
interface G05Deps {
  typed: CompatTyped;
  add: (...args: unknown[]) => unknown;
  subtract: (a: unknown, b: unknown) => unknown;
  multiply: (...args: unknown[]) => unknown;
  divide: (a: unknown, b: unknown) => unknown;
  max: (...args: unknown[]) => unknown;
  map: (x: unknown, callback: (value: unknown) => unknown) => unknown;
  abs: (x: unknown) => unknown;
  isPositive: (x: unknown) => boolean;
  isNegative: (x: unknown) => boolean;
  larger: (a: unknown, b: unknown) => boolean;
  smaller: (a: unknown, b: unknown) => boolean;
  matrix: (x: unknown) => unknown;
  bignumber: (x: unknown) => unknown;
  unaryMinus: (x: unknown) => unknown;
}

interface MatrixLike {
  toArray?(): unknown;
  valueOf?(): unknown;
  storage?(): string;
  _data?: unknown;
}

/** `schur` of the mathjs linear-algebra scope (#1553, #1584, #1791). */
export const compatMathjsSchur: G05Fn = compatLinalg.schur;

/** `sylvester` of the mathjs linear-algebra scope. */
export const compatMathjsSylvester: G05Fn = compatLinalg.sylvester;

/** `lyap` of the mathjs linear-algebra scope. */
export const compatMathjsLyap: G05Fn = compatLinalg.lyap;

interface ButcherTableau {
  a: unknown[];
  c: unknown[];
  b: unknown[];
  bp: unknown[];
}

/**
 * `solveODE` port of the mathjs 15.3.0 adaptive Runge-Kutta factory (#1584).
 * The initial step is `(tEnd - tStart) / 1` unless `firstStep` is given.
 */
const createMathjsSolveODE = /* #__PURE__ */ factory(
  'solveODE',
  [
    'typed',
    'add',
    'subtract',
    'multiply',
    'divide',
    'max',
    'map',
    'abs',
    'isPositive',
    'isNegative',
    'larger',
    'smaller',
    'matrix',
    'bignumber',
    'unaryMinus',
  ],
  (deps: Record<string, unknown>) => {
    const {
      typed,
      add,
      subtract,
      multiply,
      divide,
      max,
      map,
      abs,
      isPositive,
      isNegative,
      larger,
      smaller,
      matrix,
      bignumber,
      unaryMinus,
    } = deps as unknown as G05Deps;
    const isBigNumber = mathFunctions.isBigNumber as (x: unknown) => boolean;
    const isNumber = mathFunctions.isNumber as (x: unknown) => boolean;
    const isUnit = mathFunctions.isUnit as (x: unknown) => boolean;
    const isNumOrBig = (x: unknown): boolean => isBigNumber(x) || isNumber(x);

    function rk(butcherTableau: ButcherTableau): G05Fn {
      return function (this: unknown, ...args: unknown[]): { t: unknown[]; y: unknown[] } {
        const [fRaw, tspan, y0, options] = args as [
          G05Fn,
          unknown[],
          unknown[],
          Record<string, unknown>,
        ];
        const f = fRaw as (t: unknown, y: unknown) => unknown;
        const wrongTSpan = !(
          tspan.length === 2 &&
          (tspan.every(isNumOrBig) || tspan.every(isUnit))
        );
        if (wrongTSpan) {
          throw new Error(
            '"tspan" must be an Array of two numeric values or two units [tStart, tEnd]'
          );
        }
        const t0 = tspan[0];
        const tf = tspan[1];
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
        const tol = options.tol ? options.tol : 1e-4;
        const minDelta = options.minDelta ? options.minDelta : 0.2;
        const maxDelta = options.maxDelta ? options.maxDelta : 5;
        const maxIter = options.maxIter ? options.maxIter : 10000;
        const hasBigNumbers = [t0, tf, ...y0, maxStep, minStep].some(isBigNumber);
        const tableau: ButcherTableau = hasBigNumbers
          ? {
              a: bignumber(butcherTableau.a) as unknown[],
              c: bignumber(butcherTableau.c) as unknown[],
              b: bignumber(butcherTableau.b) as unknown[],
              bp: bignumber(butcherTableau.bp) as unknown[],
            }
          : butcherTableau;
        let h: unknown = firstStep
          ? isForwards
            ? firstStep
            : unaryMinus(firstStep)
          : divide(subtract(tf, t0), 1);
        const t: unknown[] = [t0];
        const y: unknown[] = [y0];
        const deltaB = subtract(tableau.b, tableau.bp);
        let n = 0;
        let iter = 0;
        const ongoing = isForwards ? smaller : larger;
        const trimStep = (time: unknown, tfValue: unknown, step: unknown): unknown => {
          const outOfBounds = isForwards ? larger : smaller;
          const next = add(time, step);
          return outOfBounds(next, tfValue) ? subtract(tfValue, time) : step;
        };
        while (ongoing(t[n], tf)) {
          const k: unknown[] = [];
          h = trimStep(t[n], tf, h);
          k.push(f(t[n], y[n]));
          for (let i = 1; i < tableau.c.length; ++i) {
            k.push(
              f(add(t[n], multiply(tableau.c[i], h)), add(y[n], multiply(h, tableau.a[i], k)))
            );
          }
          const TE = max(
            abs(
              map(multiply(deltaB, k), (x: unknown) =>
                isUnit(x) ? (x as { value: unknown }).value : x
              )
            )
          );
          if ((TE as number) < (tol as number) && (tol as number) / (TE as number) > 1 / 4) {
            t.push(add(t[n], h));
            y.push(add(y[n], multiply(h, tableau.b, k)));
            n++;
          }
          let delta: unknown = 0.84 * ((tol as number) / (TE as number)) ** (1 / 5);
          if (smaller(delta, minDelta)) {
            delta = minDelta;
          } else if (larger(delta, maxDelta)) {
            delta = maxDelta;
          }
          delta = hasBigNumbers ? bignumber(delta) : delta;
          h = multiply(h, delta);
          if (maxStep && larger(abs(h), maxStep)) {
            h = isForwards ? maxStep : unaryMinus(maxStep);
          } else if (minStep && smaller(abs(h), minStep)) {
            h = isForwards ? minStep : unaryMinus(minStep);
          }
          iter++;
          if ((iter as number) > (maxIter as number)) {
            throw new Error('Maximum number of iterations reached, try changing options');
          }
        }
        return { t, y };
      };
    }

    function rk23(f: unknown, tspan: unknown[], y0: unknown[], options: unknown): unknown {
      const butcherTableau: ButcherTableau = {
        a: [[], [1 / 2], [0, 3 / 4], [2 / 9, 1 / 3, 4 / 9]],
        c: [null, 1 / 2, 3 / 4, 1],
        b: [2 / 9, 1 / 3, 4 / 9, 0],
        bp: [7 / 24, 1 / 4, 1 / 3, 1 / 8],
      };
      return rk(butcherTableau)(f, tspan, y0, options);
    }

    function rk45(f: unknown, tspan: unknown[], y0: unknown[], options: unknown): unknown {
      const butcherTableau: ButcherTableau = {
        a: [
          [],
          [1 / 5],
          [3 / 40, 9 / 40],
          [44 / 45, -56 / 15, 32 / 9],
          [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
          [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
          [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
        ],
        c: [null, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1],
        b: [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0],
        bp: [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40],
      };
      return rk(butcherTableau)(f, tspan, y0, options);
    }

    function solveODE(
      f: unknown,
      tspan: unknown[],
      y0: unknown[],
      opt: Record<string, unknown>
    ): { t: unknown[]; y: unknown[] } {
      const method = opt.method ? opt.method : 'RK45';
      const methods: Record<string, typeof rk23> = { RK23: rk23, RK45: rk45 };
      if (typeof method === 'string' && method.toUpperCase() in methods) {
        const methodOptions = { ...opt };
        delete methodOptions.method;
        return methods[method.toUpperCase()](f, tspan, y0, methodOptions) as {
          t: unknown[];
          y: unknown[];
        };
      }
      const methodsWithQuotes = Object.keys(methods).map((x) => `"${x}"`);
      const availableMethodsString = `${methodsWithQuotes.slice(0, -1).join(', ')} and ${
        methodsWithQuotes.slice(-1)[0]
      }`;
      throw new Error(
        `Unavailable method "${String(method)}". Available methods are ${availableMethodsString}`
      );
    }

    function matrixSolveODE(
      f: unknown,
      T: MatrixLike,
      y0: MatrixLike,
      options: Record<string, unknown>
    ): { t: unknown; y: unknown } {
      const sol = solveODE(f, T.toArray?.() as unknown[], y0.toArray?.() as unknown[], options);
      return { t: matrix(sol.t), y: matrix(sol.y) };
    }

    const firstOfEach = (values: unknown[]): unknown[] => (values as unknown[][]).map((Y) => Y[0]);

    return typed('solveODE', {
      'function, Array, Array, Object': (
        f: unknown,
        tspan: unknown[],
        y0: unknown[],
        options: Record<string, unknown>
      ) => solveODE(f, tspan, y0, options),
      'function, Matrix, Matrix, Object': matrixSolveODE,
      'function, Array, Array': (f: unknown, T: unknown[], y0: unknown[]) => solveODE(f, T, y0, {}),
      'function, Array, Matrix': (f: unknown, T: unknown[], y0: MatrixLike) =>
        solveODE(f, T, y0.toArray?.() as unknown[], {}),
      'function, Array, Matrix, Object': (
        f: unknown,
        T: unknown[],
        y0: MatrixLike,
        options: Record<string, unknown>
      ) => solveODE(f, T, y0.toArray?.() as unknown[], options),
      'function, Matrix, Matrix': (f: unknown, T: MatrixLike, y0: MatrixLike) =>
        matrixSolveODE(f, T, y0, {}),
      'function, Array, number | BigNumber | Unit': (f: unknown, T: unknown[], y0: unknown) => {
        const sol = solveODE(f, T, [y0], {});
        return { t: sol.t, y: firstOfEach(sol.y) };
      },
      'function, Matrix, number | BigNumber | Unit': (f: unknown, T: MatrixLike, y0: unknown) => {
        const sol = solveODE(f, T.toArray?.() as unknown[], [y0], {});
        return { t: matrix(sol.t), y: matrix(firstOfEach(sol.y)) };
      },
      'function, Array, number | BigNumber | Unit, Object': (
        f: unknown,
        T: unknown[],
        y0: unknown,
        options: Record<string, unknown>
      ) => {
        const sol = solveODE(f, T, [y0], options);
        return { t: sol.t, y: firstOfEach(sol.y) };
      },
      'function, Matrix, number | BigNumber | Unit, Object': (
        f: unknown,
        T: MatrixLike,
        y0: unknown,
        options: Record<string, unknown>
      ) => {
        const sol = solveODE(f, T.toArray?.() as unknown[], [y0], options);
        return { t: matrix(sol.t), y: matrix(firstOfEach(sol.y)) };
      },
    }) as G05Fn;
  }
) as CreateG05;

export const compatMathjsSolveODE: G05Fn = createMathjsSolveODE({
  ...mathFunctions,
  typed: compatTyped,
} as Record<string, unknown>);
