import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function resultShape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(resultShape);
  if (shim.isComplex(value)) return ['Complex', value.re, value.im];
  if (shim.isBigNumber(value) || oracle.isBigNumber(value)) return ['BigNumber', String(value)];
  return value;
}

it('matches MathJS log10 on exceptional, complex and predictable inputs', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
    [
      shim.create(shim.all, { predictable: true }),
      oracle.create(oracle.all, { predictable: true }),
    ],
  ] as const) {
    const actual = candidate.log10 as (x: unknown) => unknown;
    const expected = reference.log10 as (x: unknown) => unknown;
    for (const value of [NaN, Infinity, -Infinity, -0, -1, 100]) {
      expect(resultShape(actual(value))).toEqual(resultShape(expected(value)));
    }
    for (const [re, im] of [
      [0, 0],
      [-1, -0],
      [3, 4],
      [NaN, 0],
      [1, Infinity],
      [1e300, 1e300],
      [1e-300, 1e-300],
    ]) {
      expect(resultShape(actual(candidate.complex(re, im)))).toEqual(
        resultShape(expected(reference.complex(re, im)))
      );
    }
    for (const value of ['NaN', '-Infinity', '-2', '100']) {
      expect(resultShape(actual(candidate.bignumber(value)))).toEqual(
        resultShape(expected(reference.bignumber(value)))
      );
    }
    expect(resultShape(actual([NaN, -Infinity, -1]))).toEqual(
      resultShape(expected([NaN, -Infinity, -1]))
    );
  }
});

it('uses the same complex log10 dispatch in a selected dependency bundle', () => {
  const candidate = shim.create(shim.log10Dependencies);
  const reference = oracle.create(oracle.log10Dependencies);
  expect(resultShape(candidate.log10(NaN))).toEqual(resultShape(reference.log10(NaN)));
  expect(resultShape(candidate.log10(new candidate.Complex(0, 0)))).toEqual(
    resultShape(reference.log10(oracle.complex(0, 0)))
  );
});
