---
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-signal': minor
---

Add FFT completeness (SIG-1, #1695): unified `n`/`s`, `axis`/`axes`, and `norm` (`'backward' | 'ortho' | 'forward'`) across Fourier transforms, multidimensional `fft2`/`ifft2`/`ifftn`/`rfft2`/`irfft2`/`rfftn`/`irfftn`/`hfft*`/`ihfft*`, `fftshift`/`ifftshift` `axes`, DCT/DST types I–IV and `dctn`/`idctn`/`dstn`/`idstn`, Fast Hankel (`fht`/`ifht`/`fhtoffset`), Discrete Hartley (`dht`/`idht`), Walsh-Hadamard (`fwht`/`ifwht`), `nextFastLen`/`prevFastLen`/`nextpow2`/`pow2`/`bitrevorder`/`digitrevorder`, `fourierParameters`, `nufft`/`nufftn`, convolution/correlation completeness (`convn`/`fftconvolve`/`oaconvolve`/`cconv`/`convmtx`/`corrmtx`/`filter2`/`xcorr2`/`fftfilt` and stateful `lfilter(..., zi)`), cepstrum (`rceps`/`cceps`/`icceps`/`cepstrumArray`), SciPy STFT/spectrogram options, time-frequency transforms (`wvd`/`xwvd`/`xspectrogram`/`pspectrum`/`stftmag2sig`/`emd`/`hht`/`vmd`/`fsst`/`ifsst`/`cpt`/`icpt`), and Durbin-Watson B-spline knot selection.
