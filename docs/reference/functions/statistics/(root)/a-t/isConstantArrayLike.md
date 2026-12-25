# isConstantArrayLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/numeric-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/numeric-data.ts)

**Surfaces:** package root

**Usage**

```ts
isConstantArrayLike(xs: ArrayLike<number>): boolean
```

**See Also:** [`exactOrder`](exactOrder.md) · [`flattenForStatistics`](flattenForStatistics.md) · [`typedArrayPairToNumbers`](typedArrayPairToNumbers.md)
<!-- END GENERATED -->

Reports whether every element of an array-like strictly equals the first, which makes the variance exactly 0.

## Details

- `n < 2` is trivially constant. The comparison of each element with the first is strict `===`, no tolerance: `[3, 3.0000000001]` is not constant.
- The check runs before a variance or standard-deviation computation, so a constant input skips the deviation walk entirely and returns 0 without cancellation error.

## Examples

### Basic Examples

```ts
isConstantArrayLike([3, 3, 3]); // => true
isConstantArrayLike([3, 3.0000000001]); // => false
isConstantArrayLike([5]); // => true
isConstantArrayLike([]); // => true
```

## See Also

[`orderedSquaredDeviations`](orderedSquaredDeviations.md) is the walk that a constant input makes unnecessary, and [`exactOrder`](exactOrder.md) is the strict comparator of the selection kernels.
