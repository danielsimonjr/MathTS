# HermiteDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/integer-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/integer-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
HermiteDecomposition(A: IntegerMatrixInput): HermiteDecompositionResult
```

**See Also:** [`HermiteReduce`](HermiteReduce.md) · [`SmithDecomposition`](../s-1/SmithDecomposition.md) · [`SmithReduce`](../s-1/SmithReduce.md)
<!-- END GENERATED -->

Hermite (row-reduced echelon over the integers) form of an integer matrix.

## Details

- `HermiteDecomposition(A)` returns `{ U, R }` with `U` a unimodular integer matrix and `R` the row Hermite normal form, so `U·A = R`.
- The arithmetic is exact big-int, so rounding never touches the result and the entries read as `bigint`.
- The input must hold only integers.

## Options

- None.

## Examples

### Basic Examples

```ts
HermiteDecomposition([
  [2, 0],
  [0, 3],
]).R; // => [[2n, 0n], [0n, 3n]]
```

## See Also

[`HermiteReduce`](HermiteReduce.md) returns only the form, and [`SmithDecomposition`](../s-1/SmithDecomposition.md) gives the two-sided diagonal form.
