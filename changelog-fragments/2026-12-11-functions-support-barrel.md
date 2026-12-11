### Changed

- `@danielsimonjr/mathts-functions`: the non-mathematical public exports (`config`/`runWithConfig`, `chain`, `MatrixIndex`, `importFactory`, `ArgumentsError`, `loadWasm`/`isWasmLoaded`, the `is*` predicates, `isObjectWrappingMap`, `frontToJson`/`frontToLatexTable`, `codataUncertainty`, `help`/`Help`) are now re-exported through the declared `src/support/index.ts` barrel instead of one by one from `src/index.ts` (#2682 step PR 12). The public surface is unchanged; the export lock and every value export's identity are the same.
