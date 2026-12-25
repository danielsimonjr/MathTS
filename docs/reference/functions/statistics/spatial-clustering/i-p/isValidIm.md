# isValidIm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
isValidIm(R: unknown, throwOnInvalid?: boolean, name?: string | null): boolean
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](isMonotonic.md) · [`isValidLinkage`](isValidLinkage.md) · [`linkage`](linkage.md)
<!-- END GENERATED -->

Checks an `(n - 1) x 4` inconsistency matrix.

## Details

- `isValidIm(R, throwOnInvalid?, name?)` matches `scipy.cluster.hierarchy.is_valid_im(R, warning=False, throw=False, name=None)`.
- `R` must be a 2-D array of numbers with at least one row and exactly 4 columns; the mean, standard-deviation and count columns must be non-negative.
- With `throwOnInvalid = true` a failed check throws its message instead of returning `false`; `name` labels the matrix in the message.

## Examples

### Basic Examples

```ts
isValidIm([[0, 1, 1, 1]]); // => true
isValidIm([[0, -1, 1, 1]]); // => false
```

## See Also

[`inconsistent`](../i-p/inconsistent.md) computes the matrix this validates.
