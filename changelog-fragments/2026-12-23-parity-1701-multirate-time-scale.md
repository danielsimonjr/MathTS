### Added

- **Multirate, time-frequency and DSP functions, part 1 (#1701):** `functions` and `signal` export 86 more names.
  - Frequency transformations and allpass forms: `allpasslp2lp`, `allpasslp2hp`, `allpasslp2bp`, `allpasslp2bs`, `allpasslp2mb`, `allpasslp2xn`, `allpassshift`, `allpassrateup`, `allpasslp2bpc`, `allpasslp2bsc`, `allpasslp2mbc`, `allpasslp2xc`, `allpassbpc2bpc`, `allpassshiftc`, `ca2tf`, `cl2tf`, `allpass2wdf`, `iirftransf`, `iirlp2lp`, `iirlp2hp`, `iirlp2bp`, `iirlp2bs`, `iirlp2bpc`, `iirlp2bsc`, `iirbpc2bpc`, `euclidfactors`.
  - Multirate: `interpolateSignal`, `fillgaps`, `iscola`, `upfirdn`, `downsample`.
  - Filter designs: `firceqrip`, `ifir`, `firlp2lp`, `firlp2hp`, `firgr`, `fircband`, `firminphase`, `firnyquist`, `firhalfband`, `fireqint`, `firpr2chfb`, `designHalfbandIIR`, `iirlinphase`, `designMultirateFIR`, `designHalfbandFIR`, `designFracDelayFIR`, `designLowpassFIR`, `designHighpassFIR`, `designBandpassFIR`, `designBandstopFIR`, `designLowpassIIR`, `designHighpassIIR`, `designBandpassIIR`, `designBandstopIIR`, `designNotchPeakIIR`, `firlpnorm`, `iirgrpdelay`.
  - Splines and chirp z-transform: `cspline1d`, `cspline1dEval`, `cspline2d`, `gaussSpline`, `ChirpZTransform`, `czt`, `cztPoints`.
  - Time-frequency: `cqt`, `ewt`, `tqwt`, `wcoherence`, `wsst`, `modwt`, `modwpt`, `tfridge`.
  - Vibration: `tsa`, `envspectrum`, `rainflow`, `modalfrf`, `modalfit`, `modalsd`, `rpmfreqmap`, `rpmordermap`, `orderspectrum`, `ordertrack`, `orderwaveform`, `tachorpm`, `rpmtrack`.
- **Options of existing signal functions (#1701):** `cwt` has an options form with the analytic Morse, Morlet and bump wavelets, `resamplePoly` and `resample` with `method: 'poly'` take the filter length `n` and the Kaiser `beta` of MATLAB, and `iircomb` takes the attenuation `ab` that defines the bandwidth.

### Fixed

- **`dutycycle` with a NaN (#1701):** `dutycycle(tau, prf)` returns `NaN` when one of the two numbers is `NaN`, as the other functions of numbers do; it threw a `RangeError`.
