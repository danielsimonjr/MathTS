---
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1620 (FN-CAS-3), series, limits and function analysis:

- Add exact series (`Series`, `SeriesData`, `SeriesCoefficient`, `SeriesNormal`, `BigO`, `ComposeSeries`, `InverseSeries`) and an `exact` option for `series`, `taylor` and `seriesCoefficient`.
- Add exact limits (`Limit`, `DiscreteLimit`, `DiscreteMaxLimit`, `DiscreteMinLimit`). The numeric `limit` uses them first, so `limit('x^0.001*log(x)/log(x)', 'x', 0, 'right')` is 0.
- Add `D`, extrema, continuity, `FunctionMonotonicity`, `FunctionPeriod`, `functionAnalysis` and `Reduce`.
- Add discrete convolutions, bilateral z-transforms, Dirichlet series, shift operators, sequence recognition, fixed points of recurrences and harmonic-type numbers.
- Add `HadamardMatrix`, `FourierDCTMatrix`, `FourierDSTMatrix`, `DiscreteHadamardTransform`, `DiscreteChirpZTransform`, `DiscreteWaveletPacketTransform`, `InverseWaveletTransform` (it also inverts the packet transforms), `Cepstrogram`, options of `hadamardMatrix`, and the window name `boxcar`.
