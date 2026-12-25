# horner

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
horner(poly: string | readonly number[], variable?: string): string
```

**See Also:** [`coeffs`](../c-1/coeffs.md) · [`coeffsWithTerms`](../c-1/coeffsWithTerms.md) · [`compose`](../c-1/compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md) · [`polynomialExpressionQ`](../p-q/polynomialExpressionQ.md)
<!-- END GENERATED -->

The Horner form of a polynomial.

## Details

- `horner(poly, variable?)` nests the polynomial into the Horner form; `poly` can be an expression string or an ascending coefficient array, and the variable is inferred for a string.

## Examples

### Basic Examples

```ts
horner('x^3 + 2*x^2 + x', 'x'); // => 'x*(x*(x + 2) + 1)'
```

## See Also

[`coeffs`](../c-1/coeffs.md), [`Collect`](../c-1/Collect.md), [`decomp`](../d-2/decomp.md).
