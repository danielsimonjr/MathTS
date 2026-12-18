### Changed

- Rename AssemblyScript `algebra` to `matrix-kernels`, expression `function` to `parser-factory`, and functions `gpu`, `matrix` and `unit` to `gpu-kernels`, `matrix-functions` and `unit-functions`. Move matrix shaders beside the GPU backend, merge parallel `ops` into `operations` and rename core `typed` and its tests to `typed-function`. Statistics stays a thin curated wrapper. Public exports and behavior stay unchanged (#2757 PR #12).
