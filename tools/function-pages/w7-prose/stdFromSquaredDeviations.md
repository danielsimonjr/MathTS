The digit-safe root of a sum of squared deviations.

## Details

- `stdFromSquaredDeviations(xs, m2, divisor)` computes `sqrt(m2 / divisor)` with every digit kept, where `m2` is the sum of squared deviations the caller already has.
- The plain root is returned when `m2` is finite and at least the 2^-800 square-sum floor; otherwise the root is computed again for the data divided by an exact power of 2 and multiplied back, which covers subnormal squares, an underflowed sum and an overflowed sum.
- Constant data gives an exact `0`; a NaN or an infinite value in `xs` has no scale and gives the plain result.
- Passing `n`, `n − 1` or `n + 1` as `divisor` selects the uncorrected, unbiased or biased standard deviation.

## Options

- None.

## Examples

### Basic Examples

```ts
const m2 = sumSquaredDeviations([1, 2, 3, 4]);
stdFromSquaredDeviations([1, 2, 3, 4], m2, 4); // => 1.118033988749895
```

## See Also

[`sumSquaredDeviations`](sumSquaredDeviations.md) computes `m2`, and `powerOfTwoScaleOf` supplies the exact power-of-2 scale the scaled fallback divides by.
