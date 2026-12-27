# PolynomialSmithDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/polynomial-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/polynomial-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialSmithDecomposition(A: PolynomialMatrixInput, options: CoefficientOutputOptions): PolynomialSmithResult<Fraction[]>
PolynomialSmithDecomposition(A: PolynomialMatrixInput, options?: PolynomialMatrixOptions): PolynomialSmithResult
```

**See Also:** [`PolynomialHermiteDecomposition`](PolynomialHermiteDecomposition.md) · [`PolynomialHermiteReduce`](PolynomialHermiteReduce.md) · [`PolynomialSmithReduce`](PolynomialSmithReduce.md) · [`PopovDecomposition`](PopovDecomposition.md)
<!-- END GENERATED -->

Diagonal (Smith) form of a polynomial matrix with both transformations.

## Details

- `PolynomialSmithDecomposition(A, options?)` returns `{ U, S, V }` with `U·A·V = S` diagonal, over the polynomial ring of the chosen variable; the diagonal entries are the invariant polynomial factors.

## Options

- `options.variable` names the variable (default `'x'`).
- `options.output: 'coefficients'` gives the coefficients of each entry in ascending order of degree.

## Examples

### Basic Examples

```ts
PolynomialSmithDecomposition([
  ['x', 0],
  [0, 'x'],
]).S; // => [['x', '0'], ['0', 'x']]
```

## See Also

[`PolynomialSmithReduce`](PolynomialSmithReduce.md) returns only the diagonal, and [`SmithDecomposition`](../s-1/SmithDecomposition.md) handles the integer ring.
