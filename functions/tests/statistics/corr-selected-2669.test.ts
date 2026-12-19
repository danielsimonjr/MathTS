import { expect, it } from 'vitest';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { corr } from '../../src/index.js';
import { createSelectedCorr } from '@danielsimonjr/mathts-statistics/internal';

const cases = [
  [[3], [[]]],
  [[[]], [3]],
  [[NaN], [[]]],
] as const;

it('reports the mathjs power error for empty rows in selected corr', () => {
  const selected = createSelectedCorr(factoryScope as Parameters<typeof createSelectedCorr>[0]);
  for (const [a, b] of cases)
    expect(() => selected(a, b)).toThrow(
      new Error('For A^b, A must be 2 dimensional (A has 1 dimensions)')
    );
});

it('keeps native corr signatures and empty vector errors', () => {
  expect(Object.keys(corr.signatures)).toEqual([
    'Array,Array',
    'Array,Matrix',
    'Matrix,Array',
    'Float64Array,Float64Array',
    'Float32Array,Float32Array',
    'Matrix,Matrix',
  ]);
  for (const [a, b] of cases)
    expect(() => corr(a, b)).toThrow(new Error('Cannot multiply two empty vectors'));
});
