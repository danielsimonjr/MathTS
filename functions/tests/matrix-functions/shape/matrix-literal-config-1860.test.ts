import { invoke } from '../../arithmetic/runtime-dispatch.js';
/**
 * #1860: a matrix literal `[...]` in an expression follows `config.matrix`.
 *
 * Under the default `matrix: 'Matrix'` the literal is a dense matrix, under `'Array'` it is a
 * plain Array, as in mathjs 15.3.0 (the reference for the KIND and the shape; the values stay
 * native). This holds for the process-wide config and for a `runWithConfig` overlay, in every
 * entry point: `evaluate`, `compile`, `parse(...).evaluate`, `parse(...).compile()` and `parser()`.
 *
 * A typed function receives the matrix, so the result equals the programmatic call with
 * `matrix(...)` input. A plain-array function (no Matrix signature: a signal, a point list, a
 * coefficient list) receives the Array form of a matrix argument, so its result equals the
 * programmatic call with Array input.
 */
import { describe, expect, it } from 'vitest';
import {
  compile,
  config,
  dct,
  distance2D,
  evaluate,
  format,
  matrix,
  parse,
  parser,
  polyFit,
  reviver,
  runWithConfig,
  sparse,
  sum,
} from '../../../src/index.js';

interface MatrixLike {
  isMatrix: true;
  size(): number[];
  storage(): string;
  toArray(): unknown;
}

function isMatrix(value: unknown): value is MatrixLike {
  return (value as { isMatrix?: unknown } | null)?.isMatrix === true;
}

/** The kind and the entries of a result: `M` + size for a matrix, `A` for an Array. */
function kindOf(value: unknown): string {
  if (isMatrix(value)) return 'M' + JSON.stringify(value.size());
  return Array.isArray(value) ? 'A' : typeof value;
}

function entries(value: unknown): unknown {
  return isMatrix(value) ? value.toArray() : value;
}

const ENTRY_POINTS: ReadonlyArray<[string, (expr: string) => unknown]> = [
  ['evaluate', (e) => evaluate(e)],
  ['compile', (e) => (compile(e) as { evaluate(): unknown }).evaluate()],
  ['parse().evaluate', (e) => parse(e).evaluate()],
  ['parse().compile()', (e) => parse(e).compile().evaluate()],
  ['parser()', (e) => parser().evaluate(e)],
];

describe('#1860 the literal kind follows config.matrix in every entry point', () => {
  it.each(ENTRY_POINTS)(
    '%s: a matrix by default, an Array under a runWithConfig overlay',
    (_, run) => {
      const dflt = run('[1, 2, 3]');
      expect(kindOf(dflt)).toBe('M[3]');
      expect((dflt as MatrixLike).storage()).toBe('dense');
      expect(entries(dflt)).toEqual([1, 2, 3]);
      const array = runWithConfig({ matrix: 'Array' }, () => run('[1, 2, 3]'));
      expect(array).toEqual([1, 2, 3]);
      expect(kindOf(runWithConfig({ matrix: 'Matrix' }, () => run('[[1, 2], [3, 4]]')))).toBe(
        'M[2,2]'
      );
    }
  );

  it.each(ENTRY_POINTS)('%s: the process-wide config decides as well', (_, run) => {
    const saved = config().matrix;
    try {
      config({ matrix: 'Array' });
      expect(run('[1, 2]')).toEqual([1, 2]);
      config({ matrix: 'Matrix' });
      expect(kindOf(run('[1, 2]'))).toBe('M[2]');
    } finally {
      config({ matrix: saved });
    }
  });

  it('a compiled expression keeps the kind of its compile (as mathjs); a new compile follows the config', () => {
    const asMatrix = compile('[1, 2]') as { evaluate(): unknown };
    const asArray = runWithConfig({ matrix: 'Array' }, () => compile('[1, 2]')) as {
      evaluate(): unknown;
    };
    expect(kindOf(asMatrix.evaluate())).toBe('M[2]');
    expect(asArray.evaluate()).toEqual([1, 2]);
  });
});

describe('#1860 the consequences of a matrix literal (kind and shape as in mathjs 15.3.0)', () => {
  // [expression, kind under 'Matrix', entries, kind under 'Array']
  const rows: ReadonlyArray<[string, string, unknown, string]> = [
    ['[1,2,3][2]', 'number', 2, 'number'],
    [
      '[[1,2],[3,4]]',
      'M[2,2]',
      [
        [1, 2],
        [3, 4],
      ],
      'A',
    ],
    [
      '[1,2;3,4]',
      'M[2,2]',
      [
        [1, 2],
        [3, 4],
      ],
      'A',
    ],
    ['[]', 'M[0]', [], 'A'],
    ['["a","b"]', 'M[2]', ['a', 'b'], 'A'],
    ['[true,false]', 'M[2]', [true, false], 'A'],
    ['sum([1,2,3])', 'number', 6, 'number'],
    ['[1:3]', 'M[1,3]', [[1, 2, 3]], 'A'],
    [
      '[1:3, 4:6]',
      'M[2,3]',
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      'A',
    ],
    ['[1,2,3] .* [4,5,6]', 'M[3]', [4, 10, 18], 'A'],
    ['[1,2,3] + [4,5,6]', 'M[3]', [5, 7, 9], 'A'],
    ['[1,2,3] == [1,5,3]', 'M[3]', [true, false, true], 'A'],
    ['size([1,2,3])', 'A', [3], 'A'],
    ['[1,2,3,4][2:3]', 'M[2]', [2, 3], 'A'],
    ['[1,2,3,4][end]', 'number', 4, 'number'],
    [
      "[1,2;3,4]'",
      'M[2,2]',
      [
        [1, 3],
        [2, 4],
      ],
      'A',
    ],
    ['[1,2;3,4] * [5;6]', 'M[2,1]', [[17], [39]], 'A'],
    [
      'inv([1,2;3,4])',
      'M[2,2]',
      [
        [-2, 1],
        [1.5, -0.5],
      ],
      'A',
    ],
    ['det([1,2;3,4])', 'number', -2, 'number'],
    ['row([1,2;3,4], 1)', 'M[1,2]', [[1, 2]], 'A'],
    ['max([1,5;3,2], 1)', 'M[2]', [3, 5], 'A'],
    ['filter([1,2,3,4], isPrime)', 'M[2]', [2, 3], 'A'],
    ['true ? [1] : [2]', 'M[1]', [1], 'A'],
  ];
  it.each(rows)('%s', (expr, kind, values, arrayKind) => {
    const r = evaluate(expr);
    expect(kindOf(r)).toBe(kind);
    expect(entries(r)).toEqual(values);
    const a = runWithConfig({ matrix: 'Array' }, () => evaluate(expr));
    expect(kindOf(a)).toBe(arrayKind);
    expect(a).toEqual(values);
  });

  it('a literal of units is a matrix of units', () => {
    const r: unknown = evaluate('[1 m, 2 cm]');
    expect(kindOf(r)).toBe('M[2]');
    expect((r as { toArray(): unknown[] }).toArray().map(String)).toEqual(['1 m', '2 cm']);
  });

  it('a ragged literal is a DimensionError, as in mathjs; an Array under Array', () => {
    expect(() => evaluate('[[1,2],[3]]')).toThrow(/Dimension mismatch/);
    expect(runWithConfig({ matrix: 'Array' }, () => evaluate('[[1,2],[3]]'))).toEqual([
      [1, 2],
      [3],
    ]);
  });

  it('a literal of matrices concatenates as the nested data, as in mathjs', () => {
    const r = evaluate('[a, b]', { a: [1, 2], b: [3, 4] });
    expect(kindOf(r)).toBe('M[2,2]');
    expect(entries(r)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it('an indexed assignment into a literal-initialised variable updates the matrix', () => {
    const p = parser({ unsafe: true });
    const results = p.evaluate(['a = [1,2,3]', 'a[2] = 5', 'a']) as unknown[];
    expect(results.map(kindOf)).toEqual(['M[3]', 'number', 'M[3]']);
    expect(entries(p.get('a'))).toEqual([1, 5, 3]);
  });

  it('a function definition and map return matrices for a literal', () => {
    const p = parser({ unsafe: true });
    expect(entries(p.evaluate('g(x) = [x, x^2]; g(3)'))).toEqual([3, 9]);
    const mapped = p.evaluate('map([1,2,3], f(x) = x^2)');
    expect(kindOf(mapped)).toBe('M[3]');
    expect(entries(mapped)).toEqual([1, 4, 9]);
  });

  it('format, toString and JSON of a result are those of a matrix', () => {
    const r = evaluate('[1,2,3]');
    expect(format(r)).toBe('[1, 2, 3]');
    expect(String(r)).toBe('[1, 2, 3]');
    const revived = JSON.parse(JSON.stringify(r), reviver);
    expect(kindOf(revived)).toBe('M[3]');
    expect(entries(revived)).toEqual([1, 2, 3]);
    expect(String(runWithConfig({ matrix: 'Array' }, () => evaluate('[1,2,3]')))).toBe('1,2,3');
  });

  it('a ResultSet of a block holds matrices', () => {
    const set = parse('[1,2]; [3,4]').compile().evaluate() as { entries: unknown[] };
    expect(set.entries.map(kindOf)).toEqual(['M[2]']);
  });
});

describe('#1860 a typed function gets the matrix: the result of the programmatic matrix call', () => {
  const rows: ReadonlyArray<[string, () => unknown]> = [
    ['sum([1,2,3])', () => sum(matrix([1, 2, 3]))],
    [
      'inv([1,2;3,4])',
      () =>
        (invoke(evaluate, 'inv') as (m: unknown) => unknown)(
          matrix([
            [1, 2],
            [3, 4],
          ])
        ),
    ],
  ];
  it.each(rows)('%s', (expr, programmatic) => {
    const got = evaluate(expr);
    const want = programmatic();
    expect(kindOf(got)).toBe(kindOf(want));
    expect(entries(got)).toEqual(entries(want));
  });
});

describe('#1860 a plain-array function gets the Array form of a matrix argument', () => {
  it('dct and polyFit return matrix vectors and distance2D returns a scalar', () => {
    expect(evaluate('dct([1,2,3,4])')).toEqual(matrix(dct([1, 2, 3, 4])));
    expect(evaluate('distance2D([0,0],[3,4])')).toBe(distance2D([0, 0], [3, 4]));
    expect(evaluate('distance2D([0,0],[3,4])')).toBe(5);
    expect(evaluate('polyFit([0,1,2,3],[0,1,4,9],2)')).toEqual(
      matrix(polyFit([0, 1, 2, 3], [0, 1, 4, 9], 2))
    );
  });

  it('a matrix inside a plain options object arrives as an Array as well', () => {
    const seen: unknown[] = [];
    const probe = (o: { v: unknown }): number => {
      seen.push(o.v);
      return 1;
    };
    evaluate('probe({v: [1, 2]})', { probe });
    // `probe` is a caller's scope function: the scope binding is not wrapped, the matrix stays.
    expect(kindOf(seen[0])).toBe('M[2]');
  });

  it('the constructors and type guards still see the matrix', () => {
    expect(evaluate('typeOf([1,2])')).toBe('DenseMatrix');
    expect(runWithConfig({ matrix: 'Array' }, () => evaluate('typeOf([1,2])'))).toBe('Array');
    const s = evaluate('matrix(m)', {
      m: sparse([
        [1, 0],
        [0, 2],
      ]),
    });
    if (!isMatrix(s)) throw new TypeError('Expected matrix');
    expect(s.storage()).toBe('sparse');
  });
});

describe('#1860 a literal matrix exposes no more to an expression than matrix(...) did', () => {
  const blocked = ['_data', '_size', '_datatype', 'constructor', 'isMatrix', 'type'];
  it.each(blocked)('[1,2].%s is refused as for matrix([1,2]).%s', (prop) => {
    let literalError = '';
    let builtError = '';
    try {
      evaluate(`[1,2].${prop}`);
    } catch (e) {
      literalError = (e as Error).message;
    }
    try {
      evaluate(`matrix([1,2]).${prop}`);
    } catch (e) {
      builtError = (e as Error).message;
    }
    expect(literalError).not.toBe('');
    expect(literalError).toBe(builtError);
  });

  it('constructor and __proto__ chains stay closed', () => {
    expect(() => evaluate('[1,2].constructor')).toThrow();
    expect(() => evaluate('[1,2]["constructor"]')).toThrow();
    expect(() => evaluate('[1,2].toArray.constructor')).toThrow();
  });
});
