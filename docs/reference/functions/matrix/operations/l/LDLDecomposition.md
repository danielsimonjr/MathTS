# LDLDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/pfaffian-ldl.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/pfaffian-ldl.ts)

**Surfaces:** functions export

**Usage**

```ts
LDLDecomposition(A: readonly (readonly number[])[]): LDLDecompositionResult
LDLDecomposition(A: ExactMatrixInput): LDLDecompositionResult<ExactMatrixEntry>
```

**See Also:** [`PfaffianDet`](../p-1/PfaffianDet.md)
<!-- END GENERATED -->

Factor a symmetric or Hermitian matrix as `L·D·Lᵀ` with exact arithmetic.

## Details

- `LDLDecomposition(A)` returns `{ L, D }` with unit-diagonal lower triangular `L` and diagonal `D`, so `L·D·Lᵀ = A`; the arithmetic runs on exact rationals for integer/rational inputs and stays in floats otherwise.
- A non-symmetric (or non-Hermitian) input throws.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = LDLDecomposition([
  [4, 2],
  [2, 3],
]);
r.L; // => [[1, 0], [0.5, 1]]
r.D; // => [[4, 0], [0, 2]]
```

## See Also

[`chol`](../c-1/chol.md) requires positive definiteness, and [`bunchKaufman`](../a-b/bunchKaufman.md) handles the indefinite case with 2 × 2 blocks.
