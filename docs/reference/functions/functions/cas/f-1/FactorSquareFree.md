# FactorSquareFree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-factor-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-factor-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
FactorSquareFree(expr: string, variable?: string): string
```

**See Also:** [`Factor`](Factor.md) · [`FactorList`](FactorList.md)
<!-- END GENERATED -->

The square-free factorization of a polynomial as a product.

## Details

- `FactorSquareFree(expr, options?)` returns the product of the square-free factors with their exponents; the numeric factor comes first.
- It supports the options of `Factor`: `modulus`, `gaussianIntegers` and `extension`.

## Examples

### Basic Examples

```ts
FactorSquareFree('x^5*(x + 1)^2'); // => '(x + 1)^2*x^5'
```

## See Also

[`FactorSquareFreeList`](FactorSquareFreeList.md), [`Factor`](Factor.md), [`FactorList`](FactorList.md).
