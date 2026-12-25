# pyVq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/vq-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/vq-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
pyVq(obs: readonly number[] | readonly (readonly number[])[], codeBook: readonly number[] | readonly (readonly number[])[], checkFinite?: boolean): VqResult
```

**See Also:** [`fitgmdist`](../a-h/fitgmdist.md) · [`kmeans2`](kmeans2.md) · [`kmedoids`](kmedoids.md) · [`vq`](../r-y/vq.md) · [`whiten`](../r-y/whiten.md)
<!-- END GENERATED -->

Reference pure-JavaScript vector quantization on `cdist` (SciPy `py_vq`).

## Details

- `pyVq(obs, codeBook, checkFinite?)` matches `scipy.cluster.vq.py_vq(obs, code_book, check_finite=True)`.
- It computes the full Euclidean `cdist` matrix of `obs` (an `n x d` or 1-D array) against `codeBook` and takes the column minimum, so the only allowed metric is Euclidean; the two inputs must share the same rank and column count.
- The result is `{ code, dist }`, the same shape as [`vq`](../r-y/vq.md), which is the faster direct-scan implementation.

## Examples

### Basic Examples

```ts
pyVq([[0.5], [4.5]], [[0], [5]]); // => { code: [0, 1], dist: [0.5, 0.5] }
pyVq([2, 1], [0, 10]); // => { code: [0, 0], dist: [2, 1] }
```

## See Also

[`vq`](../r-y/vq.md) is the faster direct-scan counterpart.
