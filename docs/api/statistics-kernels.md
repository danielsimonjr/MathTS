# @danielsimonjr/mathts-statistics/kernels API Reference

Native statistics kernels of `@danielsimonjr/mathts-statistics`, used by the functions and statistics packages. These kernels were the separate `@danielsimonjr/mathts-statistics-kernels` package (`packages/statistics-kernels/`) before it was merged into `@danielsimonjr/mathts-statistics`.

The kernels depend on arithmetic, core, geometry and matrix. They implement the native kernels for sums, means, variances, medians, modes, quantiles, partition selection, correlation and cumulative sums. Consumers normally use @danielsimonjr/mathts-statistics or @danielsimonjr/mathts-functions rather than these kernels directly.

- **Package:** `@danielsimonjr/mathts-statistics` 0.6.0, subpath `./kernels`
- **Directory:** `statistics/` (`statistics/src/native.ts`)
- **Dependencies:** `mathts-arithmetic`, `mathts-core`, `mathts-geometry`, `mathts-matrix`
- **Entry points:** `./kernels`

## Installation

```bash
npm install @danielsimonjr/mathts-statistics
```

## Exports

67 exported names, read from the built entry of this package.

### function (66)

`_kendallTauCore`, `acf`, `assertNumpyQuantileMethod`, `blendNumber`, `centralMoment`, `countNumberLeaves`, `createCompatBridgeSum`, `createCompatMode`, `createCompatProd`, `createCorr`, `createCumSum`, `createMad`, `createMax`, `createMean`, `createMedian`, `createMin`, `createMode`, `createPartitionSelect`, `createProd`, `createQuantileSeq`, `createSelectedCorr`, `createStd`, `createSum`, `createVariance`, `createVarianceDdof`, `describe`, `detrend`, `ewma`, `exactOrder`, `flattenForStatistics`, `foldNumberLeaves`, `gmean`, `histogram`, `hmean`, `iqr`, `isConstantArrayLike`, `kendallPExact`, `kendallShouldUseExact`, `kendallTau`, `kurtosis`, `moment`, `movingAverage`, `orderStatistics`, `orderedSquaredDeviations`, `parseQuantileThirdArg`, `partitionSelectInPlace`, `productNumberLeaves`, `ptp`, `quantileOfSorted`, `quantileOfUnsorted`, `quantilePlan`, `rankdata`, `reduceExtreme`, `rejectMisusedIndexedSum`, `sem`, `skewness`, `spearman`, `sumNumberLeaves`, `trimmedMean`, `typedArrayPairToNumbers`, `variation`, `weightedMean`, `weightedMedian`, `weightedQuantile`, `weightedVariance`, `zscore`

### object (1)

`NUMBER_ARITH`

## See also

- [statistics/README.md](../../statistics/README.md) — package README
- [statistics.md](./statistics.md) — `@danielsimonjr/mathts-statistics` API reference
- [API index](./README.md)
