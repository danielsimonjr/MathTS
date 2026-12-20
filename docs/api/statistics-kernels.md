# @danielsimonjr/mathts-statistics-kernels API Reference

Native statistics kernels used by the functions and statistics packages.

statistics-kernels depends on arithmetic, core, geometry and matrix. It builds the native kernels for sums, means, variances, medians, modes, quantiles, partition selection, correlation and cumulative sums. Consumers normally use @danielsimonjr/mathts-statistics or @danielsimonjr/mathts-functions rather than these kernels directly.

- **Package:** `@danielsimonjr/mathts-statistics-kernels` 0.1.0
- **Directory:** `packages/statistics-kernels/`
- **Dependencies:** `mathts-arithmetic`, `mathts-core`, `mathts-geometry`, `mathts-matrix`
- **Entry points:** `.`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-statistics-kernels
```

## Exports

67 exported names, read from the built entry of this package.

### function (66)

`_kendallTauCore`, `acf`, `assertNumpyQuantileMethod`, `blendNumber`, `centralMoment`, `countNumberLeaves`, `createCompatBridgeSum`, `createCompatMode`, `createCompatProd`, `createCorr`, `createCumSum`, `createMad`, `createMax`, `createMean`, `createMedian`, `createMin`, `createMode`, `createPartitionSelect`, `createProd`, `createQuantileSeq`, `createSelectedCorr`, `createStd`, `createSum`, `createVariance`, `createVarianceDdof`, `describe`, `detrend`, `ewma`, `exactOrder`, `flattenForStatistics`, `foldNumberLeaves`, `gmean`, `histogram`, `hmean`, `iqr`, `isConstantArrayLike`, `kendallPExact`, `kendallShouldUseExact`, `kendallTau`, `kurtosis`, `moment`, `movingAverage`, `orderStatistics`, `orderedSquaredDeviations`, `parseQuantileThirdArg`, `partitionSelectInPlace`, `productNumberLeaves`, `ptp`, `quantileOfSorted`, `quantileOfUnsorted`, `quantilePlan`, `rankdata`, `reduceExtreme`, `rejectMisusedIndexedSum`, `sem`, `skewness`, `spearman`, `sumNumberLeaves`, `trimmedMean`, `typedArrayPairToNumbers`, `variation`, `weightedMean`, `weightedMedian`, `weightedQuantile`, `weightedVariance`, `zscore`

### object (1)

`NUMBER_ARITH`

## See also

- [packages/statistics-kernels/README.md](../../packages/statistics-kernels/README.md) — package README
- [API index](./README.md)
