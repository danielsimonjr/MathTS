import { members } from './runtime.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../src/index.js';

type Sparse = { _values: unknown[]; _index: number[]; _ptr: number[] };
type Surface = Record<string, (...args: unknown[]) => unknown> & {
  SparseMatrix: new (data: object) => Sparse;
  BigNumber: new (v: number) => object;
  lup(s: Sparse): { U: Sparse };
  solveODE(...args: unknown[]): { t: unknown[]; y: unknown[] };
  prod(...args: unknown[]): { value: { valueOf(): string } };
  zeta(v: unknown): { re: number; im: number };
};
const ref = members(oracle.create(oracle.all), 'SparseMatrix', 'BigNumber') as Surface;
const math = members(compat.create(compat.all), 'SparseMatrix', 'BigNumber') as Surface;
function failure(call: () => unknown) {
  try {
    call();
  } catch (e) {
    if (e instanceof Error) return [e.name, e.message];
    throw e;
  }
  throw new Error('Expected an exception');
}
function storage(value: unknown) {
  const { _values, _index, _ptr } = value as Sparse;
  return [_values, _index, _ptr];
}
describe('#1855 slice 4', () => {
  it('uses mathjs 15.3.0', () => expect(oracle.version).toBe('15.3.0'));
  for (const key of [
    'sum',
    'lup',
    'cumsum',
    'multiply',
    'min',
    'max',
    'diag',
    'squeeze',
    'divide',
  ]) {
    it('F1 ' + key, () => {
      const run = (m: Surface) => {
        const s = new m.SparseMatrix({
          values: [1e-300, 1e-300],
          index: [0, 1],
          ptr: [0, 1, 2],
          size: [2, 2],
        });
        const result =
          key === 'lup'
            ? m.lup(s).U
            : key === 'multiply'
              ? m.multiply(m.unit('2 cm'), s)
              : key === 'diag'
                ? m.diag(s, 'sparse')
                : key === 'divide'
                  ? m.divide(s, 2)
                  : ['min', 'max', 'sum'].includes(key)
                    ? m[key](s, 0)
                    : m[key](s);
        return [storage(result), storage(s)];
      };
      expect(run(math)).toStrictEqual(run(ref));
    });
  }
  it('F1 respects instance absTol and explicit cancellation zeros', () => {
    const run = (m: Surface) => {
      const a = m.sparse([
        [1, 1],
        [1, -1],
      ]);
      const tiny = new m.SparseMatrix({ values: [1e-20], index: [0], ptr: [0, 1], size: [1, 1] });
      return [storage(m.multiply(a, a)), storage(m.sum(tiny, 0)), storage(m.lup(tiny).U)];
    };
    const options = { absTol: 1e-25 };
    expect(
      run(members(compat.create(compat.all, options), 'SparseMatrix', 'BigNumber') as Surface)
    ).toStrictEqual(
      run(members(oracle.create(oracle.all, options), 'SparseMatrix', 'BigNumber') as Surface)
    );
  });
  it('F4 uses ordered double arithmetic', () => {
    for (const x of [
      [1e308, 1e308],
      [1e-300, 5e-324],
    ])
      for (const key of ['variance', 'std']) expect(math[key](x)).toBe(ref[key](x));
  });
  for (const key of ['kron', 'dot', 'cross'])
    it('F6 ' + key, () => {
      const run = (m: Surface) => failure(() => m[key](true, m.bignumber(2)));
      expect(run(math)).toEqual(run(ref));
    });
  it('F9 owns the time and state decimals', () => {
    const run = (m: Surface) => {
      const r = m.solveODE((_t: unknown, y: unknown) => y, [m.bignumber(0), m.bignumber(1)], 1);
      return [r.t[1], r.y[1]].map((x) => [
        x instanceof m.BigNumber,
        (x as object).constructor.name,
      ]);
    };
    expect(run(math)).toEqual(run(ref));
  });
  for (const derivative of [[], [1]])
    it('F9 empty state with derivative length ' + derivative.length, () => {
      const run = (m: Surface) =>
        failure(() => m.solveODE(() => derivative, [0, 1], [], { maxIter: 2 }));
      expect(run(math)).toEqual(run(ref));
    });
  it('F10 unbounded range', () => {
    // mathjs 15.3.0 pushes until the array length overflows. Pin the exact error
    // because materializing that array can exhaust memory before the throw.
    expect(failure(() => math.range(0, Infinity))).toEqual(['RangeError', 'Invalid array length']);
    expect(String(math.range(0, 3))).toBe(String(ref.range(0, 3)));
  });
  it('F14 preserves sparse insertion order', () => {
    const run = (m: Surface) =>
      storage(
        m.reshape(
          m.sparse([
            [1, 2, 3],
            [4, 5, 6],
          ]),
          [3, 2]
        )
      );
    expect(run(math)).toStrictEqual(run(ref));
  });
  it('F14 also reshapes in place', () => {
    const run = (m: Surface) => {
      const a = m.sparse([
        [1, 0, 2],
        [3, 4, 5],
      ]) as { reshape(size: number[]): unknown };
      a.reshape([3, 2]);
      return storage(a);
    };
    expect(run(math)).toStrictEqual(run(ref));
  });
  it('F15 keeps the decimal sign', () => {
    const run = (m: Surface) =>
      [m.prod(0.5, m.unit('-3 m/s'), m.bignumber(0)), m.prod(m.bignumber(0), m.unit('-3 m/s'))].map(
        (x) => x.value.valueOf()
      );
    expect(run(math)).toStrictEqual(run(ref));
  });
  it('F28 checks precision in reflection', () => {
    const options = { number: 'BigNumber' as const, precision: 20 };
    const a = compat.create(compat.all, options),
      b = oracle.create(oracle.all, options);
    expect(failure(() => a.zeta(-1e308))).toEqual(failure(() => b.zeta(-1e308)));
  });
  for (const parts of [
    [-1, 0],
    [-1.7754880241118371, -1.9346022703684866],
  ])
    it('F28 complex ' + parts.join(','), () => {
      const run = (m: Surface) => {
        const { re, im } = m.zeta(m.complex(...parts));
        return [re, im];
      };
      expect(run(math)).toStrictEqual(run(ref));
    });
  it('M2 avoids unbounded recurrence', () => {
    for (const n of [0, 1, 2, 20, 100, 650, 652, 1000])
      expect(math.bernoulli(n)).toBe(ref.bernoulli(n));
    for (const n of [1e16, 1e308]) expect(math.bernoulli(n)).toBeNaN();
  }, 1000);
});
