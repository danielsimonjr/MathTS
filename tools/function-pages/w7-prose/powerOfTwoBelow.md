The power of 2 at or below a finite positive number.

## Details

- `powerOfTwoBelow(max)` returns the power of 2 with `p <= max < 2 * p`.
- The exponent is corrected after `Math.log2`, which can round up to the next integer for values just below a power of 2.
- The result is exact, including in the subnormal range, so dividing by it changes only the exponent of a value — an exact `2^-k` division that loses no digits.

## Options

- None.

## Examples

### Basic Examples

```ts
powerOfTwoBelow(5); // => 4
powerOfTwoBelow(8); // => 8
```

## See Also

`powerOfTwoScaleOf` applies this to a whole dataset, and `scaleForVariance` widens the test to variance-based callers.
