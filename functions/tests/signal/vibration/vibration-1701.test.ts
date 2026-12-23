/**
 * Fatigue, shock and rotating-machinery functions of #1701 and #1702 against the packages rainflow
 * and pyyeti, SciPy and dense linear algebra in NumPy
 * (`fixtures/signal-vibration-1701/signal-vibration-1701-ref.py`).
 *
 * Order maps and speed tracks have no free engine; they are checked with signals whose speed and
 * amplitudes are known.
 */
import { describe, expect, it } from 'vitest';
import {
  envspectrum,
  orderspectrum,
  ordertrack,
  orderwaveform,
  rainflow,
  rpmfreqmap,
  rpmordermap,
  rpmtrack,
  srs,
  tachorpm,
  tsa,
  type SrsOptions,
} from '../../../src/index.js';
import { expectClose, expectRangeError, expectTypeError, reference } from '../oracle-1701.js';

describe('rainflow', () => {
  it('counts the cycles of ASTM E 1049', () => {
    const cases = reference<
      {
        x: number[];
        cycles: { range: number; mean: number; count: number; start: number; end: number }[];
      }[]
    >('vibration', 'rainflow');
    for (const { x, cycles } of cases) {
      const got = rainflow(x);
      expect(got.map((c) => [c.count, c.start, c.end])).toEqual(
        cycles.map((c) => [c.count, c.start, c.end])
      );
      expectClose(
        got.map((c) => [c.range, c.mean]),
        cycles.map((c) => [c.range, c.mean])
      );
    }
    const load = cases[0].x;
    expect(rainflow(load, { extrema: true })).toEqual(rainflow(load));
    expect(rainflow([5])).toEqual([]);
    expectRangeError(rainflow, []);
    expectRangeError(rainflow, [1, Number.NaN]);
    expectTypeError(rainflow, 'x');
    expectTypeError(rainflow, [1, 2], { extrema: 1 });
  });
});

describe('srs', () => {
  const ref = reference<{
    x: number[];
    fs: number;
    f: number[];
    cases: (Required<SrsOptions> & { y: number[] })[];
  }>('vibration', 'srs');

  it('peak responses of pyyeti', () => {
    for (const { y, ...options } of ref.cases) {
      // pyyeti gives the magnitude of the smallest value, not the value.
      const sign = options.peak === 'negative' ? -1 : 1;
      expectClose(
        srs(ref.x, ref.fs, ref.f, options),
        y.map((v) => sign * v),
        1e-9
      );
    }
    // The default damping ratio is 0.05.
    expectClose(srs(ref.x, ref.fs, ref.f), ref.cases[0].y, 1e-9);
  });

  it('a step excites an undamped oscillator to twice its height', () => {
    const step = new Array<number>(4000).fill(1);
    expect(srs(step, 1000, [10], { damping: 0 })[0]).toBeCloseTo(2, 2);
    expectRangeError(srs, step, 1000, [0]);
    expectRangeError(srs, step, 1000, [10], { damping: 1 });
    expectRangeError(srs, step, -1, [10]);
    expectRangeError(srs, step, 1000, [10], { response: 'jerk' });
    expectTypeError(srs, step, 1000, 'f');
  });
});

describe('tsa', () => {
  const ref = reference<
    Record<'x' | 'tp' | 'linear' | 'spline' | 'pchip' | 'two', number[]> & { rpm: number }
  >('vibration', 'tsa');

  it('averages with each interpolation', () => {
    for (const method of ['linear', 'spline', 'pchip'] as const) {
      const got = tsa(ref.x, 100, ref.tp, { method });
      expectClose(got.average, ref[method], 1e-11);
      expect(got.segments).toBe(6);
      expectClose(got.rpm, ref.rpm);
      expectClose(got.t[1], 60 / ref.rpm / got.t.length);
    }
    const two = tsa(ref.x, 100, ref.tp, {
      pulsesPerRotation: 2,
      numRotations: 2,
      resampleFactor: 2,
    });
    expectClose(two.average, ref.two, 1e-11);
    expect(two.phase[two.phase.length - 1]).toBeLessThan(2);
  });

  it('the Fourier average of whole periods is the plain mean', () => {
    const x = ref.x.slice(0, 201);
    const got = tsa(x, 100, 0.4, { method: 'fft' });
    const mean = Array.from({ length: 40 }, (_, i) =>
      [0, 1, 2, 3, 4].reduce((s, k) => s + x[40 * k + i] / 5, 0)
    );
    expectClose(got.average, mean);
    expectClose(tsa(x, 100, 0.4).average, mean, 1e-11);
    expectRangeError(tsa, x, 100, [0.5]);
    expectRangeError(tsa, x, 100, [0.5, 0.2]);
    expectRangeError(tsa, x, 100, 0.4, { pulsesPerRotation: 0 });
    expectTypeError(tsa, x, 100, 'tp');
  });
});

describe('envspectrum', () => {
  const ref = reference<
    Record<'x' | 'envelope' | 'spectrum' | 'demod' | 'demodSpectrum', number[]>
  >('vibration', 'envspectrum');

  it('envelopes and their spectra', () => {
    const got = envspectrum(ref.x, 1000);
    expectClose(got.envelope, ref.envelope, 1e-11);
    expectClose(got.spectrum.slice(1), ref.spectrum.slice(1), 1e-11);
    const demod = envspectrum(ref.x, 1000, { method: 'demod', band: [240, 360], filterOrder: 40 });
    expectClose(demod.envelope, ref.demod, 1e-11);
    expectClose(demod.spectrum.slice(1), ref.demodSpectrum.slice(1), 1e-11);
    // The modulation has the amplitude 0.6 at 20 Hz.
    const peak = got.spectrum.indexOf(Math.max(...got.spectrum));
    expect(got.frequencies[peak]).toBe(20);
    expect(Math.abs(got.spectrum[peak] - 0.6)).toBeLessThan(0.05);
    expectRangeError(envspectrum, ref.x, 1000, { band: [250, 600] });
    expectRangeError(envspectrum, ref.x, 1000, { filterOrder: 51 });
    expectRangeError(envspectrum, ref.x, 1000, { method: 'square' });
    expectTypeError(envspectrum, 'x', 1000);
  });
});

describe('orderwaveform', () => {
  const ref = reference<{
    x: number[];
    rpm: number[];
    fs: number;
    cases: {
      orders: number[];
      bandwidth: number;
      filterOrder: 1 | 2;
      decouple: boolean;
      y: number[][];
    }[];
  }>('vibration', 'orderwaveform');

  it('solves the least-squares problem of Vold and Kalman', () => {
    for (const { orders, bandwidth, filterOrder, decouple, y } of ref.cases) {
      const options = { bandwidth, filterOrder, decouple };
      // With two poles the condition number of the system is about 1e6.
      expectClose(orderwaveform(ref.x, ref.fs, ref.rpm, orders, options), y, 1e-8);
    }
    expectRangeError(orderwaveform, ref.x, 200, ref.rpm, [0]);
    expectRangeError(orderwaveform, ref.x, 200, ref.rpm, [1, 1]);
    expectRangeError(orderwaveform, ref.x, 200, ref.rpm.slice(1), [1]);
    expectRangeError(orderwaveform, ref.x, 200, ref.rpm, [1], { bandwidth: 100 });
    expectRangeError(orderwaveform, ref.x, 200, 0, [1]);
    expectTypeError(orderwaveform, ref.x, 200, ref.rpm, [1], { decouple: 1 });
  });
});

describe('tachorpm', () => {
  const ref = reference<Record<'x' | 'tp' | 'linear' | 'smooth', number[]>>(
    'vibration',
    'tachorpm'
  );
  const every = (v: number[]): number[] => v.filter((_, i) => i % 25 === 0);

  it('speeds from the pulses', () => {
    const linear = tachorpm(ref.x, 1000, { fitType: 'linear' });
    expectClose(linear.tp, ref.tp, 1e-12);
    // A pulse interval of 0.05 s is a difference of times up to 3 s.
    expectClose(every(linear.rpm), ref.linear, 1e-11);
    const smooth = tachorpm(ref.x, 1000, { fitPoints: 8 });
    expectClose(every(smooth.rpm), ref.smooth, 1e-9);
    const slow = tachorpm(ref.x, 1000, { fitType: 'linear', outputFs: 40, pulsesPerRev: 2 });
    expectClose(
      slow.rpm,
      ref.linear.map((v) => v / 2),
      1e-11
    );
    expect(slow.t[1]).toBe(0.025);
    expectRangeError(tachorpm, [0, 0, 1, 1, 1], 1000);
    expectRangeError(tachorpm, ref.x, 1000, { fitPoints: 1 });
    expectRangeError(tachorpm, ref.x, 0);
    expectTypeError(tachorpm, 'x', 1000);
  });
});

describe('rpmfreqmap', () => {
  const ref = reference<{
    x: number[];
    rpm: number[];
    cases: {
      window: 'hann' | 'flattop';
      resolution: number;
      map: number[][];
      frequencies: number[];
      time: number[];
      rpm: number[];
    }[];
  }>('vibration', 'rpmfreqmap');

  it('is the spectrogram of SciPy', () => {
    for (const { window, resolution, map, frequencies, time, rpm } of ref.cases) {
      const got = rpmfreqmap(ref.x, 400, ref.rpm, { window, resolution });
      expectClose(got.map, map, 1e-11);
      expectClose(got.frequencies, frequencies);
      expectClose(got.time, time);
      expectClose(got.rpm, rpm);
      expect(got.resolution).toBeLessThan(resolution * 1.01);
      const peak = rpmfreqmap(ref.x, 400, ref.rpm, { window, resolution, amplitude: 'peak' });
      expectClose(peak.map[3][1], Math.SQRT2 * map[3][1], 1e-11);
      const db = rpmfreqmap(ref.x, 400, ref.rpm, {
        window,
        resolution,
        amplitude: 'power',
        scale: 'dB',
      });
      expectClose(db.map[3][1], 20 * Math.log10(map[3][1]), 1e-11);
    }
  });

  it('at a constant speed the order map is the frequency map', () => {
    const orders = rpmordermap(ref.x, 400, 1200, { resolution: 0.5 });
    const plain = rpmfreqmap(ref.x, 400, 1200, { resolution: 10, window: 'flattop' });
    // The angle of the shaft at a sample is a sum with rounding errors.
    expectClose(orders.map, plain.map, 1e-9);
    expectClose(
      orders.orders,
      plain.frequencies.map((f) => f / 20)
    );
    expectRangeError(rpmfreqmap, ref.x, 400, 1200, { resolution: 0.1 });
    expectRangeError(rpmfreqmap, ref.x, 400, 1200, { overlapPercent: 100 });
    expectRangeError(rpmfreqmap, ref.x, 400, -5);
    expectRangeError(rpmordermap, ref.x, 400, [1, 2]);
    expectTypeError(rpmordermap, ref.x, 400, 'rpm');
  });
});

describe('a machine that runs up', () => {
  const fs = 1000;
  const n = 6000;
  const rpm = Array.from({ length: n }, (_, i) => 1200 + (1800 * i) / n);
  let turn = 0;
  const angle = rpm.map(
    (v, i) => (turn += i === 0 ? 0 : (2 * Math.PI * (v + rpm[i - 1])) / (120 * fs))
  );
  const x = angle.map((a) => 2 * Math.cos(a) + 0.8 * Math.cos(3 * a + 1));

  it('order spectrum', () => {
    const { spectrum, orders } = orderspectrum(x, fs, rpm, { amplitude: 'peak' });
    for (const [order, size] of [
      [1, 2],
      [3, 0.8],
    ]) {
      const near = spectrum.filter((_, i) => Math.abs(orders[i] - order) < 0.2);
      // The flat-top window has a loss below 0.01 dB; the band-limited interpolation adds less.
      expect(Math.abs(Math.max(...near) / size - 1)).toBeLessThan(2e-3);
    }
    const between = spectrum.filter((_, i) => Math.abs(orders[i] - 2) < 0.4);
    expect(Math.max(...between)).toBeLessThan(5e-3);
    const map = rpmordermap(x, fs, rpm, { amplitude: 'peak' });
    expect(map.rpm[0]).toBeGreaterThan(1200);
    map.time.forEach((t, i) => expect(map.rpm[i]).toBeCloseTo(1200 + 300 * t, 6));
  });

  it('order tracks', () => {
    const track = ordertrack(x, fs, rpm, [1, 3], { amplitude: 'peak' });
    track.magnitude[0].forEach((v) => expect(Math.abs(v - 2)).toBeLessThan(0.01));
    track.magnitude[1].forEach((v) => expect(Math.abs(v - 0.8)).toBeLessThan(0.01));
    const kalman = ordertrack(x, fs, rpm, [1, 3], {
      method: 'vold-kalman',
      amplitude: 'peak',
      filter: { bandwidth: 5, decouple: true },
    });
    kalman.magnitude[0].slice(200, -200).forEach((v) => expect(Math.abs(v - 2)).toBeLessThan(0.02));
    kalman.magnitude[1]
      .slice(200, -200)
      .forEach((v) => expect(Math.abs(v - 0.8)).toBeLessThan(0.02));
    expect(kalman.time[1]).toBe(0.001);
    expectRangeError(ordertrack, x, fs, rpm, [1000]);
    expectTypeError(ordertrack, x, fs, rpm, [1], { filter: { bandwidth: 5 } });
    expectTypeError(ordertrack, x, fs, rpm, [1], { method: 'vold-kalman', resolution: 1 });
  });

  it('rpmtrack', () => {
    const track = rpmtrack(x, fs, 1, [[1, 25]]);
    // The speed is constant before the centre of the first segment and after that of the last one.
    track.rpm.slice(300, -300).forEach((v, i) => {
      expect(Math.abs(v - rpm[i + 300])).toBeLessThan(5);
    });
    const third = rpmtrack(x, fs, 3, [
      [1, 75],
      [5, 135],
    ]);
    third.rpm.slice(300, -300).forEach((v, i) => {
      expect(Math.abs(v - rpm[i + 300])).toBeLessThan(5);
    });
    expect(third.t[1000]).toBe(1);
    expectRangeError(rpmtrack, x, fs, 1, []);
    expectRangeError(rpmtrack, x, fs, 1, [[10, 25]]);
    expectRangeError(rpmtrack, x, fs, 0, [[1, 25]]);
    expectTypeError(rpmtrack, x, fs, 1, 'p');
  });
});
