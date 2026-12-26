# scaledDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
scaledDistance(a: ArrayLike<number>, b: ArrayLike<number>): number
```

**See Also:** [`divideByScale`](../a-r/divideByScale.md) · [`extrema`](../a-r/extrema.md) · [`neumaierCumsum`](../a-r/neumaierCumsum.md) · [`neumaierSum`](../a-r/neumaierSum.md) · [`pairwiseDot`](../a-r/pairwiseDot.md) · [`pairwiseDotChecked`](../a-r/pairwiseDotChecked.md) · [`pairwiseSum`](../a-r/pairwiseSum.md) · [`pairwiseSumChecked`](../a-r/pairwiseSumChecked.md)
<!-- END GENERATED -->

Compute Euclidean distance using a running scale.

## Details

- Supply two arrays of equal length. The scale tracks the largest absolute difference seen so far, so squaring a very large or very small difference directly is unnecessary.
- A difference or the final distance can still exceed the range of a `number`. An infinite difference gives `Infinity` even if another difference is `NaN`. Otherwise a `NaN` difference propagates.

## Examples

### Basic Examples

```ts
scaledDistance([0, 0], [3, 4]); // => 5
scaledDistance([1, 2], [1, 2]); // => 0
```

### Possible Issues

```ts
scaledDistance([1e200], [0]); // => 1e200
scaledDistance([Number.MAX_VALUE], [-Number.MAX_VALUE]); // => Infinity
```

## See Also

[`powerOfTwoScaleOf`](../a-r/powerOfTwoScaleOf.md) scales a whole dataset instead, and [`pairwiseDot`](../a-r/pairwiseDot.md) is the accurate dot over the same input pair.
