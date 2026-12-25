# fromMlabLinkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
fromMlabLinkage(Z: readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](average.md) · [`centroidLinkage`](centroidLinkage.md) · [`complete`](complete.md) · [`correspond`](correspond.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md) · [`linkage`](../i-p/linkage.md)
<!-- END GENERATED -->

Converts a MATLAB 1-based 3-column linkage matrix to the SciPy 0-based 4-column form.

## Details

- `fromMlabLinkage(Z)` matches `scipy.cluster.hierarchy.from_mlab_linkage(Z)`: each row `[i, j, dist]` (1-based indices) becomes `[i - 1, j - 1, dist, count]` with the merged cluster's leaf count appended.
- The input must have exactly 3 columns, and its indices must be in `1..2n-1` and reference clusters only after they are formed; violations throw `RangeError`.
- An empty input returns an empty array. The inverse mapping is [`toMlabLinkage`](../r-y/toMlabLinkage.md).

## Examples

### Basic Examples

```ts
fromMlabLinkage([[1, 2, 3]]); // => [[0, 1, 3, 2]]
```

## See Also

[`toMlabLinkage`](../r-y/toMlabLinkage.md) converts in the other direction.
