# SmithReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/integer-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/integer-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
SmithReduce(A: IntegerMatrixInput): bigint[][]
```

**See Also:** [`HermiteDecomposition`](../f-h/HermiteDecomposition.md) · [`HermiteReduce`](../f-h/HermiteReduce.md) · [`SmithDecomposition`](SmithDecomposition.md)
<!-- END GENERATED -->

Return the Smith normal form of an integer matrix.

## Details

- `SmithReduce(A)` returns the diagonal invariant-factor matrix `S` with `U·A·V = S` for unimodular `U`, `V`; see [`SmithDecomposition`](SmithDecomposition.md) for the transformations.

## Options

- None.

## Examples

### Basic Examples

```ts
SmithReduce([
  [6, 0],
  [0, 4],
]); // => [[2n, 0n], [0n, 12n]]
```

## See Also

[`SmithDecomposition`](SmithDecomposition.md) adds the transformations, and [`HermiteReduce`](../g-i/HermiteReduce.md) gives the one-sided form.
