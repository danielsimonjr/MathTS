import { concat } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';
import { isNativeMatrix } from '../matrix/compat-matrix-model.js';
import { createCompatConcat } from '../parity/mathjs-parity-1785-surfaces.js';

const concatFactory = /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createConcat;

/** Reuse the native concat kernel with compatibility rest-argument conversions. */
export function createConcatForShim(
  scope: Record<string, unknown>
): typeof import('@danielsimonjr/mathts-functions').concat {
  const typed = createDefaultCompatRegistry();
  const shim = concatFactory({ ...scope, typed });
  const nativeMatrixConcat = createCompatConcat(concat as (...args: unknown[]) => unknown);
  return new Proxy(shim, {
    apply(target, thisArg, args: unknown[]) {
      return Reflect.apply(args.some(isNativeMatrix) ? nativeMatrixConcat : target, thisArg, args);
    },
  });
}
