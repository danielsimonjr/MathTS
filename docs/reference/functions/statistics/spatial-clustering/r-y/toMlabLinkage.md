# toMlabLinkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
toMlabLinkage(Z: readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md)
<!-- END GENERATED -->

Converts a SciPy 0-based 4-column linkage matrix to MATLAB's 1-based 3-column form.

## Details

- `toMlabLinkage(Z)` matches `scipy.cluster.hierarchy.to_mlab_linkage(Z)`: each row becomes `[leftId + 1, rightId + 1, distance]`.
- `Z` must be a valid linkage matrix (checked with [`isValidLinkage`](../i-p/isValidLinkage.md) in throw mode); an empty array is returned unchanged as an empty array.

## Examples

### Basic Examples

```ts
toMlabLinkage(single([1, 2, 3])); // => [[1, 2, 1], [3, 4, 2]]
```

## See Also

[`fromMlabLinkage`](../a-h/fromMlabLinkage.md) converts in the other direction.
