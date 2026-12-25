# logExpit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
logExpit(x: number): number
logExpit(x: readonly number[]): number[]
logExpit(x: Float64Array): Float64Array
```

**See Also:** [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

Natural logarithm of the logistic sigmoid, computed without cancellation.

## Details

- `ln(logistic(x))` computed directly from the stable tail, so a deep negative `x` gives the exact log probability and not a rounded logarithm of `1`.

## Examples

```ts
logExpit(0); // => -0.6931471805599453
logExpit(1); // => -0.31326168751822286
logExpit(-1); // => -1.3132616875182228
```
