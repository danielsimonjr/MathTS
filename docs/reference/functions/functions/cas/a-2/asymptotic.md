# asymptotic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
asymptotic(expr: string, varName: string, towards: f64 = Infinity): { leadingTerm: string; order: f64; coefficient: f64 }
```

**See Also:** [`curl`](../c-2/curl.md) · [`groebnerBasis`](../g-h/groebnerBasis-2.md) · [`minimalPolynomial`](../m/minimalPolynomial.md) · [`odeGeneral`](../n-o/odeGeneral.md) · [`piecewise`](../p-q/piecewise.md)
<!-- END GENERATED -->

The leading term and growth order of an expression.

## Details

- `asymptotic(expr, variable, towards?)` returns `{ leadingTerm, order, coefficient }` for `variable -> towards` (`Infinity` by default): the leading term as text, its power `order`, and the coefficient as a number.
- The exact path works through series at infinity; a numeric fallback measures the growth rate at large values when no exact leading term is found.

## Examples

### Basic Examples

```ts
asymptotic('(x^2 + 1) / x', 'x', Infinity); // => { leadingTerm: '1*x', order: 1, coefficient: 1 }
```

## See Also

[`AsymptoticSum`](../a-1/AsymptoticSum.md), [`AsymptoticIntegrate`](../a-1/AsymptoticIntegrate.md), [`series`](../s-1/series-2.md), [`taylor`](../t-z/taylor.md).
