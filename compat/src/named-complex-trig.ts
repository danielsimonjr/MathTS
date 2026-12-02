import {
  factory_compatBridge,
  factory_acosh,
  asech as baseAsech,
  acsch as baseAcsch,
  factory_asinh,
  factory_sin,
  factory_cos,
  factory_sinh,
  factory_cosh,
} from '@danielsimonjr/mathts-functions';
import { CompatComplexBase } from './mathjs-complex-prototype.js';
import { compatTrigSignatures } from './complex-trig-signatures.js';

const typed = /* #__PURE__ */ factory_compatBridge.createCompatTyped();
function namedTrig<T extends typeof factory_acosh>(
  name: Parameters<typeof compatTrigSignatures>[0],
  base: T
): T {
  return typed(name, compatTrigSignatures(name, base, CompatComplexBase)) as unknown as T;
}
export const namedCompatSin: typeof factory_sin = /* #__PURE__ */ namedTrig('sin', factory_sin);
export const namedCompatCos: typeof factory_cos = /* #__PURE__ */ namedTrig('cos', factory_cos);
export const namedCompatSinh: typeof factory_sinh = /* #__PURE__ */ namedTrig('sinh', factory_sinh);
export const namedCompatCosh: typeof factory_cosh = /* #__PURE__ */ namedTrig('cosh', factory_cosh);
export const namedCompatAsinh: typeof factory_asinh = /* #__PURE__ */ namedTrig(
  'asinh',
  factory_asinh
);
export const namedCompatAcosh: typeof factory_acosh = /* #__PURE__ */ namedTrig(
  'acosh',
  factory_acosh
);
export const namedCompatAsech: typeof baseAsech = /* #__PURE__ */ namedTrig('asech', baseAsech);
export const namedCompatAcsch: typeof baseAcsch = /* #__PURE__ */ namedTrig('acsch', baseAcsch);
