# MonomialList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
MonomialList(poly: string | number, vars?: string | readonly string[], options: MonomialOrderOptions = {}): string[]
```

**See Also:** [`CoefficientRules`](../c-1/CoefficientRules.md) · [`Cyclotomic`](../c-1/Cyclotomic.md) · [`poly2sym`](../p-q/poly2sym.md) · [`polynomialDegree`](../p-q/polynomialDegree.md) · [`sym2poly`](../s-2/sym2poly.md)
<!-- END GENERATED -->

The terms of a polynomial, each with its coefficient.

## Details

- `MonomialList(poly, vars?, options?)` returns one monomial text per term; other symbols go into the coefficients.
- `vars` defaults to all symbols of the polynomial by name.
- `options.monomialOrder` orders the terms (default `'lex'`, largest first); `options.modulus` reduces the coefficients over `GF(p)`.

## Examples

### Basic Examples

```ts
MonomialList('(x + y)^2', ['x', 'y']); // => ['x^2', '2*x*y', 'y^2']
```

## See Also

[`CoefficientRules`](../c-1/CoefficientRules.md), [`CoefficientList`](../c-1/CoefficientList.md), [`Collect`](../c-1/Collect.md).
