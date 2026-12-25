# splu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
splu(A: SparseMatrixInput, opts?: SpluOptions): SuperLU
```

**See Also:** [`factorized`](../f-h/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](sparseInv.md) · [`sparseMatrixPower`](sparseMatrixPower.md) · [`spilu`](spilu.md) · [`spnorm`](spnorm.md) · [`spsolve`](spsolve.md) · [`spsolveTriangular`](spsolveTriangular.md)
<!-- END GENERATED -->

Sparse LU factorization (SuperLU) of a square matrix.

## Details

- `splu(A, opts?)` returns a `SuperLU` factor object whose `.solve(b, trans?)` applies the factors (with `'N'`, `'T'`, `'C'` transposes); the default ordering `'COLAMD'` and full threshold pivot `1.0` keep the exact factorization.

## Options

- `opts.permcSpec` — ordering (default `'COLAMD'`).
- `opts.diagPivotThresh` — pivot threshold (default `1.0`).

## Examples

### Basic Examples

```ts
splu([
  [2, 0],
  [0, 3],
]).solve([2, 3]); // => [1, 1]
```

## See Also

[`factorized`](../f-h/factorized.md) returns just the solve, and [`spsolve`](spsolve.md) the one-shot entry.
