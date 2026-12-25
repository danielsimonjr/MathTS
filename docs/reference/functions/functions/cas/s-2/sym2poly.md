# sym2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
sym2poly(poly: string | number): number[]
```

**See Also:** [`CoefficientRules`](../c-1/CoefficientRules.md) · [`Cyclotomic`](../c-1/Cyclotomic.md) · [`MonomialList`](../m/MonomialList.md) · [`poly2sym`](../p-q/poly2sym.md) · [`polynomialDegree`](../p-q/polynomialDegree.md)
<!-- END GENERATED -->

The coefficients of a polynomial as numbers.

## Details

- `sym2poly(poly)` returns the descending numeric coefficients of the polynomial; the exact coefficients go through `coeffs` or `CoefficientList` instead.

## Examples

### Basic Examples

```ts
sym2poly('x^2 + 2*x + 3'); // => [1, 2, 3]
```

## See Also

[`poly2sym`](../p-q/poly2sym.md), [`coeffs`](../c-1/coeffs.md), [`CoefficientList`](../c-1/CoefficientList.md).
