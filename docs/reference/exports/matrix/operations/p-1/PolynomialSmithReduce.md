# PolynomialSmithReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/polynomial-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/polynomial-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialSmithReduce(A: PolynomialMatrixInput, options: CoefficientOutputOptions): Fraction[][][]
PolynomialSmithReduce(A: PolynomialMatrixInput, options?: PolynomialMatrixOptions): string[][]
```

**See Also:** [`PolynomialHermiteDecomposition`](PolynomialHermiteDecomposition.md) · [`PolynomialHermiteReduce`](PolynomialHermiteReduce.md) · [`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) · [`PopovDecomposition`](PopovDecomposition.md)
<!-- END GENERATED -->

Smith diagonal form of a polynomial matrix.

## Details

- `PolynomialSmithReduce(A, options?)` returns the diagonal invariant-factor form `S` of the polynomial matrix `A` (see [`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) for the transformations and options).

## Options

- `options.variable` — the polynomial variable (default `'x'`).

## Examples

### Basic Examples

```ts
PolynomialSmithReduce([
  ['x', 0],
  [0, 'x'],
])[0][0]; // => 'x'
```

## See Also

[`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) adds the transformations, and [`SmithReduce`](../s-1/SmithReduce.md) handles the integer ring.
