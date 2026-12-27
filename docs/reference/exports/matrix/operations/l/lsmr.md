# lsmr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
lsmr(A: SparseOperatorInput, b: readonly number[], opts?: LsmrOptions): LsmrResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../f-h/gcrotmk.md) · [`lgmres`](lgmres.md) · [`lsqr`](lsqr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a rectangular least-squares problem with LSMR.

## Details

- `lsmr(A, b, opts?)` runs Fong & Saunders' LSMR (MINRES on the normal equations, never forming `AᵀA`), returning `{ x, istop, iterations, normr, normar, norma, conda }` for `min ‖A·x − b‖² + damp² ‖x‖²`.
- `opts.damp`, `opts.atol`, `opts.btol`, `opts.conlim`, `opts.maxIter`, `opts.x0` match the SciPy knobs; a callback `A` supplies its adjoint via `opts.rmatvec`.

## Options

- `opts.damp` — Tikhonov damping (default `0`).
- `opts.atol`, `opts.btol`, `opts.conlim` — stopping tolerances.
- `opts.maxIter`, `opts.x0` — loop control and start.
- `opts.rmatvec` — adjoint action for callback operators.

## Examples

### Basic Examples

```ts
lsmr(
  [
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  [1, 2, 3]
).x; // => [1, 1]
```

## See Also

[`lsqr`](lsqr.md) runs the Paige-Saunders variant, and [`lstsq`](lstsq.md) the direct SVD solve.
