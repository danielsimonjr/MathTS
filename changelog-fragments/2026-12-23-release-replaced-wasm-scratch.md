### Fixed

- **WASM scratch reuse:** when pointer-ABI scratch grows, the previous managed buffer is unpinned and released so repeated growth keeps a single live scratch pin.
