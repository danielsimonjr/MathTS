### Changed

- `functions`: `cov` and `corrcoef` move from `composite/descriptive-stats.ts` to the new `native/stats/covariance.ts` and are re-exported from the `native/` barrel, because neither calls a factory-built function. `typed/covariance-expressions.ts` now reads them from `native/`, which removes one `layerImportsComposite` edge from the layer baseline (#2682). The public export surface is unchanged.
