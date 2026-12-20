### Changed

- Removed the forced casts in the geometry package (#2691). The vector transforms return the typed function itself, typed with a single assertion (the unary transform first copies the kernel's own properties onto it so the assertion is valid), so their bundles stay within the size budget. Geometry tests pass out-of-union inputs through `JSON.parse`.
