/**
 * #1609 (FN-ARR-3): boolean, index, NaN-aware and cumulative reductions, and the options
 * `axis`, `keepdims`, `where`, `initial`, `dtype` and `out` of the existing reductions.
 *
 * `reductions-axis-1609-ref.py` writes the expected values with NumPy 2.5.5 and GNU Octave.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as math from '../../../src/index.js';

interface Case {
  row: number;
  fn: string;
  args: unknown[];
  expected: unknown;
  oracle: string;
}
interface NativeCase {
  cls: string;
  values: number[];
  outtype: 'native' | 'double';
  expected: number;
}
const reference = JSON.parse(
  readFileSync(new URL('./reductions-axis-1609-ref.json', import.meta.url), 'utf8')
) as { meta: { numpy: string; octave: string }; cases: Case[]; native: NativeCase[] };

/** Undo the encoding of NaN and the infinities. */
function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value === null || typeof value !== 'object') return value;
  if ('$' in value) return Number(value.$);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v)]));
}

/** Compare nested values: equal shapes, numbers to 1e-12 relative, the rest exactly. */
function expectClose(actual: unknown, expected: unknown, label: string, rel = 1e-12): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), label).toBe(true);
    const items = actual as unknown[];
    expect(items.length, `${label}: length`).toBe(expected.length);
    expected.forEach((e, i) => expectClose(items[i], e, `${label}[${i}]`, rel));
    return;
  }
  if (typeof expected === 'number' && Number.isFinite(expected)) {
    // An integer dtype of 64 bits gives a bigint.
    const value = typeof actual === 'bigint' ? Number(actual) : actual;
    expect(typeof value, label).toBe('number');
    const error = Math.abs((value as number) - expected);
    // The absolute part covers a sum that cancels to zero: the terms are of order 10.
    expect(error, `${label}: ${String(value)} vs ${expected}`).toBeLessThanOrEqual(
      rel * Math.abs(expected) + 1e-14
    );
    return;
  }
  expect(Object.is(actual, expected), `${label}: ${String(actual)} vs ${String(expected)}`).toBe(
    true
  );
}

type Callable = (...args: unknown[]) => unknown;
const table = math as Record<string, unknown>;
const call = (fn: string, args: unknown[]): unknown => (table[fn] as Callable)(...args);

describe('#1609 reductions against the reference engines', () => {
  const groups = new Map<string, Case[]>();
  for (const c of reference.cases) {
    const key = `row ${c.row}: ${c.fn}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  it('covers all 36 rows', () => {
    expect(new Set(reference.cases.map((c) => c.row)).size).toBe(36);
  });

  for (const [title, cases] of groups) {
    it(`${title} (${cases.length} cases)`, () => {
      for (const c of cases) {
        const label = `${c.fn}(${JSON.stringify(c.args).slice(0, 220)})`;
        // A float32 reduction rounds once at the end; NumPy rounds each addition. The largest
        // measured difference is 6.04e-8 relative, which is one float32 step.
        const rel = label.includes('"dtype":"float32"') ? 2 ** -23 : 1e-12;
        expectClose(call(c.fn, decode(c.args) as unknown[]), decode(c.expected), label, rel);
      }
    });
  }

  it('sum: outtype of MATLAB integer and single classes (Octave)', () => {
    const classes = {
      int8: Int8Array,
      uint8: Uint8Array,
      int16: Int16Array,
      uint16: Uint16Array,
      int32: Int32Array,
      uint32: Uint32Array,
      single: Float32Array,
    };
    for (const { cls, values, outtype, expected } of reference.native) {
      const data = new classes[cls as keyof typeof classes](values);
      expectClose(math.sum(data, outtype), expected, `${cls} ${outtype}`);
      expectClose(math.sum(data, { outtype }), expected, `${cls} {outtype: ${outtype}}`);
    }
  });
});

const A = [
  [1, 2],
  [3, 4],
];

describe('#1609 containers, exact scalars and output arrays', () => {
  it('reads a Matrix and a typed array', () => {
    const m = math.matrix(A);
    expect(math.sum(m, { axis: 0, keepdims: true })).toEqual([[4, 6]]);
    expect(math.mean(m, { axis: 1 })).toEqual([1.5, 3.5]);
    expect(math.argmax(m, 1)).toEqual([1, 1]);
    expect(math.max(new Float64Array([3, 9, 2]), { keepdims: true })).toEqual([9]);
    expect(math.nansum(new Float32Array([1, NaN, 2]))).toBe(3);
    expect(
      call('nanmedian', [
        math.matrix([
          [NaN, 2, 4],
          [9, 5, 1],
        ]),
      ])
    ).toBe(4);
  });

  it('cumsum with a positional dimension equals cumsum with the axis option', () => {
    const cube = [
      [
        [1, 2],
        [3, 4],
      ],
      [
        [5, 6],
        [7, 8],
      ],
    ];
    const deep = [cube, cube.map((page) => page.map((row) => row.map((v) => -3 * v)))];
    for (const data of [A, cube, deep]) {
      for (let axis = 0; axis < math.size(data).length; axis++) {
        expect(math.cumsum(data, axis)).toEqual(math.cumsum(data, { axis }));
      }
    }
    // numpy.cumsum(cube, axis=0)
    const expected = [cube[0], cube[1].map((row, i) => row.map((v, j) => v + cube[0][i][j]))];
    expect(math.cumsum(cube, 0)).toEqual(expected);
    expect((math.cumsum(math.matrix(cube), 0) as { valueOf(): unknown }).valueOf()).toEqual(
      expected
    );
    expect(() => math.cumsum(cube, 3)).toThrow(/out of range/);
  });

  it('cumsum of a Matrix stays a Matrix', () => {
    const r = math.cumsum(math.matrix(A), { axis: 1 }) as { valueOf(): unknown };
    expect(r.valueOf()).toEqual([
      [1, 3],
      [3, 7],
    ]);
    expect(Array.isArray(r)).toBe(false);
  });

  it('keeps exact scalars exact', () => {
    const f = [math.fraction(1, 3), math.fraction(1, 6)];
    expect(String(math.sum(f, { axis: 0 }))).toBe(String(math.fraction(1, 2)));
    expect(math.argmax(f)).toBe(0);
    expect(math.sum([1n, 2n], { axis: 0 })).toBe(3n);
  });

  it('writes into out and returns it', () => {
    const typed = new Float64Array(2);
    expect(math.sum(A, { axis: 0, out: typed })).toBe(typed);
    expect([...typed]).toEqual([4, 6]);
    const nested = [[0], [0]];
    expect(math.max(A, { axis: 1, keepdims: true, out: nested })).toBe(nested);
    expect(nested).toEqual([[2], [4]]);
    expect(() => math.sum(A, { axis: 0, out: new Float64Array(3) })).toThrow(RangeError);
  });

  it('nanmedian reduces a third axis by position', () => {
    expect(call('nanmedian', [[[[1, 2, NaN]], [[5, 6, 9]]], 2])).toEqual([[1.5], [6]]);
  });
});

describe('#1609 expressions', () => {
  it('amax and amin take a one-based dimension, as max and min do', () => {
    for (const [alias, name] of [
      ['amax', 'max'],
      ['amin', 'min'],
    ]) {
      const value = math.evaluate(`${alias}([1, 5; 7, 2], 1)`);
      expect(value).toEqual(math.evaluate(`${name}([1, 5; 7, 2], 1)`));
    }
    expect(math.evaluate('amax([1, 5; 7, 2])')).toBe(7);
  });
});

describe('#1609 unchanged calls', () => {
  it('positional dimensions and the plain options keep their results', () => {
    expect(math.sum(A)).toBe(10);
    expect(math.sum(A, 0)).toEqual([4, 6]);
    expect(math.sum(A, '1')).toEqual([3, 7]);
    expect(math.std([1, 2, 3, 4], 'uncorrected')).toBeCloseTo(1.118033988749895, 15);
    expect(math.mean([1, NaN, 3], { skipNaN: true })).toBe(2);
    expect(math.cumprod([1, 2, 3])).toEqual([1, 2, 6]);
    expect(math.ptp([1, 5, 3])).toBe(4);
    expect(math.weightedMean([1, 2, 3], [1, 1, 2])).toBe(2.25);
    expect(math.nanstd([1, 2, NaN, 4], 0)).toBeCloseTo(1.247219128924647, 14);
  });

  it('a callback index is not an option of ptp', () => {
    const rows = [
      [1, 5],
      [2, 9],
    ];
    expect(rows.map((row, i) => call('ptp', [row, i]))).toEqual([4, 7]);
  });
});

describe('#1609 errors', () => {
  const type: [string, () => unknown][] = [
    ['unknown flag', () => math.sum(A, 'omit')],
    ['repeated option', () => math.sum(A, 0, { axis: 1 })],
    ['unknown option', () => math.sum(A, { keepDims: true } as object)],
    ['unknown option of max', () => math.max(A, { axis: 0, bogus: 1 } as object)],
    ['keepdims not boolean', () => math.mean(A, { axis: 0, keepdims: 1 } as object)],
    ['fractional axis', () => math.argmax(A, 0.5)],
    ['axis of the wrong type', () => math.nanmax(A, { axis: '0' } as object)],
    ['string data', () => math.argmax(['a', 'b'])],
    ['null data', () => call('countNonzero', [null])],
    ['complex data', () => math.argmax([math.complex(1, 1), math.complex(2, 0)])],
    ['options twice', () => math.nansum(A, { axis: 0 }, { axis: 0 })],
    ['axis twice', () => math.nansum(A, 0, { axis: 0 })],
    ['NaN flag in a nan function', () => math.nanmean(A, { skipNaN: false } as object)],
    ['unknown dtype', () => math.sum(A, { dtype: 'decimal' } as object)],
    ['percentile of strings', () => math.percentile(['1', '2'], 50)],
    ['returned not boolean', () => math.weightedMean(A, null, { returned: 1 } as object)],
  ];
  it.each(type)('TypeError: %s', (_, run) => {
    expect(run).toThrow(TypeError);
  });

  const range: [string, () => unknown][] = [
    ['axis out of range', () => math.sum(A, { axis: 2 })],
    ['repeated axis', () => math.sum(A, { axis: [0, 0] })],
    ['empty max', () => math.max([], { axis: 0 })],
    ['empty argmax', () => math.argmax([])],
    ['empty nanmin', () => math.nanmin([])],
    ['all-NaN nanargmax', () => math.nanargmax([[NaN, NaN]], 1)],
    ['ragged data', () => math.sum([[1, 2], [3]], { axis: 0 })],
    ['where of another shape', () => math.sum(A, { axis: 0, where: [true, false, true] })],
    ['cumulativeSum of a matrix without an axis', () => math.cumulativeSum(A)],
    ['percentile above 100', () => math.percentile([1, 2], 101)],
    ['nanquantile below 0', () => math.nanquantile([1, 2], -0.1)],
    ['NaN percentile', () => math.percentile([1, 2], NaN)],
    ['weights with the linear method', () => math.percentile([1, 2], 50, { weights: [1, 1] })],
    [
      'negative weight',
      () => math.percentile([1, 2], 50, { method: 'inverted_cdf', weights: [1, -1] }),
    ],
    ['weights that sum to zero', () => math.weightedMean(A, [0, 0], { axis: 1 })],
    ['weights of another shape', () => math.weightedMean(A, [1, 2, 3], { axis: 1 })],
  ];
  it.each(range)('RangeError: %s', (_, run) => {
    expect(run).toThrow(RangeError);
  });
});
