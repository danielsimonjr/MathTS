/** #1622: `cumulantGeneratingFunction` against mpmath (`cgf-1622-ref.py`). */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as statistics from '../../src/index.js';
import type { Distribution } from '../../src/index.js';

const { cumulantGeneratingFunction, mixtureDist, normalDist, withLocScale } = statistics;

const ref = JSON.parse(readFileSync(new URL('./cgf-1622-ref.json', import.meta.url), 'utf8')) as {
  cases: Array<{ dist: string; args: number[]; t: number[]; values: number[] }>;
  large: Array<[string, number[], number, number]>;
  mixture: Array<[number, number]>;
  shifted: Array<[number, number]>;
};

const build = (name: string, args: number[]): Distribution =>
  (Reflect.get(statistics, name) as (...a: number[]) => Distribution)(...args);

function expectClose(actual: number, expected: number, tolerance = 1e-12): void {
  const size = Math.max(Math.abs(expected), 1e-3);
  expect(Math.abs(actual - expected) / size).toBeLessThan(tolerance);
}

describe('#1622 cumulantGeneratingFunction', () => {
  for (const { dist, args, t, values } of ref.cases) {
    it(`${dist}(${args.join(', ')})`, () => {
      const law = build(dist, args);
      t.forEach((at, i) => expectClose(cumulantGeneratingFunction(law, at), values[i]));
      expect(cumulantGeneratingFunction(law, 0)).toBeCloseTo(0, 15);
      expect(cumulantGeneratingFunction(law, NaN)).toBeNaN();
    });
  }

  it('stays finite where the moment generating function overflows', () => {
    for (const [dist, args, t, value] of ref.large) {
      expect(build(dist, args).mgf(t)).toBe(Infinity);
      expectClose(cumulantGeneratingFunction(build(dist, args), t), value);
    }
  });

  it('covers mixtures and shifted, scaled laws', () => {
    const mixture = mixtureDist([normalDist(-1, 1), normalDist(2, 3)], [0.25, 0.75]);
    for (const [t, value] of ref.mixture)
      expectClose(cumulantGeneratingFunction(mixture, t), value);
    const shifted = withLocScale(normalDist(1, 2), 5, 3);
    for (const [t, value] of ref.shifted)
      expectClose(cumulantGeneratingFunction(shifted, t), value);
  });

  it('is Infinity where the expectation diverges', () => {
    expect(cumulantGeneratingFunction(build('chiSquaredDist', [4]), 0.5)).toBe(Infinity);
    expect(cumulantGeneratingFunction(build('exponentialDist', [2]), 3)).toBe(Infinity);
    expect(cumulantGeneratingFunction(build('negativeBinomialDist', [2, 0.5]), 1)).toBe(Infinity);
    expect(cumulantGeneratingFunction(build('invGaussDist', [1, 1]), 0.75)).toBe(Infinity);
  });

  it('checks its arguments', () => {
    expect(() => Reflect.apply(cumulantGeneratingFunction, undefined, [3, 1])).toThrow(TypeError);
    expect(() => Reflect.apply(cumulantGeneratingFunction, undefined, [normalDist(), '1'])).toThrow(
      TypeError
    );
  });
});
