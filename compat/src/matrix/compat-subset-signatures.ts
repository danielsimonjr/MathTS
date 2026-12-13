import * as mathFunctions from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';
import { withMathjsErrors } from '../errors/error-mapping.js';
import { withLazyTypedSurface } from '../function-metadata.js';
import { keepSurface } from '../parity/mathjs-parity-g02.js';

let projectedSubset: typeof mathFunctions.subset | undefined;

/** Give the shim a projected signature table while retaining native subset dispatch. */
export function getSubsetWithMathjsSignatures(): typeof mathFunctions.subset {
  if (projectedSubset) return projectedSubset;
  const native = mathFunctions.subset;
  const subset = ((...args: unknown[]) => Reflect.apply(native, undefined, args)) as typeof native;
  let dispatch: object | undefined;
  return (projectedSubset = withLazyTypedSurface(keepSurface(native, subset), () => {
    if (dispatch) return dispatch;
    const typed = createDefaultCompatRegistry() as ReturnType<
      typeof internalFactories.factory_compatBridge.createCompatTyped
    >;
    const signatures = Object.fromEntries(
      Object.entries(native.signatures).map(([key, signature]) => [
        key,
        withMathjsErrors(signature),
      ])
    );
    return (dispatch = typed('subset', signatures));
  }));
}
