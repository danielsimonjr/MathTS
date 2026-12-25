# JordanDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
JordanDecomposition(A: LinalgMatrixInput): JordanDecompositionResult
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Compute the Jordan form `A = P·J·P⁻¹` of a square matrix.

## Details

- `JordanDecomposition(A)` returns `{ P, J }` such that `A·P = P·J`, with `J` the Jordan normal form (Jordan blocks for repeated defective eigenvalues, diagonal otherwise) and `P` the generalized eigenvector basis.
- The clustering is defective-aware: the tolerance scales with the perturbation `O(eps^(1/m))` of a multiplicity-`m` block, clusters refine to their arithmetic mean, and integer-entry matrices snap eigenvalues to exact integers when `A - λ·I` loses rank.
- The input must be square and finite.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = JordanDecomposition([
  [2, 1],
  [0, 2],
]);
r.J[0][0]; // => 2
r.J[1][1]; // => 2
r.J[0][1]; // => 1
```

## See Also

[`jordanDecomposition`](jordanDecomposition-2.md) is the lower-case spelling, [`EigenvalueDecomposition`](../e-f/EigenvalueDecomposition.md) needs a full eigenbasis, and [`JordanReduce`](JordanReduce.md) works with exact rationals.
