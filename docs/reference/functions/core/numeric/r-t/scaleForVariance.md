# scaleForVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
scaleForVariance(variance: number, ...arrays: ArrayLike<number>[]): number
```

**See Also:** [`divideByScale`](../a-p/divideByScale.md) · [`extrema`](../a-p/extrema.md) · [`neumaierCumsum`](../a-p/neumaierCumsum.md) · [`neumaierSum`](../a-p/neumaierSum.md) · [`pairwiseDot`](../a-p/pairwiseDot.md) · [`pairwiseDotChecked`](../a-p/pairwiseDotChecked.md) · [`pairwiseSum`](../a-p/pairwiseSum.md) · [`pairwiseSumChecked`](../a-p/pairwiseSumChecked.md)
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

`powerOfTwoScaleOf` is the fallback scale, and `powerOfTwoBelow` is the single-number form.
