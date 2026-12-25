# HermiteReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/integer-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/integer-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
HermiteReduce(A: IntegerMatrixInput): bigint[][]
```

**See Also:** [`HermiteDecomposition`](HermiteDecomposition.md) · [`SmithDecomposition`](../s-1/SmithDecomposition.md) · [`SmithReduce`](../s-1/SmithReduce.md)
<!-- END GENERATED -->

Return the Hermite normal form of an integer matrix.

## Details

- `HermiteReduce(A)` returns the row Hermite normal form `H` with `U·A = H` for a unimodular `U`; see [`HermiteDecomposition`](HermiteDecomposition.md) for the transformation itself.
- Integer input required; exact big-int arithmetic keeps every entry a `bigint`.

## Options

- None.

## Examples

### Basic Examples

```ts
HermiteReduce([
  [2, 0],
  [0, 3],
]); // => [[2n, 0n], [0n, 3n]]
```

## See Also

[`HermiteDecomposition`](HermiteDecomposition.md) adds the unimodular `U`, and [`SmithReduce`](../s-1/SmithReduce.md) diagonalizes instead.
