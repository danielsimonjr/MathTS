# energyDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/distances.ts)

**Surfaces:** functions export

**Usage**

```ts
energyDistance(u: Vec, v: Vec): number
```

**See Also:** [`ecdf`](ecdf.md) · [`mutualInformation`](../m-w/mutualInformation.md) · [`wassersteinDistance`](../m-w/wassersteinDistance.md)
<!-- END GENERATED -->

Energy distance of two samples: `sqrt(2*E|U-V| - E|U-U'| - E|V-V'|)`.

## Details

- The three means come from V-statistics, so every pair contributes, including `i = j`.
- The result is `0` exactly when the two distributions agree; the negative part is clamped at 0 before the square root.
- Empty samples throw a `RangeError`.
- A `VectorMatrix` input takes its vector form.

## Examples

### Basic Examples

```ts
energyDistance([1, 2, 3], [4, 5, 6]); // => 2.054804667656325
energyDistance([1, 2, 3], [1, 2, 3]); // => 0
```

## See Also

[`wassersteinDistance`](../m-w/wassersteinDistance.md) is the 1D earth-mover distance; [`ecdf`](ecdf.md) evaluates the distribution function the distance compares.
