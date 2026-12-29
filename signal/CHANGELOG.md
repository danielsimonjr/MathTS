# @danielsimonjr/mathts-signal

## 0.3.3

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-arithmetic@0.4.2
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-matrix@0.16.4
  - @danielsimonjr/mathts-parallel@0.15.1
  - @danielsimonjr/mathts-statistics@0.9.2

## 0.3.2

### Patch Changes

- Updated dependencies [cf88ea3]
  - @danielsimonjr/mathts-parallel@0.15.0
  - @danielsimonjr/mathts-arithmetic@0.4.1
  - @danielsimonjr/mathts-geometry@0.3.1
  - @danielsimonjr/mathts-matrix@0.16.3
  - @danielsimonjr/mathts-statistics@0.9.1

## 0.3.1

### Patch Changes

- ee84e28: Install signal processing independently of the functions package. Existing functions exports and the signal package’s parallel FFT aliases are preserved.
- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [cf03d7a]
- Updated dependencies [ee84e28]
- Updated dependencies [cb88b95]
- Updated dependencies [bce1602]
- Updated dependencies [ee84e28]
  - @danielsimonjr/mathts-core@0.33.2
  - @danielsimonjr/mathts-matrix@0.16.2
  - @danielsimonjr/mathts-parallel@0.14.2
  - @danielsimonjr/mathts-statistics@0.9.0
  - @danielsimonjr/mathts-gpu@0.5.2

## 0.3.0

### Minor Changes

- 7655496: Add windows, waveform generation, smoothing, and signal helpers (SIG-4, #1700): periodic/symmetric `fftbins` & SciPy tuple spec support on `getWindow`/`windowFunction`, SciPy/MATLAB/Mathcad/Mathematica window families (`barthann`, `barthannwin`, `bartlettHannWindow`, `blackmanNuttallWindow`, `cauchyWindow`, `chebwin`, `connesWindow`, `costaper`, `dirichletWindow`, `dpss`, `gausswin`, `generalCosine`, `generalGaussian`, `generalHamming`, `hannPoissonWindow`, `kaiserBesselDerived`, `lanczos`, `lanczosWindow`, `poissonWindow`, `taprect`, `taylorWindow`, `taylorwin`, `triang`, `welchWindow`), waveforms/pulses/modulation (`chirp` options, `gauspuls`, `gmonopuls`, `diric`, `marcumq`, `rectpuls`, `tripuls`, `pulstran`, `sawtoothWave`, `triangleWave`, `modulate`, `demod`, `vco`), smoothing/resampling/phase (`savgolCoeffs`, `savgolFilter`, `savgol` options, `sgolay`, `hampel`, `medfilt` options, `medfilt1`, `medfilt2d`, `symiirorder1`, `symiirorder2`, `resample` polyphase mode, `resamplePoly`, `upsample`, `multirate`, `unwrapPhase` `tol`/`dim`, `unwrap`, `phase`, `phasecor`), framing/quantization/noise/correlation/cepstrum (`buffer`, `framesig`, `shiftdata`, `unshiftdata`, `uencode`, `udecode`, `quantize`, `gaussn`, `onefn`, `whiten`, `walsh`, `lcorr`, `plcorr`, `timecorr`, `cepstrum`, `ccepstrum`, `cepstrogramArray`, `zscore` `ddof`, `standardize`), and Mathematica signal/data helpers (`binaryReadList`, `contourDetect`, `crossingDetect`, `deleteAnomalies`, `deleteMissing`, `findAnomalies`, `findFaces`, `maxDetect`, `minDetect`, `missing`, `padding`, `pitchRecognize`, `resourceSearch`, `synthesizeMissingValues`, `transferFunctionTransform`).
- 99382a8: Add FFT completeness (SIG-1, #1695): unified `n`/`s`, `axis`/`axes`, and `norm` (`'backward' | 'ortho' | 'forward'`) across Fourier transforms, multidimensional `fft2`/`ifft2`/`ifftn`/`rfft2`/`irfft2`/`rfftn`/`irfftn`/`hfft*`/`ihfft*`, `fftshift`/`ifftshift` `axes`, DCT/DST types I–IV and `dctn`/`idctn`/`dstn`/`idstn`, Fast Hankel (`fht`/`ifht`/`fhtoffset`), Discrete Hartley (`dht`/`idht`), Walsh-Hadamard (`fwht`/`ifwht`), `nextFastLen`/`prevFastLen`/`nextpow2`/`pow2`/`bitrevorder`/`digitrevorder`, `fourierParameters`, `nufft`/`nufftn`, convolution/correlation completeness (`convn`/`fftconvolve`/`oaconvolve`/`cconv`/`convmtx`/`corrmtx`/`filter2`/`xcorr2`/`fftfilt` and stateful `lfilter(..., zi)`), cepstrum (`rceps`/`cceps`/`icceps`/`cepstrumArray`), SciPy STFT/spectrogram options, time-frequency transforms (`wvd`/`xwvd`/`xspectrogram`/`pspectrum`/`stftmag2sig`/`emd`/`hht`/`vmd`/`fsst`/`ifsst`/`cpt`/`icpt`), and Durbin-Watson B-spline knot selection.
- a18eac6: Add opt-in WebGPU async signal APIs (`fft2dAsync`, `convolveAsync`, `correlateAsync`), close Wave 5.3 Welch/Bartlett GPU as not-worth-it, and update `docs/reference/functions.md` Accel cells across Waves 0–5 (#1803).
- 8086028: Add filtering API and filter design completeness (SIG-2-p1, #1696): analog filter prototypes (`buttap`, `cheb1ap`, `cheb2ap`, `ellipap`, `besselap`) and band transforms (`lp2lp`, `lp2hp`, `lp2bp`, `lp2bs`), full `analog` / `output: 'ba' | 'zpk' | 'sos'` / `fs` support across `butter`/`cheby1`/`cheby2`/`ellip`/`bessel`, Bessel models (`besself`, `BesselFilterModel`), order estimators (`cheb1ord`, `cheb2ord`, `ellipord` and `analog`/`fs` on `buttord`), `iirfilter`/`iirdesign`, ZPK & prewarped `bilinear`, `impinvar`, `DigitalFilter`/`digitalFilter`/`designfilt`/`filtord`, full `firwin` options plus `fir1`/`firwin2`/`fir2`/`firpm`/`firpmord`/`firtype`/`kaiserord`/`fircls`/`fircls1`/`cfirpm`/`gaussdesign`/`rcosdesign`/`intfilt`/`maxflat`/`yulewalk`, weighted/`fs` `firls` & `remez`, one-call zero-phase `lowpass`/`highpass`/`bandpass`/`bandstop`, N-D `axis` `lfilter`, `filtic`, `filtfilt` (`padtype`/`padlen`/`method: 'gust'`/`axis`), `sosfiltfilt`, analytic `hilbert`, extended `freqz` (`whole`/`fs`), `freqs`, `freqz_sos`, `impz`/`impzlength`/`stepz`/`phasez`/`phasedelay`, `cplxpair`, `eqtflength`, `filternorm`, filter predicates (`isallpass`/`isfir`/`islinphase`/`ismaxphase`/`isminphase`/`isstable`), lattice filters (`tf2latc`/`latc2tf`/`latcfilt`), `polyscale`/`polystab`, `residuez`, `scaleFilterSections`, `tf2sos`/`sos2zp`/`sos2ss`/`ss2zp`/`ss2sos`, and Mathematica spatial filters (`BilateralFilter`, `GradientFilter`, `LaplacianFilter`, `MeanShiftFilter`, `TotalVariationFilter`). Re-exported identically from `@danielsimonjr/mathts-signal`.
- 9956377: Add multirate filters, frequency transformations of allpass and IIR filters, equiripple and response-based filter designs, spline filters, time-scale transforms (constant-Q, wavelet coherence, synchrosqueezing, empirical and tunable-Q wavelets), and order, modal and fatigue analysis of vibrations (#1701).
- 134ff20: Add spectral estimation, linear prediction and signal measurements: the SciPy `welch`, `envelope` and `peak_prominences`; the MATLAB autoregressive, subspace, multitaper and Lomb-Scargle estimates, the conversions of prediction polynomials, the power-band, tone, pulse and state-level measurements, and the alignment functions. `findPeaks`, `periodogram`, `welchPSD`, `spectrogram`, `decimate`, `dtw`, `resamplePoly` and `detrend` have the options of SciPy and MATLAB.
- 8cfdc7a: Add the second part of the filtering and filter-design functions: the SciPy zero-pole-gain, second-order-section, partial-fraction, 2-D correlation, comb, gammatone, minimum-phase and Whittaker-Henderson functions; the MATLAB cascaded-transfer-function functions, `zerophase` and `zp2ss`; the Mathcad `cheby`, `iirlow`, `iirhigh`, `iirpass` and `iirstop`; and the Wolfram Language filter models, kernels and neighborhood filters.
- 134ff20: Add `ShortTimeFFT` and `closestStftDualWindow`, the relative-extrema and wavelet peak finders of SciPy, the Mathcad `burg`, `yulew` and `music`, octave-band frequencies, `InverseSpectrogram` and `PeriodogramArray`, and the wavelet families, functions, transforms, thresholds and best basis of the Wolfram Language.
- 9956377: Add the remaining frequency transformations, least p-th norm and least-squares IIR designs, coupled allpass and wave digital forms, quadratic spline filters, the shock response spectrum and the zoom FFT (#1702).

### Patch Changes

- Updated dependencies [903097d]
- Updated dependencies [f037dfb]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [7e29a12]
- Updated dependencies [f1eaf4b]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [99382a8]
- Updated dependencies [903097d]
- Updated dependencies [829878a]
- Updated dependencies [b6c1673]
- Updated dependencies [829878a]
- Updated dependencies [7655496]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [9956377]
- Updated dependencies [7655496]
- Updated dependencies [2c578bc]
- Updated dependencies [9956377]
- Updated dependencies [8086028]
- Updated dependencies [a18eac6]
- Updated dependencies [1bf890c]
- Updated dependencies [7655496]
- Updated dependencies [8086028]
- Updated dependencies [7d585e7]
- Updated dependencies [b6c1673]
- Updated dependencies [829878a]
- Updated dependencies [903097d]
- Updated dependencies [8086028]
- Updated dependencies [b6c1673]
- Updated dependencies [903097d]
- Updated dependencies [7e29a12]
- Updated dependencies [8cfdc7a]
- Updated dependencies [e4f4f4e]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [b6c1673]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [1ad14ff]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [8cfdc7a]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [903097d]
- Updated dependencies [8cfdc7a]
- Updated dependencies [134ff20]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [b8a116c]
- Updated dependencies [134ff20]
- Updated dependencies [7b7ae0e]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [134ff20]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [23e73b6]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [a7b03ba]
- Updated dependencies [9956377]
- Updated dependencies [7e29a12]
- Updated dependencies [8cfdc7a]
- Updated dependencies [829878a]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [7e29a12]
- Updated dependencies [3daae79]
- Updated dependencies [8334a0a]
- Updated dependencies [5dd9362]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [829878a]
- Updated dependencies [7655496]
- Updated dependencies [8086028]
- Updated dependencies [7d585e7]
- Updated dependencies [cd764a6]
- Updated dependencies [7655496]
- Updated dependencies [829878a]
- Updated dependencies [134ff20]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [829878a]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [be5af3d]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [8086028]
- Updated dependencies [8086028]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [9956377]
- Updated dependencies [7d585e7]
- Updated dependencies [134ff20]
- Updated dependencies [7655496]
- Updated dependencies [9956377]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8cfdc7a]
  - @danielsimonjr/mathts-functions@0.92.0

## 0.2.6

### Patch Changes

- Updated dependencies [d45bbbe]
- Updated dependencies [168eddb]
- Updated dependencies [9bada1e]
- Updated dependencies [c1d3ed6]
- Updated dependencies [8a94522]
- Updated dependencies [364c1c4]
- Updated dependencies [525734a]
- Updated dependencies [6eac9f6]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [74fbe05]
- Updated dependencies [7097e36]
- Updated dependencies [ba6718d]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-functions@0.91.0

## 0.2.5

### Patch Changes

- Updated dependencies [2bcf965]
- Updated dependencies [86500a9]
- Updated dependencies [b75e51c]
- Updated dependencies [8c87b43]
- Updated dependencies [3774cae]
- Updated dependencies [1620594]
- Updated dependencies [022bfe4]
- Updated dependencies [69921e3]
- Updated dependencies [20ccbf2]
- Updated dependencies [8d39d1d]
- Updated dependencies [18dc341]
- Updated dependencies [dcb0ffb]
- Updated dependencies [d42f47c]
- Updated dependencies [cf19efe]
- Updated dependencies [e0dadb0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [9ab885c]
- Updated dependencies [79f310c]
- Updated dependencies [290a140]
- Updated dependencies [b5c3a08]
- Updated dependencies [ec7fd7b]
- Updated dependencies [18dc341]
- Updated dependencies [b86c8ab]
- Updated dependencies [0c49a8a]
- Updated dependencies [f8121e1]
- Updated dependencies [5927253]
- Updated dependencies [f207f7e]
- Updated dependencies [c6a4fa3]
- Updated dependencies [2f8db2b]
- Updated dependencies [2d841de]
- Updated dependencies [dcb0ffb]
- Updated dependencies [0b9aac1]
- Updated dependencies [e8cb640]
- Updated dependencies [29e26c0]
- Updated dependencies [0b1a495]
- Updated dependencies [a00cd83]
- Updated dependencies [98ee4a0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [81a0d18]
- Updated dependencies [4849863]
- Updated dependencies [97f8195]
- Updated dependencies [cbd5fc1]
- Updated dependencies [aaf063e]
- Updated dependencies [78851af]
- Updated dependencies [8bda2e3]
- Updated dependencies [b6ff213]
- Updated dependencies [08c99f6]
- Updated dependencies [37dd8a8]
- Updated dependencies [94adbfe]
- Updated dependencies [8900e2a]
- Updated dependencies [06c0267]
- Updated dependencies [b5b703f]
- Updated dependencies [b42cafd]
- Updated dependencies [8e10287]
- Updated dependencies [b4ecc69]
- Updated dependencies [74b1ee6]
- Updated dependencies [7b5b899]
- Updated dependencies [552e3d5]
- Updated dependencies [41819c8]
- Updated dependencies [9701fdc]
- Updated dependencies [80b5234]
- Updated dependencies [5e3dbc3]
- Updated dependencies [e14eec8]
- Updated dependencies [3c9486e]
- Updated dependencies [bbb98f2]
- Updated dependencies [3fb1416]
- Updated dependencies [2d841de]
- Updated dependencies [714ec07]
- Updated dependencies [df5970b]
- Updated dependencies [c6d0432]
- Updated dependencies [fedf505]
- Updated dependencies [6424bc2]
- Updated dependencies [e4692dd]
- Updated dependencies [9273d01]
- Updated dependencies [6a9b521]
- Updated dependencies [fee64b5]
- Updated dependencies [c8d9c9a]
- Updated dependencies [88ef130]
- Updated dependencies [60c5d29]
- Updated dependencies [977395b]
- Updated dependencies [8d59fe9]
- Updated dependencies [7f076f4]
- Updated dependencies [26a1d1d]
- Updated dependencies [7af1b31]
- Updated dependencies [06d6041]
- Updated dependencies [b7745a5]
- Updated dependencies [7e9dd64]
- Updated dependencies [d1d604c]
- Updated dependencies [0101773]
- Updated dependencies [bbb4f53]
- Updated dependencies [1a810ee]
- Updated dependencies [3752674]
- Updated dependencies [efeb410]
- Updated dependencies [6868b57]
- Updated dependencies [b778195]
- Updated dependencies [dcb0ffb]
- Updated dependencies [b03622e]
- Updated dependencies [1c7c327]
- Updated dependencies [c77aae6]
- Updated dependencies [579ffbb]
- Updated dependencies [a20fd3d]
- Updated dependencies [b7de0d6]
- Updated dependencies [38cfbce]
- Updated dependencies [1c7c327]
- Updated dependencies [d61f604]
- Updated dependencies [6809679]
- Updated dependencies [0e4815f]
- Updated dependencies [c3ac7b9]
- Updated dependencies [7dd41b6]
- Updated dependencies [f336a14]
- Updated dependencies [0f77acd]
- Updated dependencies [70fab7b]
- Updated dependencies [9f52410]
- Updated dependencies [88f1d5d]
- Updated dependencies [2fd4fd1]
- Updated dependencies [bfa8c78]
- Updated dependencies [4a59148]
- Updated dependencies [ab0c97c]
- Updated dependencies [7f11480]
- Updated dependencies [216a765]
- Updated dependencies [72a9891]
- Updated dependencies [6b9bbba]
- Updated dependencies [4f3138b]
- Updated dependencies [7d8e919]
- Updated dependencies [12aa276]
- Updated dependencies [ed68463]
- Updated dependencies [be029e0]
- Updated dependencies [892fd69]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [64c0cec]
- Updated dependencies [d3b4826]
- Updated dependencies [c7a8db6]
- Updated dependencies [9701fdc]
- Updated dependencies [7e9dd64]
- Updated dependencies [c5c2b99]
- Updated dependencies [3f14de9]
- Updated dependencies [dcb0ffb]
- Updated dependencies [2c6a1d4]
- Updated dependencies [5c2fccb]
- Updated dependencies [ad7714c]
- Updated dependencies [5abe71e]
- Updated dependencies [f1fa5ef]
- Updated dependencies [b425364]
- Updated dependencies [de5aa01]
- Updated dependencies [8be374c]
- Updated dependencies [9fb456a]
- Updated dependencies [2bd5665]
- Updated dependencies [ff586ee]
- Updated dependencies [e09df7e]
- Updated dependencies [5a68eda]
- Updated dependencies [f151e6a]
- Updated dependencies [5307163]
- Updated dependencies [2b22295]
- Updated dependencies [884b66d]
- Updated dependencies [76f7a5b]
- Updated dependencies [93c6821]
- Updated dependencies [a37e89c]
- Updated dependencies [195bc6e]
- Updated dependencies [ced6896]
- Updated dependencies [d433ff8]
- Updated dependencies [376a32c]
- Updated dependencies [b03622e]
- Updated dependencies [ad8bcea]
- Updated dependencies [cdd3eaa]
- Updated dependencies [d09a796]
- Updated dependencies [dcb0ffb]
- Updated dependencies [59a9656]
- Updated dependencies [dcb0ffb]
- Updated dependencies [4204569]
- Updated dependencies [79f310c]
- Updated dependencies [898069d]
- Updated dependencies [e01bb6f]
- Updated dependencies [e8ca6d4]
- Updated dependencies [e669b15]
- Updated dependencies [81a0d18]
- Updated dependencies [dcb0ffb]
- Updated dependencies [dcb0ffb]
- Updated dependencies [38990ad]
- Updated dependencies [03bed3f]
- Updated dependencies [b089126]
- Updated dependencies [e3c8bbc]
- Updated dependencies [ceed46f]
- Updated dependencies [2ea38f4]
- Updated dependencies [a0da535]
- Updated dependencies [2d841de]
- Updated dependencies [b6ac8bc]
- Updated dependencies [3256ccd]
- Updated dependencies [e3bf75d]
- Updated dependencies [6321c2e]
- Updated dependencies [80243cb]
- Updated dependencies [75b9cf7]
- Updated dependencies [c345284]
  - @danielsimonjr/mathts-functions@0.90.0

## 0.2.4

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-functions@0.89.1

## 0.2.3

### Patch Changes

- Updated dependencies [90ff360]
- Updated dependencies [576726b]
- Updated dependencies [04df2cc]
- Updated dependencies [576726b]
- Updated dependencies [884eada]
- Updated dependencies [576726b]
- Updated dependencies [576726b]
- Updated dependencies [0c124c0]
- Updated dependencies [576726b]
- Updated dependencies [67c9b6f]
- Updated dependencies [291a3e9]
- Updated dependencies [291a3e9]
- Updated dependencies [90ff360]
- Updated dependencies [576726b]
  - @danielsimonjr/mathts-functions@0.89.0

## 0.2.2

### Patch Changes

- Updated dependencies [8879eea]
- Updated dependencies [9cda207]
- Updated dependencies [a7c47d4]
- Updated dependencies [44d5dd0]
- Updated dependencies [b866b34]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [9cda207]
- Updated dependencies [ba1fdea]
- Updated dependencies [2df36db]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [a5bc409]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [f4df499]
- Updated dependencies [2df36db]
- Updated dependencies [8879eea]
- Updated dependencies [3b2ffe6]
- Updated dependencies [33acba1]
- Updated dependencies [f4df499]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [789a41a]
- Updated dependencies [44d5dd0]
- Updated dependencies [a50902c]
- Updated dependencies [789a41a]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [8879eea]
- Updated dependencies [aaa52d3]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [6c87a8b]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [2df36db]
- Updated dependencies [c12439a]
- Updated dependencies [c12439a]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [ba1fdea]
- Updated dependencies [a5bc409]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [aaa52d3]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [8879eea]
- Updated dependencies [33acba1]
- Updated dependencies [89f1ec7]
- Updated dependencies [44d5dd0]
- Updated dependencies [a7c47d4]
- Updated dependencies [f4df499]
- Updated dependencies [3b2ffe6]
- Updated dependencies [2df36db]
- Updated dependencies [6c87a8b]
- Updated dependencies [c12439a]
- Updated dependencies [44d5dd0]
- Updated dependencies [2df36db]
- Updated dependencies [4966096]
- Updated dependencies [33acba1]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-functions@0.88.0

## 0.2.1

### Patch Changes

- Updated dependencies [a0945d9]
- Updated dependencies [f97d51c]
- Updated dependencies [354d57b]
- Updated dependencies [c0222fa]
- Updated dependencies [5b09394]
- Updated dependencies [6b4e603]
- Updated dependencies [c5ea0d7]
- Updated dependencies [f1a4b33]
- Updated dependencies [b1977e7]
- Updated dependencies [e233385]
- Updated dependencies [03b5d7a]
- Updated dependencies [1dec729]
- Updated dependencies [d297c16]
- Updated dependencies [ab37729]
- Updated dependencies [52f96d8]
- Updated dependencies [fbc5277]
- Updated dependencies [f88c4bc]
- Updated dependencies [4c361f5]
- Updated dependencies [3f8840c]
- Updated dependencies [4304ad1]
- Updated dependencies [e6c3657]
- Updated dependencies [f0d9581]
- Updated dependencies [d9f3a33]
- Updated dependencies [cb23b66]
- Updated dependencies [0c85f33]
- Updated dependencies [01765bf]
- Updated dependencies [90a75f9]
- Updated dependencies [00c530e]
- Updated dependencies [0c85f33]
- Updated dependencies [9f8cbaf]
- Updated dependencies [5b284e3]
- Updated dependencies [d8b3c68]
- Updated dependencies [c4ddb8c]
- Updated dependencies [b473e94]
- Updated dependencies [1629b29]
- Updated dependencies [64c9721]
- Updated dependencies [680d90a]
- Updated dependencies [0e2cfea]
- Updated dependencies [67b7cbb]
- Updated dependencies [2771df1]
- Updated dependencies [7975f0b]
- Updated dependencies [b2a29c7]
- Updated dependencies [d0a18ca]
- Updated dependencies [00d8732]
- Updated dependencies [a41228f]
- Updated dependencies [852f6e2]
- Updated dependencies [4312c30]
- Updated dependencies [e08d7df]
- Updated dependencies [9a720bf]
- Updated dependencies [56e8b0f]
- Updated dependencies [1906ed4]
- Updated dependencies [ba3a7bb]
- Updated dependencies [a5a8eff]
- Updated dependencies [3e089aa]
- Updated dependencies [d21f9cc]
- Updated dependencies [3eadf13]
- Updated dependencies [8e50670]
- Updated dependencies [4467c8a]
- Updated dependencies [5ba5401]
- Updated dependencies [dd3cb3b]
- Updated dependencies [aa18779]
- Updated dependencies [a593d34]
- Updated dependencies [b799410]
- Updated dependencies [d05f7f4]
- Updated dependencies [4cb2099]
- Updated dependencies [64e1e93]
- Updated dependencies [404e8a4]
- Updated dependencies [073ec8b]
- Updated dependencies [2165c36]
- Updated dependencies [bf0c777]
- Updated dependencies [29cc252]
- Updated dependencies [0c767ba]
- Updated dependencies [d2b506e]
  - @danielsimonjr/mathts-functions@0.87.0

## 0.2.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- 531b343: Factory `median`, `mode` and `mad`, and `parallelFFT`, declare real return types in the published `.d.ts`. A strict consumer no longer needs a cast on their result. `median` and `mad` of a vector, a 2-D array, a `Float64Array` or a `Matrix` return `number`, and `mode` returns `number[] | number` (`NaN` for an empty input). `parallelFFT` accepts a `readonly number[]` or a `Float64Array` only: a call with a 2-D array, a `Matrix` or a `Float32Array` is now a compile error, because it gave NaN or threw at run time. The release notes of `mathts-statistics@0.4.15` and `mathts-functions@0.85.0` said that an empty `mode` returns `[]`; it returns `NaN`.
- b5e7dd8: `welchPSD`, `bartlettPSD`, `stft` and `spectrogram` clamp a defaulted frame length (`frameLength`, `nperseg`, `windowSize`) to the signal length, as `scipy.signal.welch` clamps `nperseg`, so a 64-sample signal returns a 33-bin spectrum. An explicit frame longer than the signal still throws (`spectrogram` returns no frames). A frame that is not a power of two uses an exact-length DFT in `welchPSD`, `bartlettPSD`, `stft` and `istft`, so bin `k` is at `k / frameLength` and an `stft` frame has `nperseg` bins; `istft` reads the frame width from its input, and `istft(stft(x))` reconstructs the signal. `stft([])` returns no frames. `spectrogram` no longer throws for a one-sample window or loops for a `hopSize` below 1 (#897).
- Updated dependencies [59581d0]
- Updated dependencies [a66847e]
- Updated dependencies [9f2eefa]
- Updated dependencies [9188123]
- Updated dependencies [e422aa3]
- Updated dependencies [9f3f5d6]
- Updated dependencies [2635bbb]
- Updated dependencies [531b343]
- Updated dependencies [9188123]
- Updated dependencies [efa8b4f]
- Updated dependencies [69f09cc]
- Updated dependencies [ece9539]
- Updated dependencies [a1e3395]
- Updated dependencies [799b0fe]
- Updated dependencies [cee43ac]
- Updated dependencies [f89e84d]
- Updated dependencies [2635bbb]
- Updated dependencies [203ff66]
- Updated dependencies [b5e7dd8]
- Updated dependencies [b95de8a]
- Updated dependencies [9188123]
  - @danielsimonjr/mathts-functions@0.86.0

## 0.1.87

### Patch Changes

- 0421fec: Public FFT/signal fixes (dogfood G18): factory `fft` accepts `Float64Array`; `@danielsimonjr/mathts-signal` exports `fft`/`ifft` aliases; `welchPSD`/`bartlettPSD` throw when the signal is shorter than the frame; `resample(x, num)` matches SciPy Fourier resample; `windowFunction` accepts SciPy `(type, length)` argument order.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [a85e335]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [e47134f]
- Updated dependencies [0421fec]
- Updated dependencies [b5f036d]
- Updated dependencies [e817055]
- Updated dependencies [43e2715]
- Updated dependencies [d3313ec]
- Updated dependencies [6c0194b]
- Updated dependencies [0badf5b]
- Updated dependencies [e51c0d5]
- Updated dependencies [7247de3]
- Updated dependencies [25f7ffa]
- Updated dependencies [5e692c5]
- Updated dependencies [c4daa21]
- Updated dependencies [a07bf29]
- Updated dependencies [93c6e56]
- Updated dependencies [064c834]
- Updated dependencies [39e08ef]
- Updated dependencies [ca97716]
- Updated dependencies [5a0b2e1]
  - @danielsimonjr/mathts-functions@0.85.0

## 0.1.86

### Patch Changes

- Updated dependencies [dca8981]
  - @danielsimonjr/mathts-functions@0.84.0

## 0.1.85

### Patch Changes

- Updated dependencies [52e586e]
- Updated dependencies [2f73d66]
- Updated dependencies [ff20f7c]
- Updated dependencies [be1a7de]
  - @danielsimonjr/mathts-functions@0.83.0

## 0.1.84

### Patch Changes

- Updated dependencies [7dbceb5]
  - @danielsimonjr/mathts-functions@0.82.0

## 0.1.83

### Patch Changes

- Updated dependencies [47dac0f]
- Updated dependencies [790360f]
  - @danielsimonjr/mathts-functions@0.81.0

## 0.1.82

### Patch Changes

- Updated dependencies [685a2b4]
  - @danielsimonjr/mathts-functions@0.80.0

## 0.1.81

### Patch Changes

- Updated dependencies [2c631ff]
  - @danielsimonjr/mathts-functions@0.79.0

## 0.1.80

### Patch Changes

- Updated dependencies [e898069]
  - @danielsimonjr/mathts-functions@0.78.0

## 0.1.79

### Patch Changes

- Updated dependencies [22cb17e]
  - @danielsimonjr/mathts-functions@0.77.0

## 0.1.78

### Patch Changes

- Updated dependencies [5fa92f7]
  - @danielsimonjr/mathts-functions@0.76.0

## 0.1.77

### Patch Changes

- Updated dependencies [c491a7e]
- Updated dependencies [c4ba088]
  - @danielsimonjr/mathts-functions@0.75.0

## 0.1.76

### Patch Changes

- Updated dependencies [05ef781]
- Updated dependencies [3e0e278]
- Updated dependencies [ed1ab85]
  - @danielsimonjr/mathts-functions@0.74.0

## 0.1.75

### Patch Changes

- Updated dependencies [6e3a978]
- Updated dependencies [2979fc5]
- Updated dependencies [e53b514]
- Updated dependencies [c042500]
  - @danielsimonjr/mathts-functions@0.73.0

## 0.1.74

### Patch Changes

- Updated dependencies [8a731dc]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [cb18d71]
- Updated dependencies [67e132f]
- Updated dependencies [1de5cfb]
- Updated dependencies [4245556]
- Updated dependencies [80433ef]
- Updated dependencies [d296f2b]
- Updated dependencies [9f8c4e7]
- Updated dependencies [f312049]
- Updated dependencies [ccb51a6]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [fa0d39c]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [3cb9f92]
  - @danielsimonjr/mathts-functions@0.72.0

## 0.1.73

### Patch Changes

- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-functions@0.71.0

## 0.1.72

### Patch Changes

- 45d691e: Drop the unused `typed-function` dependency (upstream 4.x was never imported by these re-export packages).
- Updated dependencies [b1da434]
- Updated dependencies [fa4e463]
- Updated dependencies [c5e752a]
- Updated dependencies [5ec27a9]
- Updated dependencies [8ed70e9]
- Updated dependencies [8b5cac4]
- Updated dependencies [71f8c3c]
- Updated dependencies [c467f72]
- Updated dependencies [2761c87]
- Updated dependencies [1f0c509]
- Updated dependencies [0b085aa]
- Updated dependencies [1203b0f]
- Updated dependencies [ab33deb]
- Updated dependencies [e2be2c7]
- Updated dependencies [156e4ea]
- Updated dependencies [4f8bceb]
- Updated dependencies [a24444b]
- Updated dependencies [83d8074]
- Updated dependencies [c987ee5]
- Updated dependencies [ec7dcdb]
- Updated dependencies [e59fe83]
- Updated dependencies [c4f28d5]
- Updated dependencies [234726f]
- Updated dependencies [a01adf3]
- Updated dependencies [3f2d4e5]
- Updated dependencies [af7733a]
- Updated dependencies [19c4ba7]
- Updated dependencies [bcfcff4]
- Updated dependencies [3b240fb]
- Updated dependencies [58fdd7a]
- Updated dependencies [914b9b1]
- Updated dependencies [8e16768]
- Updated dependencies [61d46ad]
- Updated dependencies [9dc97c5]
- Updated dependencies [1806a0a]
- Updated dependencies [37c0fd4]
- Updated dependencies [55f6b3a]
- Updated dependencies [d8b1733]
- Updated dependencies [6e7532e]
- Updated dependencies [2fd47ee]
- Updated dependencies [c45524e]
- Updated dependencies [81b76ea]
- Updated dependencies [3400f59]
- Updated dependencies [bf374b0]
- Updated dependencies [18f655b]
- Updated dependencies [66d5896]
- Updated dependencies [ef55d67]
- Updated dependencies [5b9bf24]
- Updated dependencies [d305864]
- Updated dependencies [fbd543e]
- Updated dependencies [5dfc421]
- Updated dependencies [936f37e]
- Updated dependencies [e6fd1c2]
- Updated dependencies [9ee55f8]
- Updated dependencies [d18eed3]
- Updated dependencies [468a9d1]
- Updated dependencies [adfa43f]
- Updated dependencies [b802c14]
- Updated dependencies [5b79083]
- Updated dependencies [0902acd]
- Updated dependencies [2fd47ee]
- Updated dependencies [35ef447]
- Updated dependencies [01e3d57]
- Updated dependencies [5179cec]
- Updated dependencies [fc6c32b]
- Updated dependencies [2b8c5b9]
- Updated dependencies [b24e3ec]
- Updated dependencies [654984e]
- Updated dependencies [f915105]
- Updated dependencies [b540dfd]
- Updated dependencies [760114e]
  - @danielsimonjr/mathts-functions@0.70.0

## 0.1.71

### Patch Changes

- Updated dependencies [02984be]
  - @danielsimonjr/mathts-functions@0.69.0

## 0.1.70

### Patch Changes

- Updated dependencies [75416dc]
  - @danielsimonjr/mathts-functions@0.68.0

## 0.1.69

### Patch Changes

- Updated dependencies [c9229ac]
  - @danielsimonjr/mathts-functions@0.67.0

## 0.1.68

### Patch Changes

- Updated dependencies [4f6365f]
- Updated dependencies [dad40d9]
- Updated dependencies [07fd902]
- Updated dependencies [8b87618]
  - @danielsimonjr/mathts-functions@0.66.0

## 0.1.67

### Patch Changes

- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-functions@0.65.0

## 0.1.66

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-functions@0.64.3

## 0.1.65

### Patch Changes

- Updated dependencies [8789126]
  - @danielsimonjr/mathts-functions@0.64.0

## 0.1.64

### Patch Changes

- Updated dependencies [0592f7b]
  - @danielsimonjr/mathts-functions@0.63.0

## 0.1.62

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.61.0

## 0.1.61

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.60.0

## 0.1.60

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.59.0

## 0.1.59

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.58.0

## 0.1.58

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.57.0

## 0.1.57

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.56.0

## 0.1.56

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.55.0

## 0.1.55

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.54.0

## 0.1.54

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.53.0

## 0.1.53

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.52.0

## 0.1.52

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.51.0

## 0.1.51

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.50.0

## 0.1.50

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.49.0

## 0.1.49

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.48.0

## 0.1.48

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.47.0

## 0.1.47

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.46.0

## 0.1.46

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.45.0

## 0.1.45

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.44.0

## 0.1.44

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.43.0

## 0.1.43

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.42.0

## 0.1.42

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.41.0

## 0.1.41

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.40.0

## 0.1.40

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.39.0

## 0.1.39

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.38.0

## 0.1.38

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.37.0

## 0.1.37

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.36.0

## 0.1.36

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.35.0

## 0.1.35

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.34.0

## 0.1.34

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.33.0

## 0.1.33

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.32.0

## 0.1.32

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.31.0

## 0.1.31

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.30.0

## 0.1.30

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.29.0

## 0.1.29

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.28.0

## 0.1.28

### Patch Changes

- Updated dependencies [1174c41]
  - @danielsimonjr/mathts-functions@0.27.0

## 0.1.27

### Patch Changes

- Updated dependencies [199da08]
  - @danielsimonjr/mathts-functions@0.26.0

## 0.1.26

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-functions@0.25.0

## 0.1.25

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-functions@0.24.0

## 0.1.24

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-functions@0.23.0

## 0.1.23

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-functions@0.22.0

## 0.1.22

### Patch Changes

- Updated dependencies [ea044c4]
  - @danielsimonjr/mathts-functions@0.21.0

## 0.1.21

### Patch Changes

- Updated dependencies [b7784ef]
  - @danielsimonjr/mathts-functions@0.20.0

## 0.1.20

### Patch Changes

- Updated dependencies [abbe883]
  - @danielsimonjr/mathts-functions@0.19.0

## 0.1.19

### Patch Changes

- Updated dependencies [7c53d7f]
  - @danielsimonjr/mathts-functions@0.18.0

## 0.1.18

### Patch Changes

- Updated dependencies [2353e0a]
- Updated dependencies [908f19b]
  - @danielsimonjr/mathts-functions@0.17.0

## 0.1.17

### Patch Changes

- Updated dependencies [557e27f]
  - @danielsimonjr/mathts-functions@0.16.0

## 0.1.16

### Patch Changes

- Updated dependencies [86f786e]
  - @danielsimonjr/mathts-functions@0.15.0

## 0.1.15

### Patch Changes

- Updated dependencies [1df691c]
- Updated dependencies [f2211c8]
  - @danielsimonjr/mathts-functions@0.14.0

## 0.1.14

### Patch Changes

- Updated dependencies [598e72d]
- Updated dependencies [ce8f929]
  - @danielsimonjr/mathts-functions@0.13.0

## 0.1.13

### Patch Changes

- Updated dependencies [779fcde]
- Updated dependencies [5f3b401]
  - @danielsimonjr/mathts-functions@0.12.0

## 0.1.12

### Patch Changes

- Updated dependencies [dc14440]
- Updated dependencies [18871e1]
  - @danielsimonjr/mathts-functions@0.11.0

## 0.1.11

### Patch Changes

- Updated dependencies [dfb1b25]
- Updated dependencies [23642f2]
  - @danielsimonjr/mathts-functions@0.10.0

## 0.1.10

### Patch Changes

- Updated dependencies [c041b4e]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-functions@0.9.0

## 0.1.9

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.8.0

## 0.1.8

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.7.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.6.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.5.0

## 0.1.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.4.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.3.0

## 0.1.3

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.2

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.1

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.5` (special-function fixes) for the matched set.

## 0.1.0

### Minor Changes

- Initial release. Exposes the MathTS signal-processing functions as a focused package that re-exports the 34 `signal` typed-function operations from `@danielsimonjr/mathts-functions` (pinned `0.2.4`). Not a copy.
