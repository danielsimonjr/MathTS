# coeffsWithTerms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
coeffsWithTerms(expr: string, variable?: string | readonly string[]): CoeffsWithTermsResult
```

**See Also:** [`coeffs`](coeffs.md) · [`compose`](compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md) · [`polynomialExpressionQ`](../p-q/polynomialExpressionQ.md)
<!-- END GENERATED -->

The coefficients with their monomial terms.

## Details

- `coeffsWithTerms(expr, variable?)` returns the record `{ coeffs, terms }` of matching length: the coefficient strings and the monomial texts.

## Examples

### Basic Examples

```ts
coeffsWithTerms('2*x^2 + 3*x', 'x').coeffs; // => ['3', '2']
coeffsWithTerms('2*x^2 + 3*x', 'x').terms; // => ['x', 'x^2']
```

## See Also

[`coeffs`](coeffs.md), [`MonomialList`](../m/MonomialList.md), [`CoefficientRules`](CoefficientRules.md).
