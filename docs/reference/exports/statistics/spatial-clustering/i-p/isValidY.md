# isValidY

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
isValidY(y: unknown, throwOnInvalid?: boolean, name?: string | null): boolean
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Checks a 1-D condensed distance vector of length `n * (n - 1) / 2`.

## Details

- `isValidY(y, throwOnInvalid?, name?)` matches `scipy.spatial.distance.is_valid_y(y, warning=False, throw=False, name=None)`.
- The vector must be one-dimensional and numeric, and its length must be the binomial coefficient `n * (n - 1) / 2` for some integer `n >= 2`.
- With `throwOnInvalid = true` a failed check throws instead of returning `false`; `name` labels the vector in the message.

## Examples

### Basic Examples

```ts
isValidY([1, 2, 3]); // => true
isValidY([1, 2]); // => false
```

## See Also

[`isValidDm`](../i-p/isValidDm.md) validates the redundant square form, and [`numObsY`](../i-p/numObsY.md) reads `n` out of a valid vector.
