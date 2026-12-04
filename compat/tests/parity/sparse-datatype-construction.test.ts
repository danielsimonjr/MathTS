import * as compat from '@danielsimonjr/mathts-compat';
import * as native from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const data = [
  [1, 0],
  [0, -2],
];
const surfaces = [
  [compat, mathjs],
  [compat.create(compat.all), mathjs.create(mathjs.all)],
] as const;

it.each(['Fraction', 'Complex'] as const)(
  'matches sparse %s values, nested JSON, and revival through matrix signatures',
  (datatype) => {
    for (const [actual, expected] of surfaces) {
      const inspect = (api: typeof actual | typeof expected) => {
        const matrix = (...args: unknown[]) => Reflect.apply(api.matrix, api, args);
        const signatures = Reflect.get(api.matrix, 'signatures');
        const source = matrix(data);
        return [
          matrix(data, 'sparse', datatype),
          signatures['Array,string,string'](data, 'sparse', datatype),
          signatures['Matrix,string,string'](source, 'sparse', datatype),
          signatures['string,string']('sparse', datatype),
        ].map((value) => {
          const json = JSON.stringify(value);
          const revived = JSON.parse(json, api.reviver);
          const cells = (sparse: typeof value) => {
            if (sparse.size()[0] === 0) return [];
            return [
              [0, 0],
              [0, 1],
              [1, 1],
            ].map((index) => {
              const cell = sparse.get(index);
              return [api.typeOf(cell), JSON.stringify(cell)];
            });
          };
          return [
            json,
            cells(value),
            cells(revived),
            revived instanceof Reflect.get(api, 'SparseMatrix'),
            JSON.stringify(revived),
          ];
        });
      };
      expect(inspect(actual)).toEqual(inspect(expected));
    }
  }
);

it('matches the unknown sparse datatype diagnostic for ordinary and typed matrix calls', () => {
  for (const [actual, expected] of surfaces) {
    const errors = (api: typeof actual | typeof expected) => {
      const matrix = (...args: unknown[]) => Reflect.apply(api.matrix, api, args);
      const signatures = Reflect.get(api.matrix, 'signatures');
      return [
        () => matrix(data, 'sparse', 'foo'),
        () => signatures['Array,string,string'](data, 'sparse', 'foo'),
        () => signatures['Matrix,string,string'](matrix(data), 'sparse', 'foo'),
        () => signatures['string,string']('sparse', 'foo'),
      ].map((invoke) => {
        try {
          return invoke();
        } catch (error) {
          if (!(error instanceof Error)) throw error;
          return [error.name, error.message];
        }
      });
    };
    expect(errors(actual)).toEqual(errors(expected));
  }
});

it('keeps native sparse storage and JSON tags', () => {
  const matrix = Reflect.apply(native.matrix, native, [data, 'sparse', 'Complex']);
  expect(JSON.parse(JSON.stringify(matrix))).toEqual({
    mathts: 'SparseMatrix',
    values: [
      { mathts: 'Complex', re: 1, im: 0 },
      { mathts: 'Complex', re: -2, im: 0 },
    ],
    index: [0, 1],
    ptr: [0, 1, 2],
    size: [2, 2],
    datatype: 'Complex',
  });
});
