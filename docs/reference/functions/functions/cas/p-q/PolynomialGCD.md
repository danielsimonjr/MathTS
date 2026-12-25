# PolynomialGCD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialGCD(p: readonly number[] | Float64Array, q: readonly number[] | Float64Array): number[]
PolynomialGCD(p: string, q: string, options?: PolynomialGCDOptions): string
PolynomialGCD(p: string | readonly number[] | Float64Array, q: string | readonly number[] | Float64Array, options?: PolynomialGCDOptions): number[] | string
```

**See Also:** [`Coefficient`](../c-1/Coefficient.md) · [`CoefficientArrays`](../c-1/CoefficientArrays.md) · [`CoefficientList`](../c-1/CoefficientList.md) · [`Collect`](../c-1/Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

The greatest common divisor of polynomials.

## Details

- `PolynomialGCD(p, q, ...)` returns the monic GCD of the polynomial arguments, exact over the rationals; `variable` is optional when they hold one symbol.

## Examples

### Basic Examples

```ts
PolynomialGCD('x^2 - 1', 'x - 1'); // => 'x - 1'
```

## See Also

[`PolynomialExtendedGCD`](PolynomialExtendedGCD.md), [`Factor`](../f-1/Factor.md), [`FactorList`](../f-1/FactorList.md), [`FactorSquareFreeList`](../f-1/FactorSquareFreeList.md).
