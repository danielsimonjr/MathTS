# PopovDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/polynomial-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/polynomial-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
PopovDecomposition(A: PolynomialMatrixInput, options: CoefficientOutputOptions): PopovDecompositionResult<Fraction[]>
PopovDecomposition(A: PolynomialMatrixInput, options?: PolynomialMatrixOptions): PopovDecompositionResult
```

**See Also:** [`PolynomialHermiteDecomposition`](PolynomialHermiteDecomposition.md) · [`PolynomialHermiteReduce`](PolynomialHermiteReduce.md) · [`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) · [`PolynomialSmithReduce`](PolynomialSmithReduce.md)
<!-- END GENERATED -->

Popov (row-reduced) form of a polynomial matrix.

## Details

- `PopovDecomposition(A, options?)` returns `{ U, P }` with `U` unimodular and `P` the Popov form — the row-reduced form with maximal degree separation — of the polynomial matrix `A` over the chosen variable.

## Options

- `options.variable` — the polynomial variable (default `'x'`).

## Examples

### Basic Examples

```ts
typeof PopovDecomposition([
  ['x', 0],
  [0, 'x'],
]).P; // => 'object'
```

## See Also

[`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) diagonalizes instead, and [`PolynomialHermiteReduce`](PolynomialHermiteReduce.md) gives the column form.
