# FactorTerms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
FactorTerms(poly: string | number, vars?: string | readonly string[]): string
```

**See Also:** [`ApartSquareFree`](../a-1/ApartSquareFree.md) · [`FactorSquareFreeList`](FactorSquareFreeList.md) · [`FactorTermsList`](FactorTermsList.md) · [`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md)
<!-- END GENERATED -->

Pull the numeric factor, or the factors without some variables, out of a polynomial.

## Details

- `FactorTerms(poly, vars?)` returns the product of the parts of `FactorTermsList`: the numeric content signed by the leading coefficient, then the factor without the listed variables, and so on.

## Examples

### Basic Examples

```ts
FactorTerms('4*x + 6*y'); // => '2*(2*x + 3*y)'
FactorTerms('2*a*x*y + 2*a*y + 4*x + 4', 'x'); // => '2*(a*y + 2)*(x + 1)'
```

## See Also

[`FactorTermsList`](FactorTermsList.md), [`Factor`](Factor.md), [`Collect`](../c-1/Collect.md).
