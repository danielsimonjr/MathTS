# expandNumerator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
expandNumerator(expr: string): string
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](expandDenominator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md) · [`polynomialExpressionQ`](../p-q/polynomialExpressionQ.md)
<!-- END GENERATED -->

Expand the numerators of a rational expression.

## Details

- `expandNumerator(expr)` expands the numerator factors of the rational expression and returns the rewritten expression.

## Examples

### Basic Examples

```ts
expandNumerator('(x + 1)^2/(x - 1)'); // => '(x^2 + 2*x + 1)/(x - 1)'
```

## See Also

[`expandDenominator`](expandDenominator.md), [`numden`](../n-o/numden.md), [`simplifyFraction`](../s-1/simplifyFraction.md).
