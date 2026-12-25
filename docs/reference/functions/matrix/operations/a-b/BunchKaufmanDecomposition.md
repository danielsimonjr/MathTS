# BunchKaufmanDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
BunchKaufmanDecomposition(A: LinalgMatrixInput, options?: BunchKaufmanOptions): BunchKaufmanResult
```

**See Also:** [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../j-l/JordanDecomposition.md) · [`balance`](balance.md) · [`bunchKaufman`](bunchKaufman.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

The Bunch–Kaufman factorization of a symmetric or Hermitian matrix.

## Details

- `BunchKaufmanDecomposition(A)` is the same implementation as `bunchKaufman`: the page [`bunchKaufman`](bunchKaufman.md) documents the shared behavior.
- It factors a symmetric/Hermitian matrix as `P L D Lᵀ Pᵀ` (or `P U D Uᵀ` with `{ upper: true }`), with `D` block-diagonal (1 × 1 and 2 × 2 blocks) and `P` the recorded permutation.

## Options

- `options.upper` — factor from the upper triangle when `true` (default `false`); see [`bunchKaufman`](bunchKaufman.md).

## Examples

### Basic Examples

```ts
BunchKaufmanDecomposition([
  [4, 2],
  [2, 3],
]).D; // => [[4, 0], [0, 2]]
```

### Properties & Relations

```ts
typeof BunchKaufmanDecomposition([
  [4, 2],
  [2, 3],
]).L; // => 'object'
```

## See Also

[`bunchKaufman`](bunchKaufman.md) is the lower-case spelling, [`LDLDecomposition`](../j-l/LDLDecomposition.md) gives plain 1 × 1 blocks, and `cholFactor` factors a positive-definite matrix.
