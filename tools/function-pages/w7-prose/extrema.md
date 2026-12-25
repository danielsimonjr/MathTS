The minimum and the maximum of a range, with the index of each.

## Details

- `extrema(xs, start?, end?)` scans `xs[start..end)` once and returns `{ min, max, minIdx, maxIdx }`.
- An equal later value does not replace the first one, so the indexes are the first occurrence of each extreme.
- A NaN holds the whole result: `min` and `max` become NaN and both indexes point at the first NaN, matching `np.min` and `np.max`.
- An empty range gives `Infinity`, `-Infinity` and index `-1` for both.
- An input that is not array-like throws a `TypeError` that names the caller.

## Options

- None.

## Examples

### Basic Examples

```ts
extrema([3, 1, 4, 1, 5, 9, 2, 6]); // => { min: 1, max: 9, minIdx: 1, maxIdx: 5 }
```

### A Window

```ts
const range = extrema([2, 8, 4], 1);
range.min; // => 4
range.max; // => 8
```

## See Also

[`pairwiseSum`](pairwiseSum.md) and [`pairwiseDot`](pairwiseDot.md) reduce with summation trees, and `norm2` is the scaled 2-norm.
