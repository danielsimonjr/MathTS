# polynomialExpressionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
polynomialExpressionQ(expr: string, vars?: string | readonly string[]): boolean
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](partialFractionElements.md)
<!-- END GENERATED -->

Whether an expression is a polynomial.

## Details

- `polynomialExpressionQ(expr, vars?)` is true when the expression is a polynomial in the variables (other symbols are parameters).

## Examples

### Basic Examples

```ts
polynomialExpressionQ('x^2 + 1', 'x'); // => true
```

## See Also

[`rationalExpressionQ`](../r/rationalExpressionQ.md), [`polynomialDegree`](polynomialDegree.md), `polynomialReduce.
