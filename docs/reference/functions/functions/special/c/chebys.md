# chebys

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
chebys(n: number, monic = false): Poly1d
```

**See Also:** [`chebyc`](chebyc.md) · [`chebyt`](chebyt.md) · [`chebyu`](chebyu.md) · [`gegenbauer`](../f-g/gegenbauer.md) · [`genlaguerre`](../f-g/genlaguerre.md)
<!-- END GENERATED -->

Rescaled Chebyshev polynomial `S_n(x) = U_n(x/2)`.

## Details

- A monic `Poly1d` (`scipy.special.chebys`); the `monic` argument is accepted for parity with SciPy but changes nothing.

## Examples

### Basic Examples

```ts
chebys(3).coeffs; // => [1, 0, -2, 0]
```

## See Also

[`chebyc`](chebyc.md).
