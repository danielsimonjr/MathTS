# SmithDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/integer-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/integer-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
SmithDecomposition(A: IntegerMatrixInput): SmithDecompositionResult
```

**See Also:** [`HermiteDecomposition`](../f-h/HermiteDecomposition.md) · [`HermiteReduce`](../f-h/HermiteReduce.md) · [`SmithReduce`](SmithReduce.md)
<!-- END GENERATED -->

Two-sided diagonal (Smith) form of an integer matrix.

## Details

- `SmithDecomposition(A)` returns `{ U, S, V }` with `U·A·V = S` diagonal over the integers: `U` and `V` unimodular and `S` holding the invariant factors (each dividing the next) with big-int entries.
- Integer input required; the exact big-int arithmetic never rounds.

## Options

- None.

## Examples

### Basic Examples

```ts
SmithDecomposition([
  [4, 0],
  [0, 6],
]).S; // => [[2n, 0n], [0n, 12n]]
```

## See Also

[`SmithReduce`](SmithReduce.md) returns only the diagonal, and [`HermiteDecomposition`](../f-h/HermiteDecomposition.md) gives the one-sided form.
