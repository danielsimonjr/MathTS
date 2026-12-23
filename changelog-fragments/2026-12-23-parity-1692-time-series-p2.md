### Added

- **Time series operations (#1692):** `TimeSeriesQ`, `TimeSeriesMap`, `TimeSeriesMapThread`, `TimeSeriesThread`, `TimeSeriesShift`, `TimeSeriesRescale` and `TimeSeriesWindow` (with `includeWindowTimes`, observation windows and the classes `'Weekday'`, `'Weekend'` and `'BusinessDay'`).
- **Missing data and anomalies (#1692):** `TransformMissing` with the Wolfram methods (`'Mean'`, `'NearestElement'`, `'Interpolation'`, ...) and `TransformAnomalies` (`'Clip'`, `'Trim'`, `'Flag'`, `'Replace'`) with the detectors `'IQR'`, `'ZScore'`, `'ModifiedZScore'`, `{ scaled }` or a function.
- **Processes (#1692):** `WhiteNoiseProcess`, `VarianceGammaPointProcess`, `ToInvertibleTimeSeries` and `WeakStationarity`.

### Fixed

- **Ripley's K of the cluster processes (#1692):** `ripleyK` of `MaternPointProcess`, `ThomasPointProcess` and `CauchyPointProcess` omitted the cluster term for three or more dimensions (`CauchyPointProcess` also for one dimension). Each now has the exact law in every dimension, so a minimum-contrast fit in 3D is possible. The ball overlap in `PenttinenPointProcess` was an approximation in four or more dimensions and is now exact.
- **Simulation of cluster processes (#1692):** `RandomFunction` lost the clusters whose center is far from the region. A planar Cauchy process with the scale 0.2 in the unit square had 8% too few points. The simulation of Cauchy, variance-gamma and Neyman-Scott processes is now exact. The points for a given seed change for these processes and for `ThomasPointProcess`.
- **`PointProcessFitTest` in a ball (#1692):** the test used the bounding box of a ball region for the quadrats, the border correction and the simulations. It now uses the ball. `ripleyK.theoretical` is `NaN` for a process without a closed form; it was the K function of a Poisson process.
- **Series objects (#1692):** the objects of `TimeSeries()` and `EventSeries()` had no `timestamps`, so `EventSeriesQ` was false for them and functions such as `EventSeriesLookup`, `MovingMap`, `TimeSeriesInsert` and `KalmanFilter` rejected them. They now have `timestamps` and `path`, as every other series object. `TimeSeriesForecast` accepts the series of the `TimeSeries*` operations.
