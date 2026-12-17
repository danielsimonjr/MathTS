import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
const data = [1, 2, 3, 4, 8];
for (const [name, args] of [
  ['gmean', []],
  ['hmean', []],
  ['sem', []],
  ['variation', []],
  ['trimmedMean', [0.2]],
  ['moment', [2, false]],
  ['skewness', [{ bias: false }]],
  ['kurtosis', [{ fisher: false }]],
  ['ptp', []],
  ['describe', []],
  ['histogram', [3]],
] as const) {
  it(name + ' reads dense and sparse sample vectors through both entry points', () => {
    const ref = Reflect.apply(m[name], undefined, [data, ...args]);
    const names = args.map((_, i) => 'a' + i);
    for (const v of [m.matrix([data]), m.sparse(data.map((x) => [x]))]) {
      expect(Reflect.apply(m[name], undefined, [v, ...args])).toEqual(ref);
      expect(
        m.evaluate(name + '(' + ['v', ...names].join(',') + ')', {
          v,
          ...Object.fromEntries(args.map((a, i) => [names[i], a])),
        })
      ).toEqual(ref);
    }
  });
}
it('keeps the JavaScript sample-range callback contract', () => {
  expect(
    [
      [1, 2, 3],
      [4, 9],
    ]
      .map((v) => v)
      .map(m.ptp as (v: number[]) => number)
  ).toEqual([2, 5]);
});

it('evaluates independent groups, paired and single-sample inference', () => {
  const a = [1, 2, 4, 8],
    b = [3, 5, 4, 9],
    c = [1, 1, 2, 2];
  const scope = { a: m.matrix([a]), b: m.sparse(b.map((v) => [v])), c: m.matrix(c) };
  expect(m.evaluate('fTest(a,b)', scope)).toEqual(m.fTest(a, b));
  expect(m.evaluate('jarqueBera(a)', scope)).toEqual(m.jarqueBera(a));
  expect(m.evaluate('kruskalWallis(a,b,c)', scope)).toEqual(m.kruskalWallis(a, b, c));
  expect(m.evaluate('wilcoxon(a,b)', scope)).toEqual(m.wilcoxon(a, b));
  expect(m.evaluate('wilcoxon(a)', scope)).toEqual(m.wilcoxon(a));
});
