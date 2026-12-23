/**
 * Modal analysis of #1701. The estimates of the frequency-response functions are compared with SciPy
 * (`csd`, `fixtures/signal-vibration-1701/signal-vibration-1701-ref.py`). No free engine fits modes
 * as MATLAB does; the fits are checked with the closed-form receptance
 * `Σ φ_o φ_i / (ω_k² - ω² + 2j ζ_k ω_k ω)` of structures with known modes.
 */
import { describe, expect, it } from 'vitest';
import { modalfit, modalfrf, modalsd } from '../../../src/index.js';
import { Complex } from '@danielsimonjr/mathts-core';
import { expectClose, expectRangeError, expectTypeError, reference } from '../oracle-1701.js';

describe('modalfrf', () => {
  const ref = reference<{
    x: number[][];
    y: number[][];
    fs: number;
    window: number[];
    cases: {
      estimator: 'H1' | 'H2' | 'Hv';
      sensor: 'acc' | 'vel' | 'dis';
      single: boolean;
      hann: boolean;
      overlap: number;
      frf: number[][][][];
      coherence: number[][];
    }[];
  }>('vibration', 'modalfrf');

  it('estimates of SciPy', () => {
    for (const c of ref.cases) {
      const force = c.single ? ref.x.map((r) => r[0]) : ref.x;
      const got = modalfrf(force, ref.y, ref.fs, c.hann ? ref.window : 128, {
        estimator: c.estimator,
        sensor: c.sensor,
        overlap: c.overlap,
      });
      const start = c.sensor === 'dis' ? 0 : 1;
      expectClose(
        got.frf.slice(start).map((o) => o.map((i) => i.map((v) => [v.re, v.im]))),
        c.frf,
        1e-9
      );
      expectClose(got.coherence, c.coherence, 1e-10);
      expect(got.frequencies[1]).toBe(200 / 128);
      if (start === 1) expect(got.frf[0][0][0].re).toBeNaN();
    }
  });

  it('rejects wrong arguments', () => {
    const [x, y] = [ref.x.map((r) => r[0]), ref.y];
    expectRangeError(modalfrf, x, y, 200, 1000);
    expectRangeError(modalfrf, x, y.slice(1), 200, 128);
    expectRangeError(modalfrf, x, y, 200, 128, { estimator: 'H2' });
    expectRangeError(modalfrf, ref.x, y, 200, 128, { estimator: 'Hv' });
    expectRangeError(modalfrf, ref.x, y, 200, 512);
    expectRangeError(modalfrf, x, y, 200, 128, { overlap: 128 });
    expectTypeError(modalfrf, 'x', y, 200, 128);
  });
});

const modes = [
  { f: 21, z: 0.015, shape: [1, 0.6, -0.4] },
  { f: 48, z: 0.02, shape: [0.8, -1, 0.5] },
  { f: 95, z: 0.01, shape: [0.6, 0.3, 1.2] },
];
const fs = 400;
const frequencies = Array.from({ length: 401 }, (_, k) => k / 2);

/** Receptance in the unit of `1 / (rad/s)²`. */
const structure = frequencies.map((f) => {
  const w = 2 * Math.PI * f;
  return [0, 1, 2].map((o) => [
    modes.reduce(
      (s, m) => {
        const wk = 2 * Math.PI * m.f;
        const den = new Complex(wk * wk - w * w, 2 * m.z * wk * w);
        return s.add(new Complex(m.shape[o] * m.shape[0], 0).divide(den));
      },
      new Complex(0, 0)
    ),
  ]);
});

describe('modalfit', () => {
  it('rational functions find the modes exactly', () => {
    const fit = modalfit(structure, frequencies, fs, 3, { fitMethod: 'lsrf' });
    expectClose(
      fit.frequencies,
      modes.map((m) => m.f),
      1e-10
    );
    expectClose(
      fit.dampingRatios,
      modes.map((m) => m.z),
      1e-9
    );
    modes.forEach((m, k) => {
      const sign = Math.sign(fit.modeShapes[0][k].re);
      m.shape.forEach((v, o) => {
        expect(sign * fit.modeShapes[o][k].re).toBeCloseTo(v, 8);
        expect(fit.modeShapes[o][k].im).toBeCloseTo(0, 8);
      });
    });
    expectClose(
      fit.frf.map((o) => o.map(([v]) => [v.re, v.im])),
      structure.map((o) => o.map(([v]) => [v.re, v.im])),
      1e-9
    );
    // A constant for the modes above the range
    const shifted = structure.map((o) => o.map(([v]) => [v.add(new Complex(1e-5, 0))]));
    const constant = modalfit(shifted, frequencies, fs, 3, {
      fitMethod: 'lsrf',
      feedthrough: true,
    });
    expectClose(
      constant.frequencies,
      modes.map((m) => m.f),
      1e-9
    );
  });

  it('peak picking and complex exponentials are close', () => {
    const peaks = modalfit(structure, frequencies, fs, 3, { fitMethod: 'pp' });
    peaks.frequencies.forEach((f, k) => expect(Math.abs(f / modes[k].f - 1)).toBeLessThan(2e-3));
    peaks.dampingRatios.forEach((z, k) => expect(Math.abs(z / modes[k].z - 1)).toBeLessThan(0.05));
    // The impulse response from a band-limited transform is aliased, so extra modes are needed.
    const exponentials = modalfit(structure, frequencies, fs, 8);
    for (const m of modes) {
      const near = exponentials.frequencies.map((f) => Math.abs(f / m.f - 1));
      expect(Math.min(...near)).toBeLessThan(2e-3);
    }
    // The other modes act as an error of the fit within the range, so the frequency is near only.
    const one = modalfit(
      structure.map((o) => o[1][0]),
      frequencies,
      fs,
      1,
      { fitMethod: 'lsrf', frequencyRange: [40, 56] }
    );
    expect(Math.abs(one.frequencies[0] - 48)).toBeLessThan(0.1);
  });

  it('rejects wrong arguments', () => {
    expectRangeError(modalfit, structure, frequencies.slice(1), fs, 3);
    expectRangeError(modalfit, structure, frequencies, 100, 3);
    expectRangeError(modalfit, structure, frequencies, fs, 0);
    expectRangeError(modalfit, structure, frequencies, fs, 3, { driveIndex: [3, 0] });
    expectTypeError(modalfit, structure, frequencies, fs, 3, { feedthrough: true });
    expectTypeError(modalfit, 'frf', frequencies, fs, 3);
  });
});

describe('modalsd', () => {
  it('the poles of the structure are stable', () => {
    for (const fitMethod of ['lsce', 'lsrf'] as const) {
      const diagram = modalsd(structure, frequencies, fs, { maxModes: 10, fitMethod });
      expect(diagram).toHaveLength(10);
      for (const poles of diagram.slice(6)) {
        for (const m of modes) {
          const pole = poles.find((p) => Math.abs(p.frequency / m.f - 1) < 5e-3);
          expect(pole?.stableFrequency).toBe(true);
        }
      }
      expect(diagram[0].every((p) => !p.stableFrequency)).toBe(true);
    }
    expectRangeError(modalsd, structure, frequencies, fs, { maxModes: 0 });
    expectRangeError(modalsd, structure, frequencies, fs, { criteria: [0.01] });
    expectTypeError(modalsd, 5, frequencies, fs);
  });
});
