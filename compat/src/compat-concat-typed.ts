import { concat, factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { BigNumber } from './bignumber.js';
import { CompatComplexBase } from './mathjs-complex-prototype.js';
import { mathjsFractionClass } from './mathjs-fraction-class.js';
import { createTyped } from './mathjs-linalg/typed.js';
import { isNativeMatrix } from './compat-matrix-model.js';
import { createCompatConcat } from './mathjs-parity-1785-surfaces.js';

const concatFactory = /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createConcat;

/** Reuse the native concat kernel with compatibility rest-argument conversions. */
export function createConcatForShim(
  scope: Record<string, unknown>
): typeof import('@danielsimonjr/mathts-functions').concat {
  const typed = createTyped({
    BigNumber,
    Complex: CompatComplexBase,
    DenseMatrix,
    Fraction: mathjsFractionClass,
  });
  const shim = concatFactory({ ...scope, typed });
  const nativeMatrixConcat = createCompatConcat(concat as (...args: unknown[]) => unknown);
  return new Proxy(shim, {
    apply(target, thisArg, args: unknown[]) {
      return Reflect.apply(args.some(isNativeMatrix) ? nativeMatrixConcat : target, thisArg, args);
    },
  });
}
