# ward

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
ward(y: DistanceVector | readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md)
<!-- END GENERATED -->

Ward's minimum-variance hierarchy of an observation matrix or condensed distances.

## Details

- `ward(y)` is [`linkage`](../i-p/linkage.md) with the `'ward'` method: the increase of the total within-cluster variance drives the merge choice (Lance-Williams update).
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix (Euclidean distances are then used; ward requires the Euclidean metric on observation matrices).
- The result is an `(n - 1) x 4` linkage matrix `[leftId, rightId, distance, size]` with leaves `0..n-1`.

## Examples

### Basic Examples

```ts
ward([
  [1, 1],
  [1, 2],
  [5, 5],
  [5, 6],
]); // => [[0, 1, 1, 2], [2, 3, 1, 2], [4, 5, 8, 4]]
```

## See Also

[`linkage`](../i-p/linkage.md) exposes every criterion and [`cutTree`](../a-h/cutTree.md) reads flat clusters from the result.
