# extractSymbolicPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
extractSymbolicPolynomial(expr: string, variable: string): ExtractedSymbolicPoly
```

**See Also:** [`Coefficient`](../c-1/Coefficient.md) · [`CoefficientArrays`](../c-1/CoefficientArrays.md) · [`CoefficientList`](../c-1/CoefficientList.md) · [`Collect`](../c-1/Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md)
<!-- END GENERATED -->

The polynomial data behind an expression.

## Details

- `extractSymbolicPolynomial(expr, variable)` returns the extraction record of the polynomial: `degree` (`-Infinity` for the zero polynomial), `denseCoeffs` (the coefficient strings ascending), `coeffsByPower`, `paramVars`, and the exact multi-polynomial data.
- Other symbols are parameters; the record feeds `CoefficientList`, `Collect` and `Exponent`.

## Examples

### Basic Examples

```ts
extractSymbolicPolynomial('a*x^2 + 1', 'x').denseCoeffs; // => ['1', '0', 'a']
```

## See Also

[`CoefficientList`](../c-1/CoefficientList.md), [`Collect`](../c-1/Collect.md), [`Exponent`](Exponent.md).
