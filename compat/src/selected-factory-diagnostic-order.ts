import * as allFactories from './all-factories.js';
import { isCompatFactory } from './create-factory-validation.js';
import { FACTORY_DIAGNOSTIC_ORDER } from './factory-diagnostic-order.generated.js';

const missingDependencies =
  /^(Cannot create function "([^"]+)", some dependencies are missing: )(.+)\.$/;

function selectedFactory(input: unknown, name: string): unknown {
  const candidates = new Set<unknown>();
  const visited = new WeakSet<object>();
  function visit(value: unknown): void {
    if (isCompatFactory(value)) {
      if (value.fn === name) candidates.add(value);
      return;
    }
    if (value === null || typeof value !== 'object' || visited.has(value)) return;
    visited.add(value);
    for (const key of Object.keys(value)) {
      visit(Object.getOwnPropertyDescriptor(value, key)?.value);
    }
  }
  visit(input);
  return candidates.size === 1 ? candidates.values().next().value : undefined;
}

/** Order missing dependencies for known factories without changing their resolution. */
export function orderSelectedFactoryDiagnostic(error: unknown, factories: unknown): unknown {
  if (!(error instanceof Error) || error.constructor !== Error) return error;
  const match = missingDependencies.exec(error.message);
  if (!match) return error;
  const [, prefix, name, missing] = match;
  const candidate = selectedFactory(factories, name);
  if (!candidate) return error;
  const entry = Object.keys(FACTORY_DIAGNOSTIC_ORDER).find(
    (key) => (allFactories as Record<string, unknown>)[key] === candidate
  );
  if (!entry) return error;
  const actual = new Set([...missing.matchAll(/"([^"]+)"/g)].map((part) => part[1]));
  const ordered = FACTORY_DIAGNOSTIC_ORDER[entry].filter((dependency) => actual.has(dependency));
  if (ordered.length !== actual.size) return error;
  error.message = prefix + ordered.map((dependency) => `"${dependency}"`).join(', ') + '.';
  return error;
}
