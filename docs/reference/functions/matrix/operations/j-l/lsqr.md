# lsqr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
lsqr(A: SparseOperatorInput, b: readonly number[], opts?: LsqrOptions): LsqrResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../g-i/gcrotmk.md) · [`lgmres`](lgmres.md) · [`lsmr`](lsmr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a rectangular least-squares problem with LSQR.

## Details

- `lsqr(A, b, opts?)` runs Paige & Saunders' LSQR on `min ‖A·x − b‖² + damp² ‖x‖²` and returns `{ x, istop, iterations, r1norm, r2norm, anorm, acond, ... }` matching the SciPy field set.
- The minimum-norm solution comes out for underdetermined systems and the least-squares one for overdetermined systems, without forming `AᵀA`.
- `opts.damp`, `opts.atol`, `opts.btol`, `opts.conlim`, `opts.iterLim`, `opts.x0` match SciPy; a callback `A` supplies its adjoint via `opts.rmatvec`.

## Options

- `opts.damp` — Tikhonov damping (default `0`).
- `opts.atol`, `opts.btol`, `opts.conlim` — stopping tolerances.
- `opts.iterLim`, `opts.x0` — loop control and start.
- `opts.rmatvec` — adjoint action for callback operators.

## Examples

### Basic Examples

```ts
lsqr(
  [
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  [1, 2, 3]
).x; // => [1, 1]
```

## See Also

[`lsmr`](lsmr.md) runs the newer monotone variant, and [`lstsq`](lstsq.md) the direct SVD solve.
