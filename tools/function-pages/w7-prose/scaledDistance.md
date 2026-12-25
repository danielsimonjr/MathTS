The Euclidean distance that never overflows or underflows.

## Details

- `scaledDistance(a, b)` computes `‖a − b‖₂` with the BLAS `dnrm2` running-scale technique applied to the differences, so it neither overflows to `Infinity` nor flushes a small difference to a silent `0`.
- The scale tracks the largest residual `a[i] − b[i]` seen, not the inputs, so the result stays accurate even when `a` and `b` are individually huge.
- An infinite difference gives `Infinity` immediately; a NaN in a difference gives NaN (IEEE 754 `hypot` semantics).
- The two arrays are assumed to have the same length; callers guard the length.

## Options

- None.

## Examples

### Basic Examples

```ts
scaledDistance([0, 0], [3, 4]); // => 5
scaledDistance([1, 2], [1, 2]); // => 0
```

## See Also

`powerOfTwoScaleOf` scales a whole dataset instead, and [`pairwiseDot`](pairwiseDot.md) is the accurate dot over the same input pair.
