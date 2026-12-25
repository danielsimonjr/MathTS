# FrobeniusReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/similarity-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/similarity-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
FrobeniusReduce(A: readonly (readonly number[])[]): number[][]
FrobeniusReduce(A: ExactMatrixInput): ExactMatrixEntry[][]
```

**See Also:** [`FrobeniusDecomposition`](FrobeniusDecomposition.md) · [`JordanReduce`](../i-j/JordanReduce.md)
<!-- END GENERATED -->

Return the block diagonal companion (Frobenius) form of a rational matrix.

## Details

- `FrobeniusReduce(A)` returns the block diagonal matrix of companion blocks for the invariant factors of `A` — the rational canonical form — with the block sizes from the cyclic decomposition of the matrix as a module.
- Companion blocks hold the polynomial coefficients down the first column and superdiagonal `1`s; see [`FrobeniusDecomposition`](FrobeniusDecomposition.md) for the similarity `S`.
- Integer and rational inputs factor exactly.

## Options

- None.

## Examples

### Basic Examples

```ts
FrobeniusReduce([
  [0, 1],
  [1, 1],
]); // => [[0, 1], [1, 1]]
```

## See Also

[`FrobeniusDecomposition`](FrobeniusDecomposition.md) adds the similarity, and [`JordanReduce`](../i-j/JordanReduce.md) tightens the form over the complex numbers.
