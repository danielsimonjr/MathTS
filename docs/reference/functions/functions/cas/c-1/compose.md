# compose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/formula-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/formula-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
compose(f: string, g: string, ...varArgs: string[]): string
```

**See Also:** [`coeffs`](coeffs.md) · [`coeffsWithTerms`](coeffsWithTerms.md) · [`expandDenominator`](../e/expandDenominator.md) · [`expandNumerator`](../e/expandNumerator.md) · [`horner`](../g-h/horner.md) · [`numden`](../n-o/numden.md) · [`partialFractionElements`](../p-q/partialFractionElements.md) · [`polynomialExpressionQ`](../p-q/polynomialExpressionQ.md)
<!-- END GENERATED -->

Compose two expressions.

## Details

- `compose(f, g, varArgs?)` returns `f` with the inner expression `g` substituted for its variable; `varArgs` names the variable of `g` (and of `f`, as its second name).

## Examples

### Basic Examples

```ts
compose('sin(x)^2', 'x + 1', 'z'); // => 'sin(z + 1)^2'
```

## See Also

[`ComposeSeries`](ComposeSeries.md), [`D`](../d-1/D.md), [`finverse`](../f-2/finverse.md).
