`pairwiseDot` that answers `undefined` on a non-number element.

## Details

- `pairwiseDotChecked(a, b)` multiplies and sums with the same pairwise tree and bits as `pairwiseDot` for number input, and returns `undefined` when any element of either array that it reads is not a number.
- The type check runs inside the multiply-add loop, so no second pass is needed.
- The two arrays are assumed to have the same length; calls guard the length.

## Options

- None.

## Examples

### Basic Examples

```ts
pairwiseDotChecked([1, 2], [3, 4]); // => 11
pairwiseDotChecked([1, 2], ['x', 4]); // => undefined
```

## See Also

[`pairwiseDot`](pairwiseDot.md) is the unchecked default, and [`pairwiseSumChecked`](pairwiseSumChecked.md) applies the same convention to a single sequence.
