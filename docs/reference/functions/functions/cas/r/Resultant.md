# Resultant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
Resultant(p: readonly number[] | Float64Array, q: readonly number[] | Float64Array): number
Resultant(p: string, q: string, variable?: string): string
Resultant(p: string | readonly number[] | Float64Array, q: string | readonly number[] | Float64Array, variable?: string): number | string
```

**See Also:** [`Coefficient`](../c-1/Coefficient.md) · [`CoefficientArrays`](../c-1/CoefficientArrays.md) · [`CoefficientList`](../c-1/CoefficientList.md) · [`Collect`](../c-1/Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md)
<!-- END GENERATED -->

The resultant of two polynomials.

## Details

- `Resultant(p, q, variable?)` computes the exact Sylvester determinant of the two polynomials over the rational parameters and returns the simplified expression as text; numeric coefficient vectors give a number.
- `variable` is required for multivariate symbolic polynomials.

## Examples

### Basic Examples

```ts
Resultant('x^3 + a*x + 1', '2*x + 1', 'x'); // => '4*a - 7'
Resultant([1, 0, -2], [3, 1]); // => -17
```

## See Also

[`Discriminant`](../d-1/Discriminant.md), [`Subresultants`](../s-1/Subresultants.md), [`GroebnerBasis`](../g-h/GroebnerBasis.md).
