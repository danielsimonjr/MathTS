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

Contracts two tensors over one flat range of output elements.

## Details

- `tensordotRange(a, aShape, b, bShape, axesA, axesB, resultShape, outStart, outEnd)` computes only the output elements `[outStart, outEnd)` of the flat result and returns a fresh `Float64Array` of exactly `outEnd - outStart` elements.
- The contraction pairs axis `axesA[i]` of `a` with axis `axesB[i]` of `b` and sums the products over the contracted pairs. The result layout is the free axes of `a` first, then the free axes of `b` — the NumPy convention.
- Both inputs are read through row-major strides, and the contracted index set is visited in row-major order with [`forEachMultiIndex`](forEachMultiIndex.md).
- The worker task `tensordotChunk` runs the same kernel over its range, so the sequential and worker forms agree bit for bit. The kernel is pure JavaScript and imports only workerpool-local modules, so the worker bundle loads it without `core` or `parallel`.

## Examples

### Basic Examples

```ts
const td = tensordotRange(
  Float64Array.from([1, 2, 3, 4]),
  [2, 2],
  Float64Array.from([5, 6, 7, 8]),
  [2, 2],
  [1],
  [0],
  [2, 2],
  0,
  4
);
Array.from(td); // => [19, 22, 43, 50]
```

## See Also

[`forEachMultiIndex`](forEachMultiIndex.md) visits the same index sets, and [`matmulSequential`](matmulSequential.md) is the two-axis special case.
