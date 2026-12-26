/**
 * Differential tests of rows 1 find_peaks, 17 decimate, 18 detrend, 45 peak_prominences,
 * 66 resample and 67 resample_poly of #1698, and rows 3 argrelextrema, 4 argrelmax, 5 argrelmin,
 * 13 find_peaks_cwt and 24 refinepeaks of #1699. The oracle is SciPy. `refinepeaks` has no engine:
 * QLS is compared with the vertex of `numpy.polyfit`, NLS with samples of a lobe of known centre.
 */
import { detrend } from '@danielsimonjr/mathts-statistics/kernels';
import { describe, it, expect } from 'vitest';
import {
  argrelextrema,
  argrelmax,
  argrelmin,
  decimate,
  findPeaks,
  findPeaksCwt,
  peakProminences,
  refinepeaks,
  resample,
  resamplePoly,
  type PeakProperties,
  type ResamplePolyOptions,
} from '../../src/public.js';
import {
  callRaw,
  expectClose,
  expectRangeError,
  expectTypeError,
  spectralReference,
} from './oracle-1698.js';

interface PeakCase {
  peaks: number[];
  props: Record<string, number[]>;
}
interface Bases {
  p: number[];
  l: number[];
  r: number[];
}
interface PeakReference extends Record<
  'plain' | 'all' | 'ranges' | 'distance' | 'plateau',
  PeakCase
> {
  input: number[];
  prominences: Bases;
  prominences15: Bases;
  argrelmax: number[][];
  argrelmin: number[][];
  argrelextrema: number[][];
  grid: number[][];
  gridMax: [number[], number[]][];
  bumps: number[];
  cwt: number[][];
}

const { x } = spectralReference<{ x: number[] }>('signals');
const ref = spectralReference<PeakReference>('peaks');

const SCIPY_NAMES: Record<string, keyof PeakProperties> = {
  plateau_sizes: 'plateauSizes',
  left_edges: 'leftEdges',
  right_edges: 'rightEdges',
  peak_heights: 'peakHeights',
  left_thresholds: 'leftThresholds',
  right_thresholds: 'rightThresholds',
  prominences: 'prominences',
  left_bases: 'leftBases',
  right_bases: 'rightBases',
  widths: 'widths',
  width_heights: 'widthHeights',
  left_ips: 'leftIps',
  right_ips: 'rightIps',
};

describe('findPeaks conditions and properties (row 1)', () => {
  const expectCase = (options: object, expected: PeakCase): void => {
    const { peaks, properties } = findPeaks(ref.input, { ...options, properties: true });
    expect(peaks).toEqual(expected.peaks);
    expect(Object.keys(properties).sort()).toEqual(
      Object.keys(expected.props)
        .map((k) => SCIPY_NAMES[k])
        .sort()
    );
    for (const [name, values] of Object.entries(expected.props)) {
      expectClose(properties[SCIPY_NAMES[name]], values);
    }
    expect(findPeaks(ref.input, options)).toEqual(expected.peaks);
  };

  it('matches scipy.signal.find_peaks', () => {
    expect(ref.plain.peaks.length).toBeGreaterThan(20);
    expectCase({}, ref.plain);
    expectCase(
      { height: 0.2, threshold: 0, distance: 3, prominence: 0.4, width: 1, plateauSize: 1 },
      ref.all
    );
    expectCase(
      { height: [0, 1.5], prominence: [0.3, 2], wlen: 25, width: [null, 4], relHeight: 0.7 },
      ref.ranges
    );
    expectCase({ distance: 7 }, ref.distance);
    expectCase({ plateauSize: 2 }, ref.plateau);
  });

  it('rejects wrong conditions', () => {
    expectTypeError(findPeaks, ref.input, { widths: 2 });
    expectTypeError(findPeaks, ref.input, { height: 'a' });
    expectRangeError(findPeaks, ref.input, { distance: 0.5 });
    expectRangeError(findPeaks, ref.input, { prominence: 1, wlen: 1 });
    expectRangeError(findPeaks, ref.input, { width: 1, relHeight: -1 });
  });
});

describe('peakProminences (row 45)', () => {
  it('matches scipy.signal.peak_prominences', () => {
    for (const [wlen, expected] of [
      [undefined, ref.prominences],
      [15, ref.prominences15],
    ] as const) {
      const r = peakProminences(ref.input, ref.plain.peaks, wlen);
      expectClose(r.prominences, expected.p);
      expect(r.leftBases).toEqual(expected.l);
      expect(r.rightBases).toEqual(expected.r);
    }
  });

  it('rejects an index outside the signal', () => {
    expectRangeError(peakProminences, [0, 1, 0], [3]);
    expectRangeError(peakProminences, [0, 1, 0], [0.5]);
    expectTypeError(peakProminences, 'abc', [1]);
    expect(peakProminences([0, 1, 0], []).prominences).toEqual([]);
  });
});

describe('argrelmax, argrelmin and argrelextrema (#1699 rows 3-5)', () => {
  it('match SciPy for both orders and both modes', () => {
    const options = [
      { order: 1, mode: 'clip' },
      { order: 1, mode: 'wrap' },
      { order: 3, mode: 'clip' },
      { order: 3, mode: 'wrap' },
    ] as const;
    expect(options.map((o) => argrelmax(ref.input, o))).toEqual(ref.argrelmax);
    expect(options.map((o) => argrelmin(ref.input, o))).toEqual(ref.argrelmin);
    expect([
      argrelextrema(ref.input, (a, b) => a >= b, { order: 2 }),
      argrelextrema(ref.input, (a, b) => a <= b, { order: 2, mode: 'wrap' }),
    ]).toEqual(ref.argrelextrema);
  });

  it('search a matrix along an axis', () => {
    expect([0, 1].map((axis) => argrelmax(ref.grid, { axis }))).toEqual(ref.gridMax);
  });

  it('reject wrong input', () => {
    expectRangeError(argrelmax, [1, 2, 1], { order: 0 });
    expectRangeError(argrelmin, [1, 2, 1], { axis: 1 });
    expectTypeError(argrelextrema, [1, 2, 1], 'greater');
    expect(argrelmax([])).toEqual([]);
  });
});

describe('findPeaksCwt (#1699 row 13)', () => {
  const widths = (from: number, to: number): number[] =>
    Array.from({ length: to - from }, (_, k) => from + k);

  it('matches scipy.signal.find_peaks_cwt', () => {
    expect(ref.cwt[0].length).toBeGreaterThan(0);
    expect(findPeaksCwt(ref.bumps, widths(1, 30))).toEqual(ref.cwt[0]);
    expect(
      findPeaksCwt(ref.bumps, widths(2, 20), { minSnr: 2, noisePerc: 20, windowSize: 40 })
    ).toEqual(ref.cwt[1]);
    expect(findPeaksCwt(ref.bumps, widths(1, 25), { gapThresh: 3, minLength: 8 })).toEqual(
      ref.cwt[2]
    );
  });

  it('rejects wrong widths', () => {
    expectRangeError(findPeaksCwt, ref.bumps, [0]);
    expectRangeError(findPeaksCwt, ref.bumps, []);
    expectTypeError(findPeaksCwt, ref.bumps, [1, 2], { snr: 2 });
  });
});

describe('refinepeaks (#1699 row 24)', () => {
  const data = spectralReference<{ y: number[]; qls: [number, number][] }>('refinepeaks');

  it('takes the vertex of the parabola through three samples', () => {
    const { heights, locations } = refinepeaks(data.y, [2, 7]);
    expectClose(locations, [data.qls[0][0], data.qls[1][0]]);
    expectClose(heights, [data.qls[0][1], data.qls[1][1]]);
    const t = data.y.map((_, i) => 10 + 0.5 * i);
    expectClose(refinepeaks(data.y, [2], { x: t }).locations, [10 + 0.5 * data.qls[0][0]]);
  });

  it('recovers the centre of a lobe with NLS', () => {
    // Samples of 3 sinc(2 (t - c) / w), the model of the fit.
    const [c, w] = [6.27, 6.2];
    const lobe = Array.from({ length: 13 }, (_, i) => {
      const u = (2 * Math.PI * (i - c)) / w;
      return (3 * Math.sin(u)) / u;
    });
    const { heights, locations } = refinepeaks(lobe, [6], { method: 'NLS', lobeWidth: w });
    expectClose(locations, [c], 1e-7);
    expectClose(heights, [3], 1e-7);
  });

  it('rejects wrong input', () => {
    expectRangeError(refinepeaks, data.y, [20]);
    expectRangeError(refinepeaks, data.y, [2], { method: 'spline' });
    expectRangeError(refinepeaks, data.y, [2], { x: [1, 2] });
  });
});

describe('decimate options (row 17)', () => {
  const expected =
    spectralReference<Record<'iir4' | 'iirOneWay' | 'fir' | 'firOneWay', number[]>>('decimate');

  it('matches scipy.signal.decimate', () => {
    // 1e-11: two passes of an order-8 filter; the measured error is below 1e-12 of the peak.
    expectClose(decimate(x, 4, { ftype: 'iir' }), expected.iir4, 1e-11);
    expectClose(
      decimate(x, 3, { ftype: 'iir', n: 5, zeroPhase: false }),
      expected.iirOneWay,
      1e-11
    );
    expectClose(decimate(x, 4, { ftype: 'fir' }), expected.fir);
    expectClose(decimate(x, 3, { ftype: 'fir', n: 21, zeroPhase: false }), expected.firOneWay);
  });

  it('accepts the short signal of the issue', () => {
    const short = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(decimate(short, 2, { ftype: 'fir' })).toHaveLength(4);
    expect(decimate(short, 2, { padtype: null })).toHaveLength(4);
    // The padding of SciPy needs more samples than this; the error says so.
    expectRangeError(decimate, short, 2, { ftype: 'iir' });
  });

  it('rejects wrong options', () => {
    expectRangeError(decimate, x, 2, { ftype: 'cheby' });
    expectRangeError(decimate, x, 2, { n: 0 });
    expectTypeError(decimate, x, 2, { zero_phase: true });
    expectRangeError(decimate, x, 2, { ftype: 'fir', padlen: 3 });
  });
});

describe('detrend with breakpoints and an axis (row 18)', () => {
  const expected = spectralReference<
    Record<'grid' | 'rows' | 'columns' | 'columnsConstantBp', number[][]> &
      Record<'bp' | 'bpLast' | 'constantBp', number[]>
  >('detrend');

  // SciPy ignores bp for a constant trend; that reference is the mean of each part (MATLAB).
  it('matches scipy.signal.detrend', () => {
    const linear = (bp: number[]): object => ({ breakpoints: bp, continuous: false });
    expectClose(callRaw(detrend, x, linear([40, 100])), expected.bp, 1e-11);
    expectClose(callRaw(detrend, x.slice(0, 20), linear([10, 19])), expected.bpLast, 1e-11);
    expectClose(callRaw(detrend, x, 'constant', linear([7, 60])), expected.constantBp, 1e-11);
  });

  it('detrends the rows or the columns of a matrix', () => {
    expectClose(detrend(expected.grid), expected.rows, 1e-11);
    expectClose(detrend(expected.grid, { axis: 0 }), expected.columns, 1e-11);
    expectClose(
      detrend(expected.grid, 'constant', { axis: 0, breakpoints: [2] }),
      expected.columnsConstantBp,
      1e-11
    );
    expectRangeError(detrend, expected.grid, { axis: 2 });
    expectRangeError(detrend, [[1, 2], [1]]);
    expectTypeError(detrend, x, { bp: [3] });
  });
});

describe('resample and resamplePoly (rows 66 and 67)', () => {
  const expected = spectralReference<
    Record<'down' | 'window' | 'coefficients' | 'fourier' | 'fourierUp', number[]> & {
      poly: Record<string, number[]>;
    }
  >('resample');

  it('matches every padtype of scipy.signal.resample_poly', () => {
    for (const [padtype, values] of Object.entries(expected.poly)) {
      const options = { padtype } as ResamplePolyOptions;
      expectClose(resamplePoly(x.slice(0, 50), 3, 2, options), values);
    }
    expectClose(resamplePoly(x, 2, 5), expected.down);
    expectClose(resamplePoly(x, 5, 3, { window: ['kaiser', 8] }), expected.window);
    expectClose(resamplePoly(x, 2, 1, { window: [0.25, 0.5, 0.25] }), expected.coefficients);
    expectRangeError(resamplePoly, x, 2, 1, { padtype: 'none' });
  });

  it('matches scipy.signal.resample', () => {
    expectClose(resample(x, 75), expected.fourier);
    expectClose(resample(x.slice(0, 31), 50), expected.fourierUp);
  });
});
