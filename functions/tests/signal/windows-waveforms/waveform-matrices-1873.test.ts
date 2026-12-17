import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../src/index.js';

const samples = [0, 0.25, 0.5, 1];
const calls = [
  ['chirp', [1, 1, 4, { method: 'quadratic' }]],
  ['squareWave', [0.4]],
  ['sawtooth', [0.5]],
  ['gaussPulse', [2]],
  ['sweepPoly', [[2, 1], 0.25]],
  ['unwrapPhase', []],
  ['lowpassFilter', [0.2, 3]],
  ['highpassFilter', [0.2, 3]],
  ['bandpassFilter', [0.1, 0.3, 3]],
  ['resample', [6]],
] as const;

describe('native waveform matrix vectors', () => {
  for (const [name, options] of calls) {
    it(name + ' preserves vector shape and storage in direct and expression calls', () => {
      const data = name === 'unwrapPhase' ? [0, 5, 8, 3] : samples;
      const expected = Reflect.apply(math[name], undefined, [data, ...options]) as number[];
      const column = data.map((x) => [x]);
      const inputs = [
        [math.matrix(data), expected],
        [math.sparse([data]), [expected]],
        [DenseMatrix.fromArray(column), expected.map((x) => [x])],
        [SparseMatrix.fromDense(DenseMatrix.fromArray([data])), [expected]],
      ] as const;
      for (const [input, values] of inputs) {
        const args = [input, ...options];
        const names = args.map((_, index) => 'a' + index);
        const scope = Object.fromEntries(names.map((key, i) => [key, args[i]]));
        for (const result of [
          Reflect.apply(math[name], undefined, args),
          math.evaluate(name + '(' + names.join(',') + ')', scope),
        ]) {
          expect(result).toBeInstanceOf(input.constructor);
          expect(result.toArray()).toEqual(values);
        }
      }
    });
  }

  it('computes the group delay from matrix numerator, denominator and frequency vectors', () => {
    const b = DenseMatrix.fromArray([[0, 0, 1]]);
    const a = math.sparse([[1]]);
    const w = math.matrix([[0], [0.5], [1]]);
    const result = math.groupDelay(b, a, w);
    expect(result.w).toEqual([0, 0.5, 1]);
    expect(result.delay).toHaveLength(3);
    for (const value of result.delay) expect(value).toBeCloseTo(2, 12);
    expect(math.evaluate('groupDelay(b, a, w)', { b, a, w })).toEqual(result);
    expect(math.groupDelay(b, a)).toEqual(math.groupDelay([0, 0, 1], [1]));
  });

  it('reads polynomial coefficients from a matrix independently of the time grid', () => {
    const coefficients = DenseMatrix.fromArray([[1], [2]]);
    expect(math.sweepPoly(samples, coefficients)).toEqual(math.sweepPoly(samples, [1, 2]));
    expect(() => math.sweepPoly(samples, DenseMatrix.zeros(2, 2))).toThrow(/expected a vector/);
  });
});

const signal = [1, 2, 1, 0, -1, 2, 0, 1];
const spectralCalls = [
  ['spectrogram', [{ windowSize: 4 }]],
  ['periodogram', [{ nfft: 8 }]],
  ['welchPSD', [{ frameLength: 4 }]],
  ['bartlettPSD', [{ frameLength: 4 }]],
  ['multiTaperPSD', [{ nfft: 8, K: 2 }]],
  ['goertzel', [1, 8]],
  ['chirpZTransform', [4]],
] as const;

describe('signal analysis on native sample vectors', () => {
  for (const [name, params] of spectralCalls) {
    it(name + ' returns the Array calculation for matrix sample data', () => {
      const expected = Reflect.apply(math[name], undefined, [signal, ...params]);
      const input = SparseMatrix.fromDense(DenseMatrix.fromArray(signal.map((x) => [x])));
      const args = [input, ...params];
      const names = args.map((_, i) => 'p' + i);
      const scope = Object.fromEntries(names.map((key, i) => [key, args[i]]));
      expect(Reflect.apply(math[name], undefined, args)).toEqual(expected);
      const fromExpression = math.evaluate(name + '(' + names.join(',') + ')', scope);
      if (name === 'chirpZTransform') {
        const spectrum = expected as { re: Float64Array; im: Float64Array };
        expect(fromExpression).toEqual({
          re: Array.from(spectrum.re),
          im: Array.from(spectrum.im),
        });
      } else {
        expect(fromExpression).toEqual(expected);
      }
    });
  }

  it('integrates forward and inverse Fourier transforms over matrix sampling grids', () => {
    const times = [0, 0.25, 0.5, 1];
    const grid = DenseMatrix.fromArray([times]);
    const f = (t: number) => t * t;
    const g = (w: number) => ({ re: w * w, im: Math.sin(w) });
    expect(math.fourier(f, grid, 1)).toEqual(math.fourier(f, times, 1));
    expect(math.evaluate('fourier(f, grid, 1)', { f, grid })).toEqual(math.fourier(f, times, 1));
    expect(math.invFourier(g, grid, 0.5)).toEqual(math.invFourier(g, times, 0.5));
    expect(math.evaluate('invFourier(g, grid, 0.5)', { g, grid })).toEqual(
      math.invFourier(g, times, 0.5)
    );
  });
});
