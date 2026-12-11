/**
 * gamma and lgamma for the compat instance (#2669 part 1, gamma row: measured 2026-12-11 against
 * mathjs 15.3.0 over numbers, BigNumbers, Complex and collections). The kernels are native. The
 * adapter keeps three mathjs paths, each pinned in `tests/gamma-oracle-2669.test.ts`, because the
 * native kernels differ by design (they are more accurate): the reflection of a real or complex
 * argument below 0.5 uses `sin(pi z)` of the rounded product, as mathjs does (gamma(-3.3) differs
 * in the last digit), and a BigNumber factorial at or above 8 uses the mathjs product, which
 * rounds once at a raised precision (gamma(bignumber(100)) differs in the last digit). The
 * BigNumber integer gate and NaN result are mathjs's contract.
 */
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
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
  const real = (n: number): number =>
    Number(
      n < 0.5 && !Number.isInteger(n)
        ? Math.PI / (Math.sin(Math.PI * n) * Number(kernels.number(1 - n)))
        : kernels.number(n)
    );
  const at = <T>(extra: number, fn: () => T): T =>
    factory_compatBridge.runWithBigNumberConfig(owner.precision + extra, owner.rounding, fn);
  // mathjs bigFactorial (run at the owner precision): an even n >= 8 at precision + floor(ln n).
  const factorial = (n: number): NativeBigNumber => {
    if (n < 8) return new NativeBigNumber(n < 2 ? 1 : n * Number(factorial(n - 1)));
    if (n % 2 === 1) return factorial(n - 1).times(n);
    const prod = at(Math.log(n) | 0, () => {
      let value = new NativeBigNumber(n);
      for (let p = n, sum = n; p > 2;) value = value.times((sum += p -= 2));
      return value;
    });
    return new NativeBigNumber(prod.toPrecision(owner.precision));
  };
  return withNamedTypedErrors(
    typed('gamma', {
      number: real,
      Complex: (value: unknown) => toCompatComplex(kernels.Complex(value)),
      BigNumber: (value: unknown) => {
        const decimal = value instanceof BigNumber ? value : new owner(String(value));
        if (decimal.isNaN()) return new owner(Infinity);
        if (decimal.isFinite() && !decimal.isInteger())
          throw new Error('Integer BigNumber expected');
        const n = decimal.toNumber();
        // n - 1 rounds to the precision, as in mathjs. Above 10,001 the mathjs product is slow; the
        // native kernel answers there.
        return at(0, () =>
          compatDecimalResult(
            n > 0 && n <= 10001
              ? factorial(decimal.minus(1).toNumber())
              : kernels.BigNumber(decimal),
            owner
          )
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
