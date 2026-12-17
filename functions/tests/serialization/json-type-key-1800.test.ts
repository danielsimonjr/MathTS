/**
 * #1800: the native serialization key is `mathts`. Every serializable value of this
 * package writes `{ mathts: '<Type>', ... }`, and `reviver` reads both `mathts` and the
 * mathjs key `mathjs`, so JSON written by mathjs or by an older MathTS still revives.
 *
 * This file must not import the compat package: loading it selects the `mathjs` key for
 * the whole process.
 */
import { describe, it, expect } from 'vitest';
import {
  MatrixIndex,
  bignumber,
  chain,
  complex,
  fraction,
  index,
  matrix,
  parse,
  replacer,
  reviver,
  sparse,
  unit,
} from '../../src/index.js';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { createResultSet } from '@danielsimonjr/mathts-core/factory-substrate';

type Tagged = Record<string, unknown>;

function json(value: unknown): Tagged {
  return JSON.parse(JSON.stringify(value)) as Tagged;
}

describe('#1800 native values serialize under the mathts key', () => {
  const ResultSet = createResultSet({});
  const ImmutableDenseMatrix = factoryScope.ImmutableDenseMatrix as new (data: number[]) => object;

  const cases: [string, unknown][] = [
    ['Complex', complex(1, 2)],
    ['Fraction', fraction(1, 3)],
    ['BigNumber', bignumber(2)],
    ['Unit', unit(2, 'cm')],
    ['DenseMatrix', matrix([[1, 2]])],
    ['SparseMatrix', sparse([[1, 0]])],
    ['ImmutableDenseMatrix', new ImmutableDenseMatrix([1, 2])],
    ['Index', new MatrixIndex(1)],
    ['Index', index(1)],
    ['ResultSet', new ResultSet([1, 2])],
    ['Chain', chain(2)],
    ['OperatorNode', parse('1 + x')],
  ];

  for (const [type, value] of cases) {
    it(`${type} writes { mathts: '${type}', ... }`, () => {
      const out = json(value);
      expect(Object.keys(out)[0]).toBe('mathts');
      expect(out.mathts).toBe(type);
      expect(Object.hasOwn(out, 'mathjs')).toBe(false);
    });
  }

  it('a nested value carries the key at every level', () => {
    const text = JSON.stringify({ z: complex(1, 2), m: matrix([[1, 2]]), node: parse('f(x)') });
    expect(text).not.toContain('"mathjs"');
    expect(text.match(/"mathts"/g)?.length).toBe(5); // Complex, DenseMatrix, FunctionNode, 2 SymbolNode
  });

  it('replacer tags non-finite numbers and bigints under mathts', () => {
    expect(JSON.stringify([Infinity, -Infinity, NaN, 5n], replacer)).toBe(
      '[{"mathts":"number","value":"Infinity"},{"mathts":"number","value":"-Infinity"},' +
        '{"mathts":"number","value":"NaN"},{"mathts":"bigint","value":"5"}]'
    );
  });
});

describe('#1800 reviver reads the mathts key and the mathjs key', () => {
  const payloads: [string, string, (value: unknown) => void][] = [
    ['Complex', '{"K":"Complex","re":1,"im":2}', (v) => expect(String(v)).toBe('1 + 2i')],
    ['Fraction', '{"K":"Fraction","n":"1","d":"3"}', (v) => expect(String(v)).toBe('0.(3)')],
    ['BigNumber', '{"K":"BigNumber","value":"2.5"}', (v) => expect(String(v)).toBe('2.5')],
    [
      'Unit',
      '{"K":"Unit","value":2,"unit":"cm","fixPrefix":false,"skipSimp":true}',
      (v) => expect(String(v)).toBe('2 cm'),
    ],
    [
      'DenseMatrix',
      '{"K":"DenseMatrix","data":[[1,2]],"size":[1,2]}',
      (v) => {
        expect((v as { isDenseMatrix: boolean }).isDenseMatrix).toBe(true);
        expect((v as { toArray(): unknown }).toArray()).toEqual([[1, 2]]);
      },
    ],
    [
      'SparseMatrix',
      '{"K":"SparseMatrix","values":[1],"index":[0],"ptr":[0,1,1],"size":[1,2]}',
      (v) => {
        expect((v as { isSparseMatrix: boolean }).isSparseMatrix).toBe(true);
        expect((v as { toArray(): unknown }).toArray()).toEqual([[1, 0]]);
      },
    ],
    ['number', '{"K":"number","value":"-Infinity"}', (v) => expect(v).toBe(-Infinity)],
    ['bigint', '{"K":"bigint","value":"5"}', (v) => expect(v).toBe(5n)],
  ];

  for (const key of ['mathts', 'mathjs']) {
    for (const [type, text, check] of payloads) {
      it(`revives ${type} tagged with ${key}`, () => {
        check(JSON.parse(text.replace('K', key), reviver));
      });
    }
  }

  it('what the native replacer and toJSON write, the reviver reads back', () => {
    const source = { z: complex(1, 2), f: fraction(1, 3), big: 5n, inf: Infinity };
    const back = JSON.parse(JSON.stringify(source, replacer), reviver) as typeof source;
    expect(String(back.z)).toBe('1 + 2i');
    expect(String(back.f)).toBe('0.(3)');
    expect(back.big).toBe(5n);
    expect(back.inf).toBe(Infinity);
  });

  it('an object without an own type tag is returned unchanged', () => {
    const plain = { re: 1, im: 2 };
    expect(reviver('', plain)).toBe(plain);
    const inherited = Object.create({ mathts: 'Complex' }) as object;
    expect(reviver('', inherited)).toBe(inherited);
  });
});
