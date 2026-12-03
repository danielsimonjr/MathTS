import { factory_compatBridge, runWithConfig } from '@danielsimonjr/mathts-functions';
import { compatDecimalResult, createCompatBignumberShim } from './bignumber.js';
import { createInstanceBigNumberClass } from './compat-bignumber-instance.js';
import { readCompatibilityDefaults } from './compat-default-config.js';
import { withNamedTypedErrors } from './error-mapping.js';
import type { MathJSConfig } from './config-types.js';

/** Build a constructor and converter that share the same BigNumber configuration. */
export function createInstanceBigNumberSource(
  readConfig: () => MathJSConfig,
  usesOverlay: () => boolean
) {
  let applyPrecision = () => {};
  const BigNumber = createInstanceBigNumberClass(readConfig, usesOverlay, (apply) => {
    applyPrecision = apply;
  });
  const bignumber = createCompatBignumberShim(BigNumber, (...args) => {
    const run = () => {
      const convert = withNamedTypedErrors(
        factory_compatBridge.compatFactoryExports().createBignumber({
          typed: factory_compatBridge.createCompatTyped(),
          BigNumber,
        })
      ) as (...values: unknown[]) => unknown;
      return compatDecimalResult(convert(...args), BigNumber);
    };
    return usesOverlay() ? runWithConfig(readConfig(), run) : run();
  });
  return { BigNumber, bignumber, applyPrecision };
}

export const defaultInstanceConfig = readCompatibilityDefaults();
let activeDefaultConfig = defaultInstanceConfig;
let defaultUsesOverlay = () => true;
let defaultSource: ReturnType<typeof createInstanceBigNumberSource> | undefined;

function getDefaultBigNumberSource() {
  return (defaultSource ??= createInstanceBigNumberSource(
    () => activeDefaultConfig,
    () => defaultUsesOverlay()
  ));
}

/** Bind BigNumbers created earlier by sparse matrix operations to the default instance. */
export function bindDefaultBigNumberConfig(config: MathJSConfig, usesOverlay: () => boolean) {
  activeDefaultConfig = config;
  defaultUsesOverlay = usesOverlay;
  return getDefaultBigNumberSource();
}

/** Convert sparse values with the default compatibility BigNumber constructor. */
export function defaultSparseBignumber(value: unknown): unknown {
  return getDefaultBigNumberSource().bignumber(value);
}
