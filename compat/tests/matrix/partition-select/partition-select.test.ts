import { describe, expect, it } from 'vitest';
import { partitionSelect as nativeSelect } from '@danielsimonjr/mathts-functions';
import {
  all,
  create,
  matrix,
  partitionSelect,
  partitionSelectDependencies,
} from '../../../src/index.js';

describe('compatibility partitionSelect', () => {
  const complete = create(all);
  const selected = create({ partitionSelectDependencies });
  for (const [name, select] of [
    ['named', partitionSelect],
    ['complete instance', complete.partitionSelect],
    ['selected factory', selected.partitionSelect],
  ] as const) {
    it(`partitions caller-owned arrays and dense vectors through the ${name} selector`, () => {
      const data = [8, 4, 9, 2, 3];
      expect(select(data, 2, 'desc')).toBe(4);
      expect(data[2]).toBe(4);
      expect(data.slice(0, 2).every((n) => n >= 4)).toBe(true);
      expect(data.slice(3).every((n) => n <= 4)).toBe(true);

      const vector = matrix([8, 4, 9, 2, 3]);
      expect(select(vector, 0)).toBe(2);
      expect(vector.get([0])).toBe(2);
    });
  }

  it('preserves native inputs when selecting with MathTS', () => {
    const input = [8, 4, 9, 2, 3];
    const vector = matrix(input);
    expect(nativeSelect(input, 0)).toBe(2);
    expect(nativeSelect(vector, 0)).toBe(2);
    expect(input[0]).toBe(8);
    expect(vector.get([0])).toBe(8);
  });
});
