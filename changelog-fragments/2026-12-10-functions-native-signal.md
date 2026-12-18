### Changed

- Group 17 plain signal modules (`signal/{conv,dtw,fft-core-f64,fft,fir-smoothing,freqz,iir-design,lomb-scargle,remez-exchange,spectral-peaks,spectral-segments,system-response,waveforms,wavelet-filters,wavelets,windows-extra,zpk2tf}.ts`) under the native barrel (now `functions/src/signal/index.ts` for these exports), lowering the `functions-layers` direct-export baseline by 13 (Refs #2682, Refs #1855).
