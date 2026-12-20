---
'@danielsimonjr/mathts-gpu': minor
'@danielsimonjr/mathts-matrix': minor
'@danielsimonjr/mathts-functions': minor
---

Add a WebGL2 backend to `@danielsimonjr/mathts-gpu`, published as the new `@danielsimonjr/mathts-gpu/webgl` subpath. It runs GLSL ES 3.00 kernels on `R32F`/`RG32F` float textures and covers the matrix GPU ops, the functions fused element-wise chains and `sum`/`max`/`min` reductions, and the Stockham FFT. `resolveGpuBackend()` implements the `WebGPU -> WebGL2 -> CPU` chain, and `setGpuBackendPreference()` forces a tier. Matrix `GPUBackend`/`GPUMatrixBackend` and the functions GPU dispatchers fall back to WebGL2 when WebGPU is unavailable, once `@danielsimonjr/mathts-gpu/webgl` has been imported.
