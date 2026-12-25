# IrreduciblePolynomialQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
IrreduciblePolynomialQ(poly: string | number, options: IrreducibleOptions = {}): boolean
```

**See Also:** [`ApartSquareFree`](../a-1/ApartSquareFree.md) · [`FactorSquareFreeList`](../f-1/FactorSquareFreeList.md) · [`FactorTerms`](../f-1/FactorTerms.md) · [`FactorTermsList`](../f-1/FactorTermsList.md)
<!-- END GENERATED -->

Whether a polynomial is irreducible.

## Details

- `IrreduciblePolynomialQ(poly, options?)` is false for a constant too, and true only when the polynomial is not a product of two non-constant polynomials.
- Several variables are supported over the rationals; `options.modulus` factors over `GF(p)` and `options.extension` over a number field.
- Throws a RangeError when a polynomial in several variables is too large to be factored.

## Examples

### Basic Examples

```ts
IrreduciblePolynomialQ('x^4 + 1'); // => true
IrreduciblePolynomialQ('x^4 + 1', { modulus: 5 }); // => false
IrreduciblePolynomialQ('x^4 + 1', { extension: 'sqrt(2)' }); // => false
```

## See Also

[`Factor`](../f-1/Factor.md), [`FactorList`](../f-1/FactorList.md), [`PrimitivePolynomialQ`](../p-q/PrimitivePolynomialQ.md).
