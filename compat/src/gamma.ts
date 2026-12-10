import { gamma, lgamma } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { BigNumber, compatDecimalResult } from './bignumber.js';
import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';
import { withNamedTypedErrors } from './error-mapping.js';
import { toCompatComplex } from './mathjs-complex-prototype.js';

/** Build the MathJS gamma dispatcher using the owning decimal constructor and precision. */
export function createCompatGamma(owner: typeof BigNumber): typeof gamma {
  const typed = createDefaultCompatRegistry(owner) as ReturnType<
    typeof factory_compatBridge.createCompatTyped
  >;
  const kernels = gamma.signatures;
  return withNamedTypedErrors(
    typed('gamma', {
      number: kernels.number,
      Complex: (value: unknown) => toCompatComplex(kernels.Complex(value)),
      BigNumber: (value: unknown) => {
        const decimal = value instanceof BigNumber ? value : new owner(String(value));
        if (decimal.isNaN()) return new owner(Infinity);
        if (decimal.isFinite() && !decimal.isInteger())
          throw new Error('Integer BigNumber expected');
        return factory_compatBridge.runWithBigNumberConfig(owner.precision, owner.rounding, () =>
          compatDecimalResult(kernels.BigNumber(decimal), owner)
        );
      },
    })
  ) as unknown as typeof gamma;
}

/** Expose the compatibility log-gamma kernels through the MathJS scalar signatures. */
export function createLgammaDispatcher(): typeof lgamma {
  const typed = createDefaultCompatRegistry() as ReturnType<
    typeof factory_compatBridge.createCompatTyped
  >;
  const kernels = (factory_compatBridge.lgamma as unknown as typeof lgamma).signatures;
  return withNamedTypedErrors(
    typed('lgamma', {
      number: kernels.number,
      Complex: (value: unknown) => toCompatComplex(kernels.Complex(value)),
      BigNumber: kernels.BigNumber,
    })
  ) as typeof lgamma;
}
