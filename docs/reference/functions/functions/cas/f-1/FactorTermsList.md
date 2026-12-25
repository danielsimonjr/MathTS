# FactorTermsList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
FactorTermsList(poly: string | number, vars?: string | readonly string[]): string[]
```

**See Also:** [`ApartSquareFree`](../a-1/ApartSquareFree.md) · [`FactorSquareFreeList`](FactorSquareFreeList.md) · [`FactorTerms`](FactorTerms.md) · [`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md)
<!-- END GENERATED -->

The factors of a polynomial that do not depend on some variables.

## Details

- `FactorTermsList(poly, vars?)` returns, without variables, the overall rational factor and the rest; with variables, the rational factor, then a factor that holds none of them, then factors that hold `xn` at most, `x(n-1), xn` at most, and so on. The product of the parts is the polynomial.

## Examples

### Basic Examples

```ts
FactorTermsList('4*x + 6*y'); // => ['2', '2*x + 3*y']
FactorTermsList('2*a*x*y + 2*a*y + 4*x + 4', 'x'); // => ['2', 'a*y + 2', 'x + 1']
```

## See Also

[`FactorTerms`](FactorTerms.md), [`Factor`](Factor.md), [`Collect`](../c-1/Collect.md).
