import * as allFactories from './all-factories.js';
import { isCompatFactory } from '../instance/create-factory-validation.js';
import { diagnosticDependencies } from './factory-diagnostic-dependencies.js';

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

let builtins: Set<unknown> | undefined;
/** Identify the shim's own factories without evaluating any selected function. */
export function isBuiltinFactory(factory: unknown): boolean {
  return (builtins ??= new Set(Object.values(allFactories))).has(factory);
}

/** Order missing dependencies for known factories without changing their resolution. */
export function orderSelectedFactoryDiagnostic(error: unknown, factories: unknown): unknown {
  if (!(error instanceof Error) || error.constructor !== Error) return error;
  const match = missingDependencies.exec(error.message);
  if (!match) return error;
  const [, prefix, name, missing] = match;
  const candidate = selectedFactory(factories, name);
  if (typeof candidate !== 'function' || !isBuiltinFactory(candidate)) return error;
  const actual = [...missing.matchAll(/"([^"]+)"/g)].map((part) => part[1]);
  const ordered = diagnosticDependencies(candidate, actual);
  if (!ordered) return error;
  error.message = prefix + ordered.map((dependency) => `"${dependency}"`).join(', ') + '.';
  return error;
}
