import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';
import { withMathjsErrors } from './error-mapping.js';
import { defineLazyTypedSurface } from './function-metadata.js';
import { keepSurface } from './mathjs-parity-g02.js';

let projectedSubset: typeof mathFunctions.subset | undefined;

/** Give the shim a projected signature table while retaining native subset dispatch. */
export function getSubsetWithMathjsSignatures(): typeof mathFunctions.subset {
  if (projectedSubset) return projectedSubset;
  const native = mathFunctions.subset;
  const subset = ((...args: unknown[]) => Reflect.apply(native, undefined, args)) as typeof native;
  let dispatch: object | undefined;
  defineLazyTypedSurface(subset, () => {
    if (dispatch) return dispatch;
    const typed = createDefaultCompatRegistry() as ReturnType<
      typeof mathFunctions.factory_compatBridge.createCompatTyped
    >;
    const signatures = Object.fromEntries(
      Object.entries(native.signatures).map(([key, signature]) => [
        key,
        withMathjsErrors(signature),
      ])
    );
    return (dispatch = typed('subset', signatures));
  });
  return (projectedSubset = keepSurface(native, subset));
}
