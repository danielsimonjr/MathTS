### Changed

- `functions`: `moment`, `skewness`, `kurtosis` and `rankdata` now live in `native/stats/moments.ts`, so the native hypothesis tests no longer import the composite layer; the public exports are unchanged (Refs #2682).
