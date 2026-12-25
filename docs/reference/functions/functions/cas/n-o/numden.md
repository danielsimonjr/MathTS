# numden

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
numden(expr: string): [string, string]
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`partialFractionElements`](../p-q/partialFractionElements.md) · [`polynomialExpressionQ`](../p-q/polynomialExpressionQ.md)
<!-- END GENERATED -->

Numerator and denominator of a rational expression.

## Details

- `numden(expr)` returns the pair `[numerator, denominator]` of the rational expression, each as text.

## Examples

### Basic Examples

```ts
numden('x^2/(x + 1)'); // => ['x^2', 'x + 1']
```

## See Also

[`numer`](numer.md), [`denom`](../d-2/denom.md), [`simplifyFraction`](../s-1/simplifyFraction.md).
