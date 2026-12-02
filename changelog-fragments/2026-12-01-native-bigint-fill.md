### Fixed

- Preserve bigint entries and implicit sparse zeros when native zeros, ones and identity receive bigint dimensions. Array and matrix sizes are read without changing the supplied shape. (#1875).
