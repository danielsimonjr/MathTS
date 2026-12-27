# chebyu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
chebyu(n: number, monic = false): Poly1d
```

**See Also:** [`chebyc`](chebyc.md) · [`chebys`](chebys.md) · [`chebyt`](chebyt.md) · [`gegenbauer`](../f-g/gegenbauer.md) · [`genlaguerre`](../f-g/genlaguerre.md)
<!-- END GENERATED -->

Chebyshev polynomial of the second kind `U_n` as a `Poly1d`.

## Details

- Power-basis `Poly1d` (`scipy.special.chebyu`), degree limit 500. The Gauss nodes live in `rootsChebyshevU`.

## Examples

### Basic Examples

```ts
chebyu(3).coeffs; // => [8, 0, -4, 0]
```

## See Also

[`chebyt`](chebyt.md).
