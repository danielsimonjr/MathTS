# simplifyFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
simplifyFraction(expr: string, options?: SimplifyFractionOptions): string
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md)
<!-- END GENERATED -->

Cancel a rational expression.

## Details

- `simplifyFraction(expr, options?)` cancels the common polynomial factors of the numerator and the denominator; `options.expand` expands first.

## Examples

### Basic Examples

```ts
simplifyFraction('(x^2 - 1)/(x - 1)'); // => 'x + 1'
```

### See Also

`[numden](../n-o/numden.md)`, `[partialFractionElements](../p-q/partialFractionElements.md)`, `[Collect](../c-1/Collect.md)`
