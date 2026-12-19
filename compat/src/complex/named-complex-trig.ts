import {
  acoth as baseAcoth,
  asech as baseAsech,
  acsch as baseAcsch,
} from '@danielsimonjr/mathts-functions';
import {
  factory_compatBridge,
  factory_acosh,
  factory_asec,
  factory_acsc,
  factory_atanh,
  factory_asinh,
  factory_sin,
  factory_cos,
  factory_sinh,
  factory_cosh,
} from '@danielsimonjr/mathts-functions/internal/factories';
import { CompatComplexBase } from './complex-prototype.js';
import { withCompatComplexResults } from './complex-results.js';
import { compatTrigSignatures } from './complex-trig-signatures.js';

const typed = /* #__PURE__ */ factory_compatBridge.createCompatTyped();
function namedTrig<T extends typeof factory_acosh>(
  name: Parameters<typeof compatTrigSignatures>[0],
  base: T
): T;
function namedTrig(
  name: Parameters<typeof compatTrigSignatures>[0],
  base: typeof factory_acosh
): unknown {
  return typed(name, compatTrigSignatures(name, base, CompatComplexBase));
}
export const namedCompatSin: typeof factory_sin = /* #__PURE__ */ namedTrig('sin', factory_sin);
export const namedCompatCos: typeof factory_cos = /* #__PURE__ */ namedTrig('cos', factory_cos);
export const namedCompatSinh: typeof factory_sinh = /* #__PURE__ */ namedTrig('sinh', factory_sinh);
export const namedCompatCosh: typeof factory_cosh = /* #__PURE__ */ namedTrig('cosh', factory_cosh);
export const namedCompatAsinh: typeof factory_asinh = /* #__PURE__ */ namedTrig(
  'asinh',
  factory_asinh
);
export const namedCompatAcosh: typeof factory_acosh = /* #__PURE__ */ withCompatComplexResults(
  /* #__PURE__ */ namedTrig('acosh', factory_acosh)
);
export const namedCompatAsech: typeof baseAsech = /* #__PURE__ */ withCompatComplexResults(
  /* #__PURE__ */ namedTrig('asech', baseAsech)
);
export const namedCompatAcsch: typeof baseAcsch = /* #__PURE__ */ namedTrig('acsch', baseAcsch);
export const namedCompatAsec: typeof factory_asec =
  /* #__PURE__ */ withCompatComplexResults(factory_asec);
export const namedCompatAcsc: typeof factory_acsc =
  /* #__PURE__ */ withCompatComplexResults(factory_acsc);
export const namedCompatAtanh: typeof factory_atanh =
  /* #__PURE__ */ withCompatComplexResults(factory_atanh);
export const namedCompatAcoth: typeof baseAcoth =
  /* #__PURE__ */ withCompatComplexResults(baseAcoth);
