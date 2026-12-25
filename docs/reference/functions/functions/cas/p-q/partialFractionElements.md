# partialFractionElements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
partialFractionElements(expr: string, variable?: string): string[]
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`polynomialExpressionQ`](polynomialExpressionQ.md)
<!-- END GENERATED -->

The additive partial-fraction elements of a rational expression.

## Details

- `partialFractionElements(expr, variable?)` returns the elements whose sum equals the expression; the variable is inferred when omitted.

## Examples

### Basic Examples

```ts
partialFractionElements('(x^2 + 1)/((x + 1)^2*x)', 'x'); // => ['1/x', '-2/(x + 1)^2']
```

## See Also

[`ApartSquareFree`](../a-1/ApartSquareFree.md), [`numden`](../n-o/numden.md), [`simplifyFraction`](../s-1/simplifyFraction.md).
