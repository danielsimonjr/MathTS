# isValidDm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
isValidDm(D: unknown, tol?: number, throwOnInvalid?: boolean, name?: string | null): boolean
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Checks a square, symmetric, zero-diagonal distance matrix.

## Details

- `isValidDm(D, tol?, throwOnInvalid?, name?)` matches `scipy.spatial.distance.is_valid_dm(D, tol=0.0, throw=False, name='D')`.
- With the default `tol = 0` the diagonal must be exactly zero and the matrix exactly symmetric; a positive `tol` allows that much slack, and `Infinity` skips the symmetry and diagonal checks (shape and numeric type still checked).
- With `throwOnInvalid = true` a failed check throws its message instead of returning `false`; `name` labels the matrix in the message (default `'D'`).
- An empty matrix is valid.

## Examples

### Basic Examples

```ts
isValidDm([
  [0, 1],
  [1, 0],
]); // => true
isValidDm([
  [0, 1],
  [1, 1],
]); // => false
```

## See Also

[`isValidY`](../i-p/isValidY.md) validates the condensed counterpart, and [`squareform`](../r-y/squareform.md) converts between the two shapes.
