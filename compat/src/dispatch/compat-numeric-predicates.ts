import * as native from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import { withCompatArity } from '../instance/constructors-without-new.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';

export const namedIsBounded: typeof native.isBounded = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.isBounded)
);

export const namedIsNumeric: typeof native.isNumeric = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ withNamedTypedErrors(native.isNumeric)
);

export const namedHasNumericValue: typeof native.hasNumericValue = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ internalFactories.factory_compatBridge
    .compatFactoryExports()
    .createHasNumericValue({
      typed: /* #__PURE__ */ internalFactories.factory_compatBridge.createCompatTyped(),
      isNumeric: namedIsNumeric,
    })
);

export const namedIsFinite: typeof native.isFinite = /* #__PURE__ */ withCompatArity(
  /* #__PURE__ */ internalFactories.factory_compatBridge.compatFactoryExports().createIsFinite({
    typed: /* #__PURE__ */ internalFactories.factory_compatBridge.createCompatTyped(),
    isBounded: namedIsBounded,
    map: native.map,
  })
);
