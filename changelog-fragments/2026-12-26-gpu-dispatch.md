### Changed

- The GPU package owns convolution, elementwise chains, reductions, FFT dispatch and the WebGL2 fallback. Implicit calls still honor deterministic mode and explicit GPU operations remain available (#3104).
