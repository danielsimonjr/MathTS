import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import type { MathJSConfig } from '../types/config-types.js';
import type { CompatFactoryInput } from '../types/compat-types.js';
import { selectedSelfScopedConstructors } from '../bignumber/compat-bignumber-instance.js';
import { assertNoNullImport } from './create-factory-validation.js';
import {
  applySelectedBundleErrorBoundaries,
  runWithCompatErrors,
} from '../errors/error-mapping.js';

import {
  isBuiltinFactory,
  orderSelectedFactoryDiagnostic,
} from '../factories/selected-factory-diagnostic-order.js';

// These predicates are shared with the native factory loader. Forward them
// without changing its functions or replacing predicates supplied by a factory.
const selectedPredicates = Object.entries(factory_compatBridge.checks)
  .filter(([name, native]) => native.name !== name)
  .map(
    ([name, native]) =>
      [
        name,
        native,
        {
          [name](this: unknown, _value: unknown): unknown {
            return Reflect.apply(native, this, arguments);
          },
        }[name],
      ] as const
  );

/** Activate a selection of compatibility factories. */
export function createSelectedCompatInstance(
  factories: CompatFactoryInput | undefined,
  config: Partial<MathJSConfig> = {}
) {
  assertNoNullImport(factories);
  const imported: Record<string, unknown> = {};
  const selected = runWithCompatErrors(() =>
    factory_compatBridge.createFactoryInstance(
      factories,
      config,
      selectedSelfScopedConstructors,
      imported,
      isBuiltinFactory
    )
  ) as Record<string, unknown>;
  for (const [name, native, named] of selectedPredicates) {
    const property = Object.getOwnPropertyDescriptor(selected, name);
    if (property?.value === native && property.writable) {
      selected[name] = named;
    }
  }
  applySelectedBundleErrorBoundaries(
    selected,
    (error) => orderSelectedFactoryDiagnostic(error, factories),
    (key) => {
      if (!Object.hasOwn(imported, key)) return;
      return () => !isBuiltinFactory(imported[key]);
    }
  );
  const createSibling = Object.getOwnPropertyDescriptor(selected, 'create')?.value;
  if (typeof createSibling === 'function' && createSibling.name === 'bound create') {
    const create = (options?: Partial<MathJSConfig>): unknown =>
      createSelectedCompatInstance(factories, options);
    selected.create = create.bind(null);
  }
  return selected;
}
