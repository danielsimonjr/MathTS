import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
const samples = Array.from({ length: 24 }, (_, i) => Math.sin(i / 4));
it('preserves sample storage independently of coefficient storage', () => {
  const b = [0.5, 0.5],
    a = [1],
    x = m.sparse(samples.map((v) => [v]));
  for (const name of ['lfilter', 'filtfilt'] as const) {
    const expected = m[name](b, a, samples);
    expect(m[name](m.matrix([b]), m.sparse([[1]]), samples)).toEqual(expected);
    expect(m.evaluate(name + '(b,a,x)', { b: m.matrix([b]), a: m.matrix(a), x })).toEqual(
      m.sparse(expected.map((v) => [v]))
    );
  }
  expect(m.evaluate('lfilterZi(b,a)', { b: m.matrix([b]), a: m.matrix(a) })).toEqual(
    m.matrix([m.lfilterZi(b, a)])
  );
});
it('smooths, deconvolves, transforms coefficients and computes spectra', () => {
  const x = m.matrix([samples]);
  expect(m.evaluate('savgol(x,5,2)', { x })).toEqual(m.matrix([m.savgol(samples, 5, 2)]));
  expect(m.evaluate('wiener(x)', { x })).toEqual(m.matrix([m.wiener(samples)]));
  const b = [1, 1],
    a = [1, 2];
  expect(m.evaluate('deconvolve(x,b)', { x, b: m.matrix(b) })).toEqual(m.deconvolve(samples, b));
  expect(m.evaluate('bilinear(b,a,2)', { b: m.matrix([b]), a: m.sparse([[1], [2]]) })).toEqual(
    m.bilinear(b, a, 2)
  );
  expect(m.evaluate('fftn(x)', { x: m.matrix([1, 2, 3, 4]) })).toEqual(m.fftn([1, 2, 3, 4]));
});
