Row-major strides of a tensor shape.

## Details

- `rowMajorStrides(shape)` returns one stride per axis, in the same order as `shape`; the last axis has stride 1 and each earlier stride is the product of all later axis sizes.
- The shape may have any rank, including rank 0, where the result is `[]`.
- The result is a plain array, so a caller can pass it to any consumer without a copy.

## Options

- None.

## Examples

### Basic Examples

```ts
rowMajorStrides([2, 3, 4]); // => [12, 4, 1]
rowMajorStrides([]); // => []
```

## See Also

The [tensor layout entry points](../../../../functions.md) of `@danielsimonjr/mathts-tensor` consume these strides; `extrema` and `pairwiseSum` are the other single-pass numeric reductions of this category.
