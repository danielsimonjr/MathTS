# Collect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
Collect(expr: string, variable: string | readonly string[]): string
```

**See Also:** [`Coefficient`](Coefficient.md) · [`CoefficientArrays`](CoefficientArrays.md) · [`CoefficientList`](CoefficientList.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

Collect the terms of an expression by powers of one or more variables.

## Details

- `Collect(expr, variable)` orders the polynomial terms of `expr` by the powers of one variable; `Collect(expr, ['x', 'y'])` collects by `x` with coefficients collected by `y`.
- The variables in the list are nested in order.
- Returns the collected expression as text.

## Examples

### Basic Examples

```ts
Collect('(1 + x)^2*y', 'x'); // => 'y*x^2 + 2*y*x + y'
```

## See Also

`Expand`, [`FactorTermsList`](../f-1/FactorTermsList.md), [`MonomialList`](../m/MonomialList.md).
