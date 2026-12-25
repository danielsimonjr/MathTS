# FactorList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-factor-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-factor-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
FactorList(expr: string, options?: FactorOptions): FactorListEntry[]
```

**See Also:** [`Factor`](Factor.md) · [`FactorSquareFree`](FactorSquareFree.md)
<!-- END GENERATED -->

The complete factorization of a polynomial as a list of pairs.

## Details

- `FactorList(expr, options?)` returns `[factor, multiplicity]` pairs, starting with the constant factor `[constant, 1]`.
- `options.modulus` factors over `GF(p)` (univariate), `options.gaussianIntegers: true` over `Z[i]` (univariate), `options.extension` over an algebraic extension (univariate).
- Multivariate inputs run the Kronecker factorization over the rationals.

## Examples

### Basic Examples

```ts
FactorList('2*x^2 - 2'); // => [['2', 1], ['x - 1', 1], ['x + 1', 1]]
FactorList('x^2 + 1', { gaussianIntegers: true }); // => [['1', 1], ['x + i', 1], ['x - i', 1]]
```

## See Also

[`Factor`](Factor.md), [`FactorSquareFreeList`](FactorSquareFreeList.md), [`FactorTermsList`](FactorTermsList.md).
