# Factor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-factor-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-factor-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
Factor(expr: string, options?: FactorOptions): string
```

**See Also:** [`FactorList`](FactorList.md) · [`FactorSquareFree`](FactorSquareFree.md)
<!-- END GENERATED -->

Factor a polynomial over the integers, a finite field, the Gaussian integers or an algebraic extension.

## Details

- `Factor(expr)` factors over `Z`/`Q` with the exact factorization; `Factor(expr, options)` switches the factorization field.
- `options.modulus: p` factors over `GF(p)`; `options.gaussianIntegers: true` over `Z[i]`; `options.extension: 'sqrt(2)'` over `Z/Q[sqrt(2)]`. Multivariate factorization supports only `Z`/`Q`.
- Returns the factored expression as text.

## Examples

### Basic Examples

```ts
Factor('(x^2 - 1)*y'); // => 'y*(x - 1)*(x + 1)'
Factor('x^4 + 4'); // => '(x^2 - 2*x + 2)*(x^2 + 2*x + 2)'
```

### Scope

```ts
Factor('x^2 + 1', { modulus: 5 }); // => '(x + 2)*(x + 3)'
Factor('x^2 + 1', { gaussianIntegers: true }); // => '(x + i)*(x - i)'
Factor('x^2 - 2', { extension: 'sqrt(2)' }); // => '(x - sqrt(2))*(x + sqrt(2))'
```

## See Also

[`FactorList`](FactorList.md), [`FactorSquareFree`](FactorSquareFree.md), [`FactorTermsList`](FactorTermsList.md), [`IrreduciblePolynomialQ`](../i-1/IrreduciblePolynomialQ.md).
