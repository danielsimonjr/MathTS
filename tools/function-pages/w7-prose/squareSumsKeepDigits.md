Test whether two sums of squares keep every digit.

## Details

- `squareSumsKeepDigits(saa, sbb)` is `true` when both sums are at least the 2^-800 square-sum floor and their product is a normal finite double.
- The caller then uses `saa * sbb` as it is — the square root of the product neither underflowed nor overflowed.
- `false` is the signal to recompute each variable on its own exact power-of-2 scale: divide each variable by `powerOfTwoScaleOf` of its data, form the sums again, and use the scale for the root.
- The floor 2^-800 bounds the rounding error of a subnormal square, so the test is the whole decision, not a heuristic.

## Options

- None.

## Examples

### Basic Examples

```ts
squareSumsKeepDigits(1e-6, 1e-6); // => true
squareSumsKeepDigits(1e-900, 1e-900); // => false
```

## See Also

`powerOfTwoScaleOf` supplies the recomputation scale, and [`stdFromSquaredDeviations`](stdFromSquaredDeviations.md) applies the same floor to a single root.
