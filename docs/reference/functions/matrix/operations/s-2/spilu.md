# spilu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
spilu(A: SparseMatrixInput, opts?: SpiluOptions): SuperLU
```

**See Also:** [`factorized`](../e-f/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](sparseInv.md) · [`sparseMatrixPower`](sparseMatrixPower.md) · [`splu`](splu.md) · [`spnorm`](spnorm.md) · [`spsolve`](spsolve.md) · [`spsolveTriangular`](spsolveTriangular.md)
<!-- END GENERATED -->

Incomplete LU factorization with SuperLU's ILU options.

## Details

- `spilu(A, opts?)` factorizes a square sparse matrix with drop tolerance (`dropTol`, default `1e-4`) and fill cap (`fillFactor`, default `10`), returning a `SuperLU` factor object with `.solve` for downstream solves; `permcSpec` chooses the column ordering (`'COLAMD'` default).

## Options

- `opts.dropTol` — drop entries below it (default `1e-4`).
- `opts.fillFactor` — fill cap (default `10`).
- `opts.permcSpec` — ordering (`'COLAMD'`, `'Natural'`, `'MMD_ATA'`, `'MMD_AtPlusA'`).
- `opts.diagPivotThresh` — pivot threshold (default `0.1`).

## Examples

### Basic Examples

```ts
const fac = spilu([
  [4, 1],
  [1, 3],
]);
fac.solve([1, 2])[0]; // => 0.09090909090909091
```

## See Also

[`splu`](splu.md) factorizes exactly, and Krylov solvers accept `'ilu'` as a preconditioner key.
