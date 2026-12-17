import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';

const signal = [0, 1, 0, 3, 0, 2, 0, 1, 0],
  x = m.sparse(signal.map((v) => [v])),
  y = DenseMatrix.fromArray([signal]);
it('keeps peak indices and widths in matrix sample storage and orientation', () => {
  const opts = { height: 1.5 };
  expect(m.findPeaks(x, opts).toArray()).toEqual([[3], [5]]);
  expect(m.evaluate('findPeaks(x,opts)', { x, opts })).toEqual(m.findPeaks(x, opts));
  const peaks = m.matrix([[3, 5]]);
  expect(m.peakWidths(x, peaks).toArray()).toEqual([[1], [1]]);
  expect(m.evaluate('peakWidths(x,p,0.5)', { x, p: peaks })).toEqual(m.peakWidths(x, peaks));
  expect(() => m.peakWidths(x, m.matrix([9]))).toThrow(/valid index/);
  expect(m.decimate(y, 1).toArray()).toEqual([signal]);
  const result: unknown = m.evaluate('decimate(y,1)', { y });
  expect(result).toBeInstanceOf(DenseMatrix);
  expect((result as DenseMatrix).toArray()).toEqual([signal]);
});
it('returns matching spectral records for mixed row and column signals', () => {
  const opts = { nperseg: 4 };
  for (const name of ['coherence', 'csd'] as const) {
    const expected = m[name](signal, signal, opts);
    expect(m[name](x, y, opts)).toEqual(expected);
    expect(m.evaluate(name + '(x,y,opts)', { x, y, opts })).toEqual(expected);
  }
  const frames = m.stft(signal, opts);
  expect(m.stft(x, opts)).toEqual(frames);
  expect(m.evaluate('istft(stft(x,opts),opts)', { x, opts })).toEqual(m.istft(frames, opts));
});
it('reconstructs sparse multilevel wavelet coefficients with their original orientation', () => {
  const samples = [1, 4, 2, 7, 3, 8, 5, 1],
    x = m.sparse(samples.map((v) => [v]));
  const bands = m.wavedec(x, 'haar', 2);
  expect(bands.map((band) => band.toArray().length)).toEqual([2, 2, 4]);
  const reconstructed = m.waverec(bands, 'haar');
  (reconstructed.toArray() as number[][]).forEach(([v], i) =>
    expect(v).toBeCloseTo(samples[i], 12)
  );
  const roundtrip: unknown = m.evaluate('waverec(wavedec(x,"haar",2),"haar")', { x });
  expect(roundtrip).toEqual(reconstructed);
  const { approx, detail } = m.dwt(x);
  expect(m.idwt(approx, detail)).toEqual(m.waverec([approx, detail]));
});
it('continuous wavelet rows correspond to scales including an empty scale axis', () => {
  const scales = m.matrix([[1, 2]]);
  const r = m.cwt(y, scales);
  expect(r.toArray()).toEqual(m.cwt(signal, [1, 2]));
  expect(m.cwt(y, []).toArray()).toEqual([]);
  expect(m.evaluate('cwt(y,s)', { y, s: scales })).toBeInstanceOf(DenseMatrix);
});
