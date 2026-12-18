import { deepMap } from '@danielsimonjr/mathts-core/internal';
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import type { Complex, UnitInstance } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix } from './bridge-matrix.js';

/** Typed projections shared by standalone matrix operations and the host's complex factories. */
export function complexRows(typed: TypedFunction, name: 're' | 'im' | 'conj') {
  const collections = typed.referToSelf(
    (self: TypedFunction) => (x: unknown[] | BridgeMatrix) => deepMap(x, self)
  );
  if (name === 'im')
    return typed(name, {
      number: () => 0,
      'BigNumber | Fraction': (x: { mul(n: number): unknown }) => x.mul(0),
      Complex: (x: Complex) => x.im,
      'Array | Matrix': collections,
    });
  return typed(name, {
    'number | BigNumber | Fraction': (x: unknown) => x,
    Complex: (x: Complex) => (name === 're' ? x.re : x.conjugate()),
    ...(name === 'conj'
      ? {
          Unit: typed.referToSelf((self: TypedFunction) => (x: UnitInstance) => {
            const ctor = x.constructor as new (value: unknown, units: string) => UnitInstance;
            return new ctor(self(x.toNumeric()), x.formatUnits());
          }),
        }
      : {}),
    'Array | Matrix': collections,
  });
}
