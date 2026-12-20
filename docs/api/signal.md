# @danielsimonjr/mathts-signal API Reference

Standalone signal-processing functions for MathTS, re-exported as a focused package from @danielsimonjr/mathts-functions.

signal depends on functions. It re-exports the signal-processing domain: FFT and inverse FFT, convolution and correlation, DCT/DST/DWT, filters, PSD estimators, and the typedSignal dispatch object.

- **Package:** `@danielsimonjr/mathts-signal` 0.2.4
- **Directory:** `signal/`
- **Dependencies:** `mathts-functions`
- **Entry points:** `.`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-signal
```

## Exports

36 exported names, read from the built entry of this package.

### function (35)

`autoCorrelation`, `bandpassFilter`, `bartlettPSD`, `chirpZTransform`, `convolve`, `correlate`, `crossCorrelation`, `dct`, `dst`, `dwt`, `fft`, `fourier`, `goertzel`, `groupDelay`, `highpassFilter`, `hilbertTransform`, `idct`, `idst`, `ifft`, `invFourier`, `lowpassFilter`, `medfilt`, `multiTaperPSD`, `parallelAutoCorr`, `parallelConv`, `parallelFFT`, `parallelFFTMagnitude`, `parallelFFTPower`, `parallelIFFT`, `parallelXCorr`, `periodogram`, `resample`, `unwrapPhase`, `welchPSD`, `windowFunction`

### object (1)

`typedSignal`

## See also

- [signal/README.md](../../signal/README.md) — package README
- [API index](./README.md)
