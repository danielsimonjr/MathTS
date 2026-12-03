import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { sweepPool } from './sweep.js';
import { ALL_GAPS } from './known-gaps/index.js';

it('matches the default instance across the shared named function surface', () => {
  const { arities, labels } = sweepPool({ named: 'instance' });
  expect(arities.size).toBeGreaterThanOrEqual(338);
  expect([...labels].sort()).toEqual([]);
}, 600_000);

it('matches the MathJS named functions over the argument pool', () => {
  const { arities, labels } = sweepPool({ named: 'mathjs' });
  expect(arities.size).toBeGreaterThanOrEqual(275);
  expect([...labels].filter((label) => !ALL_GAPS.has(label)).sort()).toEqual([]);
}, 600_000);

type Factory = ((...args: never[]) => unknown) & {
  fn: string;
  dependencies: string[];
  meta?: unknown;
};

function isFactory(value: unknown): value is Factory {
  if (typeof value !== 'function') return false;
  const factory = value as Partial<Factory>;
  return typeof factory.fn === 'string' && Array.isArray(factory.dependencies);
}

it('exposes every named MathJS factory with its dependency metadata', () => {
  const factories = Object.entries(mathjs).filter((entry): entry is [string, Factory] =>
    isFactory(entry[1])
  );
  expect(factories).toHaveLength(371);
  const compatExports = compat as unknown as Record<string, unknown>;
  for (const [name, reference] of factories) {
    const candidate = compatExports[name];
    if (!isFactory(candidate)) throw new Error(`Missing compatibility factory ${name}`);
    expect([candidate.fn, candidate.dependencies, candidate.meta], name).toEqual([
      reference.fn,
      reference.dependencies,
      reference.meta,
    ]);
  }
});
