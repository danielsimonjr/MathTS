# knnClassify

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/ml/dbscan-knn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/ml/dbscan-knn.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
knnClassify(train: number[][], labels: (string | number)[], query: number[][], k: number): (string | number)[]
knnClassify(train: NativeMatrixInput<number[][]>, labels: VectorMatrix, query: NativeMatrixInput<number[][]>, k: number): OutputMatrix
knnClassify(train: VectorMatrix, labels: (string | number)[], query: NativeMatrixInput<number[][]>, k: number): OutputMatrix
knnClassify(train: NativeMatrixInput<number[][]>, labels: (string | number)[], query: VectorMatrix, k: number): OutputMatrix
knnClassify(train: NativeMatrixInput<number[][]>, labels: VectorMatrix | (string | number)[], query: NativeMatrixInput<number[][]>, k: number): (string | number)[] | OutputMatrix
```

**See Also:** [`dbscan`](dbscan.md) · [`knnRegress`](knnRegress.md)
<!-- END GENERATED -->

k-nearest-neighbour classification by majority vote of the k closest training rows.

## Details

- For every query row the function finds the `k` nearest rows of `train` by Euclidean distance and predicts the label with the most votes. A tie is broken by the label of the single nearest point among the tied labels.
- Labels may be strings or numbers, and need not be ordered. The result holds one label per query row in query order.
- The neighbor search is brute force over Euclidean distances; when the sizes fit the measured policy and the WASM module is loaded, the squared-distance matrix is computed by a WASM kernel. `k` larger than the training size uses all the available rows.
- When any of `train`, `labels` or `query` arrives as a vector or matrix container (a `matrix()` result of the right shape), the prediction returns in the matching container shape instead of an array.

## Examples

### Basic Examples

```ts
knnClassify(
  [
    [0, 0],
    [0, 1],
    [10, 10],
    [11, 11],
  ],
  ['a', 'a', 'b', 'b'],
  [
    [0.5, 0.5],
    [10.5, 10.5],
  ],
  3
); // => ["a","b"]
knnClassify([[0], [10]], ['x', 'y'], [[3]], 1); // => ["x"]
```

## See Also

[`knnRegress`](knnRegress.md) averages the `k` nearest targets instead of voting, and [`dbscan`](dbscan.md) clusters without labels.
