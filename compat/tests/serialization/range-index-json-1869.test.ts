import { expect, it } from 'vitest';
import { Range as NativeRange } from '@danielsimonjr/mathts-core';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { MatrixIndex, index as nativeIndex } from '@danielsimonjr/mathts-functions';
import { all, create, Index, Range, index } from '../../src/index.js';

it('keeps the compat Range and Index tags on construction, copies and factory results', () => {
  const previousKey = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const math = create(all);
    const range = new Range(1, 5, 2);
    const expectedRange = { mathjs: 'Range', start: 1, end: 5, step: 2 };
    for (const value of [
      range,
      range.clone(),
      Range.parse('1:2:5'),
      Range.fromJSON({ mathts: 'Range', start: 1, end: 5, step: 2 }),
    ]) {
      expect(value).toBeInstanceOf(Range);
      expect(JSON.parse(JSON.stringify(value))).toEqual(expectedRange);
    }
    const instanceRange = new math.Range(1, 5, 2);
    expect(instanceRange).toBeInstanceOf(math.Range);
    expect(JSON.parse(JSON.stringify(instanceRange))).toEqual(expectedRange);
    expect(Range.parse('invalid')).toBeNull();
    const expectedIndex = { mathjs: 'Index', dimensions: [expectedRange, 3] };
    for (const value of [
      new Index(range, 3),
      index(range, 3),
      Index.create([range, 3]),
      Index.fromJSON({ mathts: 'Index', dimensions: [range, 3] }),
      new Index(range, 3).clone(),
    ]) {
      expect(value).toBeInstanceOf(Index);
      expect(JSON.parse(JSON.stringify(value))).toEqual(expectedIndex);
    }
    const instanceIndex = math.index(range, 3);
    expect(instanceIndex).toBeInstanceOf(math.Index);
    expect(JSON.parse(JSON.stringify(instanceIndex))).toEqual(expectedIndex);
    expect(new NativeRange(1, 5).toJSON()).toHaveProperty('mathts', 'Range');
    for (const value of [
      nativeIndex(2),
      MatrixIndex.create([2]),
      MatrixIndex.fromJSON({ mathjs: 'Index', dimensions: [2] }),
    ]) {
      expect(JSON.parse(JSON.stringify(value))).toEqual({ mathts: 'Index', dimensions: [2] });
    }
  } finally {
    setJsonTypeKey(previousKey);
  }
});
