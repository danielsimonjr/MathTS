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
