# bicgstabl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
bicgstabl(A: SparseOperatorInput, b: readonly number[], opts?: BicgstablOptions): SparseKrylovResult
```

**See Also:** [`bicg`](bicg.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../g-i/gcrotmk.md) · [`lgmres`](../j-l/lgmres.md) · [`lsmr`](../j-l/lsmr.md) · [`lsqr`](../j-l/lsqr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a linear system with stabilized biconjugate gradients (`BiCGStab(ℓ)`).

## Details

- `bicgstabl(A, b, opts?)` solves `A·x = b` with the polynomial degree `ell` (default `2`) added on top of the BiCGStab update; larger `ell` damps more of the residual oscillation.
- Returns `{ x, iterations, converged, residual }`, with `residual` the final true relative residual against `tol` (default `1e-10`).
- A preconditioner applies inside every inner matvec; see [`pcg`](../p-1/pcg.md) for the shared options.
- `ell` must be a positive integer.

## Options

- `opts.ell` — stabilization degree, a positive integer (default `2`).
- `opts.tol`, `opts.maxIter`, `opts.x0`, `opts.preconditioner` — the shared Krylov options; see [`pcg`](../p-1/pcg.md).

## Examples

### Basic Examples

```ts
bicgstabl(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).converged; // => true
```

### Scope

```ts
bicgstabl(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x; // => [0.09090909090909091, 0.6363636363636364]
```

## See Also

[`bicg`](bicg.md) is the unstabilized method, [`cgs`](../c-1/cgs.md) squares the gradient, and [`pcg`](../p-1/pcg.md) is the Hermitian case.
