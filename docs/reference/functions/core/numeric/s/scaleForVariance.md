# scaleForVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
scaleForVariance(variance: number, ...arrays: ArrayLike<number>[]): number
```

**See Also:** [`divideByScale`](../a-r/divideByScale.md) · [`extrema`](../a-r/extrema.md) · [`neumaierCumsum`](../a-r/neumaierCumsum.md) · [`neumaierSum`](../a-r/neumaierSum.md) · [`pairwiseDot`](../a-r/pairwiseDot.md) · [`pairwiseDotChecked`](../a-r/pairwiseDotChecked.md) · [`pairwiseSum`](../a-r/pairwiseSum.md) · [`pairwiseSumChecked`](../a-r/pairwiseSumChecked.md)
<!-- END GENERATED -->

The power-of-2 scale for a statistic that squares its variance.

## Details

- `scaleForVariance(variance, ...arrays)` returns `1` when `variance` sits in the safe window `[2^-400, 2^+400]` — the plain path loses no digit in the denominator or the numerator of a squared variance.
- Outside the window — including variance `0`, which can stand for squares that underflowed, NaN, and values that overflowed — the caller gets `powerOfTwoScaleOf` of the data instead.
- Constant data then gets its scale too, and its scaled variance is `0` again, so the statistic's result is the same.
- The caller divides the data, recomputes and scales the result back; the scale is exact, so only the exponent changes.

## Options

- None.

## Examples

### Basic Examples

```ts
scaleForVariance(0.5, [1, 2, 3]); // => 1
scaleForVariance(1e300, [1, 2, 3]); // => 2
```

## See Also

[`powerOfTwoScaleOf`](../a-r/powerOfTwoScaleOf.md) is the fallback scale, and [`powerOfTwoBelow`](../a-r/powerOfTwoBelow.md) is the single-number form.
