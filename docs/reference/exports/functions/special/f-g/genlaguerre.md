# genlaguerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
genlaguerre(n: number, alpha: number, monic = false): Poly1d
```

**See Also:** [`chebyc`](../c/chebyc.md) · [`chebys`](../c/chebys.md) · [`chebyt`](../c/chebyt.md) · [`chebyu`](../c/chebyu.md) · [`gegenbauer`](gegenbauer.md)
<!-- END GENERATED -->

Generalized Laguerre polynomial `L_n^(alpha)` as a `Poly1d`.

## Details

- `scipy.special.genlaguerre(n, alpha)`, `alpha > -1`. The coefficient of `x^k` is `(-1)^k binom(n + alpha, n - k)/k!`. The value function is [\`evalGenlaguerre\`](../e/evalGenlaguerre.md); the Gauss rule is `rootsLaguerre(n, alpha)`.

## Examples

### Basic Examples

```ts
genlaguerre(2, 1).coeffs; // => [0.5, -3, 3]
```

## See Also

[`evalGenlaguerre`](../e/evalGenlaguerre.md).
