import { members, rowsOf } from './runtime.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../src/index.js';

type MathApi = typeof oracle;
const subject = members(compat, 'matrix', 'diag') as MathApi;
const data = () => [
  [1, 2],
  [3, 4],
];
function failure(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.name, error.message, error.constructor];
  }
  throw new Error('Expected an exception');
}
function pin(label: string, probe: (m: MathApi) => unknown) {
  it(label, () => {
    const expected = probe(oracle);
    expect(probe(subject)).toStrictEqual(expected);
  });
}

describe('#1855 slice 3', () => {
  it('uses the 15.3.0 oracle', () => expect(oracle.version).toBe('15.3.0'));
  pin('F5 natural fractions', (m) =>
    m.sort([m.fraction(1, 2), m.fraction(1, 3)], 'natural').map(String)
  );
  pin('F5 natural NaN and signed zeros', (m) => m.sort([-0, 0, NaN, 1], 'natural'));
  pin('F8 structural zeros follow the first entry', (m) =>
    [
      [1, m.bignumber(2)],
      [m.bignumber(2), 1],
    ].map((v) => rowsOf(m.diag(v)).map((row) => row.map((x) => [typeof x, String(x)])))
  );
  pin('F8 dense extraction before sparse conversion', (m) =>
    failure(() => m.diag(m.matrix([[2]]), 5, 'sparse'))
  );
  pin('F11 scalar assignment precedence', (m) =>
    failure(() => m.subset(data(), m.index(0), [9, 8]))
  );
  pin('F11 vector broadcast to a column', (m) =>
    failure(() => m.subset(m.matrix(data()), m.index([0, 1], 1), [9, 8]))
  );
  pin('F11 instance column assignment', (m) => {
    const a = m.create(m.all);
    return failure(() => a.subset(a.matrix(data()), a.index([0, 1], 1), [9, 8]));
  });
  pin('F11 direct matrix assignment reshapes a vector', (m) =>
    m
      .matrix(data())
      .subset(m.index([0, 1], 1), [9, 8])
      .valueOf()
  );
  pin('F16 inverse unit magnitudes', (m) =>
    (
      rowsOf(
        m.divide(
          [
            [NaN, 1],
            [1, 1],
          ],
          m.unit('2 cm')
        )
      ) as oracle.Unit[][]
    ).map((row) => row.map((x) => [x.value, String(x)]))
  );
  type Lists = Record<'rows' | 'columns', () => oracle.Matrix[]>;
  for (const method of ['rows', 'columns'] as const) {
    pin('F17 ' + method, (m) =>
      (members(m.matrix(data()), 'rows', 'columns') as Lists)
        [method]()
        .map((x) => [x.constructor.name, x.valueOf()])
    );
    pin('F17 vector ' + method, (m) =>
      failure(() => (members(m.matrix([1, 2, 3]), 'rows', 'columns') as Lists)[method]())
    );
  }
  pin('F17 diagonal extent', (m) => failure(() => m.matrix(data()).diagonal(5)));
  pin('F17 range error', (m) => failure(() => m.matrix(data()).subset(m.index(3, 0))));
  for (const source of [
    'x',
    '1',
    'x+1',
    'sin(x)',
    '[x]',
    '(x)',
    'x=1',
    'x[1]',
    '1:3',
    'x?1:2',
    'f(x)=x',
    'x;y',
    '{x:1}',
    '1<x<3',
  ]) {
    pin('F19 ' + source, (m) => {
      const instance = m.create(m.all, { number: 'Fraction' });
      const node = instance.parse(source);
      return [node.constructor.name, node instanceof Reflect.get(instance, node.type)];
    });
  }
  pin('F24 dense ownership', (m) => {
    const result = Reflect.apply(m.atan2, m, [[[1, -1]], m.matrix([[-1, 0]])]) as oracle.Matrix;
    return [
      result.constructor.name,
      result instanceof Reflect.get(m, 'DenseMatrix'),
      result.valueOf(),
    ];
  });
});
