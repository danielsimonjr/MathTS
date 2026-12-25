# FactorSquareFreeList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
FactorSquareFreeList(poly: string, options: Omit<FactorOptions, 'gaussianIntegers'> = {}): FactorListEntry[]
```

**See Also:** [`ApartSquareFree`](../a-1/ApartSquareFree.md) · [`FactorTerms`](FactorTerms.md) · [`FactorTermsList`](FactorTermsList.md) · [`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md)
<!-- END GENERATED -->

The square-free factors of a polynomial with their exponents.

## Details

- `FactorSquareFreeList(poly, options?)` returns the numeric factor first, as `[factor, 1]`, then each square-free factor with its exponent in ascending order.
- `options.modulus` factors over `GF(p)` and `options.extension` over a number field.

## Examples

### Basic Examples

```ts
FactorSquareFreeList('2*(x + 1)*(x + 2)*(x^2 - 5)^3'); // => [['2', 1], ['x^2 + 3*x + 2', 1], ['x^2 - 5', 3]]
```

## See Also

[`FactorSquareFree`](FactorSquareFree.md), [`ApartSquareFree`](../a-1/ApartSquareFree.md), [`FactorList`](FactorList.md).
