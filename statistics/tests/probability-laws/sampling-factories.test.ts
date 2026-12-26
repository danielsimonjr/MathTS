import { expect, it } from 'vitest';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { DEFAULT_CONFIG, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { createPickRandom } from '../../src/probability-laws/pickRandom.js';
import { createRandom, createRandomNumber } from '../../src/probability-laws/random.js';
import { createRandomInt } from '../../src/probability-laws/randomInt.js';

it('keeps independent sampling streams and restarts each on a seed change', () => {
  const listeners: Array<(curr: ConfigOptions, prev: ConfigOptions) => void> = [];
  const config = { ...DEFAULT_CONFIG, randomSeed: '7' };
  const dependencies = {
    config,
    typed: factoryScope.typed as TypedFunction,
    on(event: string, listener: (curr: ConfigOptions, prev: ConfigOptions) => void) {
      expect(event).toBe('config');
      listeners.push(listener);
    },
  };
  const random = createRandom(dependencies);
  const scalar = createRandomNumber(dependencies);
  const integer = createRandomInt({ ...dependencies, log2: (n: bigint) => Math.log2(Number(n)) });
  const pick = createPickRandom(dependencies);
  const values = ['a', 'b', 'c', 'd'];

  // First two draws for each seed from the seedrandom parity fixtures.
  expect(random([1, 2])).toEqual([[0.27925298591418535, 0.034632836188531295]]);
  expect(scalar()).toBe(0.27925298591418535);
  expect(integer([2], 10)).toEqual([2, 0]);
  expect(pick(values, 2)).toEqual(['b', 'a']);

  const next = { ...config, randomSeed: '0' };
  for (const listener of listeners) listener(next, config);
  expect(random()).toBe(0.7803563384230067);
  expect(scalar()).toBe(0.7803563384230067);
  expect(integer(10n)).toBe(7n);
  expect(pick(values)).toBe('d');

  for (const listener of listeners) listener(next, next);
  expect(random()).toBe(0.05144520047760746);
  expect(scalar()).toBe(0.05144520047760746);
  expect(integer(10)).toBe(0);
  expect(pick(values)).toBe('a');
  expect(pick(values, 2, [0, 0, 1, 0])).toEqual(['c', 'c']);
});
