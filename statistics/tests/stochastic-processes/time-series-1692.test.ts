/**
 * Random processes and time series, part 2 (#1692).
 *
 * The reference values in `time-series-1692-ref.json` come from `time-series-1692-ref.py` (pandas,
 * SciPy, statsmodels and mpmath; the versions are in the file). There is no Wolfram kernel here, so
 * each value comes from an independent definition of the operation. The mapping of the parameters of
 * `VarianceGammaPointProcess` and the default thresholds of `TransformAnomalies` are choices of
 * MathTS, which the doc comments state.
 */

import { describe, it, expect } from 'vitest';
import {
  ARCHProcess,
  ARIMAProcess,
  ARMAProcess,
  ARProcess,
  BernoulliProcess,
  BinomialProcess,
  BrownianBridgeProcess,
  CompoundPoissonProcess,
  ContinuousMarkovProcess,
  CoxIngersollRossProcess,
  DiscreteMarkovProcess,
  EstimatedProcess,
  EventSeries,
  EventSeriesQ,
  FARIMAProcess,
  FindPointProcessParameters,
  FindProcessParameters,
  FractionalBrownianMotionProcess,
  FractionalGaussianNoiseProcess,
  GARCHProcess,
  GeometricBrownianMotionProcess,
  HiddenMarkovProcess,
  ItoProcess,
  KalmanFilter,
  MAProcess,
  OrnsteinUhlenbeckProcess,
  PointProcessParameterAssumptions,
  PointProcessParameterQ,
  PoissonProcess,
  ProcessParameterAssumptions,
  ProcessParameterQ,
  QueueingProcess,
  RandomFunction,
  RandomWalkProcess,
  ResamplingMethod,
  SARIMAProcess,
  SARMAProcess,
  TelegraphProcess,
  TimeObservationWindow,
  TimeSeries,
  TimeSeriesInvertibility,
  TimeSeriesMap,
  TimeSeriesMapThread,
  TimeSeriesQ,
  TimeSeriesRescale,
  TimeSeriesShift,
  TimeSeriesThread,
  TimeSeriesWindow,
  ToInvertibleTimeSeries,
  TransformAnomalies,
  TransformMissing,
  VarianceGammaPointProcess,
  WeakStationarity,
  WhiteNoiseProcess,
  WienerProcess,
  normalDist,
  uniformDist,
  type SpatialPointData,
} from '../../src/index.js';
import ref from './time-series-1692-ref.json';

type Num = number | null;

function expectClose(actual: readonly number[], expected: readonly Num[], rel = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  expected.forEach((e, i) => {
    if (e === null) expect(actual[i]).toBeNaN();
    else expect(Math.abs(actual[i] - e)).toBeLessThanOrEqual(rel * Math.max(1, Math.abs(e)));
  });
}

const { t1, x1, t2, x2 } = ref.series;
const s1 = TimeSeries(t1, x1);
const s2 = TimeSeries(t2, x2);
const nan = Number.NaN;
const fromNull = (v: readonly Num[]): number[] => v.map((x) => x ?? nan);

describe('TimeSeriesQ (#1692 row 3)', () => {
  it('accepts time series objects only', () => {
    expect(TimeSeriesQ(s1)).toBe(true);
    expect(TimeSeriesQ(TimeSeriesMap((x: number) => x, s1))).toBe(true);
    expect(TimeSeriesQ(RandomFunction(WienerProcess(), [0, 1, 0.5], { seed: 1 }))).toBe(true);
    for (const other of [EventSeries([0], [1]), [1, 2], [[0, 1]], null, undefined, 3, 'a', {}]) {
      expect(TimeSeriesQ(other)).toBe(false);
    }
  });

  it('rejects malformed objects without an error', () => {
    const kind = 'TimeSeries';
    expect(TimeSeriesQ({ kind, timestamps: [0, 1], values: [1] })).toBe(false);
    expect(TimeSeriesQ({ kind, timestamps: [1, 0], values: [1, 2] })).toBe(false);
    expect(TimeSeriesQ({ kind, timestamps: [0, nan], values: [1, 2] })).toBe(false);
    expect(TimeSeriesQ({ kind, values: [1, 2] })).toBe(false);
  });
});

describe('TimeSeriesMap and TimeSeriesMapThread (#1692 rows 1, 2)', () => {
  it('map the values and keep the times and the kind', () => {
    const mapped = TimeSeriesMap(Math.exp, s1);
    expect(mapped.timestamps).toEqual(t1);
    expectClose(mapped.values, ref.series.map);
    expect(mapped.path).toEqual(t1.map((t, i) => [t, mapped.values[i]]));

    const events = TimeSeriesMap(
      (x: string) => x.length,
      [
        [3, 'a'],
        [5, 'bcd'],
      ]
    );
    expect(EventSeriesQ(events)).toBe(true);
    expect(events.path).toEqual([
      [3, 1],
      [5, 3],
    ]);
  });

  it('pass the time, the value and the elements of the lists', () => {
    const f = (t: number, x: number, a: number): number => t * x + a;
    const out = TimeSeriesMapThread(f, s1, [[1, 2, 3, 4, 5]]);
    expectClose(out.values, ref.series.mapThread);
    expect(TimeSeriesMapThread((t: number, x: number) => [t, x], [7, 8]).values).toEqual([
      [0, 7],
      [1, 8],
    ]);
    expect(() => TimeSeriesMapThread(f, s1, [[1, 2]])).toThrow(RangeError);
    expect(() => TimeSeriesMapThread(f, s1, [3] as never)).toThrow(TypeError);
  });

  it('keep the resampling method of the series', () => {
    const hold = TimeSeriesMap(
      (x: number) => 2 * x,
      TimeSeries([0, 2], [1, 5], { resamplingMethod: 'hold' })
    );
    const sum = TimeSeriesThread(([a, b]) => a + b, [hold, [0, 0, 0]]);
    expect(sum.values).toEqual([2, 2, 10]);
  });

  it('map every path of an ensemble', () => {
    const paths = RandomFunction(WienerProcess(), [0, 2, 1], { seed: 7, paths: 3 });
    expect(paths.kind).toBe('TemporalData');
    if (paths.kind !== 'TemporalData') return;
    const doubled = TimeSeriesMap((x: number) => 2 * x, paths);
    expect(doubled.pathCount).toBe(3);
    expect(doubled.processKind).toBe(paths.processKind);
    doubled.paths.forEach((p, i) => {
      expect(p.values).toEqual(paths.paths[i].values.map((x) => 2 * x));
    });
    expect(doubled.values).toBe(doubled.paths[0].values);
  });

  it('handle an empty series and wrong arguments', () => {
    expect(TimeSeriesMap((x: number) => x, []).values).toEqual([]);
    expect(() => TimeSeriesMap(3 as never, s1)).toThrow(TypeError);
    expect(() => TimeSeriesMap((x) => x, 3 as never)).toThrow(TypeError);
    expect(() => TimeSeriesMapThread(null as never, s1)).toThrow(TypeError);
  });
});

describe('TimeSeriesThread (#1692 row 6)', () => {
  const f = ([a, b]: number[]): number => a - 2 * b;

  it('resamples linearly at the union of the times', () => {
    const out = TimeSeriesThread(f, [s1, s2]);
    expect(out.timestamps).toEqual(ref.series.threadTimes);
    expectClose(out.values, ref.series.threadLinear);
    expect(out.kind).toBe('TimeSeries');
  });

  it('uses the given resampling method', () => {
    const out = TimeSeriesThread(f, [s1, s2], {
      resamplingMethod: ResamplingMethod('HoldFromLeft'),
    });
    expectClose(out.values, ref.series.threadPrevious);
  });

  it('does not interpolate event series', () => {
    const out = TimeSeriesThread(f, [EventSeries(t1, x1), EventSeries(t2, x2)]);
    expect(out.kind).toBe('EventSeries');
    expectClose(out.values, ref.series.threadEvents);
    expect(TimeSeriesThread(f, [EventSeries(t1, x1), s2]).kind).toBe('TimeSeries');
  });

  it('rejects wrong arguments', () => {
    expect(() => TimeSeriesThread(f, [])).toThrow(RangeError);
    expect(() => TimeSeriesThread(f, s1 as never)).toThrow(TypeError);
    expect(() => TimeSeriesThread(f, [s1, []])).toThrow(RangeError);
    expect(() => TimeSeriesThread(f, [['a'] as never])).toThrow(TypeError);
    expect(() => TimeSeriesThread(f, [s1], { resamplingMethod: 'Linear' as never })).toThrow(
      TypeError
    );
    expect(() => TimeSeriesThread(f, [s1], { method: 1 } as never)).toThrow(TypeError);
    expect(TimeSeriesThread(f, [[], []]).values).toEqual([]);
  });
});

describe('TimeSeriesRescale and TimeSeriesShift (#1692 rows 4, 5)', () => {
  it('shift the times', () => {
    const out = TimeSeriesShift(s1, -2.5);
    expect(out.timestamps).toEqual(t1.map((t) => t - 2.5));
    expect(out.values).toEqual(x1);
    expect(() => TimeSeriesShift(s1, nan)).toThrow(RangeError);
    expect(() => TimeSeriesShift(s1, '1' as never)).toThrow(TypeError);
  });

  it('rescale the times to a new range', () => {
    const out = TimeSeriesRescale(s1, [-3, 11]);
    expectClose(out.timestamps, ref.series.rescale);
    expect(out.timestamps[0]).toBe(-3);
    expect(out.timestamps.at(-1)).toBe(11);
    expect(out.values).toEqual(x1);
    expect(TimeSeriesRescale([[4, 'x']] as [number, string][], [1, 2]).timestamps).toEqual([1]);
    expect(TimeSeriesRescale([], [1, 2]).timestamps).toEqual([]);
    const year = TimeSeriesRescale([1, 2], ['2024-01-01', new Date('2025-01-01')]);
    expect(year.timestamps).toEqual([Date.UTC(2024, 0, 1), Date.UTC(2025, 0, 1)]);
    expect(() => TimeSeriesRescale(s1, [2, 1])).toThrow(RangeError);
    expect(() => TimeSeriesRescale(s1, [2] as never)).toThrow(TypeError);
  });
});

describe('TimeSeriesWindow (#1692 row 7)', () => {
  it('keeps the samples inside the closed window', () => {
    const out = TimeSeriesWindow(s1, [1, 4]);
    expect([out.timestamps, out.values]).toEqual(ref.series.window);
    expect(TimeSeriesWindow(s1, [100, 200]).values).toEqual([]);
    expect(TimeSeriesWindow([], [0, 1], { includeWindowTimes: true }).values).toEqual([]);
  });

  it('adds the window times by resampling', () => {
    const out = TimeSeriesWindow(s1, [0.7, 5.2], { includeWindowTimes: true });
    const [times, values] = ref.series.windowEnds;
    expect(out.timestamps).toEqual(times);
    expectClose(out.values, values);
    const lower = TimeSeriesWindow(s1, [0.7, 5.2], { includeWindowTimes: [true, false] });
    expect(lower.timestamps).toEqual(times.slice(0, -1));
    const held = TimeSeriesWindow(s1, [0.7, 5.2], {
      includeWindowTimes: true,
      resamplingMethod: ResamplingMethod('HoldFromLeft'),
    });
    expect(held.values).toEqual([1, -2, 0.5, 3, 3]);
    // A bound that is a sample time is not added again.
    expect(TimeSeriesWindow(s1, [1, 4], { includeWindowTimes: true }).values).toEqual([-2, 0.5, 3]);
    const events = TimeSeriesWindow(EventSeries(t1, x1), [0.7, 2], { includeWindowTimes: true });
    expect(events.values).toEqual([nan, -2, nan]);
  });

  it('accepts a TimeObservationWindow and the calendar day classes', () => {
    const open = TimeObservationWindow(1, 4, { includeStart: false });
    expect(TimeSeriesWindow(s1, open).timestamps).toEqual([2.5, 4]);
    const { days, weekday, weekend, business } = ref.calendar;
    const daily = TimeSeries(days, days);
    expect(TimeSeriesWindow(daily, 'Weekday').values).toEqual(weekday);
    expect(TimeSeriesWindow(daily, 'Weekend').values).toEqual(weekend);
    expect(TimeSeriesWindow(daily, 'BusinessDay').values).toEqual(business);
  });

  it('rejects wrong arguments', () => {
    expect(() => TimeSeriesWindow(s1, [4, 1])).toThrow(RangeError);
    expect(() => TimeSeriesWindow(s1, 3 as never)).toThrow(TypeError);
    expect(() => TimeSeriesWindow(s1, 'Someday' as never)).toThrow(RangeError);
    expect(() => TimeSeriesWindow(s1, 'Weekday', { includeWindowTimes: true })).toThrow(TypeError);
    expect(() => TimeSeriesWindow(s1, [0, 1], { includeWindowTimes: 1 as never })).toThrow(
      TypeError
    );
    expect(() => TimeSeriesWindow(s1, [0, 1], { bounds: true } as never)).toThrow(TypeError);
  });
});

describe('TransformMissing (#1692 row 10)', () => {
  const m = ref.missing;
  const x = fromNull(m.x);
  const series = TimeSeries(m.t, x);

  it('matches pandas and SciPy at irregular times', () => {
    const cases = [
      ['Mean', m.mean],
      ['Median', m.median],
      ['NextElement', m.next],
      ['PreviousElement', m.previous],
      ['NearestElement', m.nearest],
      ['Interpolation', m.linear],
      [['Interpolation', 1], m.linear],
      [['Interpolation', 3], m.spline],
    ] as const;
    for (const [method, expected] of cases) {
      const out = TransformMissing(series, method);
      expect(out.timestamps).toEqual(m.t);
      expectClose(out.values, expected);
    }
  });

  it('deletes and replaces elements of a list', () => {
    expect(TransformMissing(x, 'Delete')).toEqual([2, 5, 1, 4]);
    expect(TransformMissing(series, 'Delete').path).toEqual([
      [1, 2],
      [3, 5],
      [6.5, 1],
      [9, 4],
    ]);
    expect(TransformMissing([nan, 1, nan], ['Constant', 0])).toEqual([0, 1, 0]);
    expect(TransformMissing([1, nan, 5], ['Interpolation', 0])).toEqual([1, 1, 5]);
    expect(TransformMissing(['a', null, 'b', 'a', ''], 'Mode')).toEqual(['a', 'a', 'b', 'a', 'a']);
    expect(TransformMissing(['a', null, 'b'], 'NextElement')).toEqual(['a', 'b', 'b']);
    expect(TransformMissing([null, 'b', null], 'PreviousElement')).toEqual([null, 'b', 'b']);
    expect(TransformMissing(Float64Array.of(1, nan, 3), 'Interpolation')).toEqual([1, 2, 3]);
    expect(TransformMissing([], 'Interpolation')).toEqual([]);
    expect(TransformMissing([1, 2], 'Mean')).toEqual([1, 2]);
  });

  it('draws random replacements with a seed', () => {
    const data = Array.from({ length: 200 }, (_, i) => (i % 2 === 0 ? i % 5 : nan));
    const a = TransformMissing(data, 'RandomElement', { seed: 3 });
    expect(a).toEqual(TransformMissing(data, 'RandomElement', { seed: 3 }));
    expect(a).not.toEqual(TransformMissing(data, 'RandomElement', { seed: 4 }));
    expect(new Set(a)).toEqual(new Set([0, 1, 2, 3, 4]));
    const u = TransformMissing(data, ['RandomVariate', uniformDist(10, 11)], { seed: 3 });
    u.forEach((v, i) => {
      if (i % 2 === 0) expect(v).toBe(data[i]);
      else expect(v >= 10 && v <= 11).toBe(true);
    });
  });

  it('rejects wrong arguments', () => {
    expect(() => TransformMissing([nan, nan], 'Mean')).toThrow(RangeError);
    expect(() => TransformMissing([nan, nan], 'Interpolation')).toThrow(RangeError);
    expect(() => TransformMissing([1, nan], 'mean' as never)).toThrow(RangeError);
    expect(() => TransformMissing([1, nan], ['Interpolation', 2 as never])).toThrow(RangeError);
    expect(() => TransformMissing([1, nan], ['Constant'] as never)).toThrow(TypeError);
    expect(() => TransformMissing(['a', null], 'Mean')).toThrow(TypeError);
    expect(() =>
      TransformMissing(
        [
          [1, 2],
          [3, 4],
        ],
        'Mean'
      )
    ).toThrow(TypeError);
    expect(() => TransformMissing(3 as never, 'Mean')).toThrow(TypeError);
    expect(() => TransformMissing([1], 'Mean', { sed: 1 } as never)).toThrow(TypeError);
  });
});

describe('TransformAnomalies (#1692 row 9)', () => {
  const { x, masks, clip, replaceMean, replaceLinear } = ref.anomalies;
  const detectors = {
    modified: ['ModifiedZScore', 3.5],
    iqr: ['IQR', 1.5],
    z2: ['ZScore', 2],
    z: 'ZScore',
    asym: ['ZScore', [1, 100]],
    scaled: { scaled: 0.2 },
  } as const;

  it('finds the anomalies of the NumPy / SciPy definitions', () => {
    for (const name of Object.keys(detectors) as (keyof typeof detectors)[]) {
      const flagged = TransformAnomalies(x, 'Flag', detectors[name]);
      expect(flagged.map(Number.isNaN)).toEqual(masks[name]);
      expectClose(TransformAnomalies(x, 'Clip', detectors[name]), clip[name], 0);
      expect(TransformAnomalies(x, 'Trim', detectors[name])).toEqual(
        x.filter((_, i) => !masks[name][i])
      );
    }
    expect(TransformAnomalies(x, 'Clip')).toEqual(clip.modified);
    expect(TransformAnomalies(x, 'Clip', 'IQR')).toEqual(clip.iqr);
  });

  it('replaces the anomalies', () => {
    expectClose(TransformAnomalies(x, 'Replace'), replaceLinear);
    expectClose(TransformAnomalies(x, ['Replace', 'Mean']), replaceMean);
    expect(
      TransformAnomalies(
        [1, -5, 2],
        (v) => -v,
        (v) => v < 0
      )
    ).toEqual([1, 5, 2]);
    expect(TransformAnomalies([1, -5, 2], ['Replace', 'Delete'], (v) => v < 0)).toEqual([1, 2]);
    const series = TimeSeries(x);
    expect(TransformAnomalies(series, 'Trim').timestamps).toEqual([0, 1, 2, 3, 5, 6, 7, 9, 10, 11]);
  });

  it('treats infinite elements as anomalies and keeps missing ones', () => {
    const data = [1, nan, 2, Infinity, 3, -Infinity];
    expect(TransformAnomalies(data, 'Clip')).toEqual([1, nan, 2, 3, 3, 1]);
    expect(TransformAnomalies(data, ['Replace', ['Constant', 0]])).toEqual([1, nan, 2, 0, 3, 0]);
    expect(TransformAnomalies([], 'Clip')).toEqual([]);
    expect(TransformAnomalies([5], 'Clip', 'ZScore')).toEqual([5]);
  });

  it('rejects wrong arguments', () => {
    expect(() => TransformAnomalies([1, 2], 'clip' as never)).toThrow(RangeError);
    expect(() => TransformAnomalies([1, 2], 'Clip', 'Grubbs' as never)).toThrow(RangeError);
    expect(() => TransformAnomalies([1, 2], 'Clip', ['IQR', -1])).toThrow();
    expect(() => TransformAnomalies([1, 2], 'Clip', { scaled: 2 })).toThrow(RangeError);
    expect(() => TransformAnomalies([1, 2], 'Clip', { other: 2 } as never)).toThrow(TypeError);
    expect(() => TransformAnomalies([1, 2], 'Clip', () => 1 as never)).toThrow(TypeError);
    expect(() => TransformAnomalies([1, 2], 'Clip', () => true)).toThrow(RangeError);
    expect(() => TransformAnomalies(['a'] as never, 'Clip')).toThrow(TypeError);
  });
});

describe('WhiteNoiseProcess (#1692 row 13)', () => {
  it('has the moments of independent values', () => {
    const p = WhiteNoiseProcess(1.7);
    expect(p.mean()).toBe(0);
    expect(p.variance()).toBeCloseTo(2.89, 14);
    expect(p.covariance(3, 3)).toBe(p.v);
    expect(p.covariance(3, 4)).toBe(0);
    expect([p.autocovariance(0), p.autocovariance(-2)]).toEqual([p.v, 0]);
    // The integral of the spectral density over (-pi, pi) is the variance.
    expect(p.spectralDensity(0.3) * 2 * Math.PI).toBeCloseTo(p.v, 14);
    expect(TimeSeriesInvertibility(p)).toBe(true);
    expect(ProcessParameterQ(p)).toBe(true);
    expect(ProcessParameterAssumptions('WhiteNoiseProcess').conditions).toContain('sigma > 0');
    expect(Object.isFrozen(p)).toBe(true);
  });

  it('simulates normal and user distributions', () => {
    for (const p of [WhiteNoiseProcess(2), WhiteNoiseProcess(uniformDist(-3, 3))]) {
      const x = RandomFunction(p, 20000, { seed: 11 }).values as readonly number[];
      const n = x.length;
      const mean = x.reduce((s, v) => s + v, 0) / n;
      const lag = (h: number): number =>
        x.slice(h).reduce((s, v, i) => s + v * x[i], 0) / (n * p.v);
      // Five standard errors of each estimator.
      expect(Math.abs(mean)).toBeLessThan((5 * p.sigma) / Math.sqrt(n));
      expect(Math.abs(lag(0) - 1)).toBeLessThan(5 * Math.sqrt(2 / n));
      expect(Math.abs(lag(1))).toBeLessThan(5 / Math.sqrt(n));
      expect(x.every((v) => p.gaussian || Math.abs(v) <= 3)).toBe(true);
    }
  });

  it('estimates sigma and filters', () => {
    const w = ref.whiteNoise;
    const fit = FindProcessParameters(w.x, 'WhiteNoiseProcess');
    expect(fit.params.sigma).toBeCloseTo(w.sigma, 13);
    expect(fit.logLikelihood).toBeCloseTo(w.logLik, 12);
    expect(EstimatedProcess(w.x, 'WhiteNoiseProcess').kind).toBe('WhiteNoiseProcess');
    expect(KalmanFilter(WhiteNoiseProcess(1.7), w.x).logLikelihood).toBeCloseTo(w.kalmanLogLik, 11);
    const uniform = WhiteNoiseProcess(uniformDist(-1, 1));
    expect(() => FindProcessParameters(w.x, uniform)).toThrow(RangeError);
    expect(() => FindProcessParameters([0, 0], 'WhiteNoiseProcess')).toThrow(RangeError);
  });

  it('rejects wrong arguments', () => {
    expect(() => WhiteNoiseProcess(0)).toThrow(RangeError);
    expect(() => WhiteNoiseProcess(-1)).toThrow(RangeError);
    expect(() => WhiteNoiseProcess(nan)).toThrow();
    expect(() => WhiteNoiseProcess(normalDist(1, 2))).toThrow(RangeError);
    expect(() => WhiteNoiseProcess('x' as never)).toThrow(TypeError);
    expect(() => WhiteNoiseProcess().autocovariance(0.5)).toThrow(RangeError);
  });
});

describe('ToInvertibleTimeSeries (#1692 row 8)', () => {
  it('matches statsmodels invertroots and keeps the covariance function', () => {
    for (const c of ref.invertible) {
      const source = c.ar.length === 0 ? MAProcess(c.ma, c.v) : ARMAProcess(c.ar, c.ma, c.v);
      expect(TimeSeriesInvertibility(source)).toBe(false);
      const out = ToInvertibleTimeSeries(source);
      expect(out.kind).toBe(source.kind);
      expect(TimeSeriesInvertibility(out)).toBe(true);
      expectClose(out.b, c.b, 1e-11);
      expectClose([out.v], [c.v2], 1e-11);
      expectClose(
        c.acov.map((_, h) => out.autocovariance(h)),
        c.acov,
        1e-10
      );
    }
  });

  it('keeps the spectrum of seasonal, integrated and fractional processes', () => {
    const seasonal = SARMAProcess(0.5, [0.4], [2], { s: 4, alpha: [0.3], beta: [-3] }, 1.2);
    const flipped = ToInvertibleTimeSeries(seasonal);
    expect(flipped.b[0]).toBeCloseTo(0.5, 14);
    expect(flipped.seasonal.beta[0]).toBeCloseTo(-1 / 3, 14);
    expect(flipped.v).toBeCloseTo(1.2 * 4 * 9, 12);
    expect(flipped.c).toBe(0.5);
    for (const w of [0.1, 1, 2.9]) {
      expect(flipped.spectralDensity(w) / seasonal.spectralDensity(w)).toBeCloseTo(1, 12);
    }
    const arima = ToInvertibleTimeSeries(ARIMAProcess([0.2], 1, [4], 1));
    expect([arima.kind, arima.d, arima.b[0], arima.v]).toEqual(['ARIMAProcess', 1, 0.25, 16]);
    const sarima = ToInvertibleTimeSeries(
      SARIMAProcess(0, [], 1, [0.5], { s: 12, alpha: [], D: 1, beta: [2] }, 1)
    );
    expect([sarima.b[0], sarima.seasonal.beta[0], sarima.v]).toEqual([0.5, 0.5, 4]);
    expect([sarima.d, sarima.seasonal.D, sarima.seasonal.s]).toEqual([1, 1, 12]);
    const farima = ToInvertibleTimeSeries(FARIMAProcess([], 0.3, [2], 1));
    expect([farima.d, farima.b[0], farima.v]).toEqual([0.3, 0.5, 4]);
  });

  it('returns processes that are invertible already', () => {
    for (const p of [
      ARProcess([0.5], 1),
      ARMAProcess([0.5], [0.5], 1),
      ARCHProcess(1, [0.3]),
      GARCHProcess(1, [0.1], [0.5]),
      WhiteNoiseProcess(),
    ]) {
      expect(ToInvertibleTimeSeries(p)).toBe(p);
    }
  });

  it('rejects processes without an invertible form', () => {
    expect(() => ToInvertibleTimeSeries(MAProcess([1], 1))).toThrow(RangeError);
    expect(() => ToInvertibleTimeSeries(MAProcess([0, -1], 1))).toThrow(RangeError);
    expect(() => ToInvertibleTimeSeries(FARIMAProcess([], -0.6, [2], 1))).toThrow(RangeError);
    expect(() => ToInvertibleTimeSeries(WienerProcess() as never)).toThrow(TypeError);
    expect(() => ToInvertibleTimeSeries(null as never)).toThrow(TypeError);
  });
});

describe('WeakStationarity (#1692 row 12)', () => {
  it('decides linear, ARCH and GARCH processes from their parameters', () => {
    expect(WeakStationarity(ARProcess([0.5, 0.3], 1))).toBe(true);
    expect(WeakStationarity(ARProcess([0.5, 0.6], 1))).toBe(false);
    expect(WeakStationarity(ARProcess([1], 1))).toBe(false);
    expect(WeakStationarity(MAProcess([5], 1))).toBe(true);
    expect(WeakStationarity(ARMAProcess([0.9], [3], 1))).toBe(true);
    expect(WeakStationarity(ARIMAProcess([0.5], 1, [], 1))).toBe(false);
    expect(WeakStationarity(FARIMAProcess([], 0.4, [], 1))).toBe(true);
    expect(WeakStationarity(FARIMAProcess([], 0.5, [], 1))).toBe(false);
    expect(WeakStationarity(ARCHProcess(1, [0.9]))).toBe(true);
    expect(WeakStationarity(GARCHProcess(1, [0.5], [0.5]))).toBe(false);
    // A fixed start makes the mean depend on the time.
    expect(WeakStationarity(ARProcess(0, [0.5], 1, [3]))).toBe(false);
  });

  it('decides Markov chains from the moments of the values', () => {
    for (const c of ref.chains) {
      const values = c.x;
      const p = DiscreteMarkovProcess(c.pi, c.P, values);
      expect(WeakStationarity(p)).toBe(c.stationary);
      const Q = c.P.map((row, i) => row.map((v, j) => 0.01 * (i === j ? v - 1 : v)));
      expect(WeakStationarity(ContinuousMarkovProcess(c.pi, Q, values))).toBe(c.stationary);
    }
  });

  it('decides hidden Markov processes from the moments of the emissions', () => {
    const P = [
      [0.9, 0.1],
      [0.4, 0.6],
    ];
    const E = [
      [0.7, 0.3],
      [0.2, 0.8],
    ];
    expect(WeakStationarity(HiddenMarkovProcess([0.8, 0.2], P, E))).toBe(true);
    expect(WeakStationarity(HiddenMarkovProcess([1, 0], P, E))).toBe(false);
    expect(WeakStationarity(HiddenMarkovProcess([1, 0], P, [E[0], E[0]]))).toBe(true);
    const same = [normalDist(0, 1), normalDist(0, 1)];
    const wider = [normalDist(0, 1), normalDist(0, 2)];
    expect(WeakStationarity(HiddenMarkovProcess([1, 0], P, same))).toBe(true);
    expect(WeakStationarity(HiddenMarkovProcess([1, 0], P, wider))).toBe(false);
  });

  it('knows the other processes', () => {
    for (const p of [
      WhiteNoiseProcess(),
      BernoulliProcess(0.3),
      FractionalGaussianNoiseProcess(0.7),
      OrnsteinUhlenbeckProcess(1, 2, 3),
      CoxIngersollRossProcess(1, 0.5, 3),
      TelegraphProcess(1, 'stationary'),
    ]) {
      expect(WeakStationarity(p)).toBe(true);
    }
    for (const p of [
      OrnsteinUhlenbeckProcess(1, 2, 3, 0),
      CoxIngersollRossProcess(1, 0.5, 3, 1),
      TelegraphProcess(1, 1),
      WienerProcess(),
      GeometricBrownianMotionProcess(0, 1, 1),
      FractionalBrownianMotionProcess(0.7),
      BrownianBridgeProcess(),
      RandomWalkProcess(0.5),
      BinomialProcess(0.5),
      PoissonProcess(1),
      CompoundPoissonProcess(1, normalDist(0, 1)),
    ]) {
      expect(WeakStationarity(p)).toBe(false);
    }
  });

  it('refuses processes that the parameters do not decide', () => {
    const ito = ItoProcess(
      () => 0,
      () => 1,
      0
    );
    expect(() => WeakStationarity(ito)).toThrow(TypeError);
    expect(() => WeakStationarity(QueueingProcess(1, 2) as never)).toThrow(TypeError);
    expect(() => WeakStationarity({} as never)).toThrow(TypeError);
    expect(() => WeakStationarity(null as never)).toThrow(TypeError);
  });
});

describe('VarianceGammaPointProcess (#1692 row 11)', () => {
  it("matches Ripley's K of the gamma mixture (mpmath)", () => {
    for (const c of ref.varianceGamma) {
      const p = VarianceGammaPointProcess(c.mu, 3, c.alpha, c.beta, c.d);
      c.r.forEach((r, i) => {
        // The largest measured relative difference is 4.2e-14 (d = 1, quadrature).
        expect(Math.abs(p.ripleyK(r) / c.K[i] - 1)).toBeLessThan(1e-12);
      });
      expect(p.intensity()).toBe(c.mu * 3);
      expect(p.ripleyK(0)).toBe(0);
    }
  });

  it('is monotone where the two evaluation methods meet', () => {
    const p = VarianceGammaPointProcess(1, 1, 1.3, 1, 2);
    let last = 0;
    for (let k = 1; k <= 400; k++) {
      const next = p.ripleyK(k / 200) - Math.PI * (k / 200) ** 2;
      expect(next).toBeGreaterThan(last);
      last = next;
    }
  });

  it('simulates clusters with the variance-gamma displacement', () => {
    const p = VarianceGammaPointProcess(40, 6, 1.5, 60);
    const region = [
      [0, 1],
      [0, 1],
    ] as const;
    const simulate = (seed: number): SpatialPointData => {
      const out = RandomFunction(p, region, { seed });
      if (!('points' in out)) throw new Error('expected one pattern');
      return out;
    };
    let count = 0;
    const runs = 40;
    for (let seed = 1; seed <= runs; seed++) {
      count += simulate(seed).points.length;
    }
    // The number of points has a variance close to mu lambda (1 + lambda) for each run.
    expect(Math.abs(count / runs - 240)).toBeLessThan(5 * Math.sqrt((240 * 7) / runs));
    const points = simulate(5).points;
    const fit = FindPointProcessParameters(points, 'VarianceGammaPointProcess', { region });
    expect(fit.process.kind).toBe('VarianceGammaPointProcess');
    expect(fit.params.mu * fit.params.lambda).toBeCloseTo(points.length, 8);
    expect(fit.params.alpha).toBeGreaterThan(0);
  });

  it('checks its parameters', () => {
    const p = VarianceGammaPointProcess(1, 2, 3, 4);
    expect(p.dimension).toBe(2);
    expect(PointProcessParameterQ(p)).toBe(true);
    expect(PointProcessParameterAssumptions('VarianceGammaPointProcess').conditions).toContain(
      'beta > 0'
    );
    expect(() => VarianceGammaPointProcess(0, 1, 1, 1)).toThrow(RangeError);
    expect(() => VarianceGammaPointProcess(1, 1, -1, 1)).toThrow(RangeError);
    expect(() => VarianceGammaPointProcess(1, 1, 1, Infinity)).toThrow();
    expect(() => VarianceGammaPointProcess(1, 1, 1, 1, 1.5)).toThrow(RangeError);
    expect(() => VarianceGammaPointProcess('1' as never, 1, 1, 1)).toThrow(TypeError);
    expect(() => p.ripleyK(-1)).toThrow(RangeError);
  });
});
