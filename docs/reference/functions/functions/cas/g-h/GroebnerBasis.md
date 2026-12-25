# GroebnerBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/groebner-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/groebner-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
GroebnerBasis(polys: string[], vars: string[], options?: BuchbergerOptions): string[]
```

**See Also:** [`Eliminate`](../e/Eliminate.md)
<!-- END GENERATED -->

The reduced Gröbner basis of a polynomial ideal.

## Details

- `GroebnerBasis(polys, vars, options?)` computes the reduced Gröbner basis from the polynomial list over the variable ordering.
- `options.monomialOrder` is `'lex'` (default), `'grlex'` or `'grevlex'`; `options.modulus` is an optional prime.
- Returns the basis as a list of expression strings.

## Examples

### Basic Examples

```ts
GroebnerBasis(['x^2 - y', 'y - 1'], ['x', 'y']); // => ['x^2 - 1', 'y - 1']
```

## See Also

[`Eliminate`](../e/Eliminate.md), [`PolynomialReduce`](../p-q/PolynomialReduce.md), [`Solve`](../s-1/Solve.md).
