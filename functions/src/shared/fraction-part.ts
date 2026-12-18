import { boxForScalarConversion } from '@danielsimonjr/mathts-matrix/internal';
import { type BigNumber, Fraction, mathTyped } from '@danielsimonjr/mathts-core';
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import { fractionNumDen } from '@danielsimonjr/mathts-arithmetic/internal';

/**
 * Build a typed numerator or denominator function for scalars and collections. Shared by
 * the typed `num`/`den` (`typed/exact/fraction-parts.ts`) and the factory scope's BigNumber-aware
 * `num`/`den` (`factories/index.ts`), so neither layer imports the other.
 */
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
