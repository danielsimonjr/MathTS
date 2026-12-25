# CoefficientRules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
CoefficientRules(poly: string | number, vars?: string | readonly string[], options: MonomialOrderOptions = {}): CoefficientRule[]
```

**See Also:** [`Cyclotomic`](Cyclotomic.md) · [`MonomialList`](../m/MonomialList.md) · [`poly2sym`](../p-q/poly2sym.md) · [`polynomialDegree`](../p-q/polynomialDegree.md) · [`sym2poly`](../s-2/sym2poly.md)
<!-- END GENERATED -->

The exponent vectors and coefficients of every term of a polynomial.

## Details

- `CoefficientRules(poly, vars?, options?)` returns one pair `[exponents, coefficient]` per term; other symbols go into the coefficients.
- `vars` defaults to all symbols of the polynomial by name.
- `options.monomialOrder` orders the terms (default `'lex'`, largest first); `options.modulus` reduces the coefficients over `GF(p)`.

## Examples

### Basic Examples

```ts
CoefficientRules('(x + y)^2', ['x', 'y']); // => [[[2, 0], '1'], [[1, 1], '2'], [[0, 2], '1']]
```

## See Also

[`MonomialList`](../m/MonomialList.md), [`CoefficientList`](CoefficientList.md), [`Coefficient`](Coefficient.md).
