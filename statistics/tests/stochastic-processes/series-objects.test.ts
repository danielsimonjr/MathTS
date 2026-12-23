/**
 * One contract for the series objects (#1692).
 *
 * `TimeSeries()` and `EventSeries()` returned an object without `timestamps`, so `EventSeriesQ`
 * was false for it and the stochastic-process functions rejected it. `TimeSeriesForecast` in turn
 * rejected the series of `RandomFunction` and of the `TimeSeries*` operations.
 */

import { describe, it, expect } from 'vitest';
import {
  ARProcess,
  EventSeries,
  EventSeriesAccumulate,
  EventSeriesLookup,
  EventSeriesQ,
  FindProcessParameters,
  KalmanFilter,
  MinimumTimeIncrement,
  MovingMap,
  PowerSpectralDensity,
  RegularlySampledQ,
  TimeObservationWindow,
  TimeSeries,
  TimeSeriesEvents,
  TimeSeriesForecast,
  TimeSeriesInsert,
  TimeSeriesQ,
  TimeSeriesShift,
} from '../../src/index.js';

const times = [0, 1, 2, 4];
const values = [3, 1, 4, 1.5];
const events = EventSeries(times, values);
const series = TimeSeries(times, values);

describe('objects of TimeSeries() and EventSeries()', () => {
  it('satisfy the predicates', () => {
    expect(EventSeriesQ(events)).toBe(true);
    expect(EventSeriesQ(EventSeries([], []))).toBe(true);
    expect(EventSeriesQ(events.slice(1, 3))).toBe(true);
    expect(EventSeriesQ(events.mapValues((v) => 2 * v))).toBe(true);
    expect(EventSeriesQ(series)).toBe(false);
    expect(TimeSeriesQ(series)).toBe(true);
    expect(TimeSeriesQ(series.resample([0.5, 1.5]))).toBe(true);
    expect(TimeSeriesQ(events)).toBe(false);
  });

  it('have the fields of the other series objects', () => {
    for (const s of [events, series]) {
      expect(s.timestamps).toEqual(times);
      expect(s.path).toEqual([
        [0, 3],
        [1, 1],
        [2, 4],
        [4, 1.5],
      ]);
    }
  });

  it('are accepted by the series functions', () => {
    const accumulated = EventSeriesAccumulate(events);
    expect(accumulated.timestamps).toEqual(times);
    expect(accumulated.values).toEqual([3, 4, 8, 9.5]);
    expect(EventSeriesLookup(events, 2)).toBe(4);
    expect(MinimumTimeIncrement(events)).toBe(1);
    expect(MinimumTimeIncrement(series)).toBe(1);
    expect(RegularlySampledQ(events)).toBe(false);
    expect(RegularlySampledQ(TimeSeries([1, 2, 3]))).toBe(true);
    const inserted = TimeSeriesInsert(series, EventSeries([3], [9]));
    expect(inserted.timestamps).toEqual([0, 1, 2, 3, 4]);
    expect(inserted.values).toEqual([3, 1, 4, 9, 1.5]);
    const window = TimeObservationWindow(series);
    expect([window.start, window.end]).toEqual([0, 4]);
  });

  it('give the result of the plain data', () => {
    const data = [0.4, -0.2, 0.9, 0.1, -0.7, 0.3, 0.5, -0.1];
    const ts = TimeSeries(data);
    const model = ARProcess([0.5], 1);
    expect(KalmanFilter(model, ts).logLikelihood).toBe(KalmanFilter(model, data).logLikelihood);
    const fit = (input: typeof ts | number[]) => FindProcessParameters(input, 'ARProcess').params;
    expect(fit(ts)).toEqual(fit(data));
    expect(PowerSpectralDensity(ts, 0.7)).toBe(PowerSpectralDensity(data, 0.7));
    expect(MovingMap((xs: readonly number[]) => xs.length, ts, 2)).toEqual(
      MovingMap((xs: readonly number[]) => xs.length, data, 2)
    );
    expect(TimeSeriesEvents(ts, (v: number) => v > 0.35)).toEqual(
      TimeSeriesEvents(data, (v: number) => v > 0.35)
    );
  });
});

describe('TimeSeriesForecast', () => {
  it('accepts the series of the TimeSeries* operations', () => {
    const line = TimeSeries([0, 2, 4, 6], [1, 2, 3, 4]);
    const forecast = TimeSeriesForecast(TimeSeriesShift(line, 10), 2, { method: 'linear' });
    expect(forecast.times).toEqual([18, 20]);
    // The points are on the line 1 + (t - 10) / 2.
    expect(forecast.values[0]).toBeCloseTo(5, 12);
    expect(forecast.values[1]).toBeCloseTo(6, 12);
    expect(TimeSeriesForecast(line, 2, { method: 'linear' }).times).toEqual([8, 10]);
  });
});
