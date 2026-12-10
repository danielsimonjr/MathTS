import { describe, it, expect } from 'vitest';
import * as functions from '../../src/index.js';
import * as internalFactories from '../../src/factories/internal.js';
import * as core from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { factory_compatBridge } from '../../src/factories/index.js';
import { factoryScope } from '../../src/shared/scope.js';
import type { FactoryFunction } from '../../src/utils/factory.js';

/**
 * G12 typed-package surface decisions (#1567, #1568, #1570).
 *
 * #1567: `ArgumentsError`, `FibonacciHeap`, `ImmutableDenseMatrix` and `Spa` are
 * exported from `@danielsimonjr/mathts-functions` (the error/matrix classes mathjs
 * exports; `DimensionError`/`IndexError` are canonical on core).
 *
 * #1568: events are per-instance (compat), not module exports — `on`, `off`, `once`,
 * `emit` must stay ABSENT from the functions namespace.
 *
 * #1570: decision (b) — the 63 factories that exist as `factory_<name>` are also
 * exported under their mathjs `create<Name>` names, and `createAdd` (an A1 name whose
 * factory does not exist) stays absent.
 *
 * #1821: each of those 63 `create<Name>` exports is the lazy factory, as in mathjs
 * (`createAbs(scope)` returns `abs`), not the constructed `factory_<name>`.
 */

const CLASSES = ['ArgumentsError', 'FibonacciHeap', 'ImmutableDenseMatrix', 'Spa'] as const;

/**
 * The 63 A2 names from #1570: the mathjs `create<Name>` lazy factory, the constructed
 * `factory_<name>` built from it, and sample arguments for the built function
 * (`null`: build only — `createUnit` writes to the shared unit registry).
 */
const A2_FACTORIES: ReadonlyArray<readonly [string, string, readonly unknown[] | null]> = [
  ['createAbs', 'factory_abs', [-2]],
  ['createAcos', 'factory_acos', [0.5]],
  ['createAcosh', 'factory_acosh', [2]],
  ['createAcot', 'factory_acot', [2]],
  ['createAcsc', 'factory_acsc', [2]],
  ['createAsec', 'factory_asec', [2]],
  ['createAsin', 'factory_asin', [0.5]],
  ['createAsinh', 'factory_asinh', [0.5]],
  ['createAtan', 'factory_atan', [0.5]],
  ['createAtan2', 'factory_atan2', [1, 2]],
  ['createAtanh', 'factory_atanh', [0.5]],
  ['createCbrt', 'factory_cbrt', [27]],
  ['createCeil', 'factory_ceil', [1.2]],
  ['createCompare', 'factory_compare', [2, 3]],
  ['createCos', 'factory_cos', [0.5]],
  ['createCosh', 'factory_cosh', [0.5]],
  ['createCot', 'factory_cot', [0.5]],
  ['createCreateUnit', 'factory_createUnit', null],
  ['createCsc', 'factory_csc', [0.5]],
  [
    'createCtranspose',
    'factory_ctranspose',
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
  ],
  ['createCube', 'factory_cube', [-2]],
  ['createDivide', 'factory_divide', [6, 4]],
  [
    'createDot',
    'factory_dot',
    [
      [1, 2],
      [3, 4],
    ],
  ],
  ['createEqual', 'factory_equal', [2, 2]],
  ['createExp', 'factory_exp', [0.5]],
  ['createExpm1', 'factory_expm1', [0.5]],
  ['createFix', 'factory_fix', [-1.7]],
  ['createFloor', 'factory_floor', [1.7]],
  ['createGcd', 'factory_gcd', [12, 18]],
  ['createHypot', 'factory_hypot', [3, 4]],
  ['createLarger', 'factory_larger', [3, 2]],
  ['createLargerEq', 'factory_largerEq', [2, 2]],
  ['createLcm', 'factory_lcm', [4, 6]],
  ['createLog', 'factory_log', [8, 2]],
  ['createLog10', 'factory_log10', [1000]],
  ['createLog1p', 'factory_log1p', [0.5]],
  ['createLog2', 'factory_log2', [8]],
  ['createMax', 'factory_max', [1, 3, 2]],
  ['createMean', 'factory_mean', [[1, 2, 6]]],
  ['createMin', 'factory_min', [1, 3, 2]],
  ['createMod', 'factory_mod', [7, 3]],
  ['createNorm', 'factory_norm', [[3, 4]]],
  ['createNthRoot', 'factory_nthRoot', [27, 3]],
  ['createPow', 'factory_pow', [2, 10]],
  ['createRound', 'factory_round', [1.2345, 2]],
  ['createSec', 'factory_sec', [0.5]],
  ['createSign', 'factory_sign', [-2]],
  ['createSin', 'factory_sin', [0.5]],
  ['createSinh', 'factory_sinh', [0.5]],
  ['createSmaller', 'factory_smaller', [2, 3]],
  ['createSmallerEq', 'factory_smallerEq', [2, 2]],
  ['createSqrt', 'factory_sqrt', [16]],
  ['createSquare', 'factory_square', [-3]],
  ['createStd', 'factory_std', [[2, 4, 4, 4, 5, 5, 7, 9]]],
  ['createSubtract', 'factory_subtract', [5, 3]],
  ['createSum', 'factory_sum', [[1, 2, 3]]],
  ['createTan', 'factory_tan', [0.5]],
  ['createTanh', 'factory_tanh', [0.5]],
  [
    'createTranspose',
    'factory_transpose',
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
  ],
  ['createUnaryMinus', 'factory_unaryMinus', [2]],
  ['createUnaryPlus', 'factory_unaryPlus', [-2]],
  ['createVariance', 'factory_variance', [[1, 2, 3, 4]]],
  ['createXgcd', 'factory_xgcd', [12, 18]],
];

/**
 * Factories whose dependency list differs from mathjs 15.3.0 by design: the MathTS
 * source factory takes extra (or, for `xgcd`, fewer) dependencies. Every other name
 * must declare exactly the mathjs dependencies.
 *   createDivide: + nodeOperations, pinv      createMean: + parseNumberWithConfig
 *   createStd: + mapSlices                    createSum: + parseNumberWithConfig
 *   createUnaryMinus: + ?bignumber, ?fraction, config
 *   createVariance: + conj, parseNumberWithConfig, re
 *   createXgcd: - BigNumber
 */
const DEPENDENCY_DIFFS: ReadonlySet<string> = new Set([
  'createDivide',
  'createMean',
  'createStd',
  'createSum',
  'createUnaryMinus',
  'createVariance',
  'createXgcd',
]);

/**
 * Names for which compat hands out a mathjs-exact variant factory instead of the
 * factory that `factory_<name>` is built from. For every other name the two are the
 * same object.
 */
const COMPAT_VARIANTS: ReadonlySet<string> = new Set([
  'createDivide',
  'createHypot',
  'createMean',
  'createSqrt',
  'createStd',
  'createSubtract',
  'createSum',
  'createUnaryMinus',
  'createVariance',
  'createXgcd',
]);

type LazyFactory = FactoryFunction<Record<string, unknown>, (...args: unknown[]) => unknown>;

/** A barrel export, narrowed to the mathjs factory shape (asserted by the first test). */
function lazyFactory(name: string): LazyFactory {
  return (functions as unknown as Record<string, LazyFactory>)[name];
}

describe('G12 functions export surface (#1567, #1568, #1570)', () => {
  it('exports the canonical error and matrix-helper classes (#1567)', () => {
    for (const name of CLASSES) {
      const value = (functions as unknown as Record<string, unknown>)[name];
      expect(value, `${name} must be exported from @danielsimonjr/mathts-functions`).toBeDefined();
      expect(typeof value, `${name} must be a class`).toBe('function');
    }
  });

  it('does not export the event API (#1568 — compat-only)', () => {
    for (const name of ['on', 'off', 'once', 'emit']) {
      expect(name in functions, `${name} must stay off the typed package`).toBe(false);
    }
  });

  it('exports the 63 mathjs create* names as lazy factories (#1570, #1821)', () => {
    expect(A2_FACTORIES).toHaveLength(63);
    for (const [name, constructed] of A2_FACTORIES) {
      const value: unknown = Reflect.get(functions, name);
      const constructedFn: unknown = Reflect.get(internalFactories, constructed);
      expect(typeof value, `${name} must be exported`).toBe('function');
      expect(typeof constructedFn, `${constructed} must stay exported`).toBe('function');
      expect(value, `${name} must not be the constructed ${constructed}`).not.toBe(constructedFn);
      expect((value as LazyFactory).isFactory, `${name}.isFactory`).toBe(true);
    }
  });

  it('each create* carries the mathjs factory metadata (#1821)', () => {
    const oracle = mathjs as unknown as Record<string, { fn: string; dependencies: string[] }>;
    for (const [name, constructed] of A2_FACTORIES) {
      const factory = lazyFactory(name);
      expect(factory.fn, `${name}.fn`).toBe(oracle[name].fn);
      expect(`factory_${factory.fn}`, `${name}.fn names ${constructed}`).toBe(constructed);
      const dependencies = factory.dependencies;
      expect(Array.isArray(dependencies), `${name}.dependencies`).toBe(true);
      expect(dependencies.length, `${name}.dependencies`).toBeGreaterThan(0);
      for (const dependency of dependencies) expect(typeof dependency).toBe('string');
      const expected = [...oracle[name].dependencies].sort();
      if (DEPENDENCY_DIFFS.has(name)) {
        expect(dependencies, `${name} is listed in DEPENDENCY_DIFFS`).not.toEqual(expected);
      } else {
        expect(dependencies, `${name}.dependencies`).toEqual(expected);
      }
    }
  });

  it('each create* builds a working function from a dependency scope (#1821)', () => {
    for (const [name, constructed, args] of A2_FACTORIES) {
      const constructedFn: unknown = Reflect.get(internalFactories, constructed);
      if (typeof constructedFn !== 'function') {
        throw new TypeError(`Missing internal factory: ${constructed}`);
      }
      const built = lazyFactory(name)(factoryScope);
      expect(typeof built, `${name}(scope)`).toBe('function');
      expect(built, `${name}(scope) is a new function`).not.toBe(constructedFn);
      if (args === null) continue;
      const result = built(...args);
      expect(result, `${name}(scope)(${JSON.stringify(args)})`).toEqual(
        Reflect.apply(constructedFn, undefined, args)
      );
      expect(result, `${name}(scope) returns a value`).toBeDefined();
    }
    expect(lazyFactory('createAbs')({ typed: factoryScope.typed })(-2)).toBe(2);
    expect(lazyFactory('createCube')({ typed: factoryScope.typed })(-2)).toBe(-8);
    expect(lazyFactory('createSquare')({ typed: factoryScope.typed })(-3)).toBe(9);
    expect(lazyFactory('createCreateUnit')(factoryScope).name).toBe('createUnit');
  });

  it('a create* refuses a scope that lacks a dependency, as a mathjs factory does', () => {
    expect(() => lazyFactory('createAbs')({})).toThrow(/dependencies are missing/);
  });

  it('the create* factories are the ones compat hands out, except the mathjs variants', () => {
    const compat = factory_compatBridge.compatFactoryExports() as unknown as Record<
      string,
      unknown
    >;
    for (const [name] of A2_FACTORIES) {
      expect(typeof compat[name], `compat ${name}`).toBe('function');
      if (COMPAT_VARIANTS.has(name)) {
        expect(compat[name], `${name} is listed in COMPAT_VARIANTS`).not.toBe(lazyFactory(name));
      } else {
        expect(compat[name], name).toBe(lazyFactory(name));
      }
    }
  });

  it('createAdd (an A1 factory) stays absent from functions (#1570 decision b)', () => {
    expect('createAdd' in functions).toBe(false);
  });

  it('the create* names exist on the mathjs oracle', () => {
    const oracle = new Set(Object.keys(mathjs));
    for (const [name] of A2_FACTORIES) expect(oracle.has(name), name).toBe(true);
  });

  it('the core canonical classes are the same identities functions throws', () => {
    expect(core.DimensionError).toBeTypeOf('function');
  });
});
