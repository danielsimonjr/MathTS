# poly2sym

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2sym(coefficients: ArrayLike<number | string>, variable = 'x'): string
```

**See Also:** [`CoefficientRules`](../c-1/CoefficientRules.md) · [`Cyclotomic`](../c-1/Cyclotomic.md) · [`MonomialList`](../m/MonomialList.md) · [`polynomialDegree`](polynomialDegree.md) · [`sym2poly`](../s-2/sym2poly.md)
<!-- END GENERATED -->

A polynomial from its coefficients.

## Details

- `poly2sym(coefficients, variable?)` builds the polynomial text from the ascending coefficients; `variable` defaults to `'x'`.

## Examples

### Basic Examples

```ts
poly2sym([1, 2, 3]); // => 'x^2 + 2*x + 3'
```

## See Also

[`sym2poly`](../s-2/sym2poly.md), [`coeffs`](../c-1/coeffs.md), [`polynomialDegree`](polynomialDegree.md).
