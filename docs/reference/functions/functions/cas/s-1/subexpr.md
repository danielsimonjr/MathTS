# subexpr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
subexpr(expr: string, symbol = 'sigma'): SubexprResult
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md)
<!-- END GENERATED -->

The shared sub-expression of an expression.

## Details

- `subexpr(expr, symbol?)` names the largest repeating part of the expression and returns `{ expression, subexpression, symbol, replacements }`; the replacement symbol defaults to `t`.

## Examples

### Basic Examples

```ts
subexpr('sin(a + b)^2*(a + b)'); // => { expression: 'sin(sigma)^2*sigma', subexpression: 'a + b', symbol: 'sigma', replacements: [{ symbol: 'sigma', expression: 'a + b' }] }
```

### See Also

`[decomp](../d-2/decomp.md)`, `[Collect](../c-1/Collect.md)`, `[simplifyFraction](simplifyFraction.md)`
