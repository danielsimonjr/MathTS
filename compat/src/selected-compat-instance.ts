import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import type { MathJSConfig } from './config-types.js';
import type { CompatFactoryInput } from './compat-types.js';
import { assertNoNullImport } from './create-factory-validation.js';
import { applySelectedBundleErrorBoundaries, runWithMathjsErrors } from './error-mapping.js';

import { orderSelectedFactoryDiagnostic } from './selected-factory-diagnostic-order.js';

/** Activate a selection of compatibility factories. */
export function createSelectedCompatInstance(
  factories: CompatFactoryInput | undefined,
  config: Partial<MathJSConfig> = {}
) {
  assertNoNullImport(factories);
  const selected = runWithMathjsErrors(() =>
    factory_compatBridge.createFactoryInstance(factories, config)
  );
  applySelectedBundleErrorBoundaries(selected as Record<string, unknown>, (error) =>
    orderSelectedFactoryDiagnostic(error, factories)
  );
  return selected;
}
