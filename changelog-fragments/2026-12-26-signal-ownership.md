### Changed

- **Standalone signal processing (#3101)**. `mathts-signal` implements transforms, filters, correlation and related operations. `mathts-functions` re-exports them and registers its WebAssembly bridges. The signal package keeps `fft` and `ifft` as aliases for the parallel transforms.
