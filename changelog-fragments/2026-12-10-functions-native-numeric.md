### Changed

- **functions**: Moved 36 plain numeric modules (`functions/src/numeric/*`, excluding `propagate-uncertainty.ts` which imports from `factories/`), `numeric-extra.ts`, and `calculus-extra.ts` into the declared `functions/src/native/` barrel (`functions/src/native/numeric/`), re-exported through `functions/src/native/index.ts`, and updated `docs/Architecture/functions-layers-baseline.json` (-26 `directIndexExports` violations; public surface unchanged) (Refs #2682, Refs #1855).
