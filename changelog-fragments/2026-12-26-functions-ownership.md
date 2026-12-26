### Changed

- The GPU package owns convolution, elementwise chains, reductions, FFT dispatch and the WebGL2 fallback. Implicit calls still honor deterministic mode and explicit GPU operations remain available (#3104).
- Moved matrix builders, shape and iteration factories, and boxed linear algebra into the matrix package. The functions and compat APIs keep their existing imports, including the dot and Kronecker product helpers (#3102).
- **Standalone signal processing (#3101)**. `mathts-signal` implements transforms, filters, correlation and related operations. `mathts-functions` re-exports them and registers its WebAssembly bridges. The signal package keeps `fft` and `ifft` as aliases for the parallel transforms.
- Consolidated native kernels into the statistics root. Remove `/kernels` from statistics imports. Moved ranked extrema and random sampling factories into statistics while preserving the functions API and scoped seeds (#3106, #3110).
- The units package now owns the conversion factories behind `to` and `toBest`. The functions and compat entry points keep their existing default offsets (#3105).
