Dot product with pairwise summation of the products.

## Details

- `pairwiseDot(a, b)` computes `Σ aᵢ·bᵢ` with the pairwise tree of `pairwiseSum` applied to the products, without materializing a product array.
- A naive `s += a[i]*b[i]` loop carries the same `O(n)·ε` error as a naive sum; on an ill-conditioned dot (large mean × small factor) the measured gap against `np.dot`, which sums pairwise, is about 18×, and this closes it.
- The cost is the same number of flops as the naive loop.
- Optional `start` and `end` select a window of both arrays.
- The two arrays are assumed to have the same length; callers guard the length.

## Options

- None.

## Examples

### Basic Examples

```ts
pairwiseDot([1, 2, 3], [4, 5, 6]); // => 32
```

### A Window

```ts
pairwiseDot([1, 2, 3, 4], [10, 20, 30, 40], 1, 3); // => 130
```

## See Also

[`pairwiseDotChecked`](pairwiseDotChecked.md) rejects non-number elements, and [`pairwiseSum`](pairwiseSum.md) is the same tree for a single sequence.
