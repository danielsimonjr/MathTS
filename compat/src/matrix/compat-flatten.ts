import { createProjectedFactory as factory } from '../factories/compat-factory-boundary.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';
import { setFunctionMetadata } from '../function-metadata.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { flatten as nativeFlatten } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';

type FlattenFactory = ReturnType<typeof factory_compatBridge.compatFactoryExports>['createFlatten'];

/** Build MathJS flatten with the selected dispatcher and native Array and dense implementations. */
export const createCompatFlatten: FlattenFactory = factory(
  'flatten',
  ['typed'],
  ({ typed }: { typed: typeof nativeFlatten }) =>
    typed('flatten', {
      Array: nativeFlatten.signatures.Array,
      DenseMatrix: (value: unknown) => nativeFlatten(value),
      SparseMatrix: () => {
        throw new TypeError(
          'SparseMatrix is not supported by function flatten because it does not support 1D vectors. ' +
            'Convert to a DenseMatrix or Array first. Example: flatten(x.toArray())'
        );
      },
    })
);

/** Flatten arrays and dense matrices through the default compatibility dispatcher. */
export const compatFlatten: typeof nativeFlatten = /* #__PURE__ */ setFunctionMetadata(
  /* #__PURE__ */ withNamedTypedErrors(/* #__PURE__ */ createCompatFlatten({ typed: mathTyped })),
  'length',
  2
);
