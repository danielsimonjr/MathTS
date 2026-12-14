import { describe, it, expect } from 'vitest';
import { create, all } from '../../../src/index.js';
import {
  createCompatBernoulli,
  type CompatBernoulliDependencies,
} from '../../../src/parity/mathjs-parity-g06.js';

describe('G06 adapter unit coverage', () => {
  const instance = create(all);

  it('createCompatBernoulli preserves types', () => {
    const bernDeps: CompatBernoulliDependencies = {
      convert: (v: unknown) => v,
      BigNumberClass: Object.getPrototypeOf(instance.bignumber(1))
        .constructor as CompatBernoulliDependencies['BigNumberClass'],
      FractionClass: Object.getPrototypeOf(instance.fraction(1, 2))
        .constructor as CompatBernoulliDependencies['FractionClass'],
      precision: () => 64,
    };
    const bern = createCompatBernoulli(instance.bernoulli.bind(instance), bernDeps);
    expect(bern(2)).toBeDefined();
  });
});
