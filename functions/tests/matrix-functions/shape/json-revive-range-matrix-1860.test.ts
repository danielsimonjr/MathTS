import { describe, it, expect } from 'vitest';
import { Range } from '@danielsimonjr/mathts-core';
import { bignumber, isRange, matrix, sparse, reviver, replacer } from '../../../src/index.js';

/**
 * #1860 work package 7, item C (JSON revival): `reviver` restores a `Range` (core's class, which
 * has `fromJSON`) and keeps the `datatype` of a matrix when its JSON carries one.
 */
/** core's Range instance type (the bare name `Range` as a type is the DOM Range). */
type CoreRange = InstanceType<typeof Range>;

const roundTrip = (value: unknown): unknown => JSON.parse(JSON.stringify(value, replacer), reviver);

describe('reviver restores Range', () => {
  it('a number range', () => {
    const back = roundTrip(new Range(0, 4)) as CoreRange;
    expect(isRange(back)).toBe(true);
    expect(back.toArray()).toEqual([0, 1, 2, 3]);
  });

  it('a stepped range, negative step included', () => {
    expect((roundTrip(new Range(0, 10, 3)) as CoreRange).toArray()).toEqual([0, 3, 6, 9]);
    expect((roundTrip(new Range(5, 0, -2)) as CoreRange).toArray()).toEqual([5, 3, 1]);
  });

  it('a BigNumber range keeps its values', () => {
    const range = new Range(
      bignumber(1) as unknown as number,
      bignumber(4) as unknown as number,
      bignumber(1) as unknown as number
    );
    const back = roundTrip(range) as CoreRange;
    expect(isRange(back)).toBe(true);
    expect(back.toArray().map(Number)).toEqual(range.toArray().map(Number));
  });

  it('inside a structure', () => {
    const back = roundTrip({ r: new Range(1, 3) }) as { r: CoreRange };
    expect(back.r.toArray()).toEqual([1, 2]);
  });
});

describe('reviver keeps a matrix datatype', () => {
  it('a datatype in the JSON reaches the revived sparse matrix', () => {
    const sp = JSON.parse(
      '{"mathts":"SparseMatrix","values":[1],"index":[0],"ptr":[0,1,1],"size":[1,2],"datatype":"number"}',
      reviver
    ) as { datatype(): unknown; toArray(): unknown };
    expect(sp.datatype()).toBe('number');
    expect(sp.toArray()).toEqual([[1, 0]]);
  });

  it('a datatype in the JSON reaches the revived dense matrix', () => {
    const dense = JSON.parse(
      '{"mathts":"DenseMatrix","data":[[1,2]],"size":[1,2],"datatype":"number"}',
      reviver
    ) as { datatype(): unknown; toArray(): unknown };
    expect(dense.datatype()).toBe('number');
    expect(dense.toArray()).toEqual([[1, 2]]);
    const m = matrix([[1, 2]]) as unknown as { _datatype?: string };
    m._datatype = 'number';
    expect((JSON.parse(JSON.stringify(m), reviver) as { datatype(): unknown }).datatype()).toBe(
      'number'
    );
  });

  it('a matrix without a datatype revives as before', () => {
    const back = roundTrip(matrix([[1, 2]])) as { datatype(): unknown; toArray(): unknown };
    expect(back.toArray()).toEqual([[1, 2]]);
    expect(back.datatype()).toBeUndefined();
    expect((roundTrip(sparse([[1, 0]])) as { toArray(): unknown }).toArray()).toEqual([[1, 0]]);
  });
});
