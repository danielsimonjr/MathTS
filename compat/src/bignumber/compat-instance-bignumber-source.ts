import { runWithConfig } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { createCompatBignumberShim } from './bignumber.js';
import {
  createInstanceBigNumberClass,
  type InstanceBigNumberCtor,
} from './compat-bignumber-instance.js';
import { readCompatibilityDefaults } from '../types/compat-default-config.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';
import { defineLazyTypedSurface } from '../function-metadata.js';
import type { CompatConfig } from '../types/config-types.js';

/** Build a constructor and converter that share the same BigNumber configuration. */
export function createInstanceBigNumberSource(
  readConfig: () => CompatConfig,
  usesOverlay: () => boolean,
  owner?: InstanceBigNumberCtor
) {
  let applyPrecision = () => {};
  const BigNumber =
    owner ??
    createInstanceBigNumberClass(readConfig, (apply) => {
      applyPrecision = apply;
    });
  let converter: ((...values: unknown[]) => unknown) | undefined;
  const readConverter = () =>
    (converter ??= withNamedTypedErrors(
      factory_compatBridge.compatFactoryExports().createBignumber({
        typed: factory_compatBridge.createCompatTyped(),
        BigNumber,
      })
    ) as (...values: unknown[]) => unknown);
  const bignumber = createCompatBignumberShim(BigNumber, (...args) => {
    const run = () => readConverter()(...args);
    return usesOverlay() ? runWithConfig(readConfig(), run) : run();
  });
  defineLazyTypedSurface(bignumber, readConverter);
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
export function bindDefaultBigNumberConfig(config: CompatConfig, usesOverlay: () => boolean) {
  activeDefaultConfig = config;
  defaultUsesOverlay = usesOverlay;
  return getDefaultBigNumberSource();
}

/** Convert sparse values with the default compatibility BigNumber constructor. */
export function defaultSparseBignumber(value: unknown): unknown {
  return getDefaultBigNumberSource().bignumber(value);
}
