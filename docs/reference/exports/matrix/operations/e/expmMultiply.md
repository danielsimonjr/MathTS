# expmMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
expmMultiply(A: LinearOperatorLike, B: SparseRhs, opts?: ExpmMultiplyOptions): number[] | number[][] | number[][][]
```

**See Also:** [`eigsSparse`](eigsSparse.md) · [`funmMultiplyKrylov`](../f-h/funmMultiplyKrylov.md) · [`lobpcg`](../l/lobpcg.md) · [`onenormest`](../n-o/onenormest.md)
<!-- END GENERATED -->

Compute `exp(t·A)·B` without forming the exponential.

## Details

- `expmMultiply(A, B, opts?)` applies `exp(t·A)` to `B` with the Al-Mohy–Higham scaling-and-squaring Taylor scheme, running on a dense matrix, sparse matrix, or matrix-free operator `A` and any compatible right-hand side.
- By default it returns the value at `t = 1`; `opts.start` and `opts.stop` (with `opts.num`, `opts.endpoint`) request a linearly spaced sequence `exp(t_k·A)·B` instead.
- `opts.traceA` optionally supplies the known trace for shift stabilization.

## Options

- `opts.start`, `opts.stop`, `opts.num`, `opts.endpoint` — request a time sequence.
- `opts.traceA` — known trace of `A`.

## Examples

### Basic Examples

```ts
expmMultiply(
  [
    [0, 0],
    [0, 0],
  ],
  [1, 2]
); // => [1, 2]
```

## See Also

[`expmv`](expmv.md) wraps this for a single right-hand side with time array support, and `expm` in the bridge category forms the exponential.
