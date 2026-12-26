# groebnerBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
groebnerBasis(polys: string[], vars: string[], options?: BuchbergerOptions): string[]
```

**See Also:** [`asymptotic`](../a-2/asymptotic.md) · [`curl`](../c-2/curl.md) · [`minimalPolynomial`](../m/minimalPolynomial.md) · [`odeGeneral`](../n-o/odeGeneral.md) · [`piecewise`](../p-q/piecewise.md)
<!-- END GENERATED -->

The reduced Gröbner basis (lowercase name).

## Details

- `groebnerBasis(polys, vars, options?)` computes the reduced Gröbner basis; `options.monomialOrder` is `'lex'`, `'grlex'` or `'grevlex'` and `options.modulus` is an optional prime. It is the same computation as [`GroebnerBasis`](GroebnerBasis.md).

## Examples

### Basic Examples

```ts
groebnerBasis(['x^2 - y', 'y - 1'], ['x', 'y']); // => ['x^2 - 1', 'y - 1']
```

## See Also

[`GroebnerBasis`](GroebnerBasis.md), [`Eliminate`](../e/Eliminate.md), [`PolynomialReduce`](../p-q/PolynomialReduce.md).
