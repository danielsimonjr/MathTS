---
'@danielsimonjr/mathts-matrix': minor
'@danielsimonjr/mathts-arithmetic': minor
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-compat': patch
---

NumPy reductions along axes (#1609). `sum`, `prod`, `mean`, `median`, `max`, `min`, `std`, `variance`, `ptp` and the `nan*` reductions accept `axis`, `keepdims`, `where`, `initial`, `dtype` and `out` where NumPy does; `sum` also accepts the MATLAB flags `'omitnan'`, `'all'`, `'native'` and `'double'`. `cumsum` and `cumprod` accept `axis`, `dtype` and `includeInitial`, and `weightedMean` accepts `axis`, `keepdims` and `returned`. New functions: `argmax`, `argmin`, `nanargmax`, `nanargmin`, `countNonzero`, `nanmax`, `nanmin`, `nansum`, `nanprod`, `nancumsum`, `nancumprod`, `cumulativeSum`, `cumulativeProd`, `percentile`, `nanpercentile`, `nanquantile`, `amax` and `amin`.
