# JordanReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/similarity-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/similarity-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
JordanReduce(A: ExactMatrixInput): number[][] | Complex[][]
```

**See Also:** [`FrobeniusDecomposition`](../e-f/FrobeniusDecomposition.md) · [`FrobeniusReduce`](../e-f/FrobeniusReduce.md)
<!-- END GENERATED -->

Tighten a rational matrix to its Jordan form over the complex numbers.

## Details

- `JordanReduce(A)` returns the Jordan form `J` of the exact integer/rational matrix `A`, computed from the squarefree parts of the invariant factors of the cyclic decomposition, with block sizes following the multiplicity structure exactly (no floating-point eigenvalue splitting).
- Complex eigenvalues come out as `Complex` entries; the blocks are ordered by eigenvalue real part, then imaginary part, then descending size.

## Options

- None.

## Examples

### Basic Examples

```ts
JordanReduce([
  [2, 1],
  [0, 2],
]); // => [[2, 1], [0, 2]]
```

## See Also

[`JordanDecomposition`](JordanDecomposition.md) adds the transformation matrix, and [`FrobeniusReduce`](../e-f/FrobeniusReduce.md) stays over the rationals.
