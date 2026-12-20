---
'@danielsimonjr/mathts-functions': patch
---

Fix FFT-family size and mode arguments (#1594): `fft2d` transforms each axis at its own length instead of padding to the next power of two; `convolve` and `correlate` accept `mode` (`'full'`, `'same'`, `'valid'`) with NumPy slicing; `rfft(x, n)` zero-pads or crops to `n`; `irfft(spec)` defaults `n` to `2 * (m - 1)`; and `sinc` maps arrays, nested arrays, typed arrays and matrices element-wise.
