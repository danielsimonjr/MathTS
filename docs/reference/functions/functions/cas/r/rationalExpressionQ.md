# rationalExpressionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
rationalExpressionQ(expr: string, vars?: string | readonly string[]): boolean
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md)
<!-- END GENERATED -->

Whether an expression is rational in the variables.

## Details

- `rationalExpressionQ(expr, vars?)` is true when the expression is a quotient of polynomials in the variables.

## Examples

### Basic Examples

```ts
rationalExpressionQ('(x + 1)/(x - 1)', 'x'); // => true
```

### See Also

`[polynomialExpressionQ](../p-q/polynomialExpressionQ.md)`, `[numden](../n-o/numden.md)`, `[simplifyFraction](../s-1/simplifyFraction.md)`
