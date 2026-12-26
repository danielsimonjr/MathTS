# ApartSquareFree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
ApartSquareFree(expr: string | number, variable?: string): string
```

**See Also:** [`FactorSquareFreeList`](../f-1/FactorSquareFreeList.md) · [`FactorTerms`](../f-1/FactorTerms.md) · [`FactorTermsList`](../f-1/FactorTermsList.md) · [`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md)
<!-- END GENERATED -->

Partial fractions of a rational expression over the square-free factors of its denominator.

## Details

- `ApartSquareFree(expr, variable?)` splits a rational function into a sum whose denominators are powers of the square-free factors of the denominator, without factoring those factors further.
- `variable` is optional when the expression holds one symbol; other symbols are parameters.
- The result is a rational expression that sums back to `expr`.

## Examples

### Basic Examples

```ts
ApartSquareFree('(x^3 + 1)/((x^2 - 2)^2*x)'); // => '(1 - x/4)/(x^2 - 2) + (x/2 + 2)/(x^2 - 2)^2 + 1/(4*x)'
```

### Properties and Relations

```ts
ApartSquareFree('(x^2 + 1)/(x*(x - 1)^2)'); // => '2/(x - 1)^2 + 1/x'
```

## See Also

[`FactorSquareFreeList`](../f-1/FactorSquareFreeList.md) lists the square-free factors of a polynomial, [`Factor`](../f-1/Factor.md) factors a polynomial fully, and [`FactorTermsList`](../f-1/FactorTermsList.md) pulls out the factors that do not depend on some variables.
