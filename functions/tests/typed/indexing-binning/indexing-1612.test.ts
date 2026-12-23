/**
 * #1612 (FN-ARR-6): indexing helpers, element replacement, binning and table lookup.
 *
 * `indexing-1612-ref.py` writes the expected values: NumPy 2.5.5 for the NumPy names, GNU Octave
 * for `sub2ind` and `ind2sub`. No engine for `BinLists` (Wolfram) and the Mathcad lookups is
 * available; NumPy selections that follow the documented definitions give those values.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as math from '../../../src/index.js';

interface Case {
  row: number;
  fn: string;
  args: unknown[];
  expected: unknown;
}
const reference = JSON.parse(
  readFileSync(new URL('./indexing-1612-ref.json', import.meta.url), 'utf8')
) as { cases: Case[] };

type Rows = number[][];
/** The callbacks that the fixture names. */
const callbacks: Record<string, unknown> = {
  sort: (v: number[]) => [...v].sort((a, b) => a - b),
  sum: (v: number[]) => v.reduce((s, x) => s + x, 0),
  first2: (v: number[]) => v.slice(0, 2),
  outer2: (v: number[]) => v.slice(0, 2).map((x) => [x, 10 * x]),
  diag: (v: number[]) => v.map((x, i) => v.map((_, j) => (i === j ? x : 0))),
  sumAxis: (a: object, axis: number) => math.sum(a, { axis }),
  cumsumAxis: (a: object, axis: number) => math.cumulativeSum(a, { axis }),
  triu: (ones: Rows, k: number) => ones.map((r, i) => r.map((x, j) => (j - i >= k ? x : 0))),
  tril: (ones: Rows, k: number) => ones.map((r, i) => r.map((x, j) => (j - i <= k ? x : 0))),
  negate: (v: number[]) => v.map((x) => -x),
  square: (v: number[]) => v.map((x) => x * x),
};

/** Undo the encoding of NaN, the infinities and the callbacks. */
function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value === null || typeof value !== 'object') return value;
  if ('$' in value) return Number(value.$);
  if ('fn' in value) return callbacks[String(value.fn)];
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v)]));
}

/** Compare nested values: equal shapes, integers and strings exactly, other numbers to 1e-12. */
function expectClose(actual: unknown, expected: unknown, label: string): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), label).toBe(true);
    const items = actual as unknown[];
    expect(items.length, `${label}: length`).toBe(expected.length);
    expected.forEach((e, i) => expectClose(items[i], e, `${label}[${i}]`));
  } else if (expected !== null && typeof expected === 'object') {
    for (const [key, value] of Object.entries(expected)) {
      expectClose((actual as Record<string, unknown>)[key], value, `${label}.${key}`);
    }
  } else if (typeof expected === 'number' && Number.isFinite(expected)) {
    expect(typeof actual, label).toBe('number');
    const error = Math.abs((actual as number) - expected);
    // The absolute part covers a bin edge next to 0 in a range of order 10.
    const allowed = Number.isInteger(expected) ? 1e-14 : 1e-12 * Math.abs(expected) + 1e-14;
    expect(error, `${label}: ${String(actual)} vs ${expected}`).toBeLessThanOrEqual(allowed);
  } else {
    expect(actual, label).toBe(expected);
  }
}

type Callable = (...args: unknown[]) => unknown;
const table = math as Record<string, unknown>;

describe('#1612 indexing, binning and lookup against the reference values', () => {
  const groups = new Map<string, Case[]>();
  for (const c of reference.cases) {
    const key = `row ${c.row}: ${c.fn}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  it('covers all 42 rows', () => {
    expect(new Set(reference.cases.map((c) => c.row)).size).toBe(42);
  });

  for (const [title, cases] of groups) {
    it(`${title} (${cases.length} cases)`, () => {
      for (const c of cases) {
        const label = `${c.fn}(${JSON.stringify(c.args).slice(-220)})`;
        const args = decode(c.args) as unknown[];
        expectClose((table[c.fn] as Callable)(...args), decode(c.expected), label);
      }
    });
  }
});

const A = [
  [1, 2],
  [3, 4],
];

describe('#1612 containers and identities', () => {
  it('reads a Matrix and typed arrays', () => {
    expect(math.take(math.matrix(A), 0, 1)).toEqual([1, 3]);
    expect(math.diagonal(math.matrix(A), { offset: 1 })).toEqual(math.matrix([2]));
    expect(math.bincount(new Uint8Array([1, 1, 2]))).toEqual([0, 2, 1]);
    expect(math.digitize(new Float64Array([0.5]), new Float64Array([0, 1]))).toEqual([1]);
  });

  it('keeps elements that are not numbers', () => {
    const f = math.fraction(1, 2);
    expect(math.take([f, 'a', 3n], [1, 0])).toEqual(['a', f]);
    expect(math.compress([1, 0], ['x', 'y'])).toEqual(['x']);
    expect(
      math.diagonal([
        [f, 'a'],
        [3n, 'b'],
      ])
    ).toEqual([f, 'b']);
  });

  it('put, putmask, arrayPlace, putAlongAxis and fillDiagonal leave the input unchanged', () => {
    const a = [
      [1, 2],
      [3, 4],
    ];
    math.put(a, [0], 9);
    math.putmask(a, [1, 1, 1, 1], 9);
    math.arrayPlace(a, [1, 1, 1, 1], 9);
    math.putAlongAxis(a, [[0], [1]], 9, 1);
    math.fillDiagonal(a, 9);
    expect(a).toEqual(A);
  });

  it('unravelIndex inverts ravelMultiIndex, and ind2sub inverts sub2ind', () => {
    const dims = [3, 4, 5];
    const flat = Array.from({ length: 60 }, (_, i) => i);
    const coords = math.unravelIndex(flat, dims);
    expect(math.ravelMultiIndex(coords, dims)).toEqual(flat);
    const oneBased = flat.map((i) => i + 1);
    expect(math.sub2ind(dims, ...math.ind2sub(dims, oneBased))).toEqual(oneBased);
  });

  it('takeAlongAxis applies argmax with keepdims', () => {
    const a = [
      [3, 9, 2],
      [8, 1, 4],
    ];
    const at = math.argmax(a, 1, { keepdims: true });
    expect(math.takeAlongAxis(a, at, 1)).toEqual([[9], [8]]);
  });

  it('BinLists leaves out NaN and accepts a decimal step', () => {
    expect(math.BinLists([NaN, 0.05, 0.25], [0, 0.3, 0.1])).toEqual([[0.05], [], [0.25]]);
    expect(math.BinLists([])).toEqual([]);
  });

  it('match returns [row, column] pairs of a matrix', () => {
    expect(math.match(4, A)).toEqual([[1, 1]]);
  });
});

describe('#1612 errors', () => {
  const type: [string, () => unknown][] = [
    ['bincount of strings', () => math.bincount(['1'])],
    ['unknown bincount option', () => math.bincount([1], { minLength: 3 } as object)],
    ['digitize of strings', () => math.digitize(['a'], [0, 1])],
    ['digitize right not boolean', () => math.digitize([1], [0, 1], { right: 1 } as object)],
    ['mask function', () => math.maskIndices(2, 'triu' as never)],
    ['callback', () => math.applyAlongAxis('sum' as never, 0, [1])],
    ['wrap not boolean', () => math.fillDiagonal(A, 1, 1 as never)],
    ['complex data in a histogram', () => math.histogramBinEdges([math.complex(1, 1)])],
    ['lookup of a pair without range', () => math.lookup([1, 2], [1, 2], [3, 4])],
    ['near with a string', () => math.match('a', [1, 2], { modifier: 'near' })],
    ['tol with another modifier', () => math.match(1, [1], { modifier: 'gt', tol: 1 })],
    ['BinLists specification', () => math.BinLists([1], [1, 2] as never)],
    ['ind2sub of a string', () => math.ind2sub([2, 2], '1' as never)],
  ];
  it.each(type)('TypeError: %s', (_, run) => {
    expect(run).toThrow(TypeError);
  });

  const range: [string, () => unknown][] = [
    ['bincount of fractions', () => math.bincount([0.5])],
    ['fractional index', () => math.take([1, 2], 0.5)],
    ['NaN index', () => math.put([1, 2], NaN, 0)],
    ['fractional n', () => math.trilIndices(2.5)],
    ['negative bincount value', () => math.bincount([-1])],
    ['bincount weights of another length', () => math.bincount([1, 2], { weights: [1] })],
    ['take out of bounds', () => math.take([1, 2], 2)],
    ['take from an empty array', () => math.take([], 0, { mode: 'wrap' })],
    ['unknown mode', () => math.take([1], 0, { mode: 'bounce' as never })],
    ['compress beyond the axis', () => math.compress([0, 0, 1], [1, 2])],
    ['arrayExtract beyond the array', () => math.arrayExtract([0, 0, 1], [1, 2])],
    ['mask of another size', () => math.putmask(A, [1, 0], 5)],
    ['arrayPlace without values', () => math.arrayPlace(A, [1, 0, 0, 0], [])],
    ['digitize with unordered bins', () => math.digitize([1], [0, 2, 1])],
    ['diagonal of a vector', () => math.diagonal([1, 2])],
    ['diagonal of one axis', () => math.diagonal(A, { axis1: 1, axis2: -1 })],
    ['fillDiagonal of a vector', () => math.fillDiagonal([1, 2], 0)],
    ['fillDiagonal of unequal axes', () => math.fillDiagonal([[[1, 2]], [[3, 4]]], 0)],
    ['sub2ind outside the array', () => math.sub2ind([2, 2], 3, 1)],
    ['ind2sub of 0', () => math.ind2sub([2, 2], 0)],
    ['ravelMultiIndex of a negative index', () => math.ravelMultiIndex([[-1], [0]], [2, 2])],
    ['unravelIndex beyond the array', () => math.unravelIndex(4, [2, 2])],
    ['histogramBinEdges of NaN', () => math.histogramBinEdges([1, NaN])],
    ['histogramBinEdges rule', () => math.histogramBinEdges([1], 'knuth' as never)],
    ['histogramBinEdges with no bins', () => math.histogramBinEdges([1], 0)],
    ['histogram2d of unequal samples', () => math.histogram2d([1, 2], [1])],
    ['histogramdd with too few bins', () => math.histogramdd([[1, 2]], [3])],
    ['histogramdd with an infinite value', () => math.histogramdd([[1], [Infinity]], 2)],
    ['lookup without a match', () => math.lookup(9, [1, 2], [3, 4])],
    ['lookup of unequal tables', () => math.lookup(1, [1, 2], [3])],
    ['vlookup column', () => math.vlookup(1, A, 2)],
    ['hlookup row', () => math.hlookup(1, A, -1)],
    ['match of NaN', () => math.match(NaN, [NaN])],
    ['unknown modifier', () => math.match(1, [1], { modifier: 'about' as never })],
    ['BinLists width', () => math.BinLists([1], 0)],
    [
      'applyAlongAxis with uneven results',
      () => math.applyAlongAxis<number>((v) => (v[0] === 1 ? v : [0]), 1, A),
    ],
    ['applyOverAxes with a wrong rank', () => math.applyOverAxes(() => 1, A, 0)],
    ['arrayPiecewise with too many branches', () => math.arrayPiecewise([1], [[true]], [1, 2, 3])],
    ['ragged data', () => math.take([[1, 2], [3]], 0)],
  ];
  it.each(range)('RangeError: %s', (_, run) => {
    expect(run).toThrow(RangeError);
  });
});
