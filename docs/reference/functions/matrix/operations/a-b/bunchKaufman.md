# bunchKaufman

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
bunchKaufman(A: LinalgMatrixInput, options?: BunchKaufmanOptions): BunchKaufmanResult
```

**See Also:** [`BunchKaufmanDecomposition`](BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../i-j/JordanDecomposition.md) · [`balance`](balance.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Factor a symmetric or Hermitian matrix in Bunch–Kaufman form.

## Details

- `bunchKaufman(A, options?)` returns `{ L, D, perm, P }` (or `{ U, D, perm, P }` with `{ upper: true }`): `P·A·Pᵀ = L·D·Lᵀ` with unit-diagonal `L`, block-diagonal `D` of 1 × 1 and 2 × 2 blocks, and `P` the recorded permutation matrix built from `perm`.
- The 2 × 2 pivot blocks keep symmetric matrices indefinite-factorizable; the pivot search uses the threshold `(1+sqrt(17))/8`.
- The routine symmetrizes from the lower triangle before factoring (upper with `{ upper: true }`, by reversing the index order and reversing back).
- Inputs must be square and finite; a 0 × 0 input returns empty factors.

## Options

- `options.upper` — factor from the upper triangle and return `{ U, D, perm, P }` (default `false`).

## Examples

### Basic Examples

```ts
bunchKaufman([
  [4, 2],
  [2, 3],
]).D; // => [[4, 0], [0, 2]]
```

### Properties & Relations

```ts
typeof bunchKaufman([
  [4, 2],
  [2, 3],
]).L; // => 'object'
```

## See Also

[`BunchKaufmanDecomposition`](BunchKaufmanDecomposition.md) is the capitalized spelling, [`LDLDecomposition`](../j-l/LDLDecomposition.md) uses 1 × 1 blocks only, and `cholFactor` requires positive definiteness.
