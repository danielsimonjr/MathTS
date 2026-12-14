import { expect, it } from 'vitest';
import * as upstream from 'mathjs';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { range as nativeRange } from '@danielsimonjr/mathts-functions';
import { all, create, createRange, range, rangeDependencies } from '../../src/index.js';

it('owns range matrices from named, instance, selected, and expression calls', () => {
  const saved = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const full = create(all);
    const selected = create({ rangeDependencies });
    for (const args of [[1, 4], [1, 4, true], [3, 1], [3, -1, -2], ['0:2:4']] as const) {
      const expected = JSON.stringify(Reflect.apply(upstream.range, upstream, args));
      for (const fn of [range, full.range, selected.range]) {
        expect(JSON.stringify(Reflect.apply(fn, undefined, args))).toBe(expected);
      }
      expect(JSON.parse(JSON.stringify(Reflect.apply(nativeRange, undefined, args))).mathts).toBe(
        'DenseMatrix'
      );
    }
    expect(JSON.stringify(full.evaluate('range(1, 3)'))).toBe(
      JSON.stringify(upstream.evaluate('range(1, 3)'))
    );
    const arrayConfig = { matrix: 'Array' } as const;
    for (const instance of [create(all, arrayConfig), create({ rangeDependencies }, arrayConfig)]) {
      expect(instance.range(1, 4)).toEqual([1, 2, 3]);
    }
    const big = create(all, { number: 'BigNumber' });
    const values = big.range(big.bignumber(1), big.bignumber(4)) as { toArray(): unknown[] };
    expect(JSON.parse(JSON.stringify(values)).mathjs).toBe('DenseMatrix');
    expect(values.toArray().map(String)).toEqual(['1', '2', '3']);
    const dense = new selected.DenseMatrix([
      [1, 2],
      [3, 4],
    ]);
    expect(dense.size()).toEqual([2, 2]);
    expect(JSON.parse(JSON.stringify(dense)).mathjs).toBe('DenseMatrix');
    // A custom matrix factory still chooses the exact container returned by range.
    const result = { custom: true };
    const configured = createRange({
      ...selected,
      config: { matrix: 'Matrix' },
      matrix: (data: unknown[]) => {
        expect(data).toEqual([1, 2]);
        return result;
      },
    });
    expect(configured(1, 3)).toBe(result);
  } finally {
    setJsonTypeKey(saved);
  }
});
