---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
---

Add the second part of the Wolfram random-process and time-series functions (#1692): `TimeSeriesQ`, `TimeSeriesMap`, `TimeSeriesMapThread`, `TimeSeriesThread`, `TimeSeriesShift`, `TimeSeriesRescale` and `TimeSeriesWindow` for time series, event series and ensembles; `TransformMissing` and `TransformAnomalies`; `WhiteNoiseProcess`, `ToInvertibleTimeSeries` and `WeakStationarity`; and the cluster process `VarianceGammaPointProcess`. `RandomFunction`, `FindProcessParameters`, `KalmanFilter`, `FindPointProcessParameters` and the parameter tests accept the new processes.

Fix `ripleyK` of `MaternPointProcess`, `ThomasPointProcess` and `CauchyPointProcess`, which omitted the cluster term for three or more dimensions; the simulation of heavy-tailed cluster processes, which lost distant clusters; `PointProcessFitTest` for a ball region; and the objects of `TimeSeries()` and `EventSeries()`, which `EventSeriesQ` and the stochastic-process functions rejected.
