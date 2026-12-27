# gegenbauer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
gegenbauer(n: number, alpha: number, monic = false): Poly1d
```

**See Also:** [`chebyc`](../c/chebyc.md) · [`chebys`](../c/chebys.md) · [`chebyt`](../c/chebyt.md) · [`chebyu`](../c/chebyu.md) · [`genlaguerre`](genlaguerre.md)
<!-- END GENERATED -->

Gegenbauer polynomial `C_n^(alpha)` as a `Poly1d`.

## Details

- `scipy.special.gegenbauer(n, alpha)`. `alpha > -1/2` and not 0. The value function is [\`gegenbauerC\`](gegenbauerC.md); the Gauss rule is `rootsJacobi(n, alpha - 1/2, alpha - 1/2)`.

## Examples

### Basic Examples

```ts
gegenbauer(2, 0.5).coeffs; // => [1.5, 0, -0.5]
```

## See Also

[`gegenbauerC`](gegenbauerC.md).
