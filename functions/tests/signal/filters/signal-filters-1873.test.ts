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

it('filtfilt accepts an explicit padlen from 0 to n - 1 (#2676)', () => {
  const x = Array.from({ length: 8 }, (_, i) => i);
  const b = [0.5, 0.5],
    a = [1];
  // scipy.signal.filtfilt([0.5, 0.5], [1], arange(8), padlen=...)
  expect(m.filtfilt(b, a, x, { padlen: 0 }).map((v) => +v.toFixed(8))).toEqual([
    0.25, 1, 2, 3, 4, 5, 6, 6.5,
  ]);
  m.filtfilt(b, a, x, { padlen: 7 }).forEach((v, i) => expect(v).toBeCloseTo(i, 10));
  expect(m.filtfilt(b, a, x, { padlen: 6 })).toHaveLength(8);
  // omitted padlen keeps the default 3 * max(len a, len b)
  const long = Array.from({ length: 24 }, (_, i) => Math.sin(i / 4));
  expect(m.filtfilt(b, a, long, {})).toEqual(m.filtfilt(b, a, long));
});

it('filtfilt matches scipy on a short signal with an explicit padlen (#2676)', () => {
  const { b, a } = m.butter(4, 0.4);
  const x = Array.from({ length: 8 }, (_, i) => i);
  const p7 = [
    -0.00796983, 1.00349981, 2.00177667, 2.99206119, 3.99623376, 5.01788543, 6.02386443, 6.98194163,
  ];
  m.filtfilt(b, a, x, { padlen: 7 }).forEach((v, i) => expect(v).toBeCloseTo(p7[i], 7));
  const p0 = [
    0.20846806, 0.85848346, 1.89430499, 3.12750423, 4.22938715, 4.91623597, 5.17627361, 5.22048715,
  ];
  m.filtfilt(b, a, x, { padlen: 0 }).forEach((v, i) => expect(v).toBeCloseTo(p0[i], 7));
});

it('filtfilt rejects an invalid padlen (#2676)', () => {
  const x = Array.from({ length: 8 }, (_, i) => i);
  const b = [0.5, 0.5],
    a = [1];
  expect(() => m.filtfilt(b, a, x, { padlen: 8 })).toThrow(/padlen/);
  expect(() => m.filtfilt(b, a, x, { padlen: -1 })).toThrow(/padlen/);
  expect(() => m.filtfilt(b, a, x, { padlen: 2.5 })).toThrow(/padlen/);
  const butter = m.butter(4, 0.4);
  expect(() => m.filtfilt(butter.b, butter.a, x)).toThrow(
    'filtfilt: signal length 8 must exceed padlen 15'
  );
});
