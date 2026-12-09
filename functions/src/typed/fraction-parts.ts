import { boxForScalarConversion } from '../factories/sparse-adapter.js';
import { type BigNumber, Fraction, mathTyped } from '@danielsimonjr/mathts-core';
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import { fractionNumDen } from '../arithmetic/fraction-num.js';

/** Build a typed numerator or denominator function for scalars and collections. */
export function fractionPart(
  name: 'num' | 'den',
  key: 'numerator' | 'denominator',
  typed: typeof mathTyped = mathTyped,
  fraction: (value: BigNumber | number) => Fraction = (value) => new Fraction(value),
  directBoolean = true
) {
  const read = (value: Fraction & { n?: bigint; d?: bigint; s?: bigint }) => {
    if (typeof value[key] === 'bigint') return value[key];
    if (typeof value.n === 'bigint') {
      const [num, den] = fractionNumDen(value);
      return key === 'denominator' ? den : num;
    }
    return new Fraction(String(value))[key];
  };

  return typed(name, {
    Fraction: read,
    BigNumber: (value: BigNumber) => read(fraction(value)),
    ...(directBoolean && { boolean: (value: boolean) => read(fraction(Number(value))) }),
    'Array | Matrix': typed.referToSelf(
      (self) => (values: Parameters<typeof deepMap>[0]) =>
        deepMap(boxForScalarConversion(values) as typeof values, (value) => self(value))
    ),
  });
}

export const num = fractionPart('num', 'numerator');
export const den = fractionPart('den', 'denominator');
