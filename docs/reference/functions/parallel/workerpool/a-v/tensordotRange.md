# tensordotRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/numeric-kernels/tensordot-range.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/numeric-kernels/tensordot-range.ts)

**Surfaces:** package root

**Usage**

```ts
tensordotRange(a: Float64Array, aShape: readonly number[], b: Float64Array, bShape: readonly number[], axesA: readonly number[], axesB: readonly number[], resultShape: readonly number[], outStart: number, outEnd: number): Float64Array
```

<!-- END GENERATED -->

Computes a contiguous range `[outStart, outEnd)` of output elements of a tensor contraction.

## Details

- `tensordotRange(a, aShape, b, bShape, axesA, axesB, resultShape, outStart, outEnd)` contracts axis `axesA[i]` of `a` with axis `axesB[i]` of `b`: every output element is the sum of `a[..] * b[..]` over all index combinations of the contracted axes.
- The result layout is the free (non-contracted) axes of `a` first, then the free axes of `b` — the NumPy convention — read in flat `resultShape` order.
- The inputs are flat row-major `Float64Array` buffers; the shapes and `resultShape` must describe exactly the elements the buffers hold, because the kernel strides the buffers with no shape check (the pool validates before it dispatches).
- The method returns a new `Float64Array` of `outEnd - outStart` elements, whose element `j` is the flat output index `outStart + j`; the caller writes it into the full result at that offset. The worker handler `tensordotChunk` and the sequential fallback of the pool share this kernel.

## Examples

### Basic Examples

Contract axis 1 of a 2 x 3 tensor with axis 0 of a 3 x 2 tensor — the result is a 2 x 2 matrix:

```ts
const a = Float64Array.from([1, 2, 3, 4, 5, 6]); // 2 x 3, row-major
const b = Float64Array.from([10, 20, 30, 40, 50, 60]); // 3 x 2, row-major
Array.from(tensordotRange(a, [2, 3], b, [3, 2], [1], [0], [2, 2], 0, 4)); // => [220, 280, 490, 640]
```

A range of the same contraction, element `j` of the answer being flat output index `1 + j`:

```ts
Array.from(
  tensordotRange(
    Float64Array.from([1, 2, 3, 4, 5, 6]),
    [2, 3],
    Float64Array.from([10, 20, 30, 40, 50, 60]),
    [3, 2],
    [1],
    [0],
    [2, 2],
    1,
    4
  )
); // => [280, 490, 640]
```

## See Also

[`matmulSequential`](matmulSequential.md) is the two-dimensional case, and [`forEachMultiIndex`](forEachMultiIndex.md) walks the contracted axes.
