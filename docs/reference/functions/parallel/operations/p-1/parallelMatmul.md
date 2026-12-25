# parallelMatmul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/matmul.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/matmul.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelMatmul(
  a: Float64Array,
  aRows: number,
  aCols: number,
  b: Float64Array,
  bCols: number,
  options?: MatmulOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelDot`](parallelDot.md) · [`parallelMatvec`](parallelMatvec.md) · [`parallelOuter`](../p-2/parallelOuter.md) · [`parallelTranspose`](../p-2/parallelTranspose.md)
<!-- END GENERATED -->

Multiplies two row-major matrices, dispatching by threshold.

## Details

- `parallelMatmul(a, aRows, aCols, b, bCols, options?)` returns `Promise<ParallelResult<Float64Array>>` holding the `aRows × bCols` product. Both matrices are flat `Float64Array`s in row-major order; `aCols` must equal the number of rows implied for `b` (its row count).
- The threshold counts multiply-adds: the product parallelizes when `aRows * aCols * bCols` reaches the benchmark-tuned 7 077 888 (192³) — the cost unit is the product size, not the element count of `a`.
- The worker kernel is `matmulRowBlock`, also the kernel of [`matmulSequential`](../../workerpool/a-v/matmulSequential.md), so worker and sequential products agree bit for bit.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const ab = await parallelMatmul(
//   Float64Array.from([1, 2, 3, 4, 5, 6]),
//   2, 3,
//   Float64Array.from([7, 8, 9, 10, 11, 12]),
//   2
// );
// Array.from(ab.result)
// expected: [58, 64, 139, 154]
```

## See Also

[`matmulSequential`](../../workerpool/a-v/matmulSequential.md) is the main-thread kernel, and [`parallelMatvec`](parallelMatvec.md) contracts one axis to a vector.
