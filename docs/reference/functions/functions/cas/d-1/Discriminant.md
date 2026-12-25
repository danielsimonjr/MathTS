# Discriminant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
Discriminant(coeffs: readonly number[] | Float64Array): number
Discriminant(expr: string, variable?: string): string
Discriminant(exprOrCoeffs: string | readonly number[] | Float64Array, variable?: string): number | string
```

**See Also:** [`Coefficient`](../c-1/Coefficient.md) · [`CoefficientArrays`](../c-1/CoefficientArrays.md) · [`CoefficientList`](../c-1/CoefficientList.md) · [`Collect`](../c-1/Collect.md) · [`Decompose`](Decompose.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

The discriminant of a polynomial.

## Details

- `Discriminant(expr, variable?)` returns the exact discriminant as text; `Discriminant(coeffs)` on a numeric coefficient vector returns the numeric discriminant.
- The degrees are 1 → `'1'`, 2 → `b^2 - 4*a*c`, 3 → the exact cubic discriminant, and 4 and above → `(-1)^(n(n-1)/2) * Resultant(f, f', x)/a_n`.
- `variable` is required for multivariate expressions.

## Examples

### Basic Examples

```ts
Discriminant('x^3 + a*x + 1', 'x'); // => '-4*a^3 - 27'
```

## See Also

[`Resultant`](../r/Resultant.md), [`Subresultants`](../s-1/Subresultants.md), [`Roots`](../r/Roots.md).
