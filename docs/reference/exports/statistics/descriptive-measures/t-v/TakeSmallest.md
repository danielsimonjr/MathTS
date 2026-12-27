# TakeSmallest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
TakeSmallest(list: DescriptiveVector, n?: number): number[]
```

**See Also:** [`TakeLargestBy`](TakeLargestBy.md) · [`TakeSmallestBy`](TakeSmallestBy.md) · [`TimeObject`](TimeObject.md) · [`VSmooth`](VSmooth.md) · [`VarianceEstimatorFunction`](VarianceEstimatorFunction.md) · [`VariogramFunction`](VariogramFunction.md) · [`WatershedComponents`](../w-z/WatershedComponents.md) · [`Weights`](../w-z/Weights.md)
<!-- END GENERATED -->

The `n` smallest numeric elements of a sample, ascending (`TakeSmallest` parity).

## Details

- `n` defaults to `1` and clamps at the sample length; an empty sample or `n = 0` returns `[]`.
- NaN entries rank last.

## Examples

### Basic Examples

```ts
TakeSmallest([3, 1, 2], 2); // => [1, 2]
```

## See Also

[`TakeSmallestBy`](TakeSmallestBy.md) scores a key function instead, and [`mink`](../m-o/mink.md) returns indices too.
