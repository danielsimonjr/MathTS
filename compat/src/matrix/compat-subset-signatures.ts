import { isIndex } from '@danielsimonjr/mathts-core/internal';
import { isDense, isMatrixValue } from '../linear-algebra/types.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';
import { withCompatErrors } from '../errors/error-mapping.js';
import { withLazyTypedSurface } from '../function-metadata.js';
import { keepSurface } from '../parity/parity-g02.js';

let projectedSubset: typeof mathFunctions.subset | undefined;

/** Give the shim a projected signature table while retaining native subset dispatch. */
export function getSubsetWithCompatSignatures(): typeof mathFunctions.subset {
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
        withCompatErrors(signature),
      ])
    );
    return (dispatch = typed('subset', signatures));
  }));
}

/** Check the replacement before the bridge checks the number of selection axes. */
export function validateScalarSubset(args: readonly unknown[]): void {
  const [source, index, value] = args;
  if (
    (args.length === 3 || args.length === 4) &&
    (Array.isArray(source) || isDense(source)) &&
    (Array.isArray(value) || isMatrixValue(value)) &&
    isIndex(index) &&
    'isScalar' in index &&
    typeof index.isScalar === 'function' &&
    index.isScalar()
  ) {
    throw new TypeError('Scalar expected');
  }
}
