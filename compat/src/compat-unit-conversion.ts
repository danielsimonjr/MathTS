import { setFunctionMetadata } from './function-metadata.js';
import { factory_compatBridge, type to as NativeTo } from '@danielsimonjr/mathts-functions';
import { withMathjsErrors } from './error-mapping.js';
import { matrix } from './shims.js';

/** Convert units with the native factory and translate dimensional errors at the shim boundary. */
export const compatTo = /* #__PURE__ */ setFunctionMetadata(
  withMathjsErrors(
    /* #__PURE__ */ factory_compatBridge.compatFactoryExports().createTo({
      typed: /* #__PURE__ */ factory_compatBridge.createCompatTyped(),
      matrix,
    })
  ),
  'length',
  2
) as unknown as typeof NativeTo;
