# CoefficientList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
CoefficientList(exprOrCoeffs: readonly number[] | Float64Array): number[]
CoefficientList(expr: string, variable?: string): string[]
CoefficientList(expr: string, vars: readonly string[]): NestedCoefficientList
CoefficientList(exprOrCoeffs: string | readonly number[] | Float64Array, vars?: string | readonly string[]): number[] | NestedCoefficientList
```

**See Also:** [`Coefficient`](Coefficient.md) · [`CoefficientArrays`](CoefficientArrays.md) · [`Collect`](Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

The coefficients of a polynomial, ascending by power.

## Details

- `CoefficientList(expr, variable?)` returns the coefficient strings of one variable in ascending order, `[]` for the zero polynomial.
- `CoefficientList(expr, ['x', 'y'])` returns the nested list indexed by the powers of `x` and then of `y`.
- `CoefficientList(coeffs)` on a numeric coefficient vector returns the trimmed numbers.
- Without a variable, one is detected; an expression with several symbols needs the variables.

## Examples

### Basic Examples

```ts
CoefficientList('x^3 + 2*x + 1', 'x'); // => ['1', '2', '0', '1']
CoefficientList([1, 2, 3]); // => [1, 2, 3]
```

## See Also

[`Coefficient`](Coefficient.md), [`CoefficientRules`](CoefficientRules.md), [`Exponent`](../e/Exponent.md).
