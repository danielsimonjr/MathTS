# Cyclotomic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/polynomial-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/polynomial-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
Cyclotomic(n: number, x: number): number
Cyclotomic(n: number, x?: string): string
Cyclotomic(n: number, x: string | number = 'x'): string | number
```

**See Also:** [`CoefficientRules`](CoefficientRules.md) · [`MonomialList`](../m/MonomialList.md) · [`poly2sym`](../p-q/poly2sym.md) · [`polynomialDegree`](../p-q/polynomialDegree.md) · [`sym2poly`](../s-2/sym2poly.md)
<!-- END GENERATED -->

A cyclotomic polynomial, or its value.

## Details

- `Cyclotomic(n, x)` returns the expanded `n`-th cyclotomic polynomial in `x`, whose roots are the primitive `n`-th roots of unity; `Cyclotomic(n, number)` returns the value at that number.
- `n` must be an integer from 0 to 100000 (0 gives 1); `x` defaults to `'x'`.

## Examples

### Basic Examples

```ts
Cyclotomic(6, 'x'); // => 'x^2 - x + 1'
Cyclotomic(6, 2); // => 3
```

## See Also

[`Factor`](../f-1/Factor.md), [`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md), [`PolynomialGCD`](../p-q/PolynomialGCD.md).
