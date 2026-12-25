# wassersteinDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
wassersteinDistance(u: Vec, v: Vec, opts?: { uWeights?: Vec; vWeights?: Vec; }): number
```

**See Also:** [`ecdf`](../a-n/ecdf.md) · [`energyDistance`](../a-n/energyDistance.md) · [`mutualInformation`](../a-n/mutualInformation.md)
<!-- END GENERATED -->

One-dimensional Wasserstein (earth mover's) distance between two samples.

## Details

- `wassersteinDistance(u, v)` returns `Integral |F_u(t) - F_v(t)| dt` over the merged support, computed exactly from the sorted samples with running weight sums, in `O(n log n)`.
- Optional `uWeights` and `vWeights` weight each observation; they are not normalized, and they must be non-negative, of the sample length, and not all zero.
- A `NaN` sample point gives `NaN`, as in SciPy.
- Empty samples throw a `RangeError`; a `VectorMatrix` input takes its vector form.

## Examples

### Basic Examples

```ts
wassersteinDistance([1, 2, 3], [4, 5, 6]); // => 3
wassersteinDistance([0, 0], [1, 2]); // => 1.5
```

### Weighted Samples

```ts
wassersteinDistance([1], [2], { uWeights: [1], vWeights: [1] }); // => 1
```

## See Also

[`energyDistance`](../a-n/energyDistance.md) is the metric alternative of the same family; [`wasserstein_distance_nd`](../p-x/wasserstein_distance_nd.md) covers several dimensions.
