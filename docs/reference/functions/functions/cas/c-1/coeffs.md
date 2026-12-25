# coeffs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
coeffs(exprOrCoeffs: readonly number[] | Float64Array): number[]
coeffs(expr: string, variable?: string | readonly string[], mode?: CoeffsMode): string[]
coeffs(exprOrCoeffs: string | readonly number[] | Float64Array, variable?: string | readonly string[], mode: CoeffsMode = 'asc'): number[] | string[]
```

**See Also:** [`coeffsWithTerms`](coeffsWithTerms.md) · [`compose`](compose.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md) · [`polynomialExpressionQ`](../p-q/polynomialExpressionQ.md)
<!-- END GENERATED -->

The coefficients of a polynomial in one variable.

## Details

- `coeffs(expr, variable?, mode?)` returns the coefficient strings; numeric coefficient vectors come back trimmed as numbers.
- `mode` is `'asc'` (default, ascending) or `'desc'`; the variable is inferred when omitted for expressions.
- Other symbols are coefficients.

## Examples

### Basic Examples

```ts
coeffs('a*x^2 + b*x + c', 'x'); // => ['c', 'b', 'a']
coeffs('a*x^2 + b*x + c', 'x', 'desc'); // => ['a', 'b', 'c']
```

## See Also

[`Coefficient`](Coefficient.md), [`CoefficientList`](CoefficientList.md), [`coeffsWithTerms`](coeffsWithTerms.md).
