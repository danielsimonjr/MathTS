# isValidLinkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
isValidLinkage(Z: unknown, throwOnInvalid?: boolean, name?: string | null): boolean
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](isMonotonic.md) · [`isValidIm`](isValidIm.md) · [`linkage`](linkage.md)
<!-- END GENERATED -->

Checks an `(n - 1) x 4` hierarchical linkage matrix.

## Details

- `isValidLinkage(Z, throwOnInvalid?, name?)` matches `scipy.cluster.hierarchy.is_valid_linkage(Z, warning=False, throw=False, name=None)`.
- The matrix must be 2-D and non-empty, each row must have exactly 4 numeric columns, and row `i` must reference non-negative indices, distances and counts below the observations available at that step: cluster ids must not exceed `n + i` before they exist, every id pair must be unique across the matrix, and no cluster may hold more than `n` leaves.
- With `throwOnInvalid = true` a failed check throws instead of returning `false`; `name` labels the matrix in the message.

## Examples

### Basic Examples

```ts
isValidLinkage(single([1, 2, 3])); // => true
isValidLinkage([[0, 1, 2, 9]]); // => false
```

## See Also

[`numObsLinkage`](../i-p/numObsLinkage.md) reads the observation count, and [`toTree`](../r-y/toTree.md) converts the matrix to a node tree.
