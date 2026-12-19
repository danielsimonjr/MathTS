import { invokeRuntime } from '../../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, istft, matrix, stft } from '../../../src/index.js';

it('reconstructs a signal from matrices of real and imaginary frame coefficients', () => {
  const samples = [1, -2, 3, -4, 5, -6];
  const opts = { window: 'rectangular', nperseg: 4, noverlap: 2 };
  const frames = stft(samples, opts);
  const re = DenseMatrix.fromArray(frames.re),
    im = SparseMatrix.fromDense(DenseMatrix.fromArray(frames.im));
  for (const spec of [
    { re, im },
    { re: matrix(frames.re), im: matrix(frames.im) },
  ]) {
    const direct = istft(spec, opts);
    const result = invokeRuntime(evaluate, 'istft(spec, opts)', { spec, opts }) as number[];
    expect(result).toEqual(direct);
    expect(direct).toHaveLength(samples.length);
    direct.forEach((v, i) => expect(v).toBeCloseTo(samples[i], 10));
  }
  expect(() => istft({ re, im: DenseMatrix.zeros(1, 4) }, opts)).toThrow(/frame counts/);
  expect(() => istft({ re, im: DenseMatrix.zeros(2, 3) }, opts)).toThrow(/same width/);
});
