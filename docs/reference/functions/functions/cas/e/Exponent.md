# Exponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
Exponent(exprOrCoeffs: string | readonly number[] | Float64Array, variable?: string): number
```

**See Also:** [`Coefficient`](../c-1/Coefficient.md) · [`CoefficientArrays`](../c-1/CoefficientArrays.md) · [`CoefficientList`](../c-1/CoefficientList.md) · [`Collect`](../c-1/Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

The degree of a polynomial in one variable.

## Details

- `Exponent(expr, variable?)` returns the highest power of `variable`; `-Infinity` for the zero polynomial and for an empty coefficient vector.
- `Exponent(coeffs)` returns the degree of a numeric coefficient vector.
- Without `variable`, one is detected; a multivariate expression names the variable explicitly.

## Examples

### Basic Examples

```ts
Exponent('x^3 + 2*x + 1', 'x'); // => 3
Exponent([1, 2, 3]); // => 2
```

## See Also

[`Coefficient`](../c-1/Coefficient.md), [`CoefficientList`](../c-1/CoefficientList.md), [`CoefficientRules`](../c-1/CoefficientRules.md).
