# orderStatistics

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
orderStatistics(work: Float64Array, plan: { leftIdx: number; rightIdx: number; }, ordered: boolean): [number, number]
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Reads the two order statistics a quantile plan names out of a `Float64Array`, sorting first or selecting in place.

## Details

- With `ordered: true` the array is already ascending and the two values are plain reads at `leftIdx` and `rightIdx`.
- With `ordered: false` the array is in input order and the function selects in place: the left value comes out of `quickSelectInPlace` and the right value is the smallest remaining element right of the left end, so the buffer is reordered but never fully sorted.
- The reordering is the same one [`quantileOfUnsorted`](quantileOfUnsorted.md) leaves behind; keep a copy when the caller needs the input order.

## Examples

### Basic Examples

```ts
const osS = Float64Array.from([1, 3, 5, 7, 9]);
orderStatistics(osS, { leftIdx: 1, rightIdx: 3 }, true); // => [3, 7]
const osU = Float64Array.from([5, 1, 9, 3, 7]);
orderStatistics(osU, { leftIdx: 2, rightIdx: 3 }, false); // => [5, 7]
```

## See Also

[`quantileOfUnsorted`](quantileOfUnsorted.md) is the caller that blends the pair, and [`quantilePlan`](quantilePlan.md) produces the plan whose indexes this reads.
