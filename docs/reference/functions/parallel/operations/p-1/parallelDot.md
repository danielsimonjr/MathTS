# parallelDot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/matmul.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/matmul.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelDot(
  a: Float64Array,
  b: Float64Array,
  options?: MatmulOptions
): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelMatmul`](parallelMatmul.md) · [`parallelMatvec`](parallelMatvec.md) · [`parallelOuter`](../p-2/parallelOuter.md) · [`parallelTranspose`](../p-2/parallelTranspose.md)
<!-- END GENERATED -->

Computes the dot product of two vectors.

## Details

- `parallelDot(a, b, options?)` returns `Promise<ParallelResult<number>>`; `result` is `Σ a[i] * b[i]` for equal-length vectors.
- The worker kernel accumulates with the same pairwise dot as core's `pairwiseDot`, so worker and sequential results agree bitwise; the reduction runs in-process by default (the threshold entry is `'never'`).
- Pass `{ forceParallel: true }` on a warm pool to run the partial dots on the workers; the partials reduce in the calling thread.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const d = await parallelDot(Float64Array.from([1, 2, 3]), Float64Array.from([4, 5, 6]));
// d.result
// expected: 32
```

## See Also

[`parallelNorm`](parallelNorm.md) squares first, and [`parallelMatvec`](parallelMatvec.md) shares the per-row contraction.
