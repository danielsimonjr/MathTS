# TakeSmallestBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
TakeSmallestBy<T>(list: readonly T[] | ArrayLike<T>, fn: (item: T, index: number) => number, n?: number): T[]
```

**See Also:** [`TakeLargestBy`](TakeLargestBy.md) · [`TakeSmallest`](TakeSmallest.md) · [`TimeObject`](TimeObject.md) · [`VSmooth`](VSmooth.md) · [`VarianceEstimatorFunction`](VarianceEstimatorFunction.md) · [`VariogramFunction`](VariogramFunction.md) · [`WatershedComponents`](../w-z/WatershedComponents.md) · [`Weights`](../w-z/Weights.md)
<!-- END GENERATED -->

The `n` elements of a list with the smallest `fn(element)` scores, smallest first (`TakeSmallestBy` parity).

## Details

- Returns the elements (not the scores), with stable original-order tie-breaking.
- `n` defaults to `1` and clamps at the list length; an empty list or `n = 0` returns `[]`.
- `fn` must return a number; NaN scores rank last.

## Examples

### Basic Examples

```ts
TakeSmallestBy(['ab', 'cde', 'f'], (x) => x.length, 2); // => ['f', 'ab']
```

## See Also

[`TakeLargestBy`](TakeLargestBy.md) is the descending counterpart.
