### Added

- **Series, limits and function analysis (#1620, FN-CAS-3):** exact results in `@danielsimonjr/mathts-functions`.
  - **Series and limits:** `Series`, `SeriesData`, `SeriesCoefficient`, `SeriesNormal`, `BigO`, `ComposeSeries`, `InverseSeries`, an `exact` option for `series`, `taylor` and `seriesCoefficient`, `Limit`, `DiscreteLimit`, `DiscreteMaxLimit`, `DiscreteMinLimit`.
  - **Function analysis:** `D`, `localExtrema`, `localMaxima`, `localMinima`, `globalExtrema`, `globalMaxima`, `globalMinima`, `discontPoints`, `isContinuous`, `functionAnalysis`, `FunctionMonotonicity`, `FunctionPeriod`, `Reduce`.
  - **Discrete calculus:** `UnitStep`, `DiscreteDelta`, `DiscreteConvolve`, `UnilateralDiscreteConvolve`, `BilateralZTransform`, `InverseBilateralZTransform`, `InverseFourierSequenceTransform`, `ListZTransform`, `DirichletConvolve`, `DirichletTransform`, `DiscreteShift`, `DiscreteRatio`, `Casoratian`, `ContinuedFractionK`, `RFixedPoints`, `RStabilityConditions`, `FindRepeat`, `FindTransientRepeat`, `FindSequenceFunction`, `NorlundB`, and five harmonic and factorial sequences.
  - **Signal:** `HadamardMatrix`, `FourierDCTMatrix`, `FourierDSTMatrix`, `DiscreteHadamardTransform`, `DiscreteChirpZTransform`, `DiscreteWaveletPacketTransform`, `InverseWaveletPacketTransform`, `Cepstrogram`, and the window name `boxcar`.

### Fixed

- `limit` uses the exact method before it samples: `x^0.001*log(x)/log(x)` tends to 0 from the right at 0, not to a sampled value.
