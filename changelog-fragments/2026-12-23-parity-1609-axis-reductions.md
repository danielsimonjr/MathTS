### Added

- NumPy reductions along axes (#1609): the options `axis`, `keepdims`, `where`, `initial`, `dtype` and `out` on the existing reductions, `axis`, `dtype` and `includeInitial` on `cumsum` and `cumprod`, the MATLAB flags of `sum`, `returned` on `weightedMean`, and the new `argmax`, `argmin`, `countNonzero`, `percentile`, `cumulativeSum`, `cumulativeProd`, `amax`, `amin`, `nanmax`, `nanmin`, `nansum`, `nanprod`, `nanargmax`, `nanargmin`, `nancumsum`, `nancumprod`, `nanpercentile` and `nanquantile`.

### Fixed

- `nanmedian` of nested rows or a matrix without a `dim` returned NaN when a row held NaN. It now leaves the NaN out (#1609).
- `cumsum(A, dim)` returned swapped axes for an array with three or more dimensions. The result now has the shape of `A`. compat keeps the layout of mathjs 15.3.0 (#1609).
- TypeScript refused the axis options of `median`, such as `median(rows, { axis: 0 })`, although the function accepts them (#1609).
