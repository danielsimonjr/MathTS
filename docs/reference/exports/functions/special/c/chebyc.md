# chebyc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
chebyc(n: number, monic = false): Poly1d
```

**See Also:** [`chebys`](chebys.md) · [`chebyt`](chebyt.md) · [`chebyu`](chebyu.md) · [`gegenbauer`](../f-g/gegenbauer.md) · [`genlaguerre`](../f-g/genlaguerre.md)
<!-- END GENERATED -->

Rescaled Chebyshev polynomial `C_n(x) = 2 T_n(x/2)`.

## Details

- A `Poly1d` (`scipy.special.chebyc`); monic for `n >= 1`. The value function is [\`evalChebyc\`](../e/evalChebyc.md).

## Examples

### Basic Examples

```ts
chebyc(3).coeffs; // => [1, 0, -3, 0]
```

## See Also

[`chebys`](chebys.md).
