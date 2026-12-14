/**
 * gamma and lgamma for the compat instance (#2669 part 1, gamma row: measured 2026-12-11 against
 * mathjs 15.3.0 over numbers, BigNumbers, Complex and collections). The kernels are native. The
 * adapter keeps four mathjs paths, each pinned in `tests/statistics/gamma-oracle-2669.test.ts`, because the
 * native kernels differ by design (they are more accurate): the reflection of a real argument
 * below 0.5 uses `sin(pi z)` of the rounded product, as mathjs does (gamma(-3.3) differs
 * in the last digit), a Complex with im != 0 runs the mathjs Lanczos on the compat Complex, a BigNumber factorial at or above 8 uses the mathjs product, which
 * rounds once at a raised precision (gamma(bignumber(100)) differs in the last digit). The
 * BigNumber integer gate and NaN result are mathjs's contract.
 */
import {
  BigNumber as NativeBigNumber,
  type Complex as CoreComplex,
} from '@danielsimonjr/mathts-core';
import { gamma, lgamma } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { BigNumber, compatDecimalResult } from '../bignumber/bignumber.js';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';
import { CompatComplexBase, toCompatComplex } from '../complex/mathjs-complex-prototype.js';

// mathjs 15.3.0 Lanczos g and coefficients (plain/number/probability.js gammaG / gammaP).
const LANCZOS_P =
  '4.7421875 .9999999999999971 57.15623566586292 -59.59796035547549 14.136097974741746 -.4919138160976202 3399464998481189e-20 4652362892704858e-20 -9837447530487956e-20 .0001580887032249125 -.00021026444172410488 .00021743961811521265 -.0001643181065367639 8441822398385275e-20 -26190838401581408e-21 36899182659531625e-22'
    .split(' ')
    .map(Number);
const C = (re: number, im = 0): CompatComplexBase => new CompatComplexBase(re, im);

/**
 * mathjs gammaComplex: the native Complex kernel is more accurate and differs in the last digit
 * (pinned by `tests/statistics/gamma-challenge-2669.test.ts`), so the mathjs Lanczos runs on the compat
 * Complex, whose sin/div/pow/exp follow complex.js.
 */
function lanczosComplex(re: number, im: number): CoreComplex {
  if (re < 0.5)
    return C(Math.PI)
      .div(C(Math.PI * re, Math.PI * im).sin())
      .div(lanczosComplex(1 - re, -im));
  const z = C(re - 1, im);
  let x: CoreComplex = C(LANCZOS_P[1]);
  for (let i = 2; i < 16;) x = x.add(C(LANCZOS_P[i]).div(z.add(C(i++ - 1))));
  const t = C(re - 1 + LANCZOS_P[0] + 0.5, im);
  return x
    .mul(C(Math.sqrt(2 * Math.PI)))
    .mul(t.pow(z.add(C(0.5))))
    .mul(t.neg().exp());
}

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
      // mathjs returns the real gamma (a number) when im = 0.
      Complex: ({ re, im }: CoreComplex) =>
        im === 0 ? real(re) : toCompatComplex(lanczosComplex(re, im)),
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
