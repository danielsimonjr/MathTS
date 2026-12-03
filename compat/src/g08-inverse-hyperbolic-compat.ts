/** G08 compat instance overrides — re-export bundle for `create(all)`. */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { compatDecimalResult } from './bignumber.js';
import {
  complexJsAcosh,
  complexJsAcoth,
  complexJsAcsc,
  complexJsAcsch,
  complexJsAsec,
  complexJsAsech,
  complexJsAsinh,
  complexJsAtanh,
} from './complex-js-inverse-hyperbolic.js';

type Fn = (...args: unknown[]) => unknown;

/** Typed-function entry points overridden for G08 on `create(all)`. */
export type G08FactoryBundle = {
  factory_asinh: Fn;
  factory_acosh: Fn;
  factory_atanh: Fn;
  acoth: Fn;
  acsch: Fn;
  asech: Fn;
  factory_acsc: Fn;
  factory_asec: Fn;
};

/** Options for {@link applyG08CompatOverrides}. */
export type G08CompatOverrideOptions = {
  /** Whether the owning compat instance has `predictable: true` (#1789). */
  predictable?: () => boolean;
};

/** Build wrapped G08 factories for `compatDefaultOverrides`. */
export function applyG08CompatOverrides(
  factories: G08FactoryBundle,
  options: G08CompatOverrideOptions = {}
): {
  asinh: Fn;
  acosh: Fn;
  atanh: Fn;
  acoth: Fn;
  acsch: Fn;
  asech: Fn;
  acsc: Fn;
  asec: Fn;
} {
  return {
    asinh: wrapG08InverseHyperbolic(factories.factory_asinh, complexJsAsinh, {
      recompute: () => true,
    }),
    acosh: wrapG08InverseHyperbolic(factories.factory_acosh, complexJsAcosh, {
      recompute: (x) => x > -1 && x < 1,
    }),
    atanh: wrapG08InverseHyperbolic(factories.factory_atanh, complexJsAtanh, {
      recompute: (x) => x < -1 || x > 1,
    }),
    acoth: wrapG08InverseHyperbolic(factories.acoth, complexJsAcoth, {
      zeroCase: 'acoth',
      recompute: (x) => x > -1 && x < 1,
      predictable: options.predictable,
    }),
    acsch: wrapG08InverseHyperbolic(factories.acsch, complexJsAcsch, { recompute: () => true }),
    asech: wrapG08InverseHyperbolic(factories.asech, complexJsAsech, {
      recompute: (x) => x < -1 || x > 1,
    }),
    acsc: wrapG08InverseHyperbolic(factories.factory_acsc, complexJsAcsc, {
      zeroCase: 'acsc',
      recompute: recomputeInsideUnitDisk,
      predictable: options.predictable,
    }),
    asec: wrapG08InverseHyperbolic(factories.factory_asec, complexJsAsec, {
      zeroCase: 'asec',
      recompute: recomputeInsideUnitDisk,
      predictable: options.predictable,
    }),
  };
}

function copyFunctionSurface(
  from: (...args: unknown[]) => unknown,
  to: (...args: unknown[]) => unknown
): void {
  Object.defineProperty(to, 'name', { value: from.name, configurable: true });
  Object.defineProperty(to, 'length', { value: from.length, configurable: true });
  try {
    Object.setPrototypeOf(to, Object.getPrototypeOf(from));
  } catch {
    // exotic functions may refuse a prototype swap
  }
  for (const key of Object.getOwnPropertyNames(from)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    try {
      const desc = Object.getOwnPropertyDescriptor(from, key);
      if (desc) Object.defineProperty(to, key, desc);
    } catch {
      // some typed-function props may be non-configurable
    }
  }
}

type CjsFn = (z: Complex) => Complex;

/** Which real zero argument gets a mathjs special value before the typed factory runs. */
type G08ZeroCase = 'acoth' | 'acsc' | 'asec' | 'none';

/** When false, keep the factory Complex result (hand-tuned branch); when true, use complex.js on `Complex(x,0)`. */
type G08RecomputePolicy = (x: number) => boolean;

/** Real arguments strictly between -1 and 1 use complex.js after factory complex promotion. */
const recomputeInsideUnitDisk: G08RecomputePolicy = (x) => x > -1 && x < 1;

/** Map mathjs boolean / number zeros before inverse-trig specials run (#1789). */
function scalarArgForG08(x: unknown): unknown {
  if (x === false) return 0;
  if (x === true) return 1;
  return x;
}

/** Whether `x` is numeric zero after mathjs boolean promotion (#1789). */
function isG08NumericZero(x: unknown): boolean {
  return typeof x === 'number' && Object.is(x, 0);
}

/**
 * Wrap a factory so Complex and selected real promotions use the complex.js adapter (#1789).
 *
 * @param base - Underlying typed inverse-hyperbolic factory.
 * @param mathjs - complex.js oracle for a single `Complex` argument.
 * @param options - Zero-case, real recompute, and predictable-config overrides.
 * @returns The compat wrapper around `base`.
 */
function wrapG08InverseHyperbolic(
  base: (...args: unknown[]) => unknown,
  mathjs: CjsFn,
  options: {
    zeroCase?: G08ZeroCase;
    recompute?: G08RecomputePolicy;
    predictable?: () => boolean;
  } = {}
): (...args: unknown[]) => unknown {
  const zeroCase = options.zeroCase ?? 'none';
  const recompute = options.recompute ?? (() => true);
  const predictable = options.predictable ?? (() => false);
  const wrapped = function (this: unknown, ...args: unknown[]) {
    if (args.length !== 1) return base.apply(this, args);
    const x = scalarArgForG08(args[0]);
    if (isComplex(x)) return compatDecimalResult(mathjs(x));
    if (isG08NumericZero(x) && !predictable()) {
      if (zeroCase === 'acoth') return new Complex(0, Math.PI / 2);
      if (zeroCase === 'acsc') return new Complex(Math.PI / 2, Infinity);
      if (zeroCase === 'asec') return new Complex(0, Infinity);
    }
    if (isG08NumericZero(x) && predictable()) {
      return base.apply(this, [x]);
    }
    const result = base.apply(this, args[0] === x ? args : [x]);
    if (!isComplex(result)) return compatDecimalResult(result);
    if (typeof x === 'number' && recompute(x)) {
      return compatDecimalResult(mathjs(new Complex(x, 0)));
    }
    return compatDecimalResult(result);
  };
  copyFunctionSurface(base, wrapped);
  return wrapped;
}
