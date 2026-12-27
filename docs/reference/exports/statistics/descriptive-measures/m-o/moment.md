# moment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moments.ts)

**Surfaces:** functions export

**Usage**

```ts
moment(x: Vec | VectorMatrix, k: number, central?: boolean): number
```

**See Also:** [`centralMoment`](../_-c/centralMoment.md) · [`kurtosis`](../i-l/kurtosis.md) · [`rankdata`](../p-r/rankdata.md) · [`skewness`](../s/skewness.md)
<!-- END GENERATED -->

The k-th raw or central moment of a sample.

## Details

- Central by default: `Σ(x − mean)ᵏ/n`. The third positional argument `false` gives the raw moment `Σxᵏ/n`.
- Order 1 central is 0; order 2 central is the population variance.

## Examples

### Basic Examples

```ts
moment([1, 2, 3, 4], 2); // => 1.25
moment([1, 2, 3, 4], 2, false); // => 7.5
```

## See Also

[`MomentEvaluate`](../m-o/MomentEvaluate.md) evaluates a whole spec of moment kinds.
