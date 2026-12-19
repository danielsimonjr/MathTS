### Changed

- Remove forced casts from core source and tests. Check source and test counts separately for each package in CI and before push (#2691).
- Check the required AssemblyScript exports before the functions loader caches a WASM module.
- Share matrix dispatch and unit conversion logic to keep the existing bundle size limits.
- Preserve the mathjs error message for logarithms of negative bigints on Bun.
