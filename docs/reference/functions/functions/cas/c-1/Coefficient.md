# Coefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
Coefficient(expr: string, variable: string, power = 1): string
```

**See Also:** [`CoefficientArrays`](CoefficientArrays.md) · [`CoefficientList`](CoefficientList.md) · [`Collect`](Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

The coefficient of one power of a variable in a polynomial.

## Details

- `Coefficient(expr, variable, power?)` returns the canonical symbolic coefficient as text; `'0'` when the term is absent.
- `power` defaults to 1 and must be an integer; a negative power returns `'0'`.

## Examples

### Basic Examples

```ts
Coefficient('3*x^2 + 2*x + 1', 'x', 2); // => '3'
Coefficient('a*x^2 + b*x + c', 'x', 1); // => 'b'
Coefficient('a*x^2 + b*x + c', 'x', 0); // => 'c'
```

## See Also

[`CoefficientList`](CoefficientList.md), [`CoefficientRules`](CoefficientRules.md), [`Exponent`](../e/Exponent.md).
