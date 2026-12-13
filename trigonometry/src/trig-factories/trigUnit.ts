import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for trigUnit
interface UnitType {
  hasBase(base: unknown): boolean;
  constructor: { BASE_UNITS: { ANGLE: unknown } };
  valueType(): string;
  value: unknown;
}

interface TrigUnitDependencies {
  typed: TypedFunction;
}

export const createTrigUnit = /* #__PURE__ */ factory(
  'trigUnit',
  ['typed'],
  ({ typed }: TrigUnitDependencies) => ({
    Unit: typed.referToSelf((self: TypedFunction) => (...args: unknown[]): unknown => {
      const x = args[0] as UnitType;
      if (!x.hasBase(x.constructor.BASE_UNITS.ANGLE)) {
        throw new TypeError('Unit in function cot is no angle');
      }
      return typed.find(self, x.valueType())(x.value);
    }),
  })
);
