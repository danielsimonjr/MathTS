### Changed

- Move 17 plain signal modules (`signal/{conv,dtw,fft-core-f64,fft,fir-smoothing,freqz,iir-design,lomb-scargle,remez-exchange,spectral-peaks,spectral-segments,system-response,waveforms,wavelet-filters,wavelets,windows-extra,zpk2tf}.ts`) into `functions/src/native/signal/` and re-export their public symbols from `functions/src/native/index.ts`, lowering the `functions-layers` direct-export baseline by 13 (Refs #2682, Refs #1855).
