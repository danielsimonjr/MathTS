### Fixed

- **FFT-family size and mode arguments (#1594):**
  - `fft2d` no longer zero-pads non-power-of-two inputs to the next power of two; the spectrum has the shape of the input, as `numpy.fft.fft2` and MATLAB `fft2`.
  - `convolve(a, b, mode)` and `correlate(a, b, mode)` accept `'full'` (default), `'same'` and `'valid'`, sliced relative to the longer input as NumPy does, and throw a TypeError for another mode.
  - `rfft(x, n)` zero-pads or crops the last axis to `n`; `irfft(spec, n?)` defaults `n` to `2 * (m - 1)`; both validate `n`.
  - `sinc` accepts arrays, nested arrays, typed arrays and matrices and maps element-wise, keeping the shape.
