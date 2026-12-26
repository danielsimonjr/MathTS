import { describe, expect, it } from 'vitest';
import { fft, ifft, freqz, zpk2tf, typedSignal } from '../src/index.js';

describe('standalone signal initialization', () => {
  it('round trips padded input with the parallel aliases', async () => {
    const x = [1, 0, 2];
    const spectrum = fft(x);
    expect(spectrum.originalLength).toBe(x.length);
    expect(Array.from(spectrum.real)).toEqual([3, -1, 3, -1]);
    const result = await ifft(spectrum);
    expect(Array.from(result.real).slice(0, x.length)).toEqual(x);
  });

  it('uses the arithmetic factories without loading the functions registry', () => {
    const { h } = freqz([1, 1], [1], { worN: [0, Math.PI / 2] });
    expect(h).toMatchObject([
      { re: 2, im: 0 },
      { re: 1, im: -1 },
    ]);
    const [numerator, denominator] = zpk2tf([1], [2], 3);
    expect(numerator.map((x) => x.re)).toEqual([3, -3]);
    expect(denominator.map((x) => x.re)).toEqual([1, -2]);
  });

  it('applies the Hann window without a WASM host', () => {
    const samples = Float64Array.of(1, 1, 1);
    typedSignal.applyWindow(samples, 'hann');
    expect(Array.from(samples)).toEqual([0, 1, 0]);
  });
});
