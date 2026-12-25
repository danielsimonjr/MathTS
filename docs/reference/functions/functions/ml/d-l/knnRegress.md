# knnRegress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/ml/dbscan-knn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/ml/dbscan-knn.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
knnRegress(train: number[][], labels: number[], query: number[][], k: number): number[]
knnRegress(train: NativeMatrixInput<number[][]>, labels: VectorMatrix, query: NativeMatrixInput<number[][]>, k: number): OutputMatrix
knnRegress(train: VectorMatrix, labels: number[], query: NativeMatrixInput<number[][]>, k: number): OutputMatrix
knnRegress(train: NativeMatrixInput<number[][]>, labels: number[], query: VectorMatrix, k: number): OutputMatrix
knnRegress(train: NativeMatrixInput<number[][]>, labels: number[] | VectorMatrix, query: NativeMatrixInput<number[][]>, k: number): number[] | OutputMatrix
```

**See Also:** [`dbscan`](dbscan.md) · [`knnClassify`](knnClassify.md)
<!-- END GENERATED -->

k-nearest-neighbour regression by the mean of the k closest training targets.

## Details

- For every query row the function finds the `k` nearest rows of `train` by Euclidean distance and returns the plain arithmetic mean of their targets; the targets must be numbers.
- The neighbor search is brute force, with the WASM squared-distance kernel on eligible sizes; `k` larger than the training size uses all of it.
- When any of `train`, `labels` or `query` arrives as a vector or matrix container (a `matrix()` result of the right shape), the prediction returns in the matching container shape instead of an array. The result keeps query order.

## Examples

### Basic Examples

```ts
knnRegress([[0], [1], [10]], [0, 2, 20], [[0.5], [9.5]], 2); // => [1,11]
```

## See Also

[`knnClassify`](knnClassify.md) votes on labels instead of averaging targets, and [`dbscan`](dbscan.md) clusters the same distance data without labels.
