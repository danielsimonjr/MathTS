### Changed

- Removed the forced casts in the geometry package (#2691). The vector transforms declare their overloads on wrapper functions instead of asserting the typed function's type, and keep the typed function's metadata. Geometry tests pass out-of-union inputs through `JSON.parse`.
