# PolynomialHermiteDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/polynomial-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/polynomial-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialHermiteDecomposition(A: PolynomialMatrixInput, options: CoefficientOutputOptions): PolynomialHermiteResult<Fraction[]>
PolynomialHermiteDecomposition(A: PolynomialMatrixInput, options?: PolynomialMatrixOptions): PolynomialHermiteResult
```

**See Also:** [`PolynomialHermiteReduce`](PolynomialHermiteReduce.md) · [`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) · [`PolynomialSmithReduce`](PolynomialSmithReduce.md) · [`PopovDecomposition`](PopovDecomposition.md)
<!-- END GENERATED -->

Column (Hermite) form of a polynomial matrix with its transformation.

## Details

- `PolynomialHermiteDecomposition(A, options?)` returns `{ U, H }` for a matrix of polynomials in the chosen variable: `U` is a unimodular polynomial transformation and `H` the column Hermite form, so `U·A = H`.
- `options.variable` names the polynomial variable (default `'x'`), and a coefficient-output option returns numeric coefficient lists instead of strings.

## Options

- `options.variable` — the polynomial variable (default `'x'`).
- Coefficient-output options — return coefficient arrays in place of strings (see the source type `CoefficientOutputOptions`).

## Examples

### Basic Examples

```ts
PolynomialHermiteDecomposition([
  ['x', 0],
  [0, 'x'],
]).H;
```

## See Also

[`PolynomialHermiteReduce`](PolynomialHermiteReduce.md) returns only the form, and [`HermiteDecomposition`](../f-h/HermiteDecomposition.md) handles the integer ring.
