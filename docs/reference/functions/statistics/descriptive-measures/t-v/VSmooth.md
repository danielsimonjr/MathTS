# VSmooth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
VSmooth(v: DescriptiveVector, w: number | DescriptiveVector, opts?: VSmoothOptions): number[]
```

**See Also:** [`TakeLargestBy`](TakeLargestBy.md) · [`TakeSmallest`](TakeSmallest.md) · [`TakeSmallestBy`](TakeSmallestBy.md) · [`TimeObject`](TimeObject.md) · [`VarianceEstimatorFunction`](VarianceEstimatorFunction.md) · [`VariogramFunction`](VariogramFunction.md) · [`WatershedComponents`](../w-z/WatershedComponents.md) · [`Weights`](../w-z/Weights.md)
<!-- END GENERATED -->

Repeated variable-window median smoothing of a vector (`VSmooth(v, w)` parity).

## Details

- For each odd window width in `w`, applies the contracted-endpoint median filter repeatedly until the maximum per-element change is at most `tol` (default `1e-12`) or `{ maxIter }` (default `1000`) passes elapse.
- Each width must be a positive odd integer strictly less than the vector length; widths of a sequence apply in order.
- The input must be non-empty and finite.

## Examples

### Basic Examples

```ts
VSmooth([1, 3, 1, 3, 1], 3); // => [1, 1, 1, 1, 1]
VSmooth([2, 1, 2, 1, 2, 9, 2], 3); // => [2, 2, 2, 2, 2, 2, 2]
```

### Possible Issues

- A width equal to or greater than the vector length throws.

## See Also

[`smoothdata`](../s/smoothdata.md) smooths with configurable windows and methods.
