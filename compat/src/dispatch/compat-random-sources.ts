import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';

type RandomSources = typeof factory_compatBridge.createCompatRandomSources;

/** Construct seeded RNG functions with the public MathJS argument conversions. */
export function createCompatRandomSources(
  config: Parameters<RandomSources>[0],
  on: Parameters<RandomSources>[1]
): ReturnType<RandomSources> {
  const typed = createDefaultCompatRegistry() as Parameters<RandomSources>[2];
  return factory_compatBridge.createCompatRandomSources(config, on, typed);
}
