import { setFunctionMetadata } from '../function-metadata.js';
import { type to as NativeTo } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { withMathjsErrors, withNamedTypedErrors } from '../errors/error-mapping.js';
import { matrix } from '../factories/shims.js';

function createUnitConversion(): typeof NativeTo {
  const typed = factory_compatBridge.createCompatTyped();
  typed.addConversion({ from: 'boolean', to: 'string', convert: (value) => String(value) });
  const convert = factory_compatBridge.compatFactoryExports().createTo({ typed, matrix });
  return setFunctionMetadata(
    withMathjsErrors(withNamedTypedErrors(convert)),
    'length',
    2
  ) as unknown as typeof NativeTo;
}

/** Convert units with the native factory and translate errors at the shim boundary. */
export const compatTo = /* #__PURE__ */ createUnitConversion();
