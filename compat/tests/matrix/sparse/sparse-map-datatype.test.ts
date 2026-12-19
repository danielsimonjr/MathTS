import { requireMembers } from '../../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Sparse = {
  datatype(): unknown;
  map(callback: (value: unknown) => unknown): Sparse;
  toArray(): unknown[][];
};

type MapApi = {
  typeOf(value: unknown): string;
  sparse(values: unknown[][], datatype: string): Sparse;
  map(matrix: Sparse, callback: (value: unknown) => unknown): Sparse;
};

function snapshots(api: MapApi) {
  const source = api.sparse(
    [
      [1, 0],
      [0, 2],
    ],
    'number'
  );
  const convert = (value: unknown) => typeof value === 'number' && value > 0;
  const mapped = [source.map(convert), api.map(source, convert)];
  return {
    sourceDatatype: source.datatype(),
    results: mapped.map((result) => [result.datatype(), result.toArray()]),
  };
}

it('drops the sparse datatype for method and function mapping without changing the source', () => {
  const expected = snapshots(requireMembers<MapApi>(mathjs, 'typeOf', 'sparse', 'map'));
  expect(snapshots(requireMembers<MapApi>(compat, 'typeOf', 'sparse', 'map'))).toEqual(expected);
  expect(
    snapshots(requireMembers<MapApi>(compat.create(compat.all), 'typeOf', 'sparse', 'map'))
  ).toEqual(expected);
});

it('passes the source datatype for stored entries and implicit zeros in typed matrices', () => {
  function snapshot(api: MapApi) {
    const source = api.sparse([[2, 0]], 'BigNumber');
    const callbackTypes: string[] = [];
    const result = source.map((value) => {
      callbackTypes.push(api.typeOf(value));
      return value;
    });
    return [
      callbackTypes,
      result.datatype(),
      result.toArray().map((row) => row.map((value) => api.typeOf(value))),
    ];
  }
  const expected = snapshot(requireMembers<MapApi>(mathjs, 'typeOf', 'sparse', 'map'));
  expect(snapshot(requireMembers<MapApi>(compat, 'typeOf', 'sparse', 'map'))).toEqual(expected);
  expect(
    snapshot(requireMembers<MapApi>(compat.create(compat.all), 'typeOf', 'sparse', 'map'))
  ).toEqual(expected);
});
