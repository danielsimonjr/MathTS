# polynomialDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
polynomialDegree(poly: string | number, vars?: string | readonly string[]): number
```

**See Also:** [`CoefficientRules`](../c-1/CoefficientRules.md) · [`Cyclotomic`](../c-1/Cyclotomic.md) · [`MonomialList`](../m/MonomialList.md) · [`poly2sym`](poly2sym.md) · [`sym2poly`](../s-2/sym2poly.md)
<!-- END GENERATED -->

The degree of a symbolic polynomial.

## Details

- `polynomialDegree(poly, vars?)` returns the total degree of the polynomial in the variables; the variables are inferred when omitted for one-symbol expressions.

## Examples

### Basic Examples

```ts
polynomialDegree('x^3 + 2*x', 'x'); // => 3
```

## See Also

[`Exponent`](../e/Exponent.md), [`sym2poly`](../s-2/sym2poly.md), [`CoefficientRules`](../c-1/CoefficientRules.md).
